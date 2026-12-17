Bobby.settings = (function () {
  const Config = window.BobbyConfig;
  const Storage = window.BobbyStorage;
  const { dom, runtime } = Bobby;

  function setThinkingTab(value) {
    const v = value === "disabled" ? "disabled" : "enabled";
    runtime.selectedThinking = v;
    if (dom.thinkingTabs) {
      dom.thinkingTabs.forEach((tab) => {
        tab.classList.toggle("active", tab.dataset.thinking === v);
      });
    }
  }

  function selectProviderTab(provider) {
    runtime.selectedProvider = provider;
    dom.providerTabs.forEach((tab) => {
      tab.classList.toggle("active", tab.dataset.provider === provider);
    });
    // 思考模式只有 DeepSeek 有，Claude 面板里收起来
    if (dom.apiThinkingGroup) {
      dom.apiThinkingGroup.classList.toggle("hidden", provider !== "deepseek");
    }
    const preset = Config.API_PROVIDERS[provider] || Config.API_PROVIDERS.deepseek;
    dom.apiBaseUrl.placeholder = preset.defaultBaseUrl;
    dom.apiModelId.placeholder = preset.defaultModel;

    const cfg = Storage.getApiConfig(provider);
    dom.apiBaseUrl.value = cfg.baseUrl;
    dom.apiKeyInput.value = cfg.apiKey;
    dom.apiModelId.value = cfg.model;
    setThinkingTab(cfg.thinking);
    dom.apiFormError.classList.add("hidden");
  }

  function openApiModal({ blurChat = false } = {}) {
    selectProviderTab(Storage.getApiConfig().provider);
    dom.apiHelpPanel.classList.add("hidden");

    if (blurChat && runtime.currentView === "chat") {
      dom.chatShell.classList.add("chat-shell--blurred");
    }
    dom.apiModalBackdrop.classList.remove("hidden");
  }

  function closeApiModal() {
    dom.apiKeyInput.value = "";
    dom.apiModalBackdrop.classList.add("hidden");
    dom.chatShell.classList.remove("chat-shell--blurred");
  }

  function applyMode() {
    if (runtime.isGenerating) Bobby.chat.stopGenerating();
    Bobby.chat.updateModeBadges();
    closeApiModal();
    if (runtime.currentView === "chat") {
      if (!Storage.getChatHistory().length) Bobby.chat.renderChatHistory();
      dom.chatInput.focus();
    }
  }

  function switchOffline() {
    Storage.useOfflineMode();
    applyMode();
  }

  function handleSaveApiConfig(event) {
    event.preventDefault();
    const baseUrl = dom.apiBaseUrl.value.trim();
    const apiKey = dom.apiKeyInput.value.trim();
    const model = dom.apiModelId.value.trim();

    if (!baseUrl || !apiKey || !model) {
      dom.apiFormError.textContent = "请完整填写 Base URL、API Key 和 Model ID（或点击左侧「先不接，离线唠两句」）。";
      dom.apiFormError.classList.remove("hidden");
      return;
    }

    Storage.saveApiConfig({
      provider: runtime.selectedProvider,
      baseUrl,
      apiKey,
      model,
      thinking: runtime.selectedThinking
    });
    applyMode();
  }

  function bindEvents() {
    dom.homeOpenSettingsBtn.addEventListener("click", () => openApiModal({ blurChat: false }));
    dom.openApiModalBtn.addEventListener("click", () => openApiModal({ blurChat: true }));
    dom.apiHelpToggleBtn.addEventListener("click", () => {
      dom.apiHelpPanel.classList.toggle("hidden");
    });

    dom.apiModalCloseBtn.addEventListener("click", () => {
      runtime.offlineAcknowledged = true;
      closeApiModal();
    });

    dom.offlineModeBtn.addEventListener("click", switchOffline);
    dom.clearApiKeyBtn.addEventListener("click", () => {
      Storage.clearApiKey();
      dom.apiKeyInput.value = "";
      switchOffline();
    });

    dom.providerTabs.forEach((tab) => {
      tab.addEventListener("click", () => {
        if (runtime.selectedProvider !== tab.dataset.provider) selectProviderTab(tab.dataset.provider);
      });
    });

    // 修改接口时不沿用原地址的密钥。
    dom.apiBaseUrl.addEventListener("input", () => {
      dom.apiKeyInput.value = "";
    });

    dom.thinkingTabs.forEach((tab) => {
      tab.addEventListener("click", () => setThinkingTab(tab.dataset.thinking));
    });

    dom.apiConfigForm.addEventListener("submit", handleSaveApiConfig);
  }

  return { bindEvents, openApiModal, closeApiModal };
})();
