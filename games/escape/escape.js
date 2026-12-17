Bobby.escape = (function () {
  const Sound = window.BobbySound;
  const Storage = window.BobbyStorage;
  const { dom, runtime } = Bobby;

  const STATS_KEY = "bobby_escape_stats_v1";
  const TOTAL_GAME_MS = 28000; // 28 秒对应 12:15 -> 12:40
  const GRACE_MS = 60;         // 回头宽容帧 60ms，专注时能稳稳刹停
  const SNEAK_SPEED = 12.5;    // 累计需偷溜 8 秒即可冲出后门
  const FRONT_SPRITE = "assets/figure/bobby-figure.webp";
  const BACK_SPRITE = "assets/figure/bobby-back.webp";
  // 预加载背影立绘，保证转身零闪烁
  const backPreload = new Image();
  backPreload.src = BACK_SPRITE;

  const WRITE_LINES = [
    "这步洛必达之前先看 0/0 型啊，我转过去把推导再写一遍……",
    "别走神！我把泰勒展开余项写黑板上，你们自己核对阶数……",
    "行列式降阶公式我再板书一遍，刚才谁没记的赶紧补上……"
  ];

  const WARN_LINES = [
    "……嗯？后排怎么窸窸窣窣的？",
    "……诶？谁拉书包拉链呢？",
    "……等等，谁的饭卡掉地上了？"
  ];

  const WATCH_LINES = [
    "都不准动！我瞅瞅谁坐不住了！",
    "十二点半都不到，急嘛呀！看黑板！",
    "后排那几个，手放桌面上让我看见！"
  ];

  const CAUGHT_TWICE_LINE = "两次都被我抓到了吧！翻完牌子也逃不掉——乖乖回座位听讲，再被我抓到直接站教室后头！";

  const state = {
    open: false,
    running: false,
    phase: "idle", // "idle" | "write" | "warn" | "watch" | "done"
    holding: false,
    progress: 0,
    strikes: 0,
    caughtInThisWatch: false,
    startedAt: 0,
    lastFrameAt: 0,
    watchStartedAt: 0,
    phaseTimer: null,
    rafId: null,
    punishment: null,       // null | "complex" | "fanpai"
    punishmentToken: null,
    suspendedAt: 0
  };

  function getStats() {
    try {
      const raw = JSON.parse(localStorage.getItem(STATS_KEY) || "{}");
      return {
        wins: Number(raw.wins) || 0,
        losses: Number(raw.losses) || 0,
        bestSec: typeof raw.bestSec === "number" ? raw.bestSec : null
      };
    } catch (_) {
      return { wins: 0, losses: 0, bestSec: null };
    }
  }

  function saveStats(next) {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(next));
    } catch (_) {}
  }

  function formatLunchClock(elapsedMs) {
    const ratio = Math.min(1, Math.max(0, elapsedMs / TOTAL_GAME_MS));
    const totalMins = 15 + Math.floor(ratio * 25);
    return `12:${String(totalMins).padStart(2, "0")}`;
  }

  function stageHintByProgress(p) {
    if (p < 25) return "🎒 偷偷把《伟伟道来》塞书包";
    if (p < 55) return "💳 摸出饭卡、悄悄拉上拉链";
    if (p < 85) return "🤫 弯腰猫步贴墙溜向后门";
    return "🚪 拧开后门把手——冲向食堂！";
  }

  function els() {
    return {
      hud: document.getElementById("escape-hud-bar"),
      closeBtn: document.getElementById("escape-close-btn"),
      clock: document.getElementById("escape-clock-val"),
      strikes: document.getElementById("escape-strikes-val"),
      bobbyBadge: document.getElementById("escape-bobby-badge"),
      stageLabel: document.getElementById("escape-stage-label"),
      pct: document.getElementById("escape-pct"),
      fill: document.getElementById("escape-fill"),
      runner: document.getElementById("escape-runner"),
      sneakBtn: document.getElementById("escape-sneak-btn"),
      startBtn: document.getElementById("escape-start-btn"),
      statsFoot: document.getElementById("escape-stats-foot")
    };
  }

  function setBobbyFacing(isBack) {
    const img = dom.bobbyCharacterBtn && dom.bobbyCharacterBtn.querySelector(".bobby-portrait");
    if (!img) return;
    const nextSrc = isBack ? BACK_SPRITE : FRONT_SPRITE;
    if (img.getAttribute("src") !== nextSrc) {
      img.setAttribute("src", nextSrc);
    }
  }

  function clearStagePose() {
    setBobbyFacing(false);
    if (dom.bobbyCharacterBtn) {
      dom.bobbyCharacterBtn.classList.remove("bobby-escape-write", "bobby-escape-warn", "bobby-escape-watch");
    }
    if (dom.classroomScene) {
      dom.classroomScene.classList.remove("is-escape-warn", "is-escape-watch");
    }
    if (dom.bobbyPropLayer) {
      dom.bobbyPropLayer.innerHTML = "";
    }
  }

  function setStageProp(emoji) {
    if (!dom.bobbyPropLayer) return;
    dom.bobbyPropLayer.innerHTML = "";
    if (!emoji) return;
    const prop = document.createElement("div");
    prop.className = "bobby-head-prop";
    prop.textContent = emoji;
    dom.bobbyPropLayer.appendChild(prop);
  }

  function renderStats() {
    const { statsFoot } = els();
    if (!statsFoot) return;
    const s = getStats();
    const best = s.bestSec != null ? `${formatLunchClock(s.bestSec * 1000)}（${s.bestSec.toFixed(1)}s）` : "--";
    statsFoot.textContent = `战绩：成功溜走 ${s.wins} 次 · 被抓罚站 ${s.losses} 次 · 最快逃离：${best}`;
  }

  function clearLoops() {
    clearTimeout(state.phaseTimer);
    state.phaseTimer = null;
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  function setHolding(active) {
    if (!state.running) return;
    state.holding = Boolean(active);
    const { sneakBtn, runner } = els();
    if (sneakBtn) {
      sneakBtn.classList.toggle("is-holding", state.holding);
      sneakBtn.textContent = state.holding ? "🤫 猫步开溜中…（快看 Bobby！）" : "🏃 按住偷偷开溜（或按住空格键）";
    }
    if (runner) {
      runner.textContent = state.holding ? "🏃" : "✍️";
    }
  }

  function setPhase(nextPhase) {
    state.phase = nextPhase;
    const { hud, bobbyBadge } = els();
    if (hud) hud.dataset.state = nextPhase;

    clearStagePose();

    if (nextPhase === "write") {
      state.caughtInThisWatch = false;
      setBobbyFacing(true);
      if (dom.bobbyCharacterBtn) dom.bobbyCharacterBtn.classList.add("bobby-escape-write");
      setStageProp("✏️");
      if (bobbyBadge) bobbyBadge.textContent = "🟢 背身写板书";
      Bobby.interaction.showSpeechBubble(WRITE_LINES[Math.floor(Math.random() * WRITE_LINES.length)]);
      // 越靠近后门，Bobby 越警惕；12% 概率触发「假转身回马枪」
      const pressure = state.progress > 60 ? 0.82 : 1;
      const fakeOut = Math.random() < 0.12;
      const dur = fakeOut
        ? 460 + Math.random() * 240
        : (800 + Math.random() * 1200) * pressure;
      // 8% 概率零预警直接闪电回头
      const instantTurn = Math.random() < 0.08;
      state.phaseTimer = setTimeout(() => setPhase(instantTurn ? "watch" : "warn"), dur);
    } else if (nextPhase === "warn") {
      setBobbyFacing(true);
      if (dom.bobbyCharacterBtn) dom.bobbyCharacterBtn.classList.add("bobby-escape-warn");
      if (dom.classroomScene) dom.classroomScene.classList.add("is-escape-warn");
      setStageProp("⚠️");
      Sound.clock();
      if (bobbyBadge) bobbyBadge.textContent = "🟡 停笔！快松手";
      Bobby.interaction.showSpeechBubble(WARN_LINES[Math.floor(Math.random() * WARN_LINES.length)]);
      // 预警前摇：190ms ~ 300ms（专注能刹住，分神必被抓）
      const dur = 190 + Math.random() * 110;
      state.phaseTimer = setTimeout(() => setPhase("watch"), dur);
    } else if (nextPhase === "watch") {
      state.watchStartedAt = performance.now();
      setBobbyFacing(false);
      if (dom.bobbyCharacterBtn) dom.bobbyCharacterBtn.classList.add("bobby-escape-watch");
      if (dom.classroomScene) dom.classroomScene.classList.add("is-escape-watch");
      setStageProp("👁️");
      Sound.combo();
      if (bobbyBadge) bobbyBadge.textContent = "🔴 猛然回头！别动";
      Bobby.interaction.showSpeechBubble(WATCH_LINES[Math.floor(Math.random() * WATCH_LINES.length)], { isWarning: true });
      const dur = 850 + Math.random() * 850;
      state.phaseTimer = setTimeout(() => setPhase("write"), dur);
    }
  }

  function finishGame({ won, reason }) {
    clearLoops();
    clearStagePose();
    state.running = false;
    state.phase = "done";
    state.holding = false;

    const elapsedSec = Math.max(0.1, (performance.now() - state.startedAt) / 1000);
    const stats = getStats();
    const { hud, bobbyBadge, sneakBtn, startBtn } = els();
    if (hud) hud.dataset.state = won ? "write" : "watch";

    if (sneakBtn) {
      sneakBtn.disabled = true;
      sneakBtn.classList.remove("is-holding");
      sneakBtn.textContent = won ? "🎉 逃亡成功！直奔泥岗食堂" : "💀 逃亡失败 · 乖乖听讲";
    }
    if (startBtn) startBtn.textContent = "🔄 再溜一次";

    if (won) {
      stats.wins += 1;
      if (stats.bestSec == null || elapsedSec < stats.bestSec) {
        stats.bestSec = Number(elapsedSec.toFixed(1));
      }
      saveStats(stats);
      Sound.feed();
      if (bobbyBadge) bobbyBadge.textContent = "🎉 成功溜出后门！";
      const finishTime = formatLunchClock(elapsedSec * 1000);
      const { appliedDelta } = Storage.updateState({ mood: 1, patience: -1 });
      Bobby.state.renderStatusBars(appliedDelta);
      Bobby.interaction.showSpeechBubble(`不儿，我一转身功夫你 ${finishTime}（${elapsedSec.toFixed(1)}s）就溜去抢糖醋排骨了？！下次点名第一个叫你！`, { isWarning: true });
      Bobby.interaction.triggerBobbyAnim("bobby-shake");
      Bobby.collection.record("escape_win", `拖堂大逃亡：${finishTime} 成功冲出教室`);
    } else {
      stats.losses += 1;
      saveStats(stats);
      Sound.combo();
      if (bobbyBadge) bobbyBadge.textContent = reason === "timeout" ? "⏰ 12:40 拖满全场" : "🚨 两次被抓 · 逃亡失败";
      const { appliedDelta } = Storage.updateState({ patience: -1 });
      Bobby.state.renderStatusBars(appliedDelta);
      Bobby.interaction.showSpeechBubble(
        reason === "timeout"
          ? "12:40 终于下课！慢着——食堂糖醋排骨早没了，今儿吃清炒包菜去吧！"
          : CAUGHT_TWICE_LINE,
        { isWarning: true }
      );
      Bobby.interaction.triggerBobbyAnim("bobby-bounce");
    }
    renderStats();
  }

  function loop(now) {
    if (!state.running) return;
    const dt = Math.min(64, now - state.lastFrameAt);
    state.lastFrameAt = now;

    const elapsedMs = now - state.startedAt;
    const { clock, fill, runner, pct, stageLabel, strikes } = els();

    if (clock) clock.textContent = formatLunchClock(elapsedMs);
    if (elapsedMs >= TOTAL_GAME_MS) {
      finishGame({ won: false, reason: "timeout" });
      return;
    }

    if (state.holding) {
      if (state.phase === "watch" && now - state.watchStartedAt > GRACE_MS) {
        if (!state.caughtInThisWatch) {
          state.caughtInThisWatch = true;
          state.strikes += 1;
          setHolding(false);
          Sound.combo();
          if (strikes) strikes.textContent = `${state.strikes}/2`;
          if (state.strikes >= 2) {
            // 第二次被抓：立刻记失败，再开启「翻牌子」作为最后一次惩罚
            finishGame({ won: false, reason: "caught" });
            openFanpaiPunishment();
            return;
          }
          state.progress = Math.max(0, state.progress - 20);
          if (fill) fill.style.width = `${state.progress.toFixed(1)}%`;
          if (runner) runner.style.left = `${state.progress.toFixed(1)}%`;
          if (pct) pct.textContent = `${Math.round(state.progress)}%`;
          // 第一次被抓：进入「复数枪毙」保命小游戏，通关/退出后回到逃亡现场
          openComplexPunishment();
          return;
        }
      } else {
        state.progress = Math.min(100, state.progress + (dt / 1000) * SNEAK_SPEED);
      }
    }

    const p = Math.round(state.progress);
    if (fill) fill.style.width = `${state.progress.toFixed(1)}%`;
    if (runner) runner.style.left = `${state.progress.toFixed(1)}%`;
    if (pct) pct.textContent = `${p}%`;
    if (stageLabel) stageLabel.textContent = stageHintByProgress(p);

    if (state.progress >= 100) {
      finishGame({ won: true });
      return;
    }

    state.rafId = requestAnimationFrame(loop);
  }

  function startGame() {
    clearLoops();
    clearTimeout(runtime.idleTimer);
    if (Bobby.singing && typeof Bobby.singing.isSingingNow === "function" && Bobby.singing.isSingingNow()) {
      Bobby.singing.stopYangtzeSong({ silent: true });
    }
    if (Bobby.blackboard && typeof Bobby.blackboard.stopBoardMedia === "function") {
      Bobby.blackboard.stopBoardMedia();
    }
    Bobby.pranks.clearBobbyTransform();

    state.running = true;
    state.holding = false;
    state.punishment = null;
    state.punishmentToken = null;
    state.suspendedAt = 0;
    state.progress = 0;
    state.strikes = 0;
    state.caughtInThisWatch = false;
    state.startedAt = performance.now();
    state.lastFrameAt = state.startedAt;

    const { clock, strikes, fill, runner, pct, stageLabel, sneakBtn, startBtn } = els();
    if (clock) clock.textContent = "12:15";
    if (strikes) strikes.textContent = "0/2";
    if (fill) fill.style.width = "0%";
    if (runner) {
      runner.style.left = "0%";
      runner.textContent = "✍️";
    }
    if (pct) pct.textContent = "0%";
    if (stageLabel) stageLabel.textContent = stageHintByProgress(0);
    if (sneakBtn) {
      sneakBtn.disabled = false;
      sneakBtn.classList.remove("is-holding");
      sneakBtn.textContent = "🏃 按住偷偷开溜（或按住空格键）";
    }
    if (startBtn) startBtn.textContent = "🔄 重来";

    Sound.toggle();
    setPhase("write");
    state.rafId = requestAnimationFrame(loop);
  }

  // 第一次被 Bobby 抓到：暂停逃亡，打开「复数枪毙」；退出小游戏后回到逃亡现场
  function openComplexPunishment() {
    if (!state.open || state.punishmentToken) return;
    clearLoops();
    state.running = false;
    state.holding = false;
    state.suspendedAt = performance.now();
    clearStagePose();
    const { hud } = els();
    if (hud) hud.classList.add("hidden");
    const token = Symbol("complex-punishment");
    state.punishment = "complex";
    state.punishmentToken = token;
    if (Bobby.complex && typeof Bobby.complex.openComplex === "function") {
      Bobby.complex.openComplex({
        fromEscape: true,
        onClose: () => handlePunishmentClosed("complex", token),
        message: "第一次被抓？先过「复数枪毙」这一关保命！60 秒内错一道题就枪毙——活着出来再接着逃！"
      });
    }
  }

  // 第二次被 Bobby 抓到：逃亡已判定失败，打开「翻牌子」；退出后显示失败结果
  function openFanpaiPunishment() {
    if (!state.open || state.punishmentToken) return;
    clearLoops();
    state.running = false;
    state.holding = false;
    state.suspendedAt = performance.now();
    clearStagePose();
    const { hud } = els();
    if (hud) hud.classList.add("hidden");
    const token = Symbol("fanpai-punishment");
    state.punishment = "fanpai";
    state.punishmentToken = token;
    if (Bobby.fanpai && typeof Bobby.fanpai.openFanpai === "function") {
      Bobby.fanpai.openFanpai({
        fromEscape: true,
        onClose: () => handlePunishmentClosed("fanpai", token),
        message: "第二次被我抓到了！两次被抓＝逃亡失败——不过先把这套牌子翻完，选解法躲过筛选再说！"
      });
    }
  }

  function handlePunishmentClosed(kind, token) {
    if (state.punishmentToken !== token) return;
    state.punishmentToken = null;
    state.punishment = null;

    if (!state.open) return;

    if (kind === "complex") {
      resumeEscapeAfterPunishment();
      return;
    }

    // 第二次被抓的逃亡失败面板在「翻牌子」结束后重新显示
    state.suspendedAt = 0;
    const { hud, bobbyBadge } = els();
    if (hud) hud.classList.remove("hidden");
    if (bobbyBadge) bobbyBadge.textContent = "🚨 两次被抓 · 逃亡失败";
    Bobby.interaction.showSpeechBubble(CAUGHT_TWICE_LINE, { isWarning: true });
    Bobby.interaction.triggerBobbyAnim("bobby-shake");
    renderStats();
  }

  function resumeEscapeAfterPunishment() {
    if (!state.open) return;
    const now = performance.now();
    if (state.suspendedAt) {
      // 受罚期间不计入逃拖堂总时长，进度保持不变继续
      state.startedAt += now - state.suspendedAt;
      state.suspendedAt = 0;
    }
    state.running = true;
    state.holding = false;
    state.caughtInThisWatch = false;
    state.lastFrameAt = now;
    const { hud, bobbyBadge, sneakBtn, startBtn, strikes } = els();
    if (hud) hud.classList.remove("hidden");
    if (strikes) strikes.textContent = `${state.strikes}/2`;
    if (bobbyBadge) bobbyBadge.textContent = "🟢 背身写板书";
    if (sneakBtn) {
      sneakBtn.disabled = false;
      sneakBtn.classList.remove("is-holding");
      sneakBtn.textContent = "🏃 按住偷偷开溜（或按住空格键）";
    }
    if (startBtn) startBtn.textContent = "🔄 重来";
    Sound.toggle();
    setPhase("write");
    state.rafId = requestAnimationFrame(loop);
  }

  function openEscapeModal({ autoStart = true } = {}) {
    const { hud, bobbyBadge, sneakBtn, startBtn, clock, strikes, fill, runner, pct, stageLabel } = els();
    if (!hud) return;
    if (state.open) {
      closeEscapeModal();
      return;
    }
    Bobby.closeClassroomGame();
    clearLoops();
    clearStagePose();
    state.open = true;
    state.running = false;
    state.phase = "idle";
    state.holding = false;
    Sound.toggle();
    renderStats();
    if (dom.homeView) dom.homeView.classList.add("is-escape-mode");
    hud.dataset.state = "write";
    if (bobbyBadge) bobbyBadge.textContent = "🟢 准备拖堂";
    if (clock) clock.textContent = "12:15";
    if (strikes) strikes.textContent = "0/2";
    if (fill) fill.style.width = "0%";
    if (runner) {
      runner.style.left = "0%";
      runner.textContent = "✍️";
    }
    if (pct) pct.textContent = "0%";
    if (stageLabel) stageLabel.textContent = "盯紧讲台上的 Bobby！背身按住开溜，停笔瞬间立刻松手！";
    if (sneakBtn) {
      sneakBtn.disabled = true;
      sneakBtn.classList.remove("is-holding");
      sneakBtn.textContent = "🏃 按住偷偷开溜（或按住空格键）";
    }
    if (startBtn) startBtn.textContent = "▶ 开始逃亡";
    hud.classList.remove("hidden");
    if (autoStart) {
      startGame();
    } else {
      Bobby.interaction.showSpeechBubble("12:15 下课铃响了？急嘛呀！咱再讲两分钟——（盯紧我背身，停笔预警只有一瞬间！）");
    }
  }

  function closeEscapeModal() {
    const activePunishment = state.punishment;
    // 先让回调失效，这样关闭受罚小游戏时不会误恢复/误结束逃亡
    state.punishment = null;
    state.punishmentToken = null;
    state.suspendedAt = 0;
    clearLoops();
    clearStagePose();
    state.open = false;
    state.running = false;
    state.holding = false;
    state.phase = "idle";
    if (dom.homeView) dom.homeView.classList.remove("is-escape-mode");
    const { hud } = els();
    if (hud) hud.classList.add("hidden");
    runtime.hasShownIdleSinceLastFeed = false;
    Bobby.state.scheduleIdleStateLine();
    if (activePunishment === "complex" && Bobby.complex && typeof Bobby.complex.closeComplex === "function") {
      Bobby.complex.closeComplex();
    }
    if (activePunishment === "fanpai" && Bobby.fanpai && typeof Bobby.fanpai.closeFanpai === "function") {
      Bobby.fanpai.closeFanpai();
    }
  }

  function bindEvents() {
    const doorBtn = document.getElementById("classroom-exit-door");
    const { closeBtn, sneakBtn, startBtn } = els();

    if (doorBtn) {
      doorBtn.addEventListener("click", () => {
        if (state.open) {
          // 正在逃亡或受罚时不重复触发；失败/通关结算后点门可直接再开一局
          if (state.running || state.punishment) return;
          startGame();
          return;
        }
        openEscapeModal();
      });
    }
    if (closeBtn) closeBtn.addEventListener("click", closeEscapeModal);
    if (startBtn) startBtn.addEventListener("click", startGame);

    if (sneakBtn) {
      const startHold = (e) => {
        e.preventDefault();
        if (!state.running) return;
        setHolding(true);
      };
      const endHold = () => {
        if (!state.running) return;
        setHolding(false);
      };
      sneakBtn.addEventListener("pointerdown", startHold);
      window.addEventListener("pointerup", endHold);
      window.addEventListener("pointercancel", endHold);
      sneakBtn.addEventListener("mouseleave", () => {
        if (state.holding) endHold();
      });
    }

    window.addEventListener("keydown", (e) => {
      if (!state.open || state.punishment) return;
      if (e.key === "Escape") {
        closeEscapeModal();
        return;
      }
      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        if (state.running) setHolding(true);
        else startGame();
      }
    });
    window.addEventListener("keyup", (e) => {
      if (!state.open || state.punishment) return;
      if (e.code === "Space") {
        e.preventDefault();
        setHolding(false);
      }
    });
  }

  return { openEscapeModal, closeEscapeModal, bindEvents };
})();
