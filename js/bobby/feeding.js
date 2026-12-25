Bobby.feeding = (function () {
  const Config = window.BobbyConfig;
  const Storage = window.BobbyStorage;
  const Sound = window.BobbySound;
  const { dom, runtime } = Bobby;

  function renderFeedCards() {
    dom.feedCardList.innerHTML = "";
    Config.FEED_ITEMS.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "feed-card";
      btn.dataset.itemId = item.id;
      btn.innerHTML = `
        <img class="feed-card-img" src="${item.image}" alt="${item.name}" />
        <div class="feed-card-info">
          <div class="feed-card-title">${item.name}</div>
          <div class="feed-card-sub">${item.subtitle || ""}</div>
        </div>
      `;
      btn.addEventListener("click", () => handleFeedClick(item));
      dom.feedCardList.appendChild(btn);
    });
  }

  function setFeedButtonsDisabled(disabled) {
    dom.feedCardList.querySelectorAll(".feed-card").forEach((btn) => {
      btn.disabled = disabled;
    });
  }

  function handleFeedClick(item) {
    if (runtime.isFeeding) return;
    runtime.isFeeding = true;
    runtime.hasShownIdleSinceLastFeed = false;
    clearTimeout(runtime.idleTimer);
    setFeedButtonsDisabled(true);

    // 统计连续投喂次数
    runtime.consecutiveFeedTotal += 1;
    if (runtime.lastFedItemId === item.id) {
      runtime.consecutiveSameCount += 1;
    } else {
      runtime.lastFedItemId = item.id;
      runtime.consecutiveSameCount = 1;
    }

    const limits = Config.FEED_LIMITS;
    const hitLimit =
      runtime.consecutiveFeedTotal > limits.maxConsecutiveTotal ||
      runtime.consecutiveSameCount > limits.maxConsecutiveSame;

    // 联动 3D 模式：投喂煎饼果子 / 元气森林立即触发等比例膨胀与顶棚泄气彩蛋
    if (Bobby.scene3d && typeof Bobby.scene3d.onFeedItem === "function") {
      Bobby.scene3d.onFeedItem(item);
    }

    // 投喂后等待 1~2 秒 Bobby 才作出反应
    Bobby.interaction.showSpeechBubble(`正在递给 Bobby【${item.name}】……`, { isThinking: true });
    const delay =
      limits.responseDelayMinMs +
      Math.floor(Math.random() * (limits.responseDelayMaxMs - limits.responseDelayMinMs));

    setTimeout(() => {
      Storage.appendFeedLog(item.id, item.name);

      if (hitLimit) {
        Sound.combo();
        const { appliedDelta } = Storage.updateState(limits.penaltyDelta);
        Bobby.interaction.showSpeechBubble(limits.penaltyReaction, { isWarning: true });
        Bobby.state.renderStatusBars(appliedDelta);
        // 触发一次上限惩罚后归零计数，避免卡死
        runtime.consecutiveFeedTotal = 0;
        runtime.consecutiveSameCount = 0;
        runtime.lastFedItemId = null;
      } else {
        Sound.feed();
        Bobby.collection.record(item.id, item.reaction);
        const { appliedDelta } = Storage.updateState(item.delta);
        Bobby.interaction.showSpeechBubble(item.reaction, { isHappy: (item.delta?.mood || 0) > 0 });
        Bobby.state.renderStatusBars(appliedDelta);
      }

      Bobby.interaction.triggerBobbyBounce();
      runtime.isFeeding = false;
      setFeedButtonsDisabled(false);

      // 超过 5 秒没有再次投喂，自动触发状态系统文案
      Bobby.state.scheduleIdleStateLine();
    }, delay);
  }

  return { renderFeedCards };
})();
