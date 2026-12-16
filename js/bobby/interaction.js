Bobby.interaction = (function () {
  const Config = window.BobbyConfig;
  const Storage = window.BobbyStorage;
  const Sound = window.BobbySound;
  const { dom, runtime } = Bobby;

  function showSpeechBubble(text, { isThinking = false, isWarning = false, isHappy = false } = {}) {
    dom.speechBubble.classList.remove(
      "speech-bubble--show",
      "speech-bubble--thinking",
      "speech-bubble--warning",
      "speech-bubble--happy"
    );
    // 强制重排以重新触发弹出动画
    void dom.speechBubble.offsetWidth;
    dom.speechText.textContent = text;
    if (isThinking) {
      dom.speechBubble.classList.add("speech-bubble--thinking");
    }
    if (isWarning) {
      dom.speechBubble.classList.add("speech-bubble--warning");
      flashStatusAlarm();
    } else if (isHappy) {
      dom.speechBubble.classList.add("speech-bubble--happy");
    }
    dom.speechBubble.classList.add("speech-bubble--show");
    if (!isThinking && dom.bobbyCharacterBtn) {
      dom.bobbyCharacterBtn.classList.remove("bobby-speak");
      void dom.bobbyCharacterBtn.offsetWidth;
      dom.bobbyCharacterBtn.classList.add("bobby-speak");
    }
  }

  // 被 Bobby 训话时，右侧情绪卡片边框闪一次红光
  function flashStatusAlarm() {
    const card = dom.statusSidebar;
    if (!card) return;
    card.classList.remove("status-sidebar--alarm");
    void card.offsetWidth;
    card.classList.add("status-sidebar--alarm");
  }

  function triggerBobbyAnim(animClass = "bobby-bounce") {
    dom.bobbyCharacterBtn.classList.remove("bobby-bounce", "bobby-shake", "bobby-nod", "bobby-write", "bobby-speak");
    void dom.bobbyCharacterBtn.offsetWidth;
    dom.bobbyCharacterBtn.classList.add(animClass);
  }

  function triggerBobbyBounce() {
    triggerBobbyAnim("bobby-bounce");
  }

  function syncBobbyMoodPosture(state) {
    if (!dom.bobbyCharacterBtn) return;
    const s = state || Storage.getState();
    let posture = "normal";
    if (s.energy <= 3) posture = "sleepy";
    else if (s.patience <= 3) posture = "tense";
    else if (s.inspiration >= 8) posture = "inspired";
    dom.bobbyCharacterBtn.dataset.moodPosture = posture;
  }

  function startBobbyAmbientLoop() {
    clearInterval(runtime.bobbyAmbientTimer);
    runtime.bobbyAmbientTimer = setInterval(() => {
      if (runtime.currentView !== "home" || runtime.isFeeding) return;
      const s = Storage.getState();
      if (s.energy <= 3) {
        spawnBobbyFx(Math.random() > 0.5 ? "z" : "Z", { xPct: 58 + Math.random() * 16, yPct: 12 });
      } else if (s.patience <= 3) {
        if (Math.random() < 0.65) spawnBobbyFx("💢", { xPct: 62, yPct: 14, variant: "warn" });
      } else if (s.inspiration >= 8) {
        const syms = ["∫", "∑", "✦", "λ"];
        spawnBobbyFx(syms[Math.floor(Math.random() * syms.length)], {
          xPct: 24 + Math.random() * 52,
          yPct: 14 + Math.random() * 14,
          variant: "gold"
        });
      } else if (s.mood >= 8 && Math.random() < 0.55) {
        spawnBobbyFx(Math.random() > 0.5 ? "✨" : "♪", {
          xPct: 30 + Math.random() * 42,
          yPct: 14,
          variant: "gold"
        });
      }
    }, 3200);
  }

  function spawnBobbyFx(label, { xPct = 50, yPct = 28, variant = "" } = {}) {
    if (!dom.bobbyFxLayer) return;
    const fx = document.createElement("span");
    fx.className = `bobby-float-fx ${variant ? `bobby-float-fx--${variant}` : ""}`;
    fx.textContent = label;
    fx.style.left = `${xPct}%`;
    fx.style.top = `${yPct}%`;
    dom.bobbyFxLayer.appendChild(fx);
    setTimeout(() => fx.remove(), 980);
  }

  function pickNonRepeat(list) {
    if (!Array.isArray(list) || list.length === 0) return "";
    if (list.length === 1) return list[0];
    const filtered = list.filter((t) => t !== runtime.lastBobbyLine);
    const pool = filtered.length > 0 ? filtered : list;
    const chosen = pool[Math.floor(Math.random() * pool.length)];
    runtime.lastBobbyLine = chosen;
    return chosen;
  }

  function handleBobbyClick(event) {
    if (runtime.isFeeding) return;

    const now = Date.now();
    if (now - runtime.bobbyLastClickAt <= 2600) {
      runtime.bobbyClickCombo += 1;
    } else {
      runtime.bobbyClickCombo = 1;
    }
    runtime.bobbyLastClickAt = now;

    // 计算点击在立绘上的相对位置，用于分部位彩蛋与漂浮特效落点
    const rect = dom.bobbyCharacterBtn.getBoundingClientRect();
    let rx = 0.5;
    let ry = 0.45;
    if (event && typeof event.clientX === "number" && rect.width > 0 && rect.height > 0) {
      rx = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      ry = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
    }
    const xPct = Math.round(rx * 100);
    const yPct = Math.max(8, Math.round(ry * 100) - 6);

    const state = Storage.getState();

    // 连点 6 次：破防彩蛋（耐心 -1，之后重置连击）
    if (runtime.bobbyClickCombo >= 6) {
      Sound.combo();
      const text = pickNonRepeat(Config.PET_CLICK_COMBO?.high || Config.PET_CLICK_LINES);
      const { appliedDelta } = Storage.updateState({ patience: -1 });
      Bobby.state.renderStatusBars(appliedDelta);
      showSpeechBubble(text, { isWarning: true });
      triggerBobbyAnim("bobby-shake");
      spawnBobbyFx("💢 耐心 -1", { xPct, yPct, variant: "warn" });
      runtime.bobbyClickCombo = 0;
      Bobby.collection.record("combo", text);
      runtime.hasShownIdleSinceLastFeed = false;
      Bobby.state.scheduleIdleStateLine();
      return;
    }

    // 连点 3~5 次：轻度嫌弃 + 抖动
    if (runtime.bobbyClickCombo >= 3) {
      Sound.combo();
      const text = pickNonRepeat(Config.PET_CLICK_COMBO?.mid || Config.PET_CLICK_LINES);
      showSpeechBubble(text, { isWarning: true });
      triggerBobbyAnim("bobby-shake");
      spawnBobbyFx(runtime.bobbyClickCombo === 5 ? "💢" : "?!", { xPct, yPct, variant: "warn" });
      runtime.hasShownIdleSinceLastFeed = false;
      Bobby.state.scheduleIdleStateLine();
      return;
    }

    // 普通点击：结合分部位彩蛋 + 情绪状态 + 大语料库
    Sound.poke();
    let zone = "shirt";
    if (ry < 0.34) zone = "head";
    else if (rx < 0.32 && ry <= 0.72) zone = "chalk";
    else if (ry > 0.72) zone = "book";

    const byState = Config.PET_CLICK_BY_STATE || {};
    const zones = Config.PET_CLICK_ZONES || {};
    let chosenPool = Config.PET_CLICK_LINES;
    let bubbleOpts = {};
    let fxSymbol = ["∑", "∫", "π", "✦", "lim"][Math.floor(Math.random() * 5)];
    let fxVariant = "";

    const roll = Math.random();
    if (roll < 0.45 && zones[zone]?.length) {
      chosenPool = zones[zone];
      if (zone === "chalk") fxSymbol = "✏️";
      else if (zone === "book") fxSymbol = "📖";
      else if (zone === "head") fxSymbol = "👓";
    } else if (roll < 0.72) {
      if (state.patience <= 3 && byState.lowPatience?.length) {
        chosenPool = byState.lowPatience;
        bubbleOpts = { isWarning: true };
        fxSymbol = "💢";
        fxVariant = "warn";
      } else if (state.energy <= 3 && byState.lowEnergy?.length) {
        chosenPool = byState.lowEnergy;
        fxSymbol = "💤";
      } else if (state.mood >= 8 && byState.highMood?.length) {
        chosenPool = byState.highMood;
        bubbleOpts = { isHappy: true };
        fxSymbol = "✨";
        fxVariant = "gold";
      }
    }

    const text = pickNonRepeat(chosenPool);
    showSpeechBubble(text, bubbleOpts);
    triggerBobbyAnim(zone === "head" ? "bobby-nod" : "bobby-bounce");
    spawnBobbyFx(fxSymbol, { xPct, yPct, variant: fxVariant });
    runtime.hasShownIdleSinceLastFeed = false;
    Bobby.state.scheduleIdleStateLine();
  }

  function bindEvents() {
    dom.bobbyCharacterBtn.addEventListener("click", handleBobbyClick);
    // 鼠标在首页移动时，Bobby 微微随视角倾身（Live2D 视差感）
    if (dom.homeView && dom.bobbyCharacterBtn) {
      let rafId = null;
      dom.homeView.addEventListener("mousemove", (e) => {
        if (runtime.currentView !== "home" || rafId) return;
        rafId = requestAnimationFrame(() => {
          rafId = null;
          const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
          const tilt = (nx * 1.65).toFixed(2);
          const shift = (nx * 3.5).toFixed(1);
          dom.bobbyCharacterBtn.style.setProperty("--bobby-tilt", `${tilt}deg`);
          dom.bobbyCharacterBtn.style.setProperty("--bobby-shift", `${shift}px`);
        });
      }, { passive: true });
    }
  }

  return { bindEvents, showSpeechBubble, triggerBobbyBounce, syncBobbyMoodPosture, triggerBobbyAnim, spawnBobbyFx, startBobbyAmbientLoop };
})();
