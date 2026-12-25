(function () {
  const Config = window.BobbyConfig;
  const Storage = window.BobbyStorage;
  const { runtime } = Bobby;

  function init() {
    Bobby.cacheDom();
    Bobby.scene.applyScene(Storage.getScenePreference());
    Bobby.scene.updateSoundButtonUI();

    Bobby.blackboard.renderChalkboard(0, { animateWipe: false });
    Bobby.blackboard.startChalkboardAutoCycle();
    Bobby.interaction.startBobbyAmbientLoop();

    Bobby.feeding.renderFeedCards();
    Bobby.state.renderStatusBars();
    Bobby.bookshelf.renderBooksShowcase();
    Bobby.pranks.renderPrankShelf();
    Bobby.chat.renderQuickPrompts();
    runtime.activeSessionId = Storage.getActiveSessionId();
    Bobby.sessions.renderSessionList();
    Bobby.sessions.syncAskModeForCurrentSession();
    Bobby.chat.updateModeBadges();
    Bobby.state.bindEvents();
    Bobby.interaction.bindEvents();
    Bobby.bookshelf.bindEvents();
    Bobby.pranks.bindEvents();
    Bobby.singing.bindEvents();
    Bobby.blackboard.bindEvents();
    Bobby.scene.bindEvents();
    Bobby.mahjong.bindEvents();
    Bobby.classboard.bindEvents();
    Bobby.redpacket.bindEvents();
    Bobby.escape.bindEvents();
    Bobby.fanpai.bindEvents();
    Bobby.complex.bindEvents();
    Bobby.chalktoss.bindEvents();
    Bobby.w2048.bindEvents();
    Bobby.settings.bindEvents();
    Bobby.sessions.bindEvents();
    Bobby.chat.bindEvents();
    Bobby.mobile.bindEvents();
    Bobby.collection.bindEvents();
    Bobby.moments.init();
    if (Bobby.scene3d && typeof Bobby.scene3d.init === "function") {
      Bobby.scene3d.init();
    }

    // 连续未访问 >= 2 天判断
    const visitInfo = Storage.checkAndUpdateLastVisit();
    if (visitInfo.isAbsent) {
      const { appliedDelta } = Storage.updateState(Config.ABSENCE_RULE.delta);
      Bobby.state.renderStatusBars(appliedDelta);
      Bobby.interaction.showSpeechBubble(Config.ABSENCE_RULE.getReaction(visitInfo.days));
      runtime.hasShownIdleSinceLastFeed = false;
      Bobby.state.scheduleIdleStateLine();
    } else {
      // 初次/重新打开首页立即触发状态文案
      Bobby.interaction.showSpeechBubble(Bobby.moments.timeLine(Bobby.clock.now()) || Bobby.state.pickStateLine(Storage.getState()));
      runtime.hasShownIdleSinceLastFeed = true;
    }
  }

  document.addEventListener("DOMContentLoaded", init);
})();
