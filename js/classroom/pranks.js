Bobby.pranks = (function () {
  const Config = window.BobbyConfig;
  const Storage = window.BobbyStorage;
  const Sound = window.BobbySound;
  const { dom, runtime } = Bobby;

  // 两张白底新立绘的透明底副本由 assets/figure 下的原图（bobby-shy.jpg / bobby-sing.jpg）生成
  const SHY_PORTRAIT_SRC = "assets/figure/bobby-shy-cutout.webp";
  const SING_PORTRAIT_SRC = "assets/figure/bobby-sing-cutout.webp";
  let transformedPortraitBaseSrc = null;
  [SHY_PORTRAIT_SRC, SING_PORTRAIT_SRC].forEach((src) => {
    const img = new Image();
    img.src = src;
  });

  // 不说脏话挑战：保持原来的蒸汽抖动约 5 秒后自动接抛粉笔小游戏
  const NO_SWEAR_SHAKE_MS = 3000;
  let noSwearTimer = null;

  function cancelNoSwearChallenge() {
    if (noSwearTimer) {
      clearTimeout(noSwearTimer);
      noSwearTimer = null;
    }
    if (Bobby.chalktoss && typeof Bobby.chalktoss.cancelPendingDropChalk === "function") {
      Bobby.chalktoss.cancelPendingDropChalk();
    }
  }

  function scheduleNoSwearChalkToss() {
    cancelNoSwearChallenge();
    noSwearTimer = setTimeout(() => {
      noSwearTimer = null;
      if (runtime.currentView !== "home" || runtime.isFeeding) return;
      if (!dom.homeView || !dom.homeView.classList.contains("view--active")) return;
      const busy = document.querySelector(
        "dialog[open], .modal-backdrop:not(.hidden), .w2048-backdrop:not(.hidden), #home-view[class*='mode']"
      );
      if (busy) return;
      if (Bobby.chalktoss && typeof Bobby.chalktoss.openChalkToss === "function") {
        Bobby.chalktoss.openChalkToss({ fromNoSwear: true });
      }
    }, NO_SWEAR_SHAKE_MS);
  }

  function setPrankDrawerOpen(open) {
    if (!dom.prankDock || !dom.prankToggleBtn) return;
    if (open) {
      dom.prankDock.classList.remove("prank-dock--dismissed");
    }
    dom.prankDock.classList.toggle("prank-dock--open", Boolean(open));
    dom.prankToggleBtn.setAttribute("aria-expanded", String(Boolean(open)));
  }

  function dismissPrankDrawerImmediately() {
    if (!dom.prankDock || !dom.prankToggleBtn) return;
    dom.prankDock.classList.remove("prank-dock--open");
    dom.prankDock.classList.add("prank-dock--dismissed");
    dom.prankToggleBtn.setAttribute("aria-expanded", "false");
    setTimeout(() => {
      if (dom.prankDock && !dom.prankDock.matches(":hover")) {
        dom.prankDock.classList.remove("prank-dock--dismissed");
      }
    }, 350);
  }

  function renderPrankShelf() {
    if (!dom.prankShelf) return;
    dom.prankShelf.innerHTML = "";
    const list = Config.INTERACT_EVENTS || [];
    const total = list.length;
    const mid = (total - 1) / 2;
    const accents = [
      "#294866", // 靛蓝 ClassOut
      "#6e473b", // 焦糖棕 丑照
      "#b83b2b", // 朱砂红 红包
      "#8c6a32", // 古铜金 木鱼
      "#5c3a58", // 绛紫 不说脏话
      "#235347", // 松烟绿 烧香
      "#a65341", // 砖红 生日歌
      "#1e3a2f", // 黑板绿 神解法
      "#9c2f24"  // 歌剧红 长江之歌
    ];

    list.forEach((act, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "prank-card";
      const offset = idx - mid;
      btn.style.setProperty("--tilt", `${(offset * 2.6).toFixed(2)}deg`);
      btn.style.setProperty("--dy", `${(Math.abs(offset) * 2.2).toFixed(1)}px`);
      btn.style.setProperty("--zi", String(20 - Math.round(Math.abs(offset))));
      btn.style.setProperty("--card-accent", accents[idx % accents.length]);
      btn.innerHTML = `
        <span class="prank-card-top">
          <span class="prank-card-tag">${act.tag}</span>
          <span class="prank-card-icon" aria-hidden="true">${act.icon}</span>
        </span>
        <span class="prank-card-body">
          <span class="prank-card-title">${act.title}</span>
          <span class="prank-card-desc">${act.desc}</span>
        </span>
      `;
      btn.addEventListener("click", () => handlePrankClick(act));
      dom.prankShelf.appendChild(btn);
    });
  }

  const BOBBY_FX_CLASSES = [
    "bobby-fx-disco",
    "bobby-fx-blush",
    "bobby-fx-gold",
    "bobby-fx-zen",
    "bobby-fx-steam",
    "bobby-fx-divine",
    "bobby-fx-birthday",
    "bobby-birthday-blush",
    "bobby-fx-shocked",
    "bobby-fx-singing"
  ];
  function clearBobbyTransform() {
    clearTimeout(runtime.bobbyTransformTimer);
    runtime.bobbyTransformTimer = null;
    if (dom.bobbyCharacterBtn) {
      dom.bobbyCharacterBtn.classList.remove(...BOBBY_FX_CLASSES);
    }
    if (dom.bobbyPropLayer) {
      dom.bobbyPropLayer.innerHTML = "";
    }
    if (transformedPortraitBaseSrc && dom.bobbyCharacterBtn) {
      const portrait = dom.bobbyCharacterBtn.querySelector(".bobby-portrait");
      if (portrait) portrait.setAttribute("src", transformedPortraitBaseSrc);
      transformedPortraitBaseSrc = null;
    }
  }

  function applyBobbyTransform({ fxClass = "", headProp = "", halo = false, burst = [], durationMs = 5500, portraitSrc = "" } = {}) {
    clearBobbyTransform();
    if (dom.bobbyCharacterBtn && fxClass) {
      void dom.bobbyCharacterBtn.offsetWidth;
      dom.bobbyCharacterBtn.classList.add(fxClass);
    }
    if (portraitSrc && dom.bobbyCharacterBtn) {
      const portrait = dom.bobbyCharacterBtn.querySelector(".bobby-portrait");
      if (portrait) {
        transformedPortraitBaseSrc = portrait.getAttribute("src") || "assets/figure/bobby-figure.webp";
        portrait.setAttribute("src", portraitSrc);
      }
    }
    if (dom.bobbyPropLayer) {
      if (halo) {
        const ring = document.createElement("div");
        ring.className = "bobby-halo-ring";
        dom.bobbyPropLayer.appendChild(ring);
      }
      if (headProp) {
        const prop = document.createElement("div");
        prop.className = "bobby-head-prop";
        prop.textContent = headProp;
        dom.bobbyPropLayer.appendChild(prop);
      }
    }
    if (Array.isArray(burst) && burst.length > 0) {
      burst.forEach((sym, i) => {
        setTimeout(() => {
          Bobby.interaction.spawnBobbyFx(sym, {
            xPct: 18 + Math.random() * 64,
            yPct: 10 + Math.random() * 28,
            variant: fxClass === "bobby-fx-steam" || fxClass === "bobby-fx-blush" ? "warn" : "gold"
          });
        }, i * 160);
      });
    }
    runtime.bobbyTransformTimer = setTimeout(clearBobbyTransform, durationMs);
  }

  function applyPrankOutcome(act, outcome, { dismissDrawer = true } = {}) {
    if (!act || !outcome) return;
    Bobby.collection.record(act.id, outcome.text);

    if (act.id === "classout_prank" && outcome.isWarning) {
      // ClassOut 失败时直接播放《Never Gonna Give You Up》视频原声，不叠加提示音
    } else if (outcome.sound && typeof Sound[outcome.sound] === "function") {
      Sound[outcome.sound]();
    } else {
      Sound.poke();
    }

    if (outcome.delta) {
      const { appliedDelta } = Storage.updateState(outcome.delta);
      Bobby.state.renderStatusBars(appliedDelta);
    }

    Bobby.interaction.showSpeechBubble(outcome.text, {
      isWarning: Boolean(outcome.isWarning),
      isHappy: Boolean(outcome.isHappy)
    });
    Bobby.interaction.triggerBobbyAnim(outcome.anim || "bobby-bounce");

    // 针对 8 个整活项触发不同的 Bobby 视觉变身（头饰、光环、滤镜、专属动效与粒子雨）
    const transformMap = {
      classout_prank: outcome.isWarning
        ? { fxClass: "bobby-fx-disco", headProp: "🎧", burst: ["♪", "♫", "🎵", "🕺", "🎶"], durationMs: 6000 }
        : { fxClass: "bobby-fx-gold", headProp: "🕶️", burst: ["✓", "✨", "😎"], durationMs: 4500 },
      ugly_wallpaper: { fxClass: "bobby-fx-blush", headProp: "💦", burst: ["📸", "😳", "💢", "💦"], durationMs: 5500 },
      red_packet: { fxClass: "bobby-fx-gold", headProp: "👑", burst: ["🧧", "💰", "🧧", "✨", "💰"], durationMs: 6000 },
      wooden_fish: { fxClass: "bobby-fx-zen", halo: true, burst: ["功德+1", "🪵", "功德+1", "✨"], durationMs: 6000 },
      no_swear_challenge: { fxClass: "bobby-fx-steam", headProp: "💢", burst: ["💨", "💢", "🔥", "💨"], durationMs: NO_SWEAR_SHAKE_MS },
      burn_incense: { fxClass: "bobby-fx-divine", halo: true, headProp: "🕯️", burst: ["✨", "📜", "✨", "🌟"], durationMs: 6200 },
      canteen_birthday: { fxClass: "bobby-fx-birthday", headProp: "🎉", burst: ["🎂", "🎊", "🎈", "✨", "🎉"], durationMs: 6000, portraitSrc: SHY_PORTRAIT_SRC },
      faster_solution: { fxClass: "bobby-fx-shocked", headProp: "⚡", burst: ["啊？", "哦。", "哦——", "⚡"], durationMs: 5500 }
    };
    const tf = transformMap[act.id];
    // ClassOut 的初始提示还没有掷出结果，等玩家点完图标后再做变身演出
    if (tf && !outcome.pendingClassOut) {
      applyBobbyTransform(tf);
    }
    if (act.id === "ugly_wallpaper") {
      Bobby.blackboard.showBoard(true);
    }
    if (act.id === "burn_incense" && typeof Bobby.blackboard.showShaoxiangBoard === "function") {
      Bobby.blackboard.showShaoxiangBoard();
    }
    if (act.id === "canteen_birthday") {
      Bobby.blackboard.showBoard();
    }

    if (outcome.fx) {
      Bobby.interaction.spawnBobbyFx(outcome.fx, {
        xPct: 50,
        yPct: 12,
        variant: outcome.fxVariant || ""
      });
    }

    // 触发后立刻强制收起顶部整活栏（即使鼠标还停在原位置也立刻退回主屏幕看 Bobby 反应）
    if (dismissDrawer) dismissPrankDrawerImmediately();
    runtime.hasShownIdleSinceLastFeed = false;
    Bobby.state.scheduleIdleStateLine();
  }

  // 玩家在黑板上点了 ClassIn / ClassOut 图标（两者规则相同：1/6 真 ClassIn，5/6 RickRoll）
  function resolveClassOutChoice() {
    const act = (Config.INTERACT_EVENTS || []).find((item) => item.id === "classout_prank");
    if (!act || typeof act.roll !== "function") return null;
    const outcome = act.roll();
    if (!outcome) return null;
    applyPrankOutcome(act, outcome, { dismissDrawer: false });
    if (Bobby.blackboard && typeof Bobby.blackboard.showClassInResult === "function") {
      Bobby.blackboard.showClassInResult(Boolean(outcome.isWarning));
    }
    return Boolean(outcome.isWarning);
  }

  function handlePrankClick(act) {
    if (runtime.isFeeding || !act || typeof act.run !== "function") return;
    cancelNoSwearChallenge();
    if (act.id === "red_packet") {
      dismissPrankDrawerImmediately();
      Bobby.redpacket.openRedPacketModal();
      return;
    }
    if (act.id === "yangtze_song") {
      dismissPrankDrawerImmediately();
      Bobby.singing.playYangtzeSong(act);
      return;
    }
    const outcome = act.run();
    if (!outcome) return;
    const birthday = act.id === "canteen_birthday" && Bobby.clock.isBirthday();
    if (birthday) {
      outcome.text = "十月十三号你们倒记得挺牢。……行了，今天不拖堂。蛋糕给课代表留一块儿啊，谢谢你们。";
      outcome.fx = "";
      const { meta, max } = Config.STATE_CONFIG;
      outcome.delta = Object.fromEntries(meta.map(({ key }) => [key, max]));
      outcome.anim = "bobby-nod";
      outcome.sound = "birthday";
    }
    applyPrankOutcome(act, outcome);
    if (birthday) {
      dom.bobbyCharacterBtn.classList.add("bobby-birthday-blush");
      Bobby.clock.celebrate();
    }
    if (act.id === "classout_prank") {
      if (Bobby.blackboard && typeof Bobby.blackboard.showClassOutChooser === "function") {
        Bobby.blackboard.showClassOutChooser();
      }
    }
    if (act.id === "no_swear_challenge") scheduleNoSwearChalkToss();
  }

  function bindEvents() {
    if (dom.prankToggleBtn && dom.prankDock) {
      dom.prankToggleBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        Sound.toggle();
        const isOpen = dom.prankDock.classList.contains("prank-dock--open");
        setPrankDrawerOpen(!isOpen);
      });
      // 鼠标移开“课堂整活”热区后恢复悬停展开能力
      dom.prankDock.addEventListener("mouseleave", () => {
        dom.prankDock.classList.remove("prank-dock--dismissed");
      });
      // 点击页面空白处自动收起已固定的“课堂整活”栏目
      document.addEventListener("click", (e) => {
        if (
          dom.prankDock.classList.contains("prank-dock--open") &&
          !dom.prankDock.querySelector(".prank-dock-inner").contains(e.target)
        ) {
          setPrankDrawerOpen(false);
        }
      });
    }
  }

  return { handlePrankClick, resolveClassOutChoice, bindEvents, setPrankDrawerOpen, clearBobbyTransform, applyBobbyTransform, renderPrankShelf, cancelNoSwearChallenge };
})();
