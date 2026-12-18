Bobby.chalktoss = (function () {
  const Sound = window.BobbySound;
  const Storage = window.BobbyStorage;
  const { dom, runtime } = Bobby;

  const STATS_KEY = "bobby_chalktoss_stats_v1";
  const ROUND_MS = 45000;
  const GRAVITY = 1280; // px / s^2
  const RULES_MS = 3500;
  const COUNTDOWN_STEP_MS = 800;
  const WARNING_MS = 10000;
  const DROP_CHALK_DELAY_MS = 1000;
  const PRERULES_MS = 2000;
  const PRERULES_TEXT = "既然不让我说脏话，那我扔粉笔扔醒睡觉和玩手机的废物总行了吧？";
  const RULES_TEXT = "规则简单：按住屏幕向后拉弹弓、松手扔粉笔，45 秒内砸中下面摸鱼的同学得分，连击越多分越高！最后 10 秒顶部计时会闪红——听明白咱就开抛！";

  const TARGET_TYPES = [
    { emoji: "😴", label: "打瞌睡", pts: 100, radius: 34, ttl: 6500, color: "#3b6e8c" },
    { emoji: "📱", label: "偷玩手机", pts: 150, radius: 30, ttl: 5500, color: "#b85d2b" },
    { emoji: "🥞", label: "偷吃煎饼", pts: 200, radius: 27, ttl: 4800, color: "#b83b2b" }
  ];

  const HIT_LINES = [
    "漂亮！二次函数顶点算得倍儿准，直接砸醒！",
    "介不就中了嘛！睡眠质量挺好啊，站起来清醒清醒！",
    "连击！你这抛物线比前排那帮画香蕉的准多了！",
    "手机交讲台上来！这发粉笔头指哪儿打哪儿！"
  ];

  const MISS_LINES = [
    "抛物线对称轴偏十万八千里了！重新拉力度！",
    "风速和重力都白学了？粉笔头飞窗外去了！",
    "差一点儿！再抬高 5 度仰角试试！"
  ];

  const state = {
    open: false,
    running: false,
    phase: "idle", // "idle" | "rules" | "countdown" | "playing" | "done"
    score: 0,
    combo: 0,
    hits: 0,
    startedAt: 0,
    lastFrameAt: 0,
    windX: 0,
    dragging: false,
    dragStart: null,
    dragCur: null,
    chalks: [],
    targets: [],
    particles: [],
    popups: [],
    spawnAcc: 0,
    rafId: null,
    fromNoSwear: false,
    pregameTimer: null,
    countdownTimer: null,
    countdownValue: 0,
    pendingDropTimer: null
  };

  function getStats() {
    try {
      const raw = JSON.parse(localStorage.getItem(STATS_KEY) || "{}");
      return { bestScore: Number(raw.bestScore) || 0, totalHits: Number(raw.totalHits) || 0 };
    } catch (_) {
      return { bestScore: 0, totalHits: 0 };
    }
  }

  function saveStats(next) {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(next));
    } catch (_) {}
  }

  function els() {
    return {
      board: document.getElementById("chalktoss-board"),
      boardWind: document.getElementById("chalktoss-board-wind"),
      boardEq: document.getElementById("chalktoss-board-eq"),
      boardParams: document.getElementById("chalktoss-board-params"),
      canvas: document.getElementById("chalktoss-canvas"),
      hud: document.getElementById("chalktoss-hud-bar"),
      timer: document.getElementById("chalktoss-timer"),
      countdown: document.getElementById("chalktoss-countdown"),
      score: document.getElementById("chalktoss-score"),
      combo: document.getElementById("chalktoss-combo"),
      wind: document.getElementById("chalktoss-wind"),
      best: document.getElementById("chalktoss-best"),
      restartBtn: document.getElementById("chalktoss-restart-btn"),
      closeBtn: document.getElementById("chalktoss-close-btn")
    };
  }

  function getOrigin() {
    const btn = dom.bobbyCharacterBtn;
    if (btn) {
      const r = btn.getBoundingClientRect();
      if (r.width > 10 && r.height > 10) {
        return { x: r.left + r.width * 0.22, y: r.top + r.height * 0.44 };
      }
    }
    return { x: window.innerWidth * 0.62, y: window.innerHeight * 0.48 };
  }

  function syncCanvasSize() {
    const { canvas } = els();
    if (!canvas) return null;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(window.innerWidth * dpr);
    const h = Math.round(window.innerHeight * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return ctx;
  }

  function syncBoardLayout() {
    const board = els().board;
    if (!board) return;
    if (!state.open || window.innerWidth > 920 || !dom.classroomScene) {
      board.style.removeProperty("left");
      board.style.removeProperty("width");
      board.style.removeProperty("height");
      return;
    }
    // 手机全屏场景放大后，方程层固定在黑板左侧、Bobby 左边；按内容自然换行，避免被场景裁到屏幕外
    const sceneRect = dom.classroomScene.getBoundingClientRect();
    if (sceneRect.width < 2) return;
    const bobbyRect = dom.bobbyCharacterBtn?.getBoundingClientRect();
    const available = bobbyRect && bobbyRect.width > 10 ? bobbyRect.left - 12 : window.innerWidth * 0.592;
    const width = Math.round(Math.min(232, Math.max(132, Math.min(window.innerWidth * 0.592, available))));
    board.style.left = `${Math.round(8 - sceneRect.left)}px`;
    board.style.width = `${width}px`;
    board.style.height = "auto";
  }

  function getTargetSpawnRange(tpl) {
    const W = window.innerWidth;
    const H = window.innerHeight;
    if (W > 920) {
      return { minX: W * 0.14, maxX: W * 0.78, minY: H * 0.64, maxY: H * 0.84 };
    }
    // 手机端以实际 HUD/计时卡矩形为准：目标图标连同圆环和下方文字标签都落在无遮挡区域
    const e = els();
    const hudRect = e.hud && !e.hud.classList.contains("hidden") ? e.hud.getBoundingClientRect() : null;
    const timerRect = e.timer && !e.timer.classList.contains("hidden") ? e.timer.getBoundingClientRect() : null;
    const boardRect = e.board && e.board.classList.contains("is-active") ? e.board.getBoundingClientRect() : null;
    const topbarRect = document.querySelector(".home-topbar")?.getBoundingClientRect();
    const topLimit = Math.max(topbarRect?.bottom || 56, timerRect?.bottom || 0, boardRect?.bottom || 0);
    const bottomLimit = hudRect && hudRect.height > 0 ? hudRect.top - 10 : H - 16;
    const minX = 44;
    const maxX = W - 44;
    const minY = Math.max(H * 0.56, topLimit + tpl.radius + 16);
    const maxY = Math.max(minY, bottomLimit - tpl.radius - 34);
    return { minX, maxX, minY, maxY };
  }

  function spawnTarget() {
    if (state.targets.length >= 4) return;
    const tpl = TARGET_TYPES[Math.floor(Math.random() * TARGET_TYPES.length)];
    const range = getTargetSpawnRange(tpl);
    const pick = () => ({
      x: range.minX + Math.random() * (range.maxX - range.minX),
      y: range.minY + Math.random() * (range.maxY - range.minY)
    });
    // 桌面端仍避开右侧情绪栏与顶部栏；手机端避开顶栏、计时卡和底部 HUD
    let { x, y } = pick();
    for (let tries = 0; tries < 8; tries++) {
      const tooClose = state.targets.some((t) => Math.hypot(t.x - x, t.y - y) < 92);
      if (!tooClose) break;
      ({ x, y } = pick());
    }
    state.targets.push({
      ...tpl,
      x,
      y,
      bornAt: performance.now(),
      phase: Math.random() * Math.PI * 2
    });
  }

  function calcVelocity(start, cur) {
    // 弹弓向后拉发射：dx = start.x - cur.x, dy = start.y - cur.y
    const dx = start.x - cur.x;
    const dy = start.y - cur.y;
    const maxPull = 220;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(dist, maxPull);
    const scale = dist > 1 ? (clamped / dist) * 5.8 : 0;
    return { vx: dx * scale, vy: dy * scale, power: clamped / maxPull };
  }

  function spawnDust(x, y, color = "#faf9f0", count = 16) {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 210;
      state.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        r: 2 + Math.random() * 3.5,
        color,
        life: 0.45 + Math.random() * 0.35,
        age: 0
      });
    }
  }

  function renderHud(remainMs) {
    const { timer, score, combo, wind, boardWind, best } = els();
    if (timer) {
      timer.textContent = `${(remainMs / 1000).toFixed(1)}s`;
      timer.classList.toggle("is-danger", remainMs > 0 && remainMs <= WARNING_MS);
    }
    if (score) score.textContent = `得分：${state.score}`;
    if (combo) combo.textContent = `连击：×${Math.max(1, state.combo)}`;
    const wDir = state.windX === 0 ? "吊扇风：无风" : state.windX > 0 ? `吊扇风：→ +${Math.round(state.windX)}` : `吊扇风：← ${Math.round(state.windX)}`;
    if (wind) wind.textContent = wDir;
    if (boardWind) boardWind.textContent = wDir;
    if (best) {
      const s = getStats();
      best.textContent = `最高分：${Math.max(s.bestScore, state.score)}`;
    }
  }

  function clearPregameTimers() {
    clearTimeout(state.pregameTimer);
    clearTimeout(state.countdownTimer);
    state.pregameTimer = null;
    state.countdownTimer = null;
    state.countdownValue = 0;
  }

  function hidePregameOverlays() {
    const { countdown } = els();
    if (countdown) {
      countdown.classList.add("hidden");
      countdown.classList.remove("is-pop");
    }
  }

  function cancelPendingDropChalk() {
    clearTimeout(state.pendingDropTimer);
    state.pendingDropTimer = null;
  }

  function scheduleDropChalkEasterEgg() {
    cancelPendingDropChalk();
    state.pendingDropTimer = setTimeout(() => {
      state.pendingDropTimer = null;
      if (state.open || runtime.currentView !== "home" || runtime.isFeeding) return;
      if (!dom.homeView || !dom.homeView.classList.contains("view--active")) return;
      if (document.hidden) return;
      if (document.querySelector("dialog[open], .modal-backdrop:not(.hidden), .w2048-backdrop:not(.hidden), #home-view[class*='mode']")) return;
      if (Bobby.moments && typeof Bobby.moments.dropChalk === "function") Bobby.moments.dropChalk();
    }, DROP_CHALK_DELAY_MS);
  }

  function beginRulesIntro() {
    const e = els();
    state.phase = "rules";
    state.running = false;
    if (e.countdown) {
      e.countdown.classList.add("hidden");
      e.countdown.classList.remove("is-pop");
    }
    if (e.hud) e.hud.classList.add("hidden");
    if (e.timer) {
      e.timer.classList.add("hidden");
      e.timer.classList.remove("is-danger");
    }
    Bobby.interaction.showSpeechBubble(PRERULES_TEXT);
    clearTimeout(state.pregameTimer);
    state.pregameTimer = setTimeout(() => {
      state.pregameTimer = null;
      if (!state.open || state.phase !== "rules") return;
      announceRules();
    }, PRERULES_MS);
  }

  function announceRules() {
    if (!state.open || state.phase !== "rules") return;
    Bobby.interaction.showSpeechBubble(RULES_TEXT);
    clearTimeout(state.pregameTimer);
    state.pregameTimer = setTimeout(() => {
      state.pregameTimer = null;
      if (!state.open || state.phase !== "rules") return;
      startCountdown();
    }, RULES_MS);
  }

  function startCountdown() {
    const e = els();
    clearTimeout(state.pregameTimer);
    state.pregameTimer = null;
    state.phase = "countdown";
    state.running = false;
    if (e.hud) e.hud.classList.add("hidden");
    if (e.timer) {
      e.timer.classList.add("hidden");
      e.timer.classList.remove("is-danger");
    }
    state.countdownValue = 3;
    const showNext = () => {
      if (!state.open || state.phase !== "countdown") return;
      const cd = els().countdown;
      if (cd) {
        cd.classList.remove("hidden");
        cd.textContent = String(state.countdownValue);
        cd.classList.remove("is-pop");
        void cd.offsetWidth;
        cd.classList.add("is-pop");
      }
      if (state.countdownValue > 1) {
        state.countdownValue -= 1;
        state.countdownTimer = setTimeout(showNext, COUNTDOWN_STEP_MS);
        return;
      }
      state.countdownTimer = setTimeout(() => {
        state.countdownTimer = null;
        if (!state.open || state.phase !== "countdown") return;
        const done = els();
        if (done.countdown) {
          done.countdown.classList.add("hidden");
          done.countdown.classList.remove("is-pop");
        }
        startRound();
      }, COUNTDOWN_STEP_MS);
    };
    showNext();
  }

  function finishRound() {
    state.running = false;
    state.phase = "done";
    state.dragging = false;
    if (dom.homeView) dom.homeView.classList.remove("is-chalktoss-playing");
    const stats = getStats();
    const isNewBest = state.score > stats.bestScore;
    if (isNewBest) stats.bestScore = state.score;
    stats.totalHits += state.hits;
    saveStats(stats);
    renderHud(0);

    Sound.feed();
    const { appliedDelta } = Storage.updateState({ mood: 1, inspiration: 1 });
    Bobby.state.renderStatusBars(appliedDelta);
    const line = state.score >= 800
      ? `嚯！45 秒砸醒 ${state.hits} 个摸鱼的，狂砍 ${state.score} 分！这二次函数弹道学到我精髓了！`
      : state.fromNoSwear
      ? `时间到！砸中 ${state.hits} 次，得了 ${state.score} 分——先收手，看看讲台底下那节粉笔是怎么回事。`
      : `时间到！砸中 ${state.hits} 次得了 ${state.score} 分——抛物线还没练顺溜，点「重来」再练练准头！`;
    Bobby.interaction.showSpeechBubble(line, { isHappy: state.score >= 500 });
    if (state.score >= 800) {
      Bobby.collection.record("chalktoss_ace", `抛粉笔头狙击 ${state.score} 分（命中 ${state.hits} 次）`);
    }
    // 不说脏话挑战的后续小游戏：时间到后自动清场并接“掉一节粉笔”彩蛋
    if (state.fromNoSwear) closeChalkToss();
  }

  function frame(now) {
    if (!state.open) return;
    const dt = Math.min(0.04, (now - state.lastFrameAt) / 1000);
    state.lastFrameAt = now;

    const ctx = syncCanvasSize();
    const W = window.innerWidth;
    const H = window.innerHeight;
    if (ctx) ctx.clearRect(0, 0, W, H);

    const origin = getOrigin();

    if (state.running) {
      const remainMs = Math.max(0, ROUND_MS - (now - state.startedAt));
      renderHud(remainMs);
      if (remainMs <= 0) {
        finishRound();
        if (!state.open) return;
      } else {
        state.spawnAcc += dt * 1000;
        if (state.spawnAcc > 1450) {
          state.spawnAcc = 0;
          spawnTarget();
        }
      }
    }

    // 更新目标生命期
    state.targets = state.targets.filter((t) => now - t.bornAt < t.ttl);

    // 更新飞行中的粉笔头
    for (let i = state.chalks.length - 1; i >= 0; i--) {
      const c = state.chalks[i];
      c.vx += state.windX * dt;
      c.vy += GRAVITY * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.rot += c.vrot * dt;
      c.trail.push({ x: c.x, y: c.y });
      if (c.trail.length > 16) c.trail.shift();

      // 碰撞检测
      let hitIdx = -1;
      for (let j = 0; j < state.targets.length; j++) {
        const t = state.targets[j];
        if (Math.hypot(c.x - t.x, c.y - t.y) <= t.radius + 12) {
          hitIdx = j;
          break;
        }
      }

      if (hitIdx >= 0) {
        const t = state.targets.splice(hitIdx, 1)[0];
        state.chalks.splice(i, 1);
        state.hits += 1;
        state.combo += 1;
        const gained = t.pts * Math.min(4, state.combo);
        state.score += gained;
        Sound.feed();
        spawnDust(t.x, t.y, "#fffef4", 22);
        spawnDust(t.x, t.y, "#ffe285", 10);
        state.popups.push({ x: t.x, y: t.y - 16, text: `+${gained} 醒了!`, age: 0, color: "#ffe484" });
        if (state.hits % 2 === 1) {
          Bobby.interaction.showSpeechBubble(HIT_LINES[state.hits % HIT_LINES.length], { isHappy: true });
        }
        Bobby.interaction.triggerBobbyAnim("bobby-write");
        // 每命中 3 次稍微切换一次教室吊扇风速
        if (state.hits % 3 === 0) {
          state.windX = Math.round((Math.random() - 0.5) * 260);
        }
        continue;
      }

      if (c.x < -60 || c.x > W + 60 || c.y > H + 40) {
        state.chalks.splice(i, 1);
        if (state.running) {
          state.combo = 0;
          if (Math.random() < 0.45) {
            Bobby.interaction.showSpeechBubble(MISS_LINES[Math.floor(Math.random() * MISS_LINES.length)]);
          }
        }
      }
    }

    // 更新粒子与飘字
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.age += dt;
      p.vy += 460 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.age >= p.life) state.particles.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.age += dt;
      pop.y -= 42 * dt;
      if (pop.age >= 0.95) state.popups.splice(i, 1);
    }

    // 绘制
    if (ctx) {
      // 发射点光环（Bobby 手中粉笔位置）
      ctx.save();
      ctx.beginPath();
      ctx.arc(origin.x, origin.y, 9, 0, Math.PI * 2);
      ctx.fillStyle = "rgba(255, 232, 154, 0.32)";
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(255, 232, 154, 0.92)";
      ctx.stroke();
      ctx.restore();

      // 拖拽瞄准虚线抛物线预览
      if (state.dragging && state.dragStart && state.dragCur && state.running) {
        const { vx, vy } = calcVelocity(state.dragStart, state.dragCur);
        // 弹弓拉线
        ctx.save();
        ctx.strokeStyle = "rgba(255, 232, 154, 0.72)";
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(origin.x, origin.y);
        ctx.lineTo(origin.x - (state.dragStart.x - state.dragCur.x) * 0.45, origin.y - (state.dragStart.y - state.dragCur.y) * 0.45);
        ctx.stroke();

        // 实时抛物线采样点
        ctx.setLineDash([]);
        for (let step = 1; step <= 18; step++) {
          const t = step * 0.045;
          const px = origin.x + vx * t + 0.5 * state.windX * t * t;
          const py = origin.y + vy * t + 0.5 * GRAVITY * t * t;
          if (py > H) break;
          ctx.beginPath();
          ctx.arc(px, py, Math.max(2, 4.4 - step * 0.14), 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 244, 198, ${(1 - step / 22).toFixed(2)})`;
          ctx.fill();
        }
        ctx.restore();

        // 实时在教室黑板上更新二次函数抛物线方程、初速度与仰角
        const { boardEq, boardParams } = els();
        const speed = Math.hypot(vx, vy);
        const angleDeg = Math.round(Math.atan2(-vy, Math.abs(vx) || 1) * 180 / Math.PI);
        if (boardEq && Math.abs(vx) > 25) {
          const a = (0.5 * GRAVITY) / (vx * vx) * 100;
          const b = (-vy / vx);
          boardEq.textContent = `y = −${a.toFixed(2)} x² ${b >= 0 ? "+" : "−"} ${Math.abs(b).toFixed(2)} x`;
        }
        if (boardParams) {
          boardParams.textContent = `v₀ = ${(speed / 100).toFixed(1)} m/s   ·   仰角 θ = ${angleDeg}°   ·   g = 9.8 m/s²`;
        }
      }

      // 绘制摸鱼目标
      for (const t of state.targets) {
        const lifeRatio = Math.max(0, 1 - (now - t.bornAt) / t.ttl);
        const bob = Math.sin(now * 0.006 + t.phase) * 3;
        ctx.save();
        // 底座气泡
        ctx.beginPath();
        ctx.arc(t.x, t.y + bob, t.radius, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 252, 245, 0.94)";
        ctx.shadowColor = "rgba(15, 22, 18, 0.28)";
        ctx.shadowBlur = 14;
        ctx.fill();
        ctx.shadowBlur = 0;

        // 剩余时间外圈
        ctx.beginPath();
        ctx.arc(t.x, t.y + bob, t.radius + 3, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * lifeRatio);
        ctx.strokeStyle = lifeRatio < 0.3 ? "#d94136" : t.color;
        ctx.lineWidth = 3.5;
        ctx.stroke();

        // Emoji + 标签
        ctx.font = `${Math.round(t.radius * 0.86)}px sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(t.emoji, t.x, t.y + bob - 2);

        ctx.font = "700 11px 'Noto Serif SC', sans-serif";
        ctx.fillStyle = "#1c1917";
        ctx.fillText(`${t.label} +${t.pts}`, t.x, t.y + bob + t.radius + 14);
        ctx.restore();
      }

      // 绘制粉笔头和拖尾
      for (const c of state.chalks) {
        ctx.save();
        for (let k = 0; k < c.trail.length; k++) {
          const pt = c.trail[k];
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 1.5 + k * 0.14, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(255, 254, 245, ${(k / c.trail.length * 0.5).toFixed(2)})`;
          ctx.fill();
        }
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rot);
        ctx.fillStyle = "#fffef5";
        ctx.strokeStyle = "#b8b29e";
        ctx.lineWidth = 1.2;
        ctx.fillRect(-10, -3.5, 20, 7);
        ctx.strokeRect(-10, -3.5, 20, 7);
        ctx.restore();
      }

      // 绘制粉笔碎屑粒子
      for (const p of state.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 命中飘字
      for (const pop of state.popups) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - pop.age / 0.95);
        ctx.font = "800 18px 'Noto Serif SC', sans-serif";
        ctx.textAlign = "center";
        ctx.strokeStyle = "rgba(18, 28, 22, 0.85)";
        ctx.lineWidth = 4;
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color;
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }
    }

    state.rafId = requestAnimationFrame(frame);
  }

  function startRound() {
    clearTimeout(state.pregameTimer);
    clearTimeout(state.countdownTimer);
    state.pregameTimer = null;
    state.countdownTimer = null;
    state.countdownValue = 0;
    state.phase = "playing";
    state.running = true;
    state.score = 0;
    state.combo = 0;
    state.hits = 0;
    state.windX = 0;
    state.chalks = [];
    state.targets = [];
    state.particles = [];
    state.popups = [];
    state.spawnAcc = 0;
    state.startedAt = performance.now();
    state.lastFrameAt = state.startedAt;
    Sound.toggle();
    const e = els();
    if (e.countdown) {
      e.countdown.classList.add("hidden");
      e.countdown.classList.remove("is-pop");
    }
    if (e.board) e.board.classList.add("is-active");
    if (e.canvas) e.canvas.classList.add("is-active");
    if (e.hud) e.hud.classList.remove("hidden");
    if (e.timer) e.timer.classList.remove("hidden");
    renderHud(ROUND_MS);
    if (dom.homeView) dom.homeView.classList.add("is-chalktoss-playing");
    syncBoardLayout();
    spawnTarget();
    spawnTarget();
    const { boardEq, boardParams } = els();
    if (boardEq) boardEq.textContent = "y = −a x² + b x";
    if (boardParams) boardParams.textContent = "按住屏幕向后拉弹弓，实时解算抛物线！";
    Bobby.interaction.showSpeechBubble("来，按住屏幕往后拉弹弓瞄准底下打瞌睡的！黑板上实时显示你的抛物线方程！");
    if (state.open && !state.rafId) state.rafId = requestAnimationFrame(frame);
  }

  function openChalkToss(options = {}) {
    const opts = options && typeof options === "object" ? options : {};
    const { canvas, hud } = els();
    if (!canvas || !hud) return;
    if (state.open) {
      closeChalkToss({ suppressNoSwearFollowup: true });
      return;
    }
    Bobby.closeClassroomGame();
    if (Bobby.singing?.isSingingNow && Bobby.singing.isSingingNow()) {
      Bobby.singing.stopYangtzeSong({ silent: true });
    }
    if (dom.birthdayBoardOverlay) dom.birthdayBoardOverlay.classList.remove("is-active");
    state.fromNoSwear = opts.fromNoSwear === true;
    state.open = true;
    if (dom.homeView) dom.homeView.classList.add("is-chalktoss-mode");
    if (dom.classroomScene) {
      dom.classroomScene.classList.remove("is-birthday-board");
      dom.classroomScene.classList.add("is-chalktoss-mode");
    }
    syncBoardLayout();
    if (hud) hud.classList.add("hidden");
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    clearPregameTimers();
    hidePregameOverlays();
    cancelPendingDropChalk();
    clearChalkBoardEffects();
    beginRulesIntro();
  }

  function clearChalkBoardEffects() {
    state.chalks = [];
    state.targets = [];
    state.particles = [];
    state.popups = [];
    state.dragging = false;
    state.dragStart = null;
    state.dragCur = null;
    const { canvas } = els();
    if (canvas) {
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.save();
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
    }
  }

  function closeChalkToss(options = {}) {
    const suppressNoSwearFollowup = Boolean(options && options.suppressNoSwearFollowup === true);
    const wasPlaying = state.phase === "playing" || state.phase === "done";
    const shouldPlayDropChalk = state.fromNoSwear && !suppressNoSwearFollowup && wasPlaying;
    clearPregameTimers();
    hidePregameOverlays();
    if (state.rafId) {
      cancelAnimationFrame(state.rafId);
      state.rafId = null;
    }
    const { board, canvas, hud, timer } = els();
    state.open = false;
    state.running = false;
    state.phase = "idle";
    state.dragging = false;
    state.dragStart = null;
    state.dragCur = null;
    state.fromNoSwear = false;
    clearChalkBoardEffects();
    if (dom.homeView) dom.homeView.classList.remove("is-chalktoss-mode", "is-chalktoss-playing");
    if (dom.classroomScene) dom.classroomScene.classList.remove("is-chalktoss-mode");
    syncBoardLayout();
    if (board) board.classList.remove("is-active");
    if (canvas) canvas.classList.remove("is-active");
    if (hud) hud.classList.add("hidden");
    if (timer) {
      timer.classList.add("hidden");
      timer.classList.remove("is-danger");
    }
    runtime.hasShownIdleSinceLastFeed = false;
    Bobby.state.scheduleIdleStateLine();
    if (shouldPlayDropChalk) scheduleDropChalkEasterEgg();
  }

  function bindEvents() {
    const { canvas, restartBtn, closeBtn } = els();
    if (restartBtn) restartBtn.addEventListener("click", startRound);
    if (closeBtn) closeBtn.addEventListener("click", closeChalkToss);

    if (canvas) {
      canvas.addEventListener("pointerdown", (e) => {
        if (!state.open || !state.running) return;
        e.preventDefault();
        state.dragging = true;
        state.dragStart = { x: e.clientX, y: e.clientY };
        state.dragCur = { x: e.clientX, y: e.clientY };
        try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!state.dragging) return;
        state.dragCur = { x: e.clientX, y: e.clientY };
      });
      const release = () => {
        if (!state.dragging || !state.dragStart || !state.dragCur) return;
        const { vx, vy, power } = calcVelocity(state.dragStart, state.dragCur);
        state.dragging = false;
        state.dragStart = null;
        state.dragCur = null;
        if (power > 0.08 && state.running) {
          const origin = getOrigin();
          Sound.poke();
          state.chalks.push({
            x: origin.x,
            y: origin.y,
            vx,
            vy,
            rot: 0,
            vrot: (Math.random() > 0.5 ? 1 : -1) * (8 + power * 10),
            trail: []
          });
        }
      };
      canvas.addEventListener("pointerup", release);
      canvas.addEventListener("pointercancel", release);
    }

    window.addEventListener("keydown", (e) => {
      if (state.open && e.key === "Escape") closeChalkToss();
    });
    window.addEventListener("resize", () => {
      if (state.open) syncBoardLayout();
    });
  }

  return { openChalkToss, closeChalkToss, bindEvents, cancelPendingDropChalk };
})();
