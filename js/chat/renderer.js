window.BobbyRenderer = (function () {
  // ---------- 安全轻量 Markdown 格式化 + KaTeX 渲染 ----------
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatBubbleContent(element, rawText) {
    if (!element) return;
    element.innerHTML = renderMarkdown(String(rawText || ""));
    renderMath(element);
  }

  // ---------- 轻量 Markdown 渲染：标题 / 粗体 / 斜体 / 列表 / 代码 / 引用 ----------
  // 先把公式抽成占位符，避免 Markdown 规则误伤 LaTeX；最后再原样放回交给 KaTeX。
  const MATH_TOKEN = /\u0001(\d+)\u0002/g;

  function protectMath(raw) {
    const store = [];
    const stash = (m) => {
      store.push(m);
      return "\u0001" + (store.length - 1) + "\u0002";
    };
    const text = String(raw || "")
      .replace(/\$\$[\s\S]+?\$\$/g, stash)
      // 标准 LaTeX 的 \[ ... \] 也一并保护，别让 Markdown 规则碰到里面的反斜杠和符号
      .replace(/\\\[[\s\S]+?\\\]/g, stash)
      .replace(/\$[^$\n]+?\$/g, stash)
      .replace(/\\\([^\n]+?\\\)/g, stash);
    return { text, store };
  }

  function renderInline(text) {
    return escapeHtml(text)
      .replace(/`([^`\n]+?)`/g, "<code>$1</code>")
      .replace(/\*\*([^*\n]+?)\*\*/g, "<strong>$1</strong>")
      .replace(/(^|[^*])\*([^*\n]+?)\*(?!\*)/g, "$1<em>$2</em>");
  }

  function renderMarkdown(raw) {
    const { text, store } = protectMath(raw);
    const lines = text.split("\n");
    const out = [];
    let list = null;
    let inCode = false;
    let codeBuf = [];
    let para = [];

    const flushPara = () => {
      if (!para.length) return;
      out.push("<p>" + para.map(renderInline).join("\n") + "</p>");
      para = [];
    };
    const closeList = () => {
      if (!list) return;
      out.push("</" + list + ">");
      list = null;
    };

    for (const line of lines) {
      if (/^\s*```/.test(line)) {
        if (inCode) {
          out.push("<pre><code>" + escapeHtml(codeBuf.join("\n")) + "</code></pre>");
          codeBuf = [];
          inCode = false;
        } else {
          flushPara();
          closeList();
          inCode = true;
        }
        continue;
      }
      if (inCode) {
        codeBuf.push(line);
        continue;
      }
      if (!line.trim()) {
        flushPara();
        closeList();
        continue;
      }

      const heading = line.match(/^\s*(#{1,6})\s+(.*)$/);
      if (heading) {
        flushPara();
        closeList();
        // # -> h2 ... #### -> h5，气泡里不出现超大的 h1
        const level = Math.min(heading[1].length + 1, 6);
        out.push("<h" + level + ">" + renderInline(heading[2]) + "</h" + level + ">");
        continue;
      }
      if (/^\s*([-*_])\1{2,}\s*$/.test(line)) {
        flushPara();
        closeList();
        out.push("<hr>");
        continue;
      }
      const ul = line.match(/^\s*[-*•]\s+(.*)$/);
      if (ul) {
        flushPara();
        if (list !== "ul") {
          closeList();
          out.push("<ul>");
          list = "ul";
        }
        out.push("<li>" + renderInline(ul[1]) + "</li>");
        continue;
      }
      const ol = line.match(/^\s*\d{1,3}[.)]\s+(.*)$/);
      if (ol) {
        flushPara();
        if (list !== "ol") {
          closeList();
          out.push("<ol>");
          list = "ol";
        }
        out.push("<li>" + renderInline(ol[1]) + "</li>");
        continue;
      }
      const quote = line.match(/^\s*>\s?(.*)$/);
      if (quote) {
        flushPara();
        closeList();
        out.push("<blockquote>" + renderInline(quote[1]) + "</blockquote>");
        continue;
      }
      para.push(line);
    }

    if (inCode) out.push("<pre><code>" + escapeHtml(codeBuf.join("\n")) + "</code></pre>");
    flushPara();
    closeList();

    return out
      .join("")
      .replace(MATH_TOKEN, (_, i) => escapeHtml(store[Number(i)] || ""));
  }

  function renderMath(element, attempt = 0) {
    if (!element) return;
    if (typeof window.renderMathInElement !== "function") {
      // KaTeX 走 CDN，偶尔比脚本晚到：稍等再补渲染，别让公式一直是原始 $ 文本
      if (attempt < 12) setTimeout(() => renderMath(element, attempt + 1), 400);
      return;
    }
    try {
      window.renderMathInElement(element, {
        delimiters: [
          { left: "$$", right: "$$", display: true },
          // 模型经常写标准 LaTeX 的 \[ ... \] 和 \( ... \)，KaTeX 默认不认，得显式声明
          { left: "\\[", right: "\\]", display: true },
          { left: "$", right: "$", display: false },
          { left: "\\(", right: "\\)", display: false }
        ],
        throwOnError: false
      });
    } catch (err) {
      console.warn("KaTeX 渲染跳过：", err);
    }
  }
  return { renderMath, formatBubbleContent };
})();
