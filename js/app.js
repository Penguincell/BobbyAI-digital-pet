window.Bobby = (function () {
  // ---------- 运行时状态 ----------
  const runtime = {
    currentView: "home", // "home" | "chat"
    isFeeding: false,
    consecutiveFeedTotal: 0,
    consecutiveSameCount: 0,
    lastFedItemId: null,
    idleTimer: null,
    hasShownIdleSinceLastFeed: false,
    offlineAcknowledged: false, // 用户在未接 API 时选择了“离线唠两句”
    isGenerating: false,
    abortController: null,
    thinkingTimer: null,
    thinkingSeconds: 0,
    selectedProvider: "deepseek",
    selectedThinking: "enabled",
    // 多会话 & 提问模式开关
    activeSessionId: null,
    previousSessionId: null,    // 刚从哪个非空会话切到“开启新问题”，方便点回“继续追问”时秒切回去
    askMode: null,              // "followup" | "new" | null（空窗口两端均不选中；有对话的窗口默认继续追问）
    lastChosenAskMode: null,    // 记录最近一次主动选择/默认拨向的模式
    titleGeneratingIds: new Set(),
    // Bobby 点击连击与去重
    bobbyClickCombo: 0,
    bobbyLastClickAt: 0,
    lastBobbyLine: "",
    // 动态黑板 & 氛围动效
    chalkboardIdx: 0,
    chalkboardTimer: null,
    birthdayBoardTimer: null,
    bobbyAmbientTimer: null,
    bobbyTransformTimer: null,
    // 时钟定时器
    clockTimer: null
  };

  // ---------- DOM 引用 ----------
  const dom = {};

  function cacheDom() {
    dom.homeView = document.getElementById("home-view");
    dom.chatView = document.getElementById("chat-view");
    dom.homeApiPill = document.getElementById("home-api-pill");
    dom.homeOpenSettingsBtn = document.getElementById("home-open-settings-btn");

    dom.classroomScene = document.getElementById("classroom-scene");
    dom.classroomBackdrop = document.getElementById("classroom-backdrop");
    dom.sceneSwitcherBtn = document.getElementById("scene-switcher-btn");
    dom.sceneSwitcherLabel = document.getElementById("scene-switcher-label");
    dom.sceneMenu = document.getElementById("scene-menu");
    dom.soundToggleBtn = document.getElementById("sound-toggle-btn");
    dom.soundIconOn = document.getElementById("sound-icon-on");
    dom.soundIconOff = document.getElementById("sound-icon-off");
    dom.soundToggleLabel = document.getElementById("sound-toggle-label");
    dom.classroomLedClock = document.getElementById("classroom-led-clock");
    dom.clockHh = document.getElementById("clock-hh");
    dom.clockMm = document.getElementById("clock-mm");
    dom.chalkboardLive = document.getElementById("chalkboard-live");
    dom.chalkboardSvgHost = document.getElementById("chalkboard-svg-host");
    dom.chalkboardBadge = document.getElementById("chalkboard-badge");
    dom.birthdayBoardOverlay = document.getElementById("birthday-board-overlay");

    dom.speechBubble = document.getElementById("bobby-speech-bubble");
    dom.speechText = document.getElementById("bobby-speech-text");
    dom.bobbyCharacterBtn = document.getElementById("bobby-character-btn");
    dom.bobbyPropLayer = document.getElementById("bobby-prop-layer");
    dom.bobbyFxLayer = document.getElementById("bobby-fx-layer");

    dom.feedCardList = document.getElementById("feed-card-list");
    dom.statusBarsList = document.getElementById("status-bars-list");
    dom.statusSidebar = document.getElementById("status-sidebar");
    dom.resetStateBtn = document.getElementById("reset-state-btn");

    dom.weiweiDock = document.getElementById("weiwei-dock");
    dom.weiweiEntryBtn = document.getElementById("weiwei-entry-btn");
    dom.weiweiBooksShelf = document.getElementById("weiwei-books-shelf");
    dom.bookPreviewStage = document.getElementById("book-preview-stage");
    dom.bookPreviewImg = document.getElementById("book-preview-img");
    dom.bookPreviewTitle = document.getElementById("book-preview-title");
    dom.bookPreviewTag = document.getElementById("book-preview-tag");
    dom.bookPreviewTopics = document.getElementById("book-preview-topics");
    dom.prankDock = document.getElementById("prank-dock");
    dom.prankToggleBtn = document.getElementById("prank-toggle-btn");
    dom.prankShelf = document.getElementById("prank-shelf");

    dom.chatShell = document.getElementById("chat-shell");
    dom.chatSidebar = document.getElementById("chat-sidebar");
    dom.chatSidebarBackdrop = document.getElementById("chat-sidebar-backdrop");
    dom.toggleSidebarBtn = document.getElementById("toggle-sidebar-btn");
    dom.newSessionBtn = document.getElementById("new-session-btn");
    dom.sessionList = document.getElementById("session-list");
    dom.sessionCountBadge = document.getElementById("session-count-badge");
    dom.chatSessionHeading = document.getElementById("chat-session-heading");

    dom.backHomeBtn = document.getElementById("back-home-btn");
    dom.chatModeBadge = document.getElementById("chat-mode-badge");
    dom.chatMiniStatus = document.getElementById("chat-mini-status");
    dom.clearChatBtn = document.getElementById("clear-chat-btn");
    dom.openApiModalBtn = document.getElementById("open-api-modal-btn");
    dom.chatMessages = document.getElementById("chat-messages");
    dom.thinkingBar = document.getElementById("thinking-bar");
    dom.thinkingText = document.getElementById("thinking-text");
    dom.quickPromptsBar = document.getElementById("quick-prompts-bar");
    dom.quickPromptsLeft = document.getElementById("quick-prompts-left");
    dom.quickPromptsRight = document.getElementById("quick-prompts-right");

    dom.askModeSwitch = document.getElementById("ask-mode-switch");
    dom.askModeFollowupBtn = document.getElementById("ask-mode-followup-btn");
    dom.askModeNewBtn = document.getElementById("ask-mode-new-btn");
    dom.askModeHint = document.getElementById("ask-mode-hint");

    dom.chatInput = document.getElementById("chat-input");
    dom.sendMsgBtn = document.getElementById("send-msg-btn");
    dom.usageStatsBar = document.getElementById("usage-stats-bar");

    dom.apiModalBackdrop = document.getElementById("api-modal-backdrop");
    dom.apiHelpToggleBtn = document.getElementById("api-help-toggle-btn");
    dom.apiHelpPanel = document.getElementById("api-help-panel");
    dom.apiModalCloseBtn = document.getElementById("api-modal-close-btn");
    dom.apiConfigForm = document.getElementById("api-config-form");
    dom.providerTabs = document.querySelectorAll(".provider-tab");
    dom.thinkingTabs = document.querySelectorAll(".think-tab");
    dom.apiThinkingGroup = document.getElementById("api-thinking-group");
    dom.apiBaseUrl = document.getElementById("api-base-url");
    dom.apiKeyInput = document.getElementById("api-key-input");
    dom.apiModelId = document.getElementById("api-model-id");
    dom.apiFormError = document.getElementById("api-form-error");
    dom.offlineModeBtn = document.getElementById("offline-mode-btn");
    dom.clearApiKeyBtn = document.getElementById("clear-api-key-btn");
    dom.songLyricBanner = document.getElementById("song-lyric-banner");
    dom.songPlayerBar = document.getElementById("song-player-bar");
    dom.songPlayerTime = document.getElementById("song-player-time");
    dom.songStopBtn = document.getElementById("song-stop-btn");
  }
  // 只有占用主教室的游戏需要在切换时主动退出。
  function closeClassroomGame() {
    if (Bobby.pranks && typeof Bobby.pranks.cancelNoSwearChallenge === "function") {
      Bobby.pranks.cancelNoSwearChallenge();
    }
    const modes = dom.homeView.classList;
    if (modes.contains("is-escape-mode")) Bobby.escape.closeEscapeModal();
    if (modes.contains("is-complex-mode")) Bobby.complex.closeComplex();
    if (modes.contains("is-fanpai-mode")) Bobby.fanpai.closeFanpai();
    if (modes.contains("is-chalktoss-mode")) Bobby.chalktoss.closeChalkToss({ suppressNoSwearFollowup: true });
    clearTimeout(runtime.idleTimer);
  }

  return { runtime, dom, cacheDom, closeClassroomGame };
})();
