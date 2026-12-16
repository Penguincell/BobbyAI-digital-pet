Bobby.chat = (function () {
  const Config = window.BobbyConfig;
  const Storage = window.BobbyStorage;
  const Engine = window.BobbyChatEngine;
  const Dialogue = window.BobbyDialogue;
  const Sound = window.BobbySound;
  const { dom, runtime } = Bobby;

  function updateModeBadges() {
    const apiCfg = Storage.getApiConfig();
    const isOnline = apiCfg.isConfigured;
    const label = isOnline
      ? `${Config.API_PROVIDERS[apiCfg.provider]?.name || apiCfg.provider} · 已接入`
      : "离线对话模式";

    [dom.homeApiPill, dom.chatModeBadge].forEach((el) => {
      if (!el) return;
      el.textContent = label;
      el.classList.toggle("mode-pill--online", isOnline);
      el.classList.toggle("mode-pill--offline", !isOnline);
    });

    updateUsageStatsBar();
  }

  function openChatView() {
    clearTimeout(runtime.idleTimer);
    Bobby.singing.stopYangtzeSong({ silent: true });
    runtime.currentView = "chat";
    dom.homeView.classList.remove("view--active");
    dom.chatView.classList.add("view--active");

    runtime.activeSessionId = Storage.getActiveSessionId();
    Bobby.sessions.renderSessionList();
    renderChatHistory();
    Bobby.sessions.syncAskModeForCurrentSession();
    updateModeBadges();
    Bobby.state.renderChatMiniStatus();
    // 视图刚显示时才能量出快捷提问那一行的真实宽度
    setTimeout(updateQuickPromptArrows, 60);
    setTimeout(updateQuickPromptArrows, 260);

    const apiCfg = Storage.getApiConfig();
    if (!apiCfg.isConfigured && !runtime.offlineAcknowledged) {
      Bobby.settings.openApiModal({ blurChat: true });
    } else {
      dom.chatInput.focus();
    }
  }

  function backToHomeView() {
    stopGenerating();
    runtime.currentView = "home";
    dom.chatView.classList.remove("view--active");
    dom.homeView.classList.add("view--active");
    Bobby.settings.closeApiModal();
    Bobby.state.renderStatusBars();
    runtime.hasShownIdleSinceLastFeed = false;
    Bobby.state.scheduleIdleStateLine();
  }

  function renderQuickPrompts() {
    dom.quickPromptsBar.innerHTML = "";
    (Dialogue.QUICK_PROMPTS || []).forEach((promptText) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "quick-chip";
      chip.textContent = promptText;
      chip.addEventListener("click", () => {
        dom.chatInput.value = promptText;
        if (!runtime.askMode) {
          Bobby.sessions.shakeAskModeSwitch();
          dom.chatInput.focus();
          return;
        }
        handleSendMessage();
      });
      dom.quickPromptsBar.appendChild(chip);
    });
    updateQuickPromptArrows();
  }

  // 快捷提问排成一行：左右箭头只在还能滚的时候出现
  function updateQuickPromptArrows() {
    const bar = dom.quickPromptsBar;
    if (!bar || !dom.quickPromptsLeft || !dom.quickPromptsRight) return;
    const maxScroll = bar.scrollWidth - bar.clientWidth;
    const hasOverflow = maxScroll > 2;
    dom.quickPromptsLeft.hidden = !hasOverflow || bar.scrollLeft <= 2;
    dom.quickPromptsRight.hidden = !hasOverflow || bar.scrollLeft >= maxScroll - 2;
  }

  function scrollQuickPrompts(direction) {
    const bar = dom.quickPromptsBar;
    if (!bar) return;
    const step = Math.max(160, bar.clientWidth * 0.55);
    const before = bar.scrollLeft;
    bar.scrollBy({ left: direction * step, behavior: "smooth" });
    setTimeout(updateQuickPromptArrows, 320);
    // 某些环境（无头浏览器、系统关掉动画）smooth 不生效，兜底直接跳过去
    setTimeout(() => {
      if (Math.abs(bar.scrollLeft - before) < 1) {
        const prev = bar.style.scrollBehavior;
        bar.style.scrollBehavior = "auto";
        bar.scrollLeft = before + direction * step;
        bar.style.scrollBehavior = prev;
      }
      updateQuickPromptArrows();
    }, 450);
  }

  function createMessageNode(role, content, { showCopy = true } = {}) {
    const isUser = role === "user";
    const row = document.createElement("div");
    row.className = `msg-row ${isUser ? "msg-row--user" : "msg-row--bobby"}`;

    const avatarHtml = isUser
      ? `<div class="msg-avatar msg-avatar--user">我</div>`
      : `<img class="msg-avatar" src="assets/bobby-avatar.png" alt="Bobby" />`;

    row.innerHTML = `
      ${avatarHtml}
      <div class="msg-body">
        <div class="msg-nick">${isUser ? "我" : "Bobby"}</div>
        <div class="msg-bubble"></div>
        ${!isUser && showCopy ? '<div class="msg-actions"><button type="button" class="msg-copy-btn">复制</button></div>' : ""}
      </div>
    `;

    const bubbleEl = row.querySelector(".msg-bubble");
    bubbleEl.textContent = content;
    bubbleEl.dataset.rawContent = content || "";

    const copyBtn = row.querySelector(".msg-copy-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        const raw = bubbleEl.dataset.rawContent || bubbleEl.textContent || "";
        if (!raw) return;
        try {
          await navigator.clipboard.writeText(raw);
          copyBtn.textContent = "已复制 ✓";
          copyBtn.classList.add("msg-copy-btn--done");
          setTimeout(() => {
            copyBtn.textContent = "复制";
            copyBtn.classList.remove("msg-copy-btn--done");
          }, 1600);
        } catch (_) {
          copyBtn.textContent = "复制失败";
          setTimeout(() => {
            copyBtn.textContent = "复制";
          }, 1400);
        }
      });
    }

    return { row, bubbleEl };
  }

  function scrollChatToBottom() {
    dom.chatMessages.scrollTop = dom.chatMessages.scrollHeight;
  }

  function renderChatHistory() {
    dom.chatMessages.innerHTML = "";
    const history = Storage.getChatHistory();

    if (history.length === 0) {
      const apiCfg = Storage.getApiConfig();
      const welcome = apiCfg.isConfigured
        ? "嚯，API 接好了！微积分、线性代数有嘛卡壳的直接发过来——我这会儿连上线了，《伟伟道来》那点家底儿随便掏。公式放心打，咱边推边聊。"
        : "欢迎来到「伟伟道来」！当前是**离线对话模式**——我是 Bobby，赵志伟，清华本硕、深圳中学教数学的。你直接打字就行：洛必达、分部积分、泰勒展开、特征值这些套路我背得倍儿熟；要算新题，点右上角「API 设置」接上 DeepSeek，我立马给你娓娓道来。";
      const { row, bubbleEl } = createMessageNode("assistant", welcome, { showCopy: false });
      dom.chatMessages.appendChild(row);
      Engine.formatBubbleContent(bubbleEl, welcome);
      return;
    }

    history.forEach((msg) => {
      const { row, bubbleEl } = createMessageNode(msg.role, msg.content);
      dom.chatMessages.appendChild(row);
      if (msg.role === "assistant") {
        Engine.formatBubbleContent(bubbleEl, msg.content);
      }
    });
    scrollChatToBottom();
  }

  function startThinkingTimer() {
    runtime.thinkingSeconds = 0;
    dom.thinkingText.textContent = "得，我这儿都纳磨0秒了……";
    dom.thinkingBar.classList.remove("hidden");
    clearInterval(runtime.thinkingTimer);
    runtime.thinkingTimer = setInterval(() => {
      runtime.thinkingSeconds += 1;
      dom.thinkingText.textContent = `得，我这儿都纳磨${runtime.thinkingSeconds}秒了……`;
    }, 1000);
  }

  function stopThinkingTimer() {
    clearInterval(runtime.thinkingTimer);
    runtime.thinkingTimer = null;
    dom.thinkingBar.classList.add("hidden");
  }

  function stopGenerating() {
    if (runtime.abortController) {
      runtime.abortController.abort();
      runtime.abortController = null;
    }
    runtime.isGenerating = false;
    setGeneratingUI(false);
    stopThinkingTimer();
  }

  // 同一个发送键：空闲时是绿色↑，生成中变成红色方块停止键
  function setGeneratingUI(isGenerating) {
    const btn = dom.sendMsgBtn;
    if (!btn) return;
    btn.classList.toggle("send-btn--stop", Boolean(isGenerating));
    btn.disabled = isGenerating ? false : runtime.askMode === null;
    btn.setAttribute("aria-label", isGenerating ? "停止生成" : "发送消息");
    btn.title = isGenerating
      ? "停止生成"
      : runtime.askMode === null
        ? "请先选择「继续追问」或「开启新问题」"
        : "发送（Enter）";
  }

  function updateUsageStatsBar() {
    const stats = Storage.getUsageStats();
    const apiCfg = Storage.getApiConfig();
    const modeLabel = apiCfg.isConfigured
      ? `在线直连（${Config.API_PROVIDERS[apiCfg.provider]?.name || apiCfg.provider} / ${apiCfg.model}）`
      : "离线对话模式（不消耗 Token）";
    dom.usageStatsBar.textContent =
      `API 调用：${stats.calls} 次 · Token 用量：${stats.totalTokens}（输入 ${stats.promptTokens} / 输出 ${stats.completionTokens}） · 当前：${modeLabel}`;
  }

  // 空正文的成因诊断：是 token 截断、审核拦了，还是模型只吐了思维链
  function describeEmptyReply(info = {}) {
    const reasons = [];
    if (info.streamError) {
      reasons.push(`服务端返回错误：${info.streamError}`);
    }
    if (info.reasoningChars > 0) {
      reasons.push(`模型只回了 ${info.reasoningChars} 字思维链（reasoning_content），正文一个字没来`);
    }
    if (info.finishReason === "length") {
      reasons.push("输出 token 被 max_tokens 用满了");
    } else if (info.finishReason === "content_filter") {
      reasons.push("内容被服务端审核拦下了");
    }
    if (!reasons.length) {
      reasons.push("流正常结束，但正文是空的");
    }
    if (info.retried) {
      reasons.push("已自动重试 1 次，还是一样");
    }
    const tokens =
      info.usage && info.usage.completionTokens
        ? `（这次输出记了 ${info.usage.completionTokens} token）`
        : "";
    const thinkingOn = Storage.getApiConfig().thinking !== "disabled";
    return `${reasons.join("；")}${tokens}。这是模型那边的问题，不是页面毛病：DeepSeek V4.1 Flash 的「思考模式」${thinkingOn ? "现在是开着的，偶尔只吐思维链、不给正文，到「API 设置」里关掉试试" : "现在是关着的，还空就再发一次，或者换个 Base URL / Model ID"}`;
  }

  async function maybeGenerateSessionTitle(sessionId, userText, assistantReply) {
    const sess = Storage.getSession(sessionId);
    if (!sess || sess.titleGenerated) return;

    runtime.titleGeneratingIds.add(sessionId);
    Bobby.sessions.renderSessionList();

    try {
      const apiCfg = Storage.getApiConfig();
      const { title, usage } = await Engine.generateSessionTitle({
        apiConfig: apiCfg,
        userText,
        assistantReply
      });
      if (usage) {
        Storage.recordUsage(usage);
        updateUsageStatsBar();
      }
      Storage.updateSessionTitle(sessionId, title, { generated: true });
    } finally {
      runtime.titleGeneratingIds.delete(sessionId);
      Bobby.sessions.renderSessionList();
    }
  }

  async function handleSendMessage() {
    const text = dom.chatInput.value.trim();
    if (!text || runtime.isGenerating) return;

    // 必须先点开关选一边（“继续追问”或“开启新问题”）才能发送
    if (!runtime.askMode) {
      Bobby.sessions.shakeAskModeSwitch();
      return;
    }

    Sound.send();
    const chosenMode = runtime.askMode;
    let currentHistory = Storage.getChatHistory();

    // 若选了“开启新问题”且当前窗口已有历史消息，则新开一个独立会话窗口
    if (chosenMode === "new" && currentHistory.length > 0) {
      const newSess = Storage.createSession();
      runtime.activeSessionId = newSess.id;
      currentHistory = [];
      Bobby.sessions.renderSessionList();
      renderChatHistory();
    }

    const targetSessionId = runtime.activeSessionId || Storage.getActiveSessionId();
    runtime.activeSessionId = targetSessionId;

    dom.chatInput.value = "";
    dom.chatInput.style.height = "auto";

    const history = currentHistory;
    const userNode = createMessageNode("user", text);
    dom.chatMessages.appendChild(userNode.row);

    const bobbyNode = createMessageNode("assistant", "");
    dom.chatMessages.appendChild(bobbyNode.row);
    scrollChatToBottom();

    runtime.isGenerating = true;
    setGeneratingUI(true);
    runtime.abortController = new AbortController();
    startThinkingTimer();

    const apiCfg = Storage.getApiConfig();
    const currentState = Storage.getState();
    let streamedText = "";

    try {
      let result;
      if (apiCfg.isConfigured) {
        const ask = () =>
          Engine.streamOnlineReply({
            apiConfig: apiCfg,
            history,
            userText: text,
            state: currentState,
            askMode: chosenMode,
            signal: runtime.abortController.signal,
            onChunk: (chunk) => {
              streamedText += chunk;
              bobbyNode.bubbleEl.textContent = streamedText;
              scrollChatToBottom();
            }
          });

        result = await ask();
        if (result.usage) {
          Storage.recordUsage(result.usage);
        } else {
          // 兜底计数一次调用
          Storage.recordUsage({ promptTokens: 0, completionTokens: 0, totalTokens: 0 });
        }

        // 正文为空（多半是思考型模型把预算花在思维链上、或中转把内容丢了）：自动重试一次
        if (!(result.fullText || streamedText).trim()) {
          streamedText = "";
          bobbyNode.bubbleEl.textContent = "";
          result = await ask();
          result.retried = true;
          if (result.usage) {
            Storage.recordUsage(result.usage);
          } else {
            Storage.recordUsage({ promptTokens: 0, completionTokens: 0, totalTokens: 0 });
          }
        }
      } else {
        result = await Engine.streamOfflineReply({
          userText: text,
          state: currentState,
          signal: runtime.abortController.signal,
          onChunk: (chunk) => {
            streamedText += chunk;
            bobbyNode.bubbleEl.textContent = streamedText;
            scrollChatToBottom();
          }
        });
        if (result.stateDelta) {
          Storage.updateState(result.stateDelta);
          Bobby.state.renderChatMiniStatus();
        }
      }

      const finalReply = (result.fullText || streamedText).trim();
      if (!finalReply) {
        // 接口回了个空正文：把真实原因说清楚，别只留一句“暂时没有输出内容”
        throw new Error(describeEmptyReply(result));
      }
      // 流式输出结束后统一格式化加粗/代码并调用 KaTeX 渲染公式
      bobbyNode.bubbleEl.dataset.rawContent = finalReply;
      Engine.formatBubbleContent(bobbyNode.bubbleEl, finalReply);

      const updatedHistory = [
        ...history,
        { role: "user", content: text },
        { role: "assistant", content: finalReply }
      ];
      Storage.updateSessionMessages(targetSessionId, updatedHistory);
      Bobby.sessions.renderSessionList();
      // 保持上次选择，同时刷新按钮可用态（首轮发送后“继续追问”随之解锁）
      runtime.lastChosenAskMode = chosenMode;
      runtime.askMode = chosenMode;
      Bobby.sessions.updateAskModeUI();
      updateUsageStatsBar();
      scrollChatToBottom();

      // 首轮对话完成后异步由 AI 自动生成标题
      if (history.length === 0) {
        maybeGenerateSessionTitle(targetSessionId, text, finalReply);
      }
    } catch (err) {
      if (err && err.name === "AbortError") {
        const partial = streamedText ? `${streamedText}\n\n（已手动停止生成）` : "（已取消本次回复）";
        bobbyNode.bubbleEl.dataset.rawContent = partial;
        Engine.formatBubbleContent(bobbyNode.bubbleEl, partial);
      } else {
        const errMsg =
          `嚯，接口那边儿出岔子了：${err?.message || "网络异常或被浏览器拦截"}。\n你可以点右上角「API 设置」核对 Base URL / Key / Model ID，或者先清除密钥切回离线模式唠两句！`;
        bobbyNode.bubbleEl.dataset.rawContent = errMsg;
        bobbyNode.bubbleEl.textContent = errMsg;
      }
      updateUsageStatsBar();
      scrollChatToBottom();
    } finally {
      runtime.isGenerating = false;
      runtime.abortController = null;
      setGeneratingUI(false);
      stopThinkingTimer();
      dom.chatInput.focus();
    }
  }

  function bindEvents() {
    dom.backHomeBtn.addEventListener("click", backToHomeView);
    dom.sendMsgBtn.addEventListener("click", () => {
      if (runtime.isGenerating) {
        stopGenerating();
      } else {
        handleSendMessage();
      }
    });
    dom.quickPromptsLeft.addEventListener("click", () => scrollQuickPrompts(-1));
    dom.quickPromptsRight.addEventListener("click", () => scrollQuickPrompts(1));
    dom.quickPromptsBar.addEventListener("scroll", updateQuickPromptArrows, { passive: true });
    window.addEventListener("resize", updateQuickPromptArrows);

    dom.chatInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSendMessage();
      }
    });

    // 输入框随内容自动微调高度
    dom.chatInput.addEventListener("input", () => {
      dom.chatInput.style.height = "auto";
      dom.chatInput.style.height = `${Math.min(dom.chatInput.scrollHeight, 140)}px`;
    });
  }

  return { bindEvents, openChatView, updateModeBadges, renderChatHistory, stopGenerating, renderQuickPrompts };
})();
