Bobby.scene = (function () {
  const Config = window.BobbyConfig;
  const Storage = window.BobbyStorage;
  const Sound = window.BobbySound;
  const { dom, runtime } = Bobby;

  function resolveSceneByTime() {
    const now = new Date();
    const hour = now.getHours();
    if (hour >= 18 || hour < 6) return "nigang-night";
    if (hour >= 11 && hour < 14 && !Bobby.moments.lunchLine(now)) return "nigang-courtyard";
    return "nigang-day";
  }

  function applyScene(prefId) {
    const scenes = Config.SCENES || [];
    const pref = scenes.find((s) => s.id === prefId) || scenes[0];
    if (!pref) return;

    const effectiveId = pref.id === "auto" ? resolveSceneByTime() : pref.id;
    const effective = scenes.find((s) => s.id === effectiveId) || scenes[0];

    if (dom.classroomBackdrop && effective.image) {
      dom.classroomBackdrop.style.backgroundImage = `url("${effective.image}")`;
    }
    if (dom.classroomScene) {
      dom.classroomScene.dataset.sceneTheme = effective.theme || "afternoon";
      dom.classroomScene.dataset.sceneId = effective.id || "afternoon";
      if (effective.layout) {
        Object.entries(effective.layout).forEach(([k, v]) => {
          dom.classroomScene.style.setProperty(k, v);
        });
      }
    }
    if (dom.sceneSwitcherLabel) {
      dom.sceneSwitcherLabel.textContent = pref.id === "auto" ? `自动·${effective.label}` : pref.label;
    }

    Storage.setScenePreference(pref.id);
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
        applyScene(sc.id);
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

  function updateLedClock() {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    if (dom.clockHh) dom.clockHh.textContent = hh;
    if (dom.clockMm) dom.clockMm.textContent = mm;
    Bobby.moments.updateLunch(now, hh + ":" + mm);
    if (Storage.getScenePreference() === "auto" &&
        dom.classroomScene.dataset.sceneId !== resolveSceneByTime()) {
      applyScene("auto");
    }
  }

  function handleClockClick() {
    if (runtime.isFeeding) return;
    Sound.clock();
    const now = new Date();
    const h = now.getHours();
    let line = Bobby.moments.lunchLine(now);
    if (line) {
      line = Bobby.moments.remind(now, line);
    } else if (h >= 22 || h < 5) {
      line = `都 ${String(h).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")} 了还熬夜刷题呢？别学我昨晚打麻将两点才睡，早点歇着儿吧！`;
    } else if (h >= 6 && h < 9) {
      line = "学校排课真不好，别的理重都是下午数学课，就我们是第一节课，都困死了~ 赶紧醒醒神！";
    } else {
      line = `瞅啥表呢，现在才 ${String(h).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}！没到下课点儿，接着听我讲！`;
    }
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
