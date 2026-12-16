window.BobbyChatEngine = (function () {
  function buildSystemPrompt(state, askMode = "new") {
    const base = window.BobbyConfig.SYSTEM_PROMPT_BASE;
    const summary = window.BobbyStorage.buildStateSummaryText(state);
    const modeNote =
      askMode === "followup"
        ? "伟伟道来 · 继续追问（承接上文思路推进，不必硬套新经历）"
        : "伟伟道来 · 开启新问题（新题开场，可按规则随手带一条「Bobby二三事」与高情商开场）";
    return `${base}\n\n【当前状态摘要】\n${summary}\n\n【当前模式】\n${modeNote}`;
  }

  // ---------- 在线流式 API 调用（DeepSeek / Claude） ----------
  async function streamOnlineReply({ apiConfig, history, userText, state, askMode = "new", onChunk, signal }) {
    const systemPrompt = buildSystemPrompt(state, askMode);
    const cleanHistory = history
      .filter((m) => m.role === "user" || m.role === "assistant")
      .slice(-20)
      .map((m) => ({ role: m.role, content: m.content }));

    if (apiConfig.provider === "claude") {
      return streamClaude({ apiConfig, systemPrompt, cleanHistory, userText, onChunk, signal });
    }
    return streamDeepSeek({ apiConfig, systemPrompt, cleanHistory, userText, onChunk, signal });
  }

  async function streamDeepSeek({ apiConfig, systemPrompt, cleanHistory, userText, onChunk, signal }) {
    const messages = [
      { role: "system", content: systemPrompt },
      ...cleanHistory,
      { role: "user", content: userText }
    ];

    const response = await fetch(apiConfig.baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiConfig.apiKey}`
      },
      body: JSON.stringify({
        model: apiConfig.model,
        messages,
        temperature: 1.1,
        max_tokens: 4096,
        stream: true,
        stream_options: { include_usage: true },
        // DeepSeek V4.1 Flash 的思考模式默认打开，会先吐思维链；是否开启由「API 设置」里的开关决定
        thinking: { type: apiConfig.thinking === "disabled" ? "disabled" : "enabled" }
      }),
      signal
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      throw new Error(`DeepSeek API 请求失败 (${response.status})：${errBody.slice(0, 180)}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let fullText = "";
    let usage = null;
    let finishReason = null;
    let reasoningChars = 0;
    let streamError = null;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload || payload === "[DONE]") continue;

        try {
          const parsed = JSON.parse(payload);
          if (parsed.error) {
            streamError = parsed.error.message || JSON.stringify(parsed.error).slice(0, 160);
          }
          const choice = parsed?.choices?.[0] || {};
          const delta = choice.delta?.content;
          if (delta) {
            fullText += delta;
            if (onChunk) onChunk(delta);
          }
          // 有些服务会先吐思维链（reasoning_content），正文可能根本没来
          if (choice.delta?.reasoning_content) {
            reasoningChars += choice.delta.reasoning_content.length;
          }
          // 兼容非流式/中转服务把正文放在 message.content 里
          const messageText = choice.message?.content;
          if (!delta && messageText) {
            fullText += messageText;
            if (onChunk) onChunk(messageText);
          }
          if (choice.finish_reason) finishReason = choice.finish_reason;
          if (parsed.usage) {
            usage = {
              promptTokens: parsed.usage.prompt_tokens || 0,
              completionTokens: parsed.usage.completion_tokens || 0,
              totalTokens: parsed.usage.total_tokens || 0
            };
          }
        } catch (_) {
          // 忽略不完整 JSON 片段
        }
      }
    }

    return { fullText, usage, finishReason, reasoningChars, streamError, stateDelta: null };
  }

  async function streamClaude({ apiConfig, systemPrompt, cleanHistory, userText, onChunk, signal }) {
    const messages = [...cleanHistory, { role: "user", content: userText }];
    const version = window.BobbyConfig.API_PROVIDERS.claude.anthropicVersion || "2023-06-01";

    const response = await fetch(apiConfig.baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiConfig.apiKey,
        "anthropic-version": version,
        "anthropic-dangerous-direct-browser-access": "true"
      },
      body: JSON.stringify({
        model: apiConfig.model,
        system: systemPrompt,
        messages,
        temperature: 1.0,
        max_tokens: 2048,
        stream: true
      }),
      signal
    });

    if (!response.ok) {
      const errBody = await response.text().catch(() => "");
      throw new Error(`Claude API 请求失败 (${response.status})：${errBody.slice(0, 180)}`);
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder("utf-8");
    let buffer = "";
    let fullText = "";
    let promptTokens = 0;
    let completionTokens = 0;

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const lines = buffer.split("\n");
      buffer = lines.pop() || "";

      for (const rawLine of lines) {
        const line = rawLine.trim();
        if (!line.startsWith("data:")) continue;
        const payload = line.slice(5).trim();
        if (!payload) continue;

        try {
          const evt = JSON.parse(payload);
          if (evt.type === "content_block_delta" && evt.delta?.type === "text_delta" && evt.delta.text) {
            fullText += evt.delta.text;
            if (onChunk) onChunk(evt.delta.text);
          } else if (evt.type === "message_start" && evt.message?.usage) {
            promptTokens = evt.message.usage.input_tokens || 0;
          } else if (evt.type === "message_delta" && evt.usage) {
            completionTokens = evt.usage.output_tokens || completionTokens;
          }
        } catch (_) {
          // 忽略不完整 JSON 片段
        }
      }
    }

    return {
      fullText,
      usage: {
        promptTokens,
        completionTokens,
        totalTokens: promptTokens + completionTokens
      },
      stateDelta: null
    };
  }

  // ---------- AI 自动生成简洁会话标题 ----------
  function makeOfflineSmartTitle(userText) {
    const t = String(userText || "").trim();
    const presets = [
      [/洛必达|l'?hospital/i, "洛必达法则答疑"],
      [/分部积分|反对幂指三/i, "分部积分与选 u 技巧"],
      [/泰勒|麦克劳林|taylor/i, "泰勒展开公式应用"],
      [/等价无穷小/i, "等价无穷小替换易错点"],
      [/特征值|特征向量|eigen/i, "特征值与特征向量直觉"],
      [/行列式|降阶/i, "行列式与降阶公式"],
      [/矩阵|线性无关|秩/i, "矩阵与线性空间概念"],
      [/麻将|马尔科夫|马尔可夫/i, "麻将与马尔科夫链"],
      [/煎饼|天津/i, "天津煎饼果子唠嗑"],
      [/减肥|控糖|胖/i, "Bobby 的减肥控糖日常"],
      [/结婚|多大|年龄|对象/i, "打听 Bobby 的年龄与婚恋"],
      [/伟伟道来/i, "关于《伟伟道来》讲义"]
    ];
    for (const [re, label] of presets) {
      if (re.test(t)) return label;
    }
    return window.BobbyStorage.makeFallbackTitle(t);
  }

  async function generateSessionTitle({ apiConfig, userText, assistantReply }) {
    if (!apiConfig || !apiConfig.isConfigured) {
      return { title: makeOfflineSmartTitle(userText), usage: null };
    }

    const promptSys =
      "你是会话标题生成器。请根据用户的提问和老师回答，提炼一个简洁准确的中文会话标题（6到14个字，例如“洛必达与泰勒精度对比”“秩为1矩阵特征多项式”）。不要加引号、书名号、句号、序号或任何前缀，只输出标题本身。";
    const promptUser = `学生提问：${String(userText || "").slice(0, 300)}\n老师回复摘要：${String(assistantReply || "").slice(0, 260)}`;

    try {
      let rawTitle = "";
      let usage = null;

      if (apiConfig.provider === "claude") {
        const version = window.BobbyConfig.API_PROVIDERS.claude.anthropicVersion || "2023-06-01";
        const resp = await fetch(apiConfig.baseUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiConfig.apiKey,
            "anthropic-version": version,
            "anthropic-dangerous-direct-browser-access": "true"
          },
          body: JSON.stringify({
            model: apiConfig.model,
            system: promptSys,
            messages: [{ role: "user", content: promptUser }],
            temperature: 0.3,
            max_tokens: 48,
            stream: false
          })
        });
        if (resp.ok) {
          const data = await resp.json();
          rawTitle = (data?.content || []).map((b) => b.text || "").join("");
          if (data?.usage) {
            const p = data.usage.input_tokens || 0;
            const c = data.usage.output_tokens || 0;
            usage = { promptTokens: p, completionTokens: c, totalTokens: p + c };
          }
        }
      } else {
        const resp = await fetch(apiConfig.baseUrl, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiConfig.apiKey}`
          },
          body: JSON.stringify({
            model: apiConfig.model,
            messages: [
              { role: "system", content: promptSys },
              { role: "user", content: promptUser }
            ],
            temperature: 0.3,
            max_tokens: 48,
            stream: false,
            thinking: { type: "disabled" }
          })
        });
        if (resp.ok) {
          const data = await resp.json();
          rawTitle = data?.choices?.[0]?.message?.content || "";
          if (data?.usage) {
            usage = {
              promptTokens: data.usage.prompt_tokens || 0,
              completionTokens: data.usage.completion_tokens || 0,
              totalTokens: data.usage.total_tokens || 0
            };
          }
        }
      }

      const cleaned = String(rawTitle || "")
        .replace(/[\r\n]+/g, " ")
        .replace(/^(标题[:：]\s*)/, "")
        .replace(/^["'“”‘’《》【】]+|["'“”‘’《》【】。.!！?？]+$/g, "")
        .trim();

      if (cleaned && cleaned.length >= 2) {
        return { title: cleaned.slice(0, 20), usage };
      }
      return { title: makeOfflineSmartTitle(userText), usage };
    } catch (_) {
      return { title: makeOfflineSmartTitle(userText), usage: null };
    }
  }

  return {
    ...window.BobbyRenderer,
    ...window.BobbyOffline,
    streamOnlineReply,
    generateSessionTitle
  };
})();
