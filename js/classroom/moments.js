Bobby.moments = (function () {
  const { dom, runtime } = Bobby;
  const chalk = document.getElementById("chalk-incident");
  const stages = [
    [10, "还有五分钟，够我再讲一道大题了。"],
    [15, "我听见铃了！别收书，就两分钟，咱把这步导数求完。"],
    [20, "刚才那个法子有点儿笨。来，给你们看个快的。"],
    [25, "不儿，你们怎么都站起来了？食堂今儿发金条啊？"],
    [30, "最后一个小问。后排那个，饭卡先放下。"],
    [35, "这题要是把条件反过来呢？诶，先别擦黑板！"],
    [40, "怎么都十二点四十了？行行行，下课！跑慢点儿！"]
  ];
  let previousLine;
  let lastClick = 0;
  let reminders = 0;
  let nextChalk = 0;
  let crushTimer, hideTimer, secondStep, thirdStep;

  function lunchLine(now) {
    const min = now.getMinutes();
    if (now.getHours() !== 12 || min < 10 || min >= 45) return "";
    return stages.findLast(([start]) => min >= start)[1];
  }

  function remind(now, line) {
    const min = now.getMinutes();
    if (min < 15 || min >= 40) return line;
    reminders = now.getTime() - lastClick < 30000 ? reminders + 1 : 1;
    lastClick = now.getTime();
    if (reminders === 1) return line;
    if (reminders === 2) return "你再看，那个钟也不能替你把这道题做出来。";
    if (reminders === 3) {
      const { appliedDelta } = BobbyStorage.updateState({ patience: -1 });
      Bobby.state.renderStatusBars(appliedDelta);
    }
    return "得，既然您这么关心时间，来，上黑板给大家限时两分钟解一下。";
  }

  function free() {
    return !document.hidden && runtime.currentView === "home" && !runtime.isFeeding &&
      !Bobby.singing.isSingingNow() && !document.querySelector("dialog[open], .modal-backdrop:not(.hidden)");
  }

  function updateLunch(now, time) {
    const line = lunchLine(now);
    const min = now.getMinutes();
    dom.cbLiveTime.textContent = time;
    document.getElementById("cb-overtime").textContent = !line || min < 15 ? "12:15 拖堂预警"
      : min >= 40 ? "终于下课了" : min === 15 ? "下课铃响了" : "已拖堂 " + (min - 15) + " 分钟";
    if (previousLine !== undefined && line && previousLine !== line && free()) {
      clearTimeout(runtime.idleTimer);
      if (min === 15) BobbySound.feed();
      Bobby.interaction.showSpeechBubble(line);
    }
    previousLine = line;
  }

  function dropChalk() {
    const deliberate = Math.random() < 0.5;
    clearTimeout(secondStep);
    clearTimeout(thirdStep);
    clearTimeout(crushTimer);
    clearTimeout(hideTimer);
    clearTimeout(runtime.idleTimer);
    chalk.hidden = false;
    chalk.disabled = true;
    chalk.className = "";
    void chalk.offsetWidth;
    chalk.className = deliberate ? "falling extra-steps" : "falling";
    chalk.querySelector("span").textContent = "讲台下";
    const before = dom.speechText.textContent;
    crushTimer = setTimeout(() => {
      if (!free()) {
        chalk.hidden = true;
        return;
      }
      chalk.disabled = deliberate;
      chalk.classList.add("crushed");
      chalk.querySelector("span").textContent = "咔嚓！";
      BobbySound.combo();
      Bobby.interaction.triggerBobbyAnim("bobby-bounce");
      if (deliberate) {
        const line = "今儿谁值日？……哦，我课代表啊。";
        const canSpeak = dom.speechText.textContent === before;
        if (canSpeak) Bobby.interaction.showSpeechBubble(line);
        secondStep = setTimeout(() => {
          if (!free()) return;
          BobbySound.combo();
          chalk.querySelector("span").textContent = "又一脚！";
          Bobby.interaction.triggerBobbyAnim("bobby-bounce");
        }, 950);
        thirdStep = setTimeout(() => {
          chalk.disabled = false;
          if (!free()) return;
          BobbySound.combo();
          chalk.querySelector("span").textContent = "再一脚！";
          Bobby.interaction.triggerBobbyAnim("bobby-bounce");
          if (canSpeak && dom.speechText.textContent === line) {
            Bobby.interaction.showSpeechBubble("（台下齐声）好没素质——！");
          }
        }, 1550);
      } else if (dom.speechText.textContent === before) {
        Bobby.interaction.showSpeechBubble("诶？这谁干的？……真没素质。");
      }
      hideTimer = setTimeout(() => { chalk.hidden = true; }, 10000);
    }, 1700);
  }

  function planChalk() {
    nextChalk = Date.now() + 45000 + Math.random() * 75000;
  }

  function tick() {
    Bobby.scene.updateLedClock();
    if (Date.now() < nextChalk) return;
    if (free() && chalk.hidden && !lunchLine(new Date()) &&
        dom.classroomScene.dataset.sceneId !== "nigang-courtyard" &&
        !dom.classroomScene.classList.contains("is-birthday-board")) {
      dropChalk();
    }
    planChalk();
  }

  function init() {
    chalk.onclick = () => {
      chalk.hidden = true;
      if (!free()) return;
      BobbySound.poke();
      Bobby.interaction.showSpeechBubble(chalk.classList.contains("extra-steps")
        ? "好嘛，这会儿倒挺齐。刚才问你们导数，一个出声的都没有！"
        : "不是，你看我干嘛？你看见我踩了吗？");
      Bobby.interaction.triggerBobbyAnim("bobby-shake");
    };
    planChalk();
    tick();
    runtime.clockTimer = setInterval(tick, 15000);
  }
  return { init, updateLunch, lunchLine, remind, dropChalk };
})();
