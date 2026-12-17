/**
 * localStorage 持久化、状态管理与连续未访问检测
 */
window.BobbyStorage = (function () {
  const KEYS = {
    API_OFFLINE: "bobby_api_offline",
    API_PROVIDER: "bobby_api_provider",
    API_KEY: "bobby_api_key",
    API_BASE_URL: "bobby_api_base_url",
    API_MODEL: "bobby_api_model",
    API_THINKING: "bobby_api_thinking",
    CHAT_HISTORY: "bobby_chat_history",
    CHAT_SESSIONS: "bobby_chat_sessions",
    ACTIVE_SESSION_ID: "bobby_active_session_id",
    SCENE_ID: "bobby_scene_id",
    SCENE_EXPLICIT: "bobby_scene_explicit",
    SOUND_ENABLED: "bobby_sound_enabled",
    MAHJONG_STATS: "bobby_mahjong_stats",
    CLASS_REVIEWS: "bobby_class_reviews",
    REDPACKET_STATS: "bobby_redpacket_stats",
    COLLECTION: "bobby_collection",
    STATE: "bobby_state",
    FEED_LOG: "bobby_feed_log",
    LAST_VISIT: "bobby_last_visit",
    USAGE_STATS: "bobby_usage_stats"
  };

  const MAX_HISTORY_MESSAGES = 40; // 单会话保留最近 20 轮（user + assistant）
  const MAX_SESSIONS = 50;         // 最多保存 50 条历史会话
  const MAX_FEED_LOG = 50;
  let draftSession = null;         // 仅存于内存的空白新会话；首次提问后才写入历史

  function safeParse(raw, fallback) {
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  // ---------- 情绪状态 ----------
  function getCollection() {
    return safeParse(localStorage.getItem(KEYS.COLLECTION), {});
  }

  function saveCollection(entries) {
    localStorage.setItem(KEYS.COLLECTION, JSON.stringify(entries));
  }

  function getState() {
    const cfg = window.BobbyConfig.STATE_CONFIG;
    const saved = safeParse(localStorage.getItem(KEYS.STATE), null);
    if (!saved || typeof saved !== "object") {
      return { ...cfg.initial };
    }
    return {
      energy: clamp(Number(saved.energy ?? cfg.initial.energy), cfg.min, cfg.max),
      mood: clamp(Number(saved.mood ?? cfg.initial.mood), cfg.min, cfg.max),
      inspiration: clamp(Number(saved.inspiration ?? cfg.initial.inspiration), cfg.min, cfg.max),
      patience: clamp(Number(saved.patience ?? cfg.initial.patience), cfg.min, cfg.max)
    };
  }

  function saveState(state) {
    localStorage.setItem(KEYS.STATE, JSON.stringify(state));
  }

  function updateState(delta) {
    const cfg = window.BobbyConfig.STATE_CONFIG;
    const current = getState();
    const next = { ...current };
    const appliedDelta = {};

    if (delta && typeof delta === "object") {
      Object.keys(delta).forEach((key) => {
        if (key in current) {
          const updated = clamp(current[key] + Number(delta[key] || 0), cfg.min, cfg.max);
          appliedDelta[key] = updated - current[key];
          next[key] = updated;
        }
      });
    }

    saveState(next);
    return { nextState: next, appliedDelta };
  }

  function resetState() {
    const initial = { ...window.BobbyConfig.STATE_CONFIG.initial };
    saveState(initial);
    return initial;
  }

  function mapValueToLevel(val) {
    const { lowMax, midMax } = window.BobbyConfig.STATE_CONFIG.levels;
    if (val <= lowMax) return "低";
    if (val <= midMax) return "一般";
    return "高";
  }

  function buildStateSummaryText(state) {
    const s = state || getState();
    return [
      `- 精力：${mapValueToLevel(s.energy)}`,
      `- 心情：${mapValueToLevel(s.mood)}`,
      `- 灵感：${mapValueToLevel(s.inspiration)}`,
      `- 耐心：${mapValueToLevel(s.patience)}`,
      "请自然地将上述状态体现在语气与节奏中，不要直接报出状态标签或数字，且绝不影响数学推导的严谨与准确。"
    ].join("\n");
  }

  // ---------- 投喂记录 ----------
  function getFeedLog() {
    return safeParse(localStorage.getItem(KEYS.FEED_LOG), []);
  }

  function appendFeedLog(itemId, itemName) {
    const log = getFeedLog();
    log.push({
      itemId,
      itemName,
      time: new Date().toISOString()
    });
    const trimmed = log.slice(-MAX_FEED_LOG);
    localStorage.setItem(KEYS.FEED_LOG, JSON.stringify(trimmed));
    return trimmed;
  }

  // ---------- 连续未访问判断 ----------
  function getTodayString() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function checkAndUpdateLastVisit() {
    const today = getTodayString();
    const last = localStorage.getItem(KEYS.LAST_VISIT);
    let diffDays = 0;

    if (last && /^\d{4}-\d{2}-\d{2}$/.test(last)) {
      const lastDate = new Date(`${last}T00:00:00`);
      const todayDate = new Date(`${today}T00:00:00`);
      diffDays = Math.floor((todayDate - lastDate) / (1000 * 60 * 60 * 24));
    }

    localStorage.setItem(KEYS.LAST_VISIT, today);
    const minDays = window.BobbyConfig.ABSENCE_RULE.minDays;
    return {
      isAbsent: diffDays >= minDays,
      days: diffDays,
      previousVisit: last
    };
  }

  // ---------- API 配置 ----------
  // 旧版只存一套配置，首次读取时只归给当时选中的服务商。
  function getApiConfig(provider) {
    const active = localStorage.getItem(KEYS.API_PROVIDER) || "deepseek";
    if (localStorage.getItem(KEYS.API_KEY) !== null) {
      localStorage.setItem("bobby_api_config_" + active, JSON.stringify({
        apiKey: localStorage.getItem(KEYS.API_KEY),
        baseUrl: localStorage.getItem(KEYS.API_BASE_URL),
        model: localStorage.getItem(KEYS.API_MODEL),
        thinking: localStorage.getItem(KEYS.API_THINKING)
      }));
      localStorage.removeItem(KEYS.API_KEY);
      localStorage.removeItem(KEYS.API_BASE_URL);
      localStorage.removeItem(KEYS.API_MODEL);
      localStorage.removeItem(KEYS.API_THINKING);
    }
    provider = provider || active;
    const preset = window.BobbyConfig.API_PROVIDERS[provider];
    const saved = safeParse(localStorage.getItem("bobby_api_config_" + provider), {});
    const apiKey = saved.apiKey || "";
    const offline = localStorage.getItem(KEYS.API_OFFLINE) === "true";
    return {
      provider, apiKey, offline,
      baseUrl: saved.baseUrl || preset.defaultBaseUrl,
      model: saved.model || preset.defaultModel,
      thinking: saved.thinking || "enabled",
      isConfigured: !offline && Boolean(apiKey)
    };
  }

  function saveApiConfig({ provider, ...config }) {
    localStorage.setItem("bobby_api_config_" + provider, JSON.stringify(config));
    localStorage.setItem(KEYS.API_PROVIDER, provider);
    localStorage.removeItem(KEYS.API_OFFLINE);
  }

  function useOfflineMode() {
    localStorage.setItem(KEYS.API_OFFLINE, "true");
  }

  function clearApiKey() {
    for (const provider of Object.keys(window.BobbyConfig.API_PROVIDERS)) {
      const key = "bobby_api_config_" + provider;
      const config = safeParse(localStorage.getItem(key), {});
      if (config.apiKey) {
        delete config.apiKey;
        localStorage.setItem(key, JSON.stringify(config));
      }
    }
    localStorage.removeItem(KEYS.API_KEY);
  }

  // ---------- 多会话历史管理（兼容迁移旧单会话记录） ----------
  function makeSessionId() {
    return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function makeFallbackTitle(text) {
    const cleaned = String(text || "")
      .replace(/\$+/g, "")
      .replace(/\\(frac|lim|int|sum|left|right|cdot|times|mathrm|mathbf|det|sin|cos|tan|ln|log)/g, "$1")
      .replace(/[{}]/g, "")
      .replace(/\s+/g, " ")
      .trim();
    if (!cleaned) return "新对话";
    return cleaned.length > 16 ? `${cleaned.slice(0, 15)}…` : cleaned;
  }

  function getSessions() {
    let list = safeParse(localStorage.getItem(KEYS.CHAT_SESSIONS), null);
    if (!Array.isArray(list)) {
      list = [];
      // 兼容迁移旧版 bobby_chat_history
      const legacy = safeParse(localStorage.getItem(KEYS.CHAT_HISTORY), []);
      if (Array.isArray(legacy) && legacy.length > 0) {
        const firstUser = legacy.find((m) => m.role === "user");
        const migrated = {
          id: makeSessionId(),
          title: makeFallbackTitle(firstUser ? firstUser.content : "历史答疑记录"),
          titleGenerated: true,
          createdAt: Date.now() - 1000,
          updatedAt: Date.now(),
          messages: legacy.slice(-MAX_HISTORY_MESSAGES)
        };
        list.push(migrated);
        localStorage.setItem(KEYS.CHAT_SESSIONS, JSON.stringify(list));
        localStorage.setItem(KEYS.ACTIVE_SESSION_ID, migrated.id);
      }
    }
    // 兼容旧版本：没有消息的“空白窗口”不进入历史，也不再持久化
    const nonEmpty = list.filter((s) => Array.isArray(s.messages) && s.messages.length > 0);
    if (nonEmpty.length !== list.length) {
      list = nonEmpty;
      saveSessions(list);
    }
    return list.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
  }

  function saveSessions(sessions) {
    const trimmed = (sessions || [])
      .slice(0, MAX_SESSIONS)
      .map((s) => ({
        ...s,
        messages: Array.isArray(s.messages) ? s.messages.slice(-MAX_HISTORY_MESSAGES) : []
      }));
    localStorage.setItem(KEYS.CHAT_SESSIONS, JSON.stringify(trimmed));
    return trimmed;
  }

  function getActiveSessionId() {
    const saved = localStorage.getItem(KEYS.ACTIVE_SESSION_ID);
    const sessions = getSessions();
    if (saved && (sessions.some((s) => s.id === saved) || (draftSession && draftSession.id === saved))) {
      return saved;
    }
    if (draftSession) {
      localStorage.setItem(KEYS.ACTIVE_SESSION_ID, draftSession.id);
      return draftSession.id;
    }
    if (sessions.length > 0) {
      localStorage.setItem(KEYS.ACTIVE_SESSION_ID, sessions[0].id);
      return sessions[0].id;
    }
    const created = createDraftSession();
    return created.id;
  }

  function setActiveSessionId(id) {
    if (id) {
      localStorage.setItem(KEYS.ACTIVE_SESSION_ID, id);
      if (draftSession && draftSession.id !== id) {
        draftSession = null;
      }
    }
  }

  function getSession(id) {
    const sessions = getSessions();
    const saved = sessions.find((s) => s.id === id);
    if (saved) return saved;
    return draftSession && draftSession.id === id ? draftSession : null;
  }

  function createDraftSession({ title = "新对话" } = {}) {
    const now = Date.now();
    draftSession = {
      id: makeSessionId(),
      title,
      titleGenerated: false,
      createdAt: now,
      updatedAt: now,
      messages: []
    };
    localStorage.setItem(KEYS.ACTIVE_SESSION_ID, draftSession.id);
    return draftSession;
  }

  function createSession({ title = "新对话" } = {}) {
    const sessions = getSessions();
    const now = Date.now();
    const sess = {
      id: makeSessionId(),
      title,
      titleGenerated: false,
      createdAt: now,
      updatedAt: now,
      messages: []
    };
    sessions.unshift(sess);
    saveSessions(sessions);
    setActiveSessionId(sess.id);
    return sess;
  }

  function updateSessionMessages(id, messages) {
    const sessions = getSessions();
    const idx = sessions.findIndex((s) => s.id === id);
    const trimmedMsgs = (messages || []).slice(-MAX_HISTORY_MESSAGES);
    if (idx === -1) {
      const now = Date.now();
      const firstUser = trimmedMsgs.find((m) => m.role === "user");
      const draft = draftSession && draftSession.id === id ? draftSession : null;
      const created = {
        id: id || makeSessionId(),
        title: makeFallbackTitle(firstUser ? firstUser.content : "新对话"),
        titleGenerated: false,
        createdAt: draft ? draft.createdAt : now,
        updatedAt: now,
        messages: trimmedMsgs
      };
      if (draft) draftSession = null;
      sessions.unshift(created);
      saveSessions(sessions);
      setActiveSessionId(created.id);
      return created;
    }
    const target = sessions[idx];
    target.messages = trimmedMsgs;
    target.updatedAt = Date.now();
    if (!target.titleGenerated && target.title === "新对话") {
      const firstUser = trimmedMsgs.find((m) => m.role === "user");
      if (firstUser) {
        target.title = makeFallbackTitle(firstUser.content);
      }
    }
    sessions.splice(idx, 1);
    sessions.unshift(target);
    saveSessions(sessions);
    return target;
  }

  function updateSessionTitle(id, title, { generated = true } = {}) {
    const cleanTitle = String(title || "").trim();
    if (!cleanTitle) return null;
    const sessions = getSessions();
    const target = sessions.find((s) => s.id === id);
    if (!target) return null;
    target.title = cleanTitle.slice(0, 24);
    target.titleGenerated = generated;
    saveSessions(sessions);
    return target;
  }

  function deleteSession(id) {
    let sessions = getSessions().filter((s) => s.id !== id);
    if (draftSession && draftSession.id === id) draftSession = null;
    saveSessions(sessions);
    const activeId = localStorage.getItem(KEYS.ACTIVE_SESSION_ID);
    const activeIsDraft = Boolean(draftSession && draftSession.id === activeId);
    if (activeId === id || (!activeIsDraft && !sessions.some((s) => s.id === activeId))) {
      if (sessions.length > 0) {
        setActiveSessionId(sessions[0].id);
        return sessions[0];
      }
      return createDraftSession();
    }
    return getSession(activeId);
  }

  // 兼容旧单会话接口（默认指向当前活动会话）
  function getChatHistory() {
    const active = getSession(getActiveSessionId());
    return active && Array.isArray(active.messages) ? active.messages : [];
  }

  function saveChatHistory(messages) {
    const updated = updateSessionMessages(getActiveSessionId(), messages);
    return updated ? updated.messages : [];
  }

  function clearChatHistory() {
    const id = getActiveSessionId();
    const sessions = getSessions().filter((s) => s.id !== id);
    saveSessions(sessions);
    const now = Date.now();
    draftSession = {
      id,
      title: "新对话",
      titleGenerated: false,
      createdAt: now,
      updatedAt: now,
      messages: []
    };
    localStorage.setItem(KEYS.ACTIVE_SESSION_ID, id);
  }

  // ---------- 场景与音效偏好 ----------
  function getScenePreference() {
    const saved = localStorage.getItem(KEYS.SCENE_ID);
    const valid = ["nigang-day", "nigang-night", "auto"];
    if (valid.includes(saved)) {
      // 旧版首次启动会把默认值写成 nigang-day；没有显式选过场景时一次性迁移到随时间切换
      if (saved === "nigang-day" && localStorage.getItem(KEYS.SCENE_EXPLICIT) !== "true") {
        localStorage.setItem(KEYS.SCENE_ID, "auto");
        return "auto";
      }
      return saved;
    }
    localStorage.setItem(KEYS.SCENE_ID, "auto");
    return "auto";
  }

  function setScenePreference(sceneId, { explicit = true } = {}) {
    const valid = ["nigang-day", "nigang-night", "auto"];
    const next = valid.includes(sceneId) ? sceneId : "auto";
    localStorage.setItem(KEYS.SCENE_ID, next);
    if (explicit) localStorage.setItem(KEYS.SCENE_EXPLICIT, "true");
  }

  function getSoundEnabled() {
    const raw = localStorage.getItem(KEYS.SOUND_ENABLED);
    return raw === null ? true : raw === "true";
  }

  function setSoundEnabled(enabled) {
    localStorage.setItem(KEYS.SOUND_ENABLED, enabled ? "true" : "false");
  }

  // ---------- 期望值麻将桌娱乐积分 ----------
  function getMahjongStats() {
    const fallback = {
      chips: 1000,
      bobbyLost: 200, // 经典梗：每天先输两百打底
      rounds: 0,
      wins: 0,
      losses: 0,
      netProfit: 0
    };
    const saved = safeParse(localStorage.getItem(KEYS.MAHJONG_STATS), fallback);
    return { ...fallback, ...saved };
  }

  function saveMahjongStats(stats) {
    localStorage.setItem(KEYS.MAHJONG_STATS, JSON.stringify(stats));
    return stats;
  }

  // ---------- 电子班牌匿名教师评价 ----------
  function getClassReviews() {
    const defaults = [
      { text: "讲课思路绝了，就是 12:15 下课回回拖到 12:40！", time: "昨天 12:42" },
      { text: "老师还没女朋友，怎么不算年轻老师？", time: "昨天 17:10" }
    ];
    const saved = safeParse(localStorage.getItem(KEYS.CLASS_REVIEWS), null);
    return Array.isArray(saved) && saved.length > 0 ? saved : defaults;
  }

  function addClassReview(text) {
    const list = getClassReviews();
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, "0");
    const mm = String(now.getMinutes()).padStart(2, "0");
    list.unshift({ text: String(text || "").trim().slice(0, 60), time: `今天 ${hh}:${mm}` });
    const trimmed = list.slice(0, 12);
    localStorage.setItem(KEYS.CLASS_REVIEWS, JSON.stringify(trimmed));
    return trimmed;
  }

  // ---------- 抢红包拼手速战绩 ----------
  function getRedPacketStats() {
    const fallback = { wins: 0, losses: 0, bestMs: null, totalMs: 0, timedRounds: 0 };
    const saved = safeParse(localStorage.getItem(KEYS.REDPACKET_STATS), fallback);
    return { ...fallback, ...saved };
  }

  function saveRedPacketStats(stats) {
    localStorage.setItem(KEYS.REDPACKET_STATS, JSON.stringify(stats));
    return stats;
  }

  // ---------- API 调用与 Token 用量统计 ----------
  function getUsageStats() {
    const fallback = { calls: 0, promptTokens: 0, completionTokens: 0, totalTokens: 0 };
    const saved = safeParse(localStorage.getItem(KEYS.USAGE_STATS), fallback);
    return { ...fallback, ...saved };
  }

  function recordUsage({ promptTokens = 0, completionTokens = 0, totalTokens = 0 } = {}) {
    const stats = getUsageStats();
    const p = Number(promptTokens) || 0;
    const c = Number(completionTokens) || 0;
    const t = Number(totalTokens) || p + c;
    const next = {
      calls: stats.calls + 1,
      promptTokens: stats.promptTokens + p,
      completionTokens: stats.completionTokens + c,
      totalTokens: stats.totalTokens + t
    };
    localStorage.setItem(KEYS.USAGE_STATS, JSON.stringify(next));
    return next;
  }

  return {
    getCollection, saveCollection,
    getState,
    saveState,
    updateState,
    resetState,
    mapValueToLevel,
    buildStateSummaryText,
    getFeedLog,
    appendFeedLog,
    checkAndUpdateLastVisit,
    getApiConfig,
    saveApiConfig,
    clearApiKey,
    useOfflineMode,
    getChatHistory,
    saveChatHistory,
    clearChatHistory,
    getSessions,
    getActiveSessionId,
    setActiveSessionId,
    getSession,
    createSession,
    createDraftSession,
    updateSessionMessages,
    updateSessionTitle,
    deleteSession,
    makeFallbackTitle,
    getScenePreference,
    setScenePreference,
    getSoundEnabled,
    setSoundEnabled,
    getMahjongStats,
    saveMahjongStats,
    getClassReviews,
    addClassReview,
    getRedPacketStats,
    saveRedPacketStats,
    getUsageStats,
    recordUsage
  };
})();
