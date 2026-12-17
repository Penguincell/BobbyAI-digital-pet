Bobby.complex = (function () {
  const Sound = window.BobbySound;
  const Storage = window.BobbyStorage;
  const { dom, runtime } = Bobby;

  const STATS_KEY = "bobby_complex_stats_v1";
  const SURVIVE_MS = 60000;
  const FRONT_SPRITE = "assets/figure/bobby-figure.webp";
  const GUN_SPRITE = "assets/figure/bobby-gun.webp";
  const gunPreload = new Image();
  gunPreload.src = GUN_SPRITE;

  const PRAISE_LINES = [
    "好棒呀~太厉害了~我就是要鼓励式教学~下一题！",
    "介不就对了嘛！命暂且保住了，接着来！",
    "不错不错，看来提高犯罪成本真管用，连复数题都算利索了！",
    "稳！《考前必读》没白给你印，继续保持！"
  ];

  const QUESTIONS = [
    { image: "assets/complex/c1.webp",  ans: "i",      opts: ["i", "−i", "1", "−1"],            explain: "2025 ÷ 4 余 1，所以 i²⁰²⁵ = i！" },
    { image: "assets/complex/c2.webp",  ans: "−1",     opts: ["−1", "1", "i", "−i"],            explain: "2026 ÷ 4 余 2，所以 i²⁰²⁶ = i² = −1！" },
    { image: "assets/complex/c3.webp",  ans: "−4",     opts: ["−4", "−4i", "4", "3"],           explain: "虚部是实数 −4，不带 i！说了八百遍了！" },
    { image: "assets/complex/c4.webp",  ans: "2 − 5i", opts: ["2 − 5i", "−2 + 5i", "−2 − 5i", "5 + 2i"], explain: "共轭复数实部不变、虚部变号，得 2 − 5i！" },
    { image: "assets/complex/c5.webp",  ans: "5",      opts: ["5", "25", "7", "−1"],            explain: "|3 − 4i| = √(3² + (−4)²) = 5！" },
    { image: "assets/complex/c6.webp",  ans: "i",      opts: ["i", "−i", "1", "−1"],            explain: "(1+i)/(1−i) = (1+i)²/2 = 2i/2 = i！" },
    { image: "assets/complex/c7.webp",  ans: "−i",     opts: ["−i", "i", "1", "−1"],            explain: "(1−i)/(1+i) = (1−i)²/2 = −2i/2 = −i！" },
    { image: "assets/complex/c8.webp",  ans: "2i",     opts: ["2i", "2", "0", "−2i"],           explain: "(1+i)² = 1 + 2i + i² = 2i！" },
    { image: "assets/complex/c9.webp",  ans: "−2i",    opts: ["−2i", "2i", "2", "0"],           explain: "(1−i)² = 1 − 2i + i² = −2i！" },
    { image: "assets/complex/c10.webp", ans: "第一象限", opts: ["第一象限", "第二象限", "第三象限", "第四象限"], explain: "i(2−i) = 1 + 2i，对应 (1, 2) 在第一象限！" },
    { image: "assets/complex/c11.webp", ans: "√2",     opts: ["√2", "2", "1", "√3"],            explain: "|1 + i| = √(1² + 1²) = √2！" },
    { image: "assets/complex/c12.webp", ans: "13",     opts: ["13", "5", "−5", "13i"],          explain: "z·z̄ = |z|² = 2² + 3² = 13！" },
    { image: "assets/complex/c13.webp", ans: "1 − i",  opts: ["1 − i", "1 + i", "2 − 2i", "1 − 2i"], explain: "2/(1+i) = 2(1−i)/2 = 1 − i！" },
    { image: "assets/complex/c14.webp", ans: "−1",     opts: ["−1", "1", "3", "−3"],            explain: "a = 1, b = −2，所以 a + b = −1！" },
    { image: "assets/complex/c15.webp", ans: "1/2",    opts: ["1/2", "1/2 i", "−1/2", "1"],     explain: "i/(1+i) = (1+i)/2，虚部是实数 1/2！" },
    { image: "assets/complex/c16.webp", ans: "2",      opts: ["2", "4", "√2", "√3"],            explain: "|−1 + √3 i| = √(1 + 3) = 2！" },
    { image: "assets/complex/c17.webp", ans: "−1 + i", opts: ["−1 + i", "1 + i", "−1 − i", "1 − i"], explain: "z = 2i/(1−i) = 2i(1+i)/2 = −1 + i！" },
    { image: "assets/complex/c18.webp", ans: "0",      opts: ["0", "1", "−1", "2i"],            explain: "连续四次幂之和 i − 1 − i + 1 = 0！" },
    { image: "assets/complex/c19.webp", ans: "−1",     opts: ["−1", "1", "±1", "0"],            explain: "纯虚数要求实部为 0 且虚部不为 0，m = 1 舍去，只能 m = −1！" },
    { image: "assets/complex/c20.webp", ans: "{1, 2}", opts: ["{1, 2}", "{1}", "{2}", "∅"],     explain: "x² − 3x + 2 = 0 的解集就是 {1, 2}，交集为 {1, 2}！" }
  ];

  const state = {
    open: false,
    running: false,
    locked: false,
    streak: 0,
    startedAt: 0,
    currentQ: null,
    lastIdx: -1,
    rafId: null,
    nextTimer: null,
    fxTimer: null,
    source: "menu",       // "menu" | "escape"
    onClose: null
  };

  function getStats() {
    try {
      const raw = JSON.parse(localStorage.getItem(STATS_KEY) || "{}");
      return {
        bestStreak: Number(raw.bestStreak) || 0,
        survived: Number(raw.survived) || 0,
        executed: Number(raw.executed) || 0
      };
    } catch (_) {
      return { bestStreak: 0, survived: 0, executed: 0 };
    }
  }

  function saveStats(next) {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(next));
    } catch (_) {}
  }

  function shuffle(arr) {
    const copy = arr.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function playBangSfx() {
    if (!Storage.getSoundEnabled()) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const now = ctx.currentTime;
      // 喜剧冲击低频 "BANG!"
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(190, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.24);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.3);
      // 紧接一声警报双音
      [0.24, 0.42].forEach((delay, i) => {
        const a = ctx.createOscillator();
        const ag = ctx.createGain();
        a.type = "square";
        a.frequency.setValueAtTime(i === 0 ? 860 : 620, now + delay);
        ag.gain.setValueAtTime(0.055, now + delay);
        ag.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.14);
        a.connect(ag);
        ag.connect(ctx.destination);
        a.start(now + delay);
        a.stop(now + delay + 0.16);
      });
    } catch (_) {}
  }

  function els() {
    return {
      board: document.getElementById("complex-board"),
      tag: document.getElementById("complex-board-tag"),
      timer: document.getElementById("complex-board-timer"),
      img: document.getElementById("complex-board-img"),
      summary: document.getElementById("complex-board-summary"),
      barFill: document.getElementById("complex-board-bar-fill"),
      stamp: document.getElementById("complex-stamp"),
      execFx: document.getElementById("complex-exec-fx"),
      hud: document.getElementById("complex-hud-bar"),
      streak: document.getElementById("complex-streak"),
      opts: document.getElementById("complex-options"),
      foot: document.getElementById("complex-foot"),
      restartBtn: document.getElementById("complex-restart-btn"),
      closeBtn: document.getElementById("complex-close-btn")
    };
  }

  function setBobbyGun(active) {
    const img = dom.bobbyCharacterBtn && dom.bobbyCharacterBtn.querySelector(".bobby-portrait");
    if (img) {
      const nextSrc = active ? GUN_SPRITE : FRONT_SPRITE;
      if (img.getAttribute("src") !== nextSrc) img.setAttribute("src", nextSrc);
    }
    if (dom.bobbyCharacterBtn) {
      dom.bobbyCharacterBtn.classList.toggle("bobby-complex-execute", Boolean(active));
    }
  }

  function clearExecFx() {
    clearTimeout(state.fxTimer);
    state.fxTimer = null;
    setBobbyGun(false);
    const { execFx } = els();
    if (execFx) execFx.classList.remove("is-active");
    if (dom.homeView) dom.homeView.classList.remove("is-complex-shake");
  }

  function clearLoops() {
    clearTimeout(state.nextTimer);
    state.nextTimer = null;
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
  }

  function renderFoot() {
    const { foot } = els();
    if (!foot) return;
    const s = getStats();
    foot.textContent = `键盘 1-4 秒答 · 最高连对：${s.bestStreak} 题 · 60 秒生还 ${s.survived} 次 · 被枪毙 ${s.executed} 次`;
  }

  function showStamp(text, variant) {
    const { stamp } = els();
    if (!stamp) return;
    stamp.className = `complex-stamp complex-stamp--${variant} is-show`;
    stamp.textContent = text;
  }

  function hideStamp() {
    const { stamp } = els();
    if (!stamp) return;
    stamp.className = "complex-stamp";
    stamp.textContent = "";
  }

  function pickNextQuestion() {
    let idx = Math.floor(Math.random() * QUESTIONS.length);
    if (idx === state.lastIdx) idx = (idx + 1) % QUESTIONS.length;
    state.lastIdx = idx;
    state.currentQ = QUESTIONS[idx];
    state.locked = false;
    hideStamp();

    const { tag, img, summary, opts, streak } = els();
    if (tag) tag.textContent = `⚡ 复数保命 · 第 ${state.streak + 1} 题`;
    if (streak) streak.innerHTML = `已连对 <strong>${state.streak}</strong> 题`;
    if (summary) summary.classList.add("hidden");
    if (img) {
      img.src = state.currentQ.image;
      img.classList.remove("hidden");
    }

    const choices = shuffle(state.currentQ.opts);
    if (opts) {
      opts.innerHTML = "";
      choices.forEach((val, i) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "complex-opt-btn";
        btn.innerHTML = `<span class="complex-opt-key">[${i + 1}]</span><span class="complex-opt-val">${val}</span>`;
        btn.addEventListener("click", () => handleAnswer(val, btn));
        opts.appendChild(btn);
      });
    }
  }

  function triggerExecution(wrongVal) {
    clearLoops();
    state.running = false;
    state.locked = true;

    const stats = getStats();
    stats.executed += 1;
    if (state.streak > stats.bestStreak) stats.bestStreak = state.streak;
    saveStats(stats);
    renderFoot();

    // 触发 Bobby 举枪处刑 + 全屏红闪震动 + 漫画 BANG 特效！
    setBobbyGun(true);
    playBangSfx();
    const { execFx, opts } = els();
    if (execFx) {
      execFx.classList.remove("is-active");
      void execFx.offsetWidth;
      execFx.classList.add("is-active");
    }
    if (dom.homeView) {
      dom.homeView.classList.remove("is-complex-shake");
      void dom.homeView.offsetWidth;
      dom.homeView.classList.add("is-complex-shake");
    }

    showStamp("💀 处刑：复数错选", "dead");
    const q = state.currentQ;
    const { appliedDelta } = Storage.updateState({ patience: -2 });
    Bobby.state.renderStatusBars(appliedDelta);

    Bobby.interaction.showSpeechBubble(
      `🚨 选了「${wrongVal}」？！错复数题我剁了你！${q.explain} 第一题错了的站起来，相互举报啊！`,
      { isWarning: true }
    );
    Bobby.interaction.spawnBobbyFx("💥 BANG!", { xPct: 26, yPct: 36, variant: "warn" });

    if (opts) {
      const backKey = state.source === "escape" ? "继续逃亡" : "回教室";
      const backLabel = state.source === "escape" ? "🏃 溜回后门接着逃" : "✕ 溜回座位";
      opts.innerHTML = `
        <button type="button" class="complex-opt-btn is-correct" style="grid-column: span 2;" id="complex-retry-btn">
          <span class="complex-opt-key">不服再来</span>
          <span class="complex-opt-val">🔄 重新保命（60s）</span>
        </button>
        <button type="button" class="complex-opt-btn" style="grid-column: span 2;" id="complex-exit-btn">
          <span class="complex-opt-key">${backKey}</span>
          <span class="complex-opt-val">${backLabel}</span>
        </button>
      `;
      const retry = document.getElementById("complex-retry-btn");
      const exit = document.getElementById("complex-exit-btn");
      if (retry) retry.addEventListener("click", startGame);
      if (exit) exit.addEventListener("click", closeComplex);
    }

    // 2.6 秒后收起全屏红光遮罩，保留 Bobby 举枪威慑直到重开或退出
    state.fxTimer = setTimeout(() => {
      if (execFx) execFx.classList.remove("is-active");
      if (dom.homeView) dom.homeView.classList.remove("is-complex-shake");
    }, 2400);
  }

  function finishSurvived() {
    clearLoops();
    state.running = false;
    state.locked = true;

    const stats = getStats();
    stats.survived += 1;
    if (state.streak > stats.bestStreak) stats.bestStreak = state.streak;
    saveStats(stats);
    renderFoot();

    const { tag, timer, img, summary, barFill, opts } = els();
    if (tag) tag.textContent = "🎉 60 秒复数极限生还！";
    if (timer) timer.textContent = "0.0s";
    if (barFill) barFill.style.width = "0%";
    if (img) img.classList.add("hidden");
    if (summary) {
      summary.classList.remove("hidden");
      summary.innerHTML = `🏆 60 秒零失误连对 <strong>${state.streak}</strong> 题！<br/>《考前必读》复数章彻底通关`;
    }
    showStamp("🏆 复数生还", "ok");
    Sound.feed();

    const { appliedDelta } = Storage.updateState({ mood: 2, inspiration: 1 });
    Bobby.state.renderStatusBars(appliedDelta);
    Bobby.interaction.showSpeechBubble(
      `好棒呀~太厉害了~60 秒连对 ${state.streak} 道复数题一道没错！行，今天你的小命保住了！`,
      { isHappy: true }
    );
    Bobby.collection.record("complex_survive", `复数极限生存 60s 连对 ${state.streak} 题零失误`);

    if (opts) {
      const backKey = state.source === "escape" ? "继续逃亡" : "回教室";
      const backLabel = state.source === "escape" ? "🏃 溜回后门接着逃" : "✕ 恢复数学板书";
      opts.innerHTML = `
        <button type="button" class="complex-opt-btn is-correct" style="grid-column: span 2;" id="complex-retry-btn">
          <span class="complex-opt-key">刷新纪录</span>
          <span class="complex-opt-val">⚡ 再刷 60 秒</span>
        </button>
        <button type="button" class="complex-opt-btn" style="grid-column: span 2;" id="complex-exit-btn">
          <span class="complex-opt-key">${backKey}</span>
          <span class="complex-opt-val">${backLabel}</span>
        </button>
      `;
      const retry = document.getElementById("complex-retry-btn");
      const exit = document.getElementById("complex-exit-btn");
      if (retry) retry.addEventListener("click", startGame);
      if (exit) exit.addEventListener("click", closeComplex);
    }
  }

  function handleAnswer(val, clickedBtn) {
    if (!state.running || state.locked || !state.currentQ) return;
    state.locked = true;
    const { opts, streak } = els();
    if (opts) {
      opts.querySelectorAll(".complex-opt-btn").forEach((b) => { b.disabled = true; });
    }

    if (val === state.currentQ.ans) {
      state.streak += 1;
      clickedBtn.classList.add("is-correct");
      if (streak) streak.innerHTML = `已连对 <strong>${state.streak}</strong> 题`;
      Sound.poke();
      showStamp("✓ 保命成功", "ok");
      if (state.streak % 3 === 1) {
        Bobby.interaction.showSpeechBubble(PRAISE_LINES[state.streak % PRAISE_LINES.length], { isHappy: true });
      }
      Bobby.interaction.triggerBobbyAnim("bobby-nod");
      state.nextTimer = setTimeout(() => {
        if (state.running) pickNextQuestion();
      }, 360);
    } else {
      clickedBtn.classList.add("is-wrong");
      triggerExecution(val);
    }
  }

  function startGame() {
    clearLoops();
    clearExecFx();
    state.running = true;
    state.locked = false;
    state.streak = 0;
    state.startedAt = performance.now();
    Sound.toggle();
    renderFoot();
    pickNextQuestion();

    const { timer, barFill } = els();
    const tick = (now) => {
      if (!state.running) return;
      const remain = Math.max(0, SURVIVE_MS - (now - state.startedAt));
      if (timer) {
        timer.textContent = `${(remain / 1000).toFixed(1)}s`;
        timer.classList.toggle("is-urgent", remain < 10000);
      }
      if (barFill) {
        barFill.style.width = `${(remain / SURVIVE_MS * 100).toFixed(1)}%`;
      }
      if (remain <= 0) {
        finishSurvived();
        return;
      }
      state.rafId = requestAnimationFrame(tick);
    };
    state.rafId = requestAnimationFrame(tick);
  }

  function openComplex(options = {}) {
    const opts = options || {};
    const { board, hud } = els();
    if (!board || !hud) return;
    if (state.open) {
      closeComplex();
      return;
    }
    if (!opts.fromEscape) Bobby.closeClassroomGame();
    if (Bobby.singing && typeof Bobby.singing.isSingingNow === "function" && Bobby.singing.isSingingNow()) {
      Bobby.singing.stopYangtzeSong({ silent: true });
    }
    if (Bobby.blackboard && typeof Bobby.blackboard.stopBoardMedia === "function") {
      Bobby.blackboard.stopBoardMedia();
    }
    if (dom.birthdayBoardOverlay) dom.birthdayBoardOverlay.classList.remove("is-active");
    if (dom.classroomScene) {
      dom.classroomScene.classList.remove("is-birthday-board");
      dom.classroomScene.classList.add("is-complex-mode");
    }
    if (dom.homeView) dom.homeView.classList.add("is-complex-mode");

    state.open = true;
    state.source = opts.fromEscape ? "escape" : "menu";
    state.onClose = typeof opts.onClose === "function" ? opts.onClose : null;
    board.classList.add("is-active");
    hud.classList.remove("hidden");
    Bobby.interaction.showSpeechBubble(
      typeof opts.message === "string" ? opts.message : "来，60 秒复数送分题极限生存！要是复数题错了就枪毙——开始！"
    );
    startGame();
  }

  function closeComplex() {
    const onClose = state.onClose;
    state.onClose = null;
    state.source = "menu";
    clearLoops();
    clearExecFx();
    const { board, hud } = els();
    state.open = false;
    state.running = false;
    state.locked = false;
    if (dom.homeView) dom.homeView.classList.remove("is-complex-mode");
    if (dom.classroomScene) dom.classroomScene.classList.remove("is-complex-mode");
    if (board) board.classList.remove("is-active");
    if (hud) hud.classList.add("hidden");
    runtime.hasShownIdleSinceLastFeed = false;
    Bobby.state.scheduleIdleStateLine();
    if (typeof onClose === "function") onClose();
  }

  function bindEvents() {
    const { restartBtn, closeBtn, opts } = els();
    if (restartBtn) restartBtn.addEventListener("click", startGame);
    if (closeBtn) closeBtn.addEventListener("click", closeComplex);

    window.addEventListener("keydown", (e) => {
      if (!state.open) return;
      if (e.key === "Escape") {
        closeComplex();
        return;
      }
      if (state.running && !state.locked && ["1", "2", "3", "4"].includes(e.key) && opts) {
        const btn = opts.querySelectorAll(".complex-opt-btn")[Number(e.key) - 1];
        if (btn && !btn.disabled) btn.click();
      }
    });
  }

  return { openComplex, closeComplex, bindEvents };
})();
