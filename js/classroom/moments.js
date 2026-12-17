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
  const TIME_EGGS = {
    "02:26": {
      image: "assets/scene/0226.webp",
      alt: "高二26班把 Bobby 塞进大粉心的黑板涂鸦",
      line: "好嘛，高二26班专属班级节日，把Bobby塞进大粉心，还整什么“I is 内心”加数学符号，您了真以为自己考完高考可以庆祝啦？"
    },
    "05:20": {
      image: "assets/scene/520.webp",
      alt: "教室里挂起给赵志伟征婚的红横幅",
      music: "assets/Love Story.mp3",
      line: "小出生，5:20准点拉个红横幅给赵志伟征婚，您了这是把教室当相亲角了？有这整活儿的工夫不如多背两遍公式去！"
    },
    "13:14": {
      image: "assets/scene/1314.webp",
      alt: "天文馆门口的赵志伟征婚牌",
      music: "assets/Love Story.mp3",
      line: "一三一四？谁又把我的征婚牌摆天文馆门口了？先把你跟数学的关系处明白！"
    }
  };
  let previousLine;
  let lastClick = 0;
  let reminders = 0;
  let shownTimeEggKey = null;
  let timeEggAudio = null;
  let timeEggParty = null;
  let timeEggEndedHandler = null;
  const birthday = document.getElementById("clock-birthday");
  let crushTimer, hideTimer, secondStep, thirdStep;

  function lunchLine(now) {
    const min = now.getMinutes();
    if (now.getHours() !== 12 || min < 10 || min >= 45) return "";
    return stages.findLast(([start]) => min >= start)[1];
  }

  function remind(now, line) {
    const min = now.getMinutes();
    if (min < 15 || min >= 40) return line;
    const clickedAt = Date.now();
    reminders = clickedAt - lastClick < 30000 ? reminders + 1 : 1;
    lastClick = clickedAt;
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
      !Bobby.singing.isSingingNow() && !document.querySelector("dialog[open], .modal-backdrop:not(.hidden), .w2048-backdrop:not(.hidden), #home-view[class*='mode']");
  }

  function getTimeEgg(now) {
    return TIME_EGGS[Bobby.clock.format(now)] || null;
  }

  function stopTimeEggAudio() {
    if (!timeEggAudio) return;
    timeEggAudio.pause();
    try {
      timeEggAudio.currentTime = 0;
    } catch (_) {}
  }

  function stopTimeEggEffects() {
    stopTimeEggAudio();
    if (timeEggAudio && timeEggEndedHandler) {
      timeEggAudio.removeEventListener("ended", timeEggEndedHandler);
      timeEggEndedHandler = null;
    }
    if (timeEggParty) {
      timeEggParty.remove();
      timeEggParty = null;
    }
  }

  function startTimeEggEffects(egg) {
    stopTimeEggEffects();
    const clock = Bobby.clock;
    if (!egg.music) {
      if (clock && typeof clock.showPartyRibbons === "function") {
        timeEggParty = clock.showPartyRibbons();
      }
      return;
    }
    if (!timeEggAudio) {
      timeEggAudio = new Audio(egg.music);
      timeEggAudio.preload = "auto";
    }
    const audio = timeEggAudio;
    const hasDuration = Number.isFinite(audio.duration) && audio.duration > 0;
    if (clock && typeof clock.showPartyRibbons === "function") {
      // 有音乐的彩带持续到音乐结束：彩带保持 4 秒一波循环飘落，淡出时长跟随音频总时长
      timeEggParty = clock.showPartyRibbons("", {
        durationMs: hasDuration ? audio.duration * 1000 : 60000,
        repeatRibbons: true,
        autoRemove: false
      });
    }
    const party = timeEggParty;
    if (party && !hasDuration) {
      audio.addEventListener("loadedmetadata", () => {
        if (timeEggParty === party && Number.isFinite(audio.duration) && audio.duration > 0) {
          party.style.animationDuration = `${audio.duration * 1000}ms`;
        }
      }, { once: true });
    }
    timeEggEndedHandler = () => {
      if (timeEggParty === party) {
        party?.remove();
        timeEggParty = null;
      }
      timeEggEndedHandler = null;
    };
    audio.addEventListener("ended", timeEggEndedHandler, { once: true });
    timeEggAudio.volume = 0.8;
    timeEggAudio.muted = !BobbyStorage.getSoundEnabled();
    try {
      timeEggAudio.currentTime = 0;
    } catch (_) {}
    audio.play().catch(() => {});
  }

  function timeLine(now) {
    const hour = now.getHours();
    const egg = getTimeEgg(now);
    if (egg) return egg.line;
    if (hour >= 2 && hour < 6) return "还没睡？我昨儿打麻将两点散的场，你做题比我打麻将还上头？赶紧睡觉去！";
    if (Bobby.clock.isBirthday(now)) return "十点十三……你们怎么都盯着钟看？课代表，你手里藏的嘛呀？";
    return lunchLine(now);
  }

  function clockReply(now) {
    const lunch = lunchLine(now);
    if (lunch) return remind(now, lunch);
    return timeLine(now) || `瞅啥表呢，现在才 ${Bobby.clock.format(now)}！没到下课点儿，接着听我讲！`;
  }

  function updateTime(now, time, force) {
    const line = timeLine(now);
    const egg = getTimeEgg(now);
    const eggKey = egg ? Bobby.clock.format(now) : null;
    if (force) reminders = 0;
    if (force || previousLine !== line) birthday.hidden = !Bobby.clock.isBirthday(now);
    const min = now.getMinutes();
    dom.cbLiveTime.textContent = time;
    document.getElementById("cb-overtime").textContent = !lunchLine(now) || min < 15 ? "12:15 拖堂预警"
      : min >= 40 ? "终于下课了" : min === 15 ? "下课铃响了" : "已拖堂 " + (min - 15) + " 分钟";
    // 彩蛋结束时只替换它自己的台词，不打断玩家刚触发的互动。
    const changed = previousLine !== undefined && previousLine !== line;
    const showingTimeEgg = Boolean(egg && free() && (force || shownTimeEggKey !== eggKey));
    // 时间彩蛋在聊天页跨入、回到教室才补显示时，台词也要跟着补上；平时不打断玩家刚触发的互动。
    const needsTimeEggLine = showingTimeEgg && dom.speechText.textContent !== line;
    if ((force || (changed && (line || dom.speechText.textContent === previousLine)) || needsTimeEggLine) && free()) {
      clearTimeout(runtime.idleTimer);
      if (time === "12:15") BobbySound.feed();
      Bobby.interaction.showSpeechBubble(line || Bobby.state.pickStateLine(BobbyStorage.getState()));
    }
    if (showingTimeEgg) {
      const board = Bobby.blackboard;
      if (board && typeof board.showTimeEggBoard === "function" &&
          board.showTimeEggBoard({ image: egg.image, alt: egg.alt })) {
        shownTimeEggKey = eggKey;
        startTimeEggEffects(egg);
      }
    } else if (!egg) {
      if (shownTimeEggKey && Bobby.blackboard && typeof Bobby.blackboard.hideTimeEggBoard === "function") {
        Bobby.blackboard.hideTimeEggBoard();
      }
      stopTimeEggEffects();
      shownTimeEggKey = null;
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
          // 吐槽 / 起哄说完，踩粉笔的视角卡片立即收起，不再停留到 10 秒兜底计时
          chalk.hidden = true;
          clearTimeout(hideTimer);
          hideTimer = null;
        }, 1550);
      } else {
        if (dom.speechText.textContent === before) {
          Bobby.interaction.showSpeechBubble("诶？这谁干的？……真没素质。");
        }
        // 非故意踩碎：Bobby 吐槽完也立即收起视角卡片
        chalk.hidden = true;
      }
      if (deliberate) {
        // 兜底：若中途被其他界面打断，最多 10 秒后也收起
        hideTimer = setTimeout(() => { chalk.hidden = true; }, 10000);
      }
    }, 1700);
  }

  function init() {
    birthday.onclick = () => {
      const act = BobbyConfig.INTERACT_EVENTS.find(item => item.id === "canteen_birthday");
      Bobby.pranks.handlePrankClick(act);
    };
    chalk.onclick = () => {
      chalk.hidden = true;
      if (!free()) return;
      BobbySound.poke();
      Bobby.interaction.showSpeechBubble(chalk.classList.contains("extra-steps")
        ? "好嘛，这会儿倒挺齐。刚才问你们导数，一个出声的都没有！"
        : "不是，你看我干嘛？你看见我踩了吗？");
      Bobby.interaction.triggerBobbyAnim("bobby-shake");
    };
    Bobby.clock.init();
  }
  return { init, updateTime, timeLine, clockReply, dropChalk, stopTimeEggEffects };
})();
