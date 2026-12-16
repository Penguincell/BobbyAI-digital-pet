Bobby.state = (function () {
  const Config = window.BobbyConfig;
  const Storage = window.BobbyStorage;
  const Sound = window.BobbySound;
  const { dom, runtime } = Bobby;

  function renderStatusBars(appliedDelta = null) {
    const state = Storage.getState();
    const { max, meta } = Config.STATE_CONFIG;
    dom.statusBarsList.innerHTML = "";

    meta.forEach((m) => {
      const val = state[m.key];
      const pct = Math.round((val / max) * 100);
      const level = Storage.mapValueToLevel(val);
      const diff = appliedDelta ? appliedDelta[m.key] : 0;

      const wrap = document.createElement("div");
      wrap.className = "status-item";
      wrap.innerHTML = `
        <div class="status-item-head">
          <span class="status-item-label">
            <span class="status-icon-badge" style="background:${m.iconTint || "rgba(201, 151, 76, 0.16)"}">${m.iconSvg || ""}</span>
            ${m.label}
          </span>
          <span class="status-item-val">${val}/${max} · ${level}</span>
        </div>
        <div class="status-track">
          <div class="status-fill" style="width:${pct}%; background:${m.color};"></div>
        </div>
      `;

      if (diff && diff !== 0) {
        const badge = document.createElement("span");
        badge.className = `delta-float ${diff > 0 ? "delta-float--pos" : "delta-float--neg"}`;
        badge.textContent = diff > 0 ? `+${diff}` : `${diff}`;
        wrap.appendChild(badge);
      }

      dom.statusBarsList.appendChild(wrap);
    });

    renderChatMiniStatus(state);
    Bobby.interaction.syncBobbyMoodPosture(state);
  }

  function renderChatMiniStatus(state) {
    if (!dom.chatMiniStatus) return;
    const s = state || Storage.getState();
    dom.chatMiniStatus.innerHTML = Config.STATE_CONFIG.meta
      .map((m) => `<span>${m.label} ${Storage.mapValueToLevel(s[m.key])}</span>`)
      .join(" · ");
  }

  function pickStateLine(state) {
    const matched = Config.STATE_LINES.filter((entry) => entry.condition(state));
    if (matched.length > 0) {
      return matched[Math.floor(Math.random() * matched.length)].text;
    }
    const normal = Config.NORMAL_IDLE_LINES;
    return normal[Math.floor(Math.random() * normal.length)];
  }

  function scheduleIdleStateLine() {
    clearTimeout(runtime.idleTimer);
    if (runtime.currentView !== "home" || Bobby.singing.isSingingNow()) return;

    runtime.idleTimer = setTimeout(() => {
      if (runtime.currentView !== "home" || runtime.isFeeding || Bobby.singing.isSingingNow()) return;
      if (runtime.hasShownIdleSinceLastFeed) return;
      runtime.hasShownIdleSinceLastFeed = true;
      const line = pickStateLine(Storage.getState());
      Bobby.interaction.showSpeechBubble(line);
    }, Config.IDLE_TRIGGER_MS);
  }

  function bindEvents() {
    dom.resetStateBtn.addEventListener("click", () => {
      Sound.feed();
      Storage.resetState();
      renderStatusBars();
      Bobby.interaction.showSpeechBubble("状态重置完了！精神焕发，重新开始上课！", { isHappy: true });
      runtime.hasShownIdleSinceLastFeed = false;
      scheduleIdleStateLine();
    });
  }

  return { bindEvents, renderStatusBars, scheduleIdleStateLine, renderChatMiniStatus, pickStateLine };
})();
