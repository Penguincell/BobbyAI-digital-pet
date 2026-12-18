Bobby.redpacket = (function () {
  const Storage = window.BobbyStorage;
  const Sound = window.BobbySound;
  const { dom } = Bobby;

  // =========================================================
  // 🧧 「小Bobby远端养殖场」抢红包拼手速
  // 点「开始蹲红包」→ 空白群聊 → 突然弹出 Bobby 的红包消息
  // 点红包 → 拆红包封面 → 点「開」揭晓 → 手慢了 / 大家的手气
  // =========================================================
  const BOBBY_REACTION_MIN_MS = 450;
  const BOBBY_REACTION_MAX_MS = 750;
  const rpState = {
    phase: "idle", // "idle" | "waiting" | "dropped" | "envelope" | "done"
    dropTimer: null,
    dropTimestamp: 0,
    dropClock: "",
    bobbyReactionMs: (BOBBY_REACTION_MIN_MS + BOBBY_REACTION_MAX_MS) / 2,
    playerMs: null,
    playerWon: null,
    resultTime: "",
    finalLine: "",
    messageDelivered: false,
    collectionRecorded: false,
    pendingCollectionQuote: "",
    activePacket: null
  };

  function els() {
    return {
      backdrop: dom.redpacketBackdrop,
      modal: document.getElementById("rp-modal"),
      closeBtn: document.getElementById("rp-close-btn"),
      chatView: document.getElementById("rp-chat-view"),
      chatArea: document.getElementById("rp-chat-area"),
      chatControls: document.getElementById("rp-chat-controls"),
      startBtn: document.getElementById("rp-start-btn"),
      envelopeView: document.getElementById("rp-envelope-view"),
      openBtn: document.getElementById("rp-open-btn"),
      emptyView: document.getElementById("rp-empty-view"),
      checkLuckBtn: document.getElementById("rp-check-luck-btn"),
      detailView: document.getElementById("rp-detail-view"),
      winnerAvatar: document.getElementById("rp-winner-avatar"),
      winnerName: document.getElementById("rp-winner-name"),
      winnerTime: document.getElementById("rp-winner-time"),
      winnerAmount: document.getElementById("rp-winner-amount"),
      statsFoot: document.getElementById("rp-stats-foot")
    };
  }

  function clearRpTimers() {
    clearTimeout(rpState.dropTimer);
    rpState.dropTimer = null;
  }

  function formatClock(date = new Date()) {
    const hh = String(date.getHours()).padStart(2, "0");
    const mm = String(date.getMinutes()).padStart(2, "0");
    return `${hh}:${mm}`;
  }

  function setView(view) {
    const e = els();
    if (e.modal) e.modal.dataset.view = view;
    const visible = view === "envelope" ? e.envelopeView
      : view === "empty" ? e.emptyView
      : view === "detail" ? e.detailView
      : e.chatView;
    [e.chatView, e.envelopeView, e.emptyView, e.detailView].forEach((node) => {
      if (node) node.classList.toggle("hidden", node !== visible);
    });
  }

  function renderRpStats(showRound = false) {
    const e = els();
    if (!e.statsFoot) return;
    const s = Storage.getRedPacketStats();
    const best = s.bestMs != null ? `${s.bestMs} ms` : "--";
    const average = s.timedRounds ? `${Math.round(s.totalMs / s.timedRounds)} ms` : "--";
    const lines = [];
    if (showRound && rpState.playerMs != null) {
      lines.push(`本局手速：你 ${rpState.playerMs} ms · Bobby ${rpState.bobbyReactionMs} ms`);
    }
    lines.push(`你赢 ${s.wins} 次 · Bobby 赢 ${s.losses} 次`);
    lines.push(`最快手速 ${best} · 平均手速 ${average}`);
    e.statsFoot.textContent = lines.join("\n");
  }

  function renderIntro() {
    const e = els();
    if (!e.chatArea) return;
    e.chatArea.innerHTML = `
      <div class="rp-intro">
        <div class="rp-intro-icon" aria-hidden="true">🧧</div>
        <p class="rp-intro-title">小Bobby远端养殖场</p>
        <p class="rp-intro-desc">Bobby 在群里发了个 200 元拼手气红包<br />手快有，手慢无！</p>
        <div class="rp-intro-rule">开始后进入空白群聊，红包随时可能突然出现</div>
      </div>
    `;
  }

  function openRedPacketModal() {
    Bobby.closeClassroomGame();
    const e = els();
    if (!dom.redpacketBackdrop || !e.modal) return;
    Sound.toggle();
    clearRpTimers();
    rpState.phase = "idle";
    rpState.dropTimestamp = 0;
    rpState.dropClock = "";
    rpState.playerMs = null;
    rpState.playerWon = null;
    rpState.resultTime = "";
    rpState.finalLine = "";
    rpState.messageDelivered = false;
    rpState.collectionRecorded = false;
    rpState.pendingCollectionQuote = "";
    rpState.activePacket = null;

    renderIntro();
    if (e.chatControls) e.chatControls.classList.remove("hidden");
    if (e.startBtn) {
      e.startBtn.disabled = false;
      e.startBtn.textContent = "开始蹲红包";
    }
    renderRpStats(false);
    if (e.statsFoot) e.statsFoot.classList.remove("hidden");
    setView("intro");
    dom.redpacketBackdrop.classList.remove("hidden");
  }

  // 在「小Bobby远端养殖场」群聊里，把 Bobby 的赛后台词接在红包消息下面
  function appendBobbyGroupMessage(text) {
    const e = els();
    if (!e.chatArea || !text) return null;
    const row = document.createElement("div");
    row.className = "rp-chat-row rp-chat-row--text";
    const avatar = document.createElement("img");
    avatar.className = "rp-chat-avatar";
    avatar.src = "assets/bobby-avatar.webp";
    avatar.alt = "Bobby";
    avatar.draggable = false;
    const msg = document.createElement("div");
    msg.className = "rp-chat-msg";
    const sender = document.createElement("div");
    sender.className = "rp-chat-sender";
    sender.textContent = "Bobby";
    const bubble = document.createElement("div");
    bubble.className = "rp-chat-text-bubble";
    bubble.textContent = text;
    msg.append(sender, bubble);
    row.append(avatar, msg);
    e.chatArea.append(row);
    return row;
  }

  // 在结算界面点 x：回到群聊窗口，并把 Bobby 的本局消息放在红包气泡正下方
  function returnToGroupChatWithResult() {
    const e = els();
    if (!rpState.finalLine) return;
    if (!rpState.messageDelivered) {
      appendBobbyGroupMessage(rpState.finalLine);
      rpState.messageDelivered = true;
    }
    const packet = rpState.activePacket || document.getElementById("rp-packet-bubble");
    if (packet) packet.classList.add("is-opened");
    rpState.activePacket = null;
    if (e.chatControls) e.chatControls.classList.remove("hidden");
    if (e.startBtn) {
      e.startBtn.disabled = false;
      e.startBtn.textContent = "开始蹲红包";
    }
    if (e.statsFoot) e.statsFoot.classList.remove("hidden");
    setView("chat");
    if (e.chatArea) e.chatArea.scrollTop = e.chatArea.scrollHeight;
  }

  function handleExitClick() {
    // 有结果且还未回到群聊：x 用于退出结果界面，回到群聊看 Bobby 的消息
    if (rpState.finalLine && !rpState.messageDelivered) {
      returnToGroupChatWithResult();
      return;
    }
    // 已经在群聊里 / 尚未出结果：x 关闭整个抢红包弹窗
    closeRedPacketModal();
  }

  function closeRedPacketModal() {
    clearRpTimers();
    const pendingQuote = rpState.pendingCollectionQuote;
    // 解锁 toast 等整个弹窗关闭后再显示，避免挡住结算界面下方的手速/输赢统计
    if (pendingQuote && !rpState.collectionRecorded) {
      rpState.collectionRecorded = true;
      rpState.pendingCollectionQuote = "";
      Bobby.collection.record("packet", pendingQuote);
    }
    rpState.messageDelivered = false;
    rpState.finalLine = "";
    rpState.phase = "idle";
    if (dom.redpacketBackdrop) dom.redpacketBackdrop.classList.add("hidden");
  }

  function startRedPacketRound() {
    const e = els();
    if (!e.chatArea) return;
    clearRpTimers();
    rpState.phase = "waiting";
    rpState.playerMs = null;
    rpState.playerWon = null;
    rpState.resultTime = "";
    rpState.finalLine = "";
    rpState.messageDelivered = false;
    rpState.dropTimestamp = 0;
    rpState.activePacket = null;
    // Bobby 反应速度随机在 450ms ~ 750ms 之间
    rpState.bobbyReactionMs = BOBBY_REACTION_MIN_MS + Math.floor(Math.random() * (BOBBY_REACTION_MAX_MS - BOBBY_REACTION_MIN_MS + 1));

    // 首轮进入空白聊天窗口；同一群聊再次抢时保留已有对话，只在下面追加新红包
    const hasConversation = Boolean(e.chatArea.querySelector(".rp-chat-row"));
    if (!hasConversation) e.chatArea.innerHTML = "";
    if (e.chatControls) e.chatControls.classList.add("hidden");
    if (e.statsFoot) e.statsFoot.classList.add("hidden");
    setView("waiting");
    if (e.chatArea) e.chatArea.scrollTop = e.chatArea.scrollHeight;
    Sound.toggle();

    const suspenseDelay = 1300 + Math.floor(Math.random() * 2400);
    rpState.dropTimer = setTimeout(() => {
      rpState.dropTimer = null;
      if (rpState.phase !== "waiting") return;
      dropRedPacket();
    }, suspenseDelay);
  }

  function dropRedPacket() {
    const e = els();
    rpState.phase = "dropped";
    rpState.dropTimestamp = performance.now();
    const now = new Date();
    rpState.dropClock = formatClock(now);
    Sound.clock();

    if (e.chatArea) {
      // 新红包追加在已有对话最下面；时间戳/红包 id 只保留最新一份，旧的仍保留在历史记录里
      e.chatArea.querySelectorAll("#rp-chat-time").forEach((node) => node.removeAttribute("id"));
      e.chatArea.querySelectorAll("#rp-packet-bubble").forEach((node) => node.removeAttribute("id"));
      const timeNode = document.createElement("div");
      timeNode.className = "rp-chat-time";
      timeNode.id = "rp-chat-time";
      timeNode.title = now.toLocaleString("zh-CN");
      timeNode.textContent = rpState.dropClock;
      const row = document.createElement("div");
      row.className = "rp-chat-row";
      row.innerHTML = `
        <img class="rp-chat-avatar" src="assets/bobby-avatar.webp" alt="Bobby" draggable="false" />
        <div class="rp-chat-msg">
          <div class="rp-chat-sender">Bobby</div>
          <button id="rp-packet-bubble" class="rp-packet-bubble" type="button" aria-label="Bobby 的红包：恭喜发财，大吉大利">
            <span class="rp-packet-icon" aria-hidden="true"><span class="rp-packet-coin">¥</span></span>
            <span class="rp-packet-text">
              <span class="rp-packet-title">恭喜发财，大吉大利</span>
              <span class="rp-packet-foot">微信红包</span>
            </span>
          </button>
        </div>
      `;
      const bubble = row.querySelector(".rp-packet-bubble");
      if (bubble) bubble.addEventListener("click", () => handlePacketClick(bubble));
      e.chatArea.append(timeNode, row);
      rpState.activePacket = bubble;
      e.chatArea.scrollTop = e.chatArea.scrollHeight;
    }
    setView("dropped");
  }

  function handlePacketClick(bubble) {
    if (rpState.phase !== "dropped" || bubble !== rpState.activePacket) return;
    rpState.phase = "envelope";
    Sound.poke();
    setView("envelope");
  }

  function openRedPacket() {
    if (rpState.phase !== "envelope") return;
    // 手速统一从红包出现在群聊时开始计时，到玩家点开红包封面里的「開」才结算
    rpState.playerMs = Math.max(1, Math.round(performance.now() - rpState.dropTimestamp));
    rpState.phase = "done";
    rpState.resultTime = formatClock(new Date());
    const playerWon = rpState.playerMs != null && rpState.playerMs < rpState.bobbyReactionMs;
    rpState.playerWon = playerWon;
    finishRedPacket({ playerWon });
  }

  function finishRedPacket({ playerWon }) {
    const e = els();
    clearRpTimers();
    const stats = Storage.getRedPacketStats();
    const bobbyMs = rpState.bobbyReactionMs;
    const playerMs = rpState.playerMs != null ? rpState.playerMs : 0;
    stats.totalMs += playerMs;
    stats.timedRounds += 1;

    if (playerWon) {
      stats.wins += 1;
      if (stats.bestMs == null || playerMs < stats.bestMs) stats.bestMs = playerMs;
      Storage.saveRedPacketStats(stats);
      Sound.feed();
      const line = `不儿！我 ${bobbyMs}ms 自己发自己抢，居然被你 ${playerMs}ms 抢走 ¥200 手气最佳？！你装外挂了吧！今晚加一套卷子！`;
      rpState.finalLine = line;
      if (!rpState.pendingCollectionQuote) rpState.pendingCollectionQuote = line;
      const { appliedDelta } = Storage.updateState({ mood: -1 });
      Bobby.state.renderStatusBars(appliedDelta);
      Bobby.interaction.showSpeechBubble(line, { isWarning: true });
      Bobby.interaction.triggerBobbyAnim("bobby-shake");
      showDetail("me");
    } else {
      stats.losses += 1;
      Storage.saveRedPacketStats(stats);
      Sound.combo();
      const line = `哈哈哈哈手慢无！我 ${bobbyMs}ms 自己发自己秒，手气最佳依然是我自个儿！菜就多练，抢红包也得讲反应速度~`;
      rpState.finalLine = line;
      const { appliedDelta } = Storage.updateState({ mood: 1 });
      Bobby.state.renderStatusBars(appliedDelta);
      Bobby.interaction.showSpeechBubble(line, { isHappy: true });
      Bobby.interaction.triggerBobbyAnim("bobby-bounce");
      setView("empty");
    }

    renderRpStats(true);
    if (e.statsFoot) e.statsFoot.classList.remove("hidden");
  }

  function showDetail(winner) {
    const e = els();
    if (!e.detailView) return;
    const isMe = winner === "me";
    if (e.winnerAvatar) {
      e.winnerAvatar.className = `rp-winner-avatar ${isMe ? "rp-winner-avatar--me" : "rp-winner-avatar--bobby"}`;
      e.winnerAvatar.innerHTML = isMe
        ? "我"
        : `<img src="assets/bobby-avatar.webp" alt="Bobby" draggable="false" />`;
    }
    if (e.winnerName) e.winnerName.textContent = isMe ? "我" : "Bobby";
    if (e.winnerTime) e.winnerTime.textContent = rpState.resultTime || formatClock(new Date());
    if (e.winnerAmount) e.winnerAmount.textContent = "200.00元";
    setView("detail");
  }

  function bindEvents() {
    dom.redpacketBackdrop = document.getElementById("redpacket-modal-backdrop");

    const e = els();
    if (e.closeBtn) e.closeBtn.addEventListener("click", handleExitClick);
    ["rp-empty-back-btn", "rp-detail-back-btn"].forEach((id) => {
      const btn = document.getElementById(id);
      if (btn) btn.addEventListener("click", handleExitClick);
    });
    if (e.startBtn) e.startBtn.addEventListener("click", startRedPacketRound);
    if (e.openBtn) e.openBtn.addEventListener("click", openRedPacket);
    if (e.checkLuckBtn) e.checkLuckBtn.addEventListener("click", () => showDetail("bobby"));
    if (dom.redpacketBackdrop) {
      dom.redpacketBackdrop.addEventListener("click", (event) => {
        if (event.target === dom.redpacketBackdrop) handleExitClick();
      });
    }
  }

  return { bindEvents, openRedPacketModal };
})();
