Bobby.sessions = (function () {
  const Storage = window.BobbyStorage;
  const Sound = window.BobbySound;
  const { dom, runtime } = Bobby;

  function formatSessionTime(ts) {
    if (!ts) return "";
    const d = new Date(ts);
    const now = new Date();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    if (d.toDateString() === now.toDateString()) {
      return `今天 ${hh}:${mm}`;
    }
    return `${d.getMonth() + 1}/${d.getDate()} ${hh}:${mm}`;
  }

  function closeMobileSidebar() {
    if (dom.chatShell) {
      dom.chatShell.classList.remove("chat-shell--mobile-drawer");
    }
  }

  function toggleSidebar() {
    if (!dom.chatShell) return;
    Sound.toggle();
    if (window.innerWidth <= 920) {
      dom.chatShell.classList.toggle("chat-shell--mobile-drawer");
    } else {
      dom.chatShell.classList.toggle("chat-shell--sidebar-collapsed");
    }
  }

  function renderSessionList() {
    if (!dom.sessionList) return;
    const sessions = Storage.getSessions();
    const activeId = runtime.activeSessionId || Storage.getActiveSessionId();
    runtime.activeSessionId = activeId;

    if (dom.sessionCountBadge) {
      dom.sessionCountBadge.textContent = String(sessions.length);
    }

    const activeSess = sessions.find((s) => s.id === activeId);
    if (dom.chatSessionHeading) {
      const t = activeSess && activeSess.title && activeSess.title !== "新对话"
        ? activeSess.title
        : "Bobby · 伟伟道来";
      dom.chatSessionHeading.textContent = t;
    }

    dom.sessionList.innerHTML = "";
    sessions.forEach((sess) => {
      const isGeneratingTitle = runtime.titleGeneratingIds.has(sess.id);
      const turns = Math.ceil((sess.messages?.length || 0) / 2);
      const item = document.createElement("div");
      item.className = `session-item ${sess.id === activeId ? "active" : ""}`;
      item.setAttribute("role", "listitem");

      const body = document.createElement("div");
      body.className = "session-item-body";
      body.innerHTML = `
        <div class="session-item-title ${isGeneratingTitle ? "session-item-title--generating" : ""}"></div>
        <div class="session-item-meta">
          <span>${turns > 0 ? `${turns} 轮对话` : "空白窗口"}</span>
          <span>·</span>
          <span>${formatSessionTime(sess.updatedAt || sess.createdAt)}</span>
        </div>
      `;
      body.querySelector(".session-item-title").textContent = isGeneratingTitle
        ? "AI 正在起标题…"
        : (sess.title || "新对话");

      const actions = document.createElement("div");
      actions.className = "session-item-actions";

      const renameBtn = document.createElement("button");
      renameBtn.type = "button";
      renameBtn.className = "session-icon-btn";
      renameBtn.title = "重命名会话";
      renameBtn.textContent = "✎";
      renameBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const nextTitle = window.prompt("修改会话标题：", sess.title || "");
        if (nextTitle && nextTitle.trim()) {
          Storage.updateSessionTitle(sess.id, nextTitle.trim(), { generated: true });
          renderSessionList();
        }
      });

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "session-icon-btn session-icon-btn--danger";
      delBtn.title = "删除该会话";
      delBtn.textContent = "×";
      delBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (runtime.isGenerating && sess.id === runtime.activeSessionId) {
          Bobby.chat.stopGenerating();
        }
        const nextActive = Storage.deleteSession(sess.id);
        runtime.activeSessionId = nextActive.id;
        renderSessionList();
        Bobby.chat.renderChatHistory();
        syncAskModeForCurrentSession();
      });

      actions.appendChild(renameBtn);
      actions.appendChild(delBtn);

      item.appendChild(body);
      item.appendChild(actions);
      item.addEventListener("click", () => {
        if (sess.id === runtime.activeSessionId) {
          closeMobileSidebar();
          return;
        }
        switchToSession(sess.id);
      });

      dom.sessionList.appendChild(item);
    });
  }

  function switchToSession(sessionId) {
    if (runtime.isGenerating) Bobby.chat.stopGenerating();
    Storage.setActiveSessionId(sessionId);
    runtime.activeSessionId = sessionId;
    renderSessionList();
    Bobby.chat.renderChatHistory();
    syncAskModeForCurrentSession();
    closeMobileSidebar();
    dom.chatInput.focus();
  }

  function startNewSession({ focusInput = true } = {}) {
    if (runtime.isGenerating) Bobby.chat.stopGenerating();
    // 如果当前窗口本来就是空的，直接复用它
    const cur = Storage.getSession(runtime.activeSessionId);
    if (cur && (!cur.messages || cur.messages.length === 0)) {
      runtime.askMode = null;
      runtime.lastChosenAskMode = null;
      updateAskModeUI();
      closeMobileSidebar();
      if (focusInput) dom.chatInput.focus();
      return cur;
    }
    const created = Storage.createDraftSession();
    runtime.activeSessionId = created.id;
    renderSessionList();
    Bobby.chat.renderChatHistory();
    runtime.askMode = null;
    runtime.lastChosenAskMode = null;
    updateAskModeUI();
    closeMobileSidebar();
    if (focusInput) dom.chatInput.focus();
    return created;
  }

  function findReturnableSession() {
    if (runtime.previousSessionId && runtime.previousSessionId !== runtime.activeSessionId) {
      const prev = Storage.getSession(runtime.previousSessionId);
      if (prev && prev.messages && prev.messages.length > 0) return prev;
    }
    const others = Storage.getSessions().filter(
      (s) => s.id !== runtime.activeSessionId && s.messages && s.messages.length > 0
    );
    return others[0] || null;
  }

  function syncAskModeForCurrentSession() {
    const history = Storage.getChatHistory();
    const hasHistory = history.length > 0;
    if (!hasHistory) {
      // 空窗口第一次进入：两端都不选中，等用户自己拨动开关
      runtime.askMode = null;
      runtime.lastChosenAskMode = null;
    } else {
      // 这个窗口已经进行过对话：默认拨向“继续追问”
      runtime.askMode = "followup";
      runtime.lastChosenAskMode = "followup";
    }
    updateAskModeUI();
  }

  function setAskMode(mode) {
    const history = Storage.getChatHistory();
    const hasHistory = history.length > 0;

    if (mode === "new") {
      Sound.toggle();
      runtime.lastChosenAskMode = "new";
      runtime.askMode = "new";
      // 点击“开启新问题”时，如果当前窗口已有对话，直接跳转到全新的空白对话窗口
      if (hasHistory) {
        if (runtime.isGenerating) Bobby.chat.stopGenerating();
        runtime.previousSessionId = runtime.activeSessionId;
        const created = Storage.createDraftSession();
        runtime.activeSessionId = created.id;
        renderSessionList();
        Bobby.chat.renderChatHistory();
        closeMobileSidebar();
      }
      updateAskModeUI();
      dom.chatInput.focus();
      return;
    }

    if (mode === "followup") {
      if (!hasHistory) {
        // 如果当前是刚点出来的空白窗口，点“继续追问”直接切回上一个有内容的会话，并清理多余空会话
        const returnSess = findReturnableSession();
        if (!returnSess) {
          shakeAskModeSwitch();
          return;
        }
        Sound.toggle();
        const emptyId = runtime.activeSessionId;
        Storage.setActiveSessionId(returnSess.id);
        runtime.activeSessionId = returnSess.id;
        if (emptyId && emptyId !== returnSess.id) {
          Storage.deleteSession(emptyId);
          Storage.setActiveSessionId(returnSess.id);
        }
        runtime.lastChosenAskMode = "followup";
        runtime.askMode = "followup";
        renderSessionList();
        Bobby.chat.renderChatHistory();
        updateAskModeUI();
        dom.chatInput.focus();
        return;
      }

      Sound.toggle();
      runtime.askMode = "followup";
      runtime.lastChosenAskMode = "followup";
      updateAskModeUI();
      dom.chatInput.focus();
    }
  }

  function shakeAskModeSwitch() {
    if (!dom.askModeSwitch) return;
    dom.askModeSwitch.classList.remove("ask-mode-switch--shake");
    void dom.askModeSwitch.offsetWidth;
    dom.askModeSwitch.classList.add("ask-mode-switch--shake");
  }

  function updateAskModeUI() {
    const history = Storage.getChatHistory();
    const hasHistory = history.length > 0;
    const canFollowup = hasHistory || Boolean(findReturnableSession());
    const mode = runtime.askMode;

    if (dom.askModeFollowupBtn) {
      dom.askModeFollowupBtn.disabled = !canFollowup;
      dom.askModeFollowupBtn.classList.toggle("active", mode === "followup");
      dom.askModeFollowupBtn.setAttribute("aria-pressed", String(mode === "followup"));
      dom.askModeFollowupBtn.title = hasHistory
        ? "在当前窗口继续追问（携带上下文）"
        : canFollowup
          ? "切回上一轮对话继续追问"
          : "还没有历史对话，请先开启新问题";
    }
    if (dom.askModeNewBtn) {
      dom.askModeNewBtn.classList.toggle("active", mode === "new");
      dom.askModeNewBtn.setAttribute("aria-pressed", String(mode === "new"));
      dom.askModeNewBtn.title = hasHistory
        ? "点击立即跳转到全新的空白问答窗口"
        : "当前已是全新问答窗口";
    }
    if (dom.askModeSwitch) {
      dom.askModeSwitch.classList.toggle("ask-mode-switch--unselected", mode === null);
    }
    if (dom.askModeHint) {
      if (mode === null) {
        dom.askModeHint.textContent = canFollowup
          ? "先点选「继续追问」或「开启新问题」，再点 ↑ 发送"
          : "先点选「开启新问题」，再点 ↑ 发送";
        dom.askModeHint.classList.add("ask-mode-hint--warn");
      } else if (mode === "followup") {
        dom.askModeHint.textContent = "继续追问 · 保留当前窗口上下文";
        dom.askModeHint.classList.remove("ask-mode-hint--warn");
      } else {
        dom.askModeHint.textContent = hasHistory
          ? "已选开启新问题 · 再次点击或发送将开启新窗口"
          : "新窗口已就绪 · 发送后将自动生成标题";
        dom.askModeHint.classList.remove("ask-mode-hint--warn");
      }
    }

    // 未选择提问模式且不在生成中时，禁用 ↑ 发送按钮
    if (dom.sendMsgBtn && !runtime.isGenerating) {
      dom.sendMsgBtn.disabled = mode === null;
      dom.sendMsgBtn.title = mode === null
        ? "请先选择「继续追问」或「开启新问题」"
        : "发送（Enter）";
    }
  }

  function bindEvents() {
    if (dom.toggleSidebarBtn) {
      dom.toggleSidebarBtn.addEventListener("click", toggleSidebar);
    }
    if (dom.chatSidebarBackdrop) {
      dom.chatSidebarBackdrop.addEventListener("click", closeMobileSidebar);
    }
    if (dom.newSessionBtn) {
      dom.newSessionBtn.addEventListener("click", () => {
        Sound.toggle();
        startNewSession();
      });
    }

    if (dom.askModeFollowupBtn) {
      dom.askModeFollowupBtn.addEventListener("click", () => setAskMode("followup"));
    }
    if (dom.askModeNewBtn) {
      dom.askModeNewBtn.addEventListener("click", () => setAskMode("new"));
    }
    dom.clearChatBtn.addEventListener("click", () => {
      if (runtime.isGenerating) Bobby.chat.stopGenerating();
      Storage.clearChatHistory();
      renderSessionList();
      Bobby.chat.renderChatHistory();
      syncAskModeForCurrentSession();
    });
  }

  return { bindEvents, renderSessionList, syncAskModeForCurrentSession, shakeAskModeSwitch, updateAskModeUI };
})();
