Bobby.escape = (function () {
  const Sound = window.BobbySound;
  const Storage = window.BobbyStorage;
  const { dom, runtime } = Bobby;

  const STATS_KEY = "bobby_escape_stats_v1";
  const TOTAL_GAME_MS = 30000; // 30 秒对应 12:15 -> 12:40，留出合理容错
  const GRACE_MS = 85;         // 回头宽容帧 85ms，专注可稳稳刹停
  const SNEAK_SPEED = 14.0;    // 累计需偷溜 ~7.1 秒即可冲出后门
  const FRONT_SPRITE = "assets/figure/bobby-figure.png";
  const BACK_SPRITE = "assets/figure/bobby-back.png";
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
    rafId: null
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
      // 越靠近后门，Bobby 略微警惕；6% 概率触发小回马枪，且每次回头前必定给预警
      const pressure = state.progress > 65 ? 0.88 : 1;
      const fakeOut = Math.random() < 0.06;
      const dur = fakeOut
        ? 650 + Math.random() * 250
        : (950 + Math.random() * 1300) * pressure;
      state.phaseTimer = setTimeout(() => setPhase("warn"), dur);
    } else if (nextPhase === "warn") {
      setBobbyFacing(true);
      if (dom.bobbyCharacterBtn) dom.bobbyCharacterBtn.classList.add("bobby-escape-warn");
      if (dom.classroomScene) dom.classroomScene.classList.add("is-escape-warn");
      setStageProp("⚠️");
      Sound.clock();
      if (bobbyBadge) bobbyBadge.textContent = "🟡 停笔！快松手";
      Bobby.interaction.showSpeechBubble(WARN_LINES[Math.floor(Math.random() * WARN_LINES.length)]);
      // 预警前摇：280ms ~ 400ms（盯紧停笔能稳稳刹停，贪心必被抓）
      const dur = 280 + Math.random() * 120;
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
      if (bobbyBadge) bobbyBadge.textContent = reason === "timeout" ? "⏰ 12:40 拖满全场" : "🚨 当场抓包！";
      const { appliedDelta } = Storage.updateState({ patience: -1 });
      Bobby.state.renderStatusBars(appliedDelta);
      Bobby.interaction.showSpeechBubble(
        reason === "timeout"
          ? "12:40 终于下课！慢着——食堂糖醋排骨早没了，今儿吃清炒包菜去吧！"
          : "好嘛！书包都背上了还想猫腰溜后门？站教室后头听课去，今天这题讲不完谁也别吃饭！",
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
            finishGame({ won: false, reason: "caught" });
            return;
          }
          state.progress = Math.max(0, state.progress - 15);
          Bobby.interaction.showSpeechBubble("⚠️ 后排那个！饭卡先放下！退回座位坐好，再抓到直接站后头！（进度 -15%）", { isWarning: true });
          Bobby.interaction.triggerBobbyAnim("bobby-shake");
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

  function openEscapeModal() {
    const { hud, bobbyBadge, sneakBtn, startBtn, clock, strikes, fill, runner, pct, stageLabel } = els();
    if (!hud) return;
    if (state.open) {
      closeEscapeModal();
      return;
    }
    if (Bobby.fanpai && typeof Bobby.fanpai.closeFanpai === "function") {
      Bobby.fanpai.closeFanpai();
    }
    if (Bobby.complex && typeof Bobby.complex.closeComplex === "function") {
      Bobby.complex.closeComplex();
    }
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
    Bobby.interaction.showSpeechBubble("12:15 下课铃响了？急嘛呀！咱再讲两分钟——（盯紧我背身，停笔预警只有一瞬间！）");
  }

  function closeEscapeModal() {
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
  }

  function bindEvents() {
    const openBtn = document.getElementById("open-escape-btn");
    const { closeBtn, sneakBtn, startBtn } = els();

    if (openBtn) openBtn.addEventListener("click", openEscapeModal);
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
      if (!state.open) return;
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
      if (!state.open) return;
      if (e.code === "Space") {
        e.preventDefault();
        setHolding(false);
      }
    });
  }

  return { openEscapeModal, closeEscapeModal, bindEvents };
})();
