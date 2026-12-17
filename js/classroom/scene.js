Bobby.scene = (function () {
  const Config = window.BobbyConfig;
  const Storage = window.BobbyStorage;
  const Sound = window.BobbySound;
  const { dom, runtime } = Bobby;

  function resolveSceneByTime() {
    const hour = Bobby.clock.now().getHours();
    if (hour >= 18 || hour < 6) return "nigang-night";
    return "nigang-day";
  }

  function applyScene(prefId, { explicit = false } = {}) {
    const scenes = Config.SCENES || [];
    const pref = scenes.find((s) => s.id === prefId) || scenes[0];
    if (!pref) return;

    const effectiveId = pref.id === "auto" ? resolveSceneByTime() : pref.id;
    const effective = scenes.find((s) => s.id === effectiveId) || scenes[0];

    if (dom.classroomBackdrop && effective.image) {
      dom.classroomBackdrop.style.backgroundImage = `url("${effective.image}")`;
    }
    if (dom.classroomScene) {
      dom.classroomScene.dataset.sceneTheme = effective.theme || "morning";
      dom.classroomScene.dataset.sceneId = effective.id || "nigang-day";
      if (effective.layout) {
        Object.entries(effective.layout).forEach(([k, v]) => {
          dom.classroomScene.style.setProperty(k, v);
        });
      }
    }
    if (dom.sceneSwitcherLabel) {
      dom.sceneSwitcherLabel.textContent = pref.id === "auto" ? `自定义·${effective.label}` : pref.label;
    }

    Storage.setScenePreference(pref.id, { explicit });
    renderSceneMenu();
  }

  function renderSceneMenu() {
    if (!dom.sceneMenu) return;
    const currentPref = Storage.getScenePreference();
    dom.sceneMenu.innerHTML = "";
    (Config.SCENES || []).forEach((sc) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `scene-menu-item ${sc.id === currentPref ? "active" : ""}`;
      btn.setAttribute("role", "menuitem");
      btn.innerHTML = `
        <span class="scene-menu-item-main">
          <span class="scene-menu-item-title">${sc.label}</span>
          <span class="scene-menu-item-desc">${sc.desc}</span>
        </span>
        <span class="scene-menu-check">✓</span>
      `;
      btn.addEventListener("click", () => {
        Sound.toggle();
        applyScene(sc.id, { explicit: true });
        dom.sceneMenu.classList.add("hidden");
        dom.sceneSwitcherBtn.setAttribute("aria-expanded", "false");
      });
      dom.sceneMenu.appendChild(btn);
    });
  }

  function updateSoundButtonUI() {
    const on = Storage.getSoundEnabled();
    if (dom.soundIconOn) dom.soundIconOn.classList.toggle("hidden", !on);
    if (dom.soundIconOff) dom.soundIconOff.classList.toggle("hidden", on);
    if (dom.soundToggleLabel) dom.soundToggleLabel.textContent = on ? "音效开" : "已静音";
    if (dom.soundToggleBtn) dom.soundToggleBtn.classList.toggle("sound-btn--muted", !on);
  }

  function updateLedClock(force = false) {
    const now = Bobby.clock.now();
    const [hh, mm] = Bobby.clock.format(now).split(":");
    if (dom.clockHh) dom.clockHh.textContent = hh;
    if (dom.clockMm) dom.clockMm.textContent = mm;
    Bobby.moments.updateTime(now, hh + ":" + mm, force);
    if (Storage.getScenePreference() === "auto" &&
        dom.classroomScene.dataset.sceneId !== resolveSceneByTime()) {
      applyScene("auto");
    }
  }

  function handleClockClick() {
    if (runtime.isFeeding) return;
    Sound.clock();
    const now = Bobby.clock.now();
    const line = Bobby.moments.clockReply(now);
    Bobby.interaction.showSpeechBubble(line);
    Bobby.interaction.triggerBobbyAnim("bobby-nod");
    runtime.hasShownIdleSinceLastFeed = false;
    Bobby.state.scheduleIdleStateLine();
  }

  function bindEvents() {
    if (dom.classroomLedClock) {
      dom.classroomLedClock.addEventListener("click", handleClockClick);
    }
    if (dom.sceneSwitcherBtn && dom.sceneMenu) {
      dom.sceneSwitcherBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const willOpen = dom.sceneMenu.classList.contains("hidden");
        dom.sceneMenu.classList.toggle("hidden", !willOpen);
        dom.sceneSwitcherBtn.setAttribute("aria-expanded", String(willOpen));
      });
      document.addEventListener("click", (e) => {
        if (!dom.sceneMenu.classList.contains("hidden") &&
            !dom.sceneMenu.contains(e.target) &&
            !dom.sceneSwitcherBtn.contains(e.target)) {
          dom.sceneMenu.classList.add("hidden");
          dom.sceneSwitcherBtn.setAttribute("aria-expanded", "false");
        }
      });
    }

    if (dom.soundToggleBtn) {
      dom.soundToggleBtn.addEventListener("click", () => {
        const next = !Storage.getSoundEnabled();
        Storage.setSoundEnabled(next);
        updateSoundButtonUI();
        if (next) Sound.toggle();
      });
    }
  }

  return { bindEvents, applyScene, updateSoundButtonUI, updateLedClock };
})();
