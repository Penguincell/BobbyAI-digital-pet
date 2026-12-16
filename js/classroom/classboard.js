Bobby.classboard = (function () {
  const Storage = window.BobbyStorage;
  const Sound = window.BobbySound;
  const { dom } = Bobby;

  // =========================================================
  // 📱 深中泥岗 · 智能电子班牌（课表 / 掉粉笔彩蛋 / 匿名评教）
  // =========================================================
  function renderClassReviews() {
    if (!dom.cbReviewList) return;
    const list = Storage.getClassReviews();
    dom.cbReviewList.innerHTML = "";
    list.forEach((item) => {
      const div = document.createElement("div");
      div.className = "cb-review-item";
      const txt = document.createElement("div");
      txt.textContent = `“${item.text}”`;
      const tm = document.createElement("div");
      tm.className = "cb-review-time";
      tm.textContent = `匿名同学 · ${item.time}`;
      div.appendChild(txt);
      div.appendChild(tm);
      dom.cbReviewList.appendChild(div);
    });
  }

  function buildReviewRebuttal(text) {
    const t = String(text || "");
    if (/女朋友|年轻|单身|对象|结婚/.test(t)) {
      return {
        reply: "“老师还没女朋友，怎么不算年轻老师”？好嘛，今晚给写这条的同学加一张导数压轴卷！（顺手比了个国际友好手势）",
        delta: { mood: 1, patience: -1 },
        isWarning: true
      };
    }
    if (/拖堂|12:40|12点|下课/.test(t)) {
      return {
        reply: "拖堂是为了谁啊？高三 12 点 15 下课我回回讲到 12 点 40，押中四校联考原题你们都做不对，还好意思写评教！",
        delta: { patience: -1 },
        isWarning: true
      };
    }
    if (/红包|200|养殖场/.test(t)) {
      return {
        reply: "往「小Bobby远端养殖场」发 200 大红包，手速快抢了个手气最佳怎么了？菜就多练，抢红包也讲策略！",
        delta: { mood: 1 },
        isHappy: true
      };
    }
    if (/复数|剁|惩罚|刑罚/.test(t)) {
      return {
        reply: "如果复数题错了就枪毙，你看一帮人大题宁愿不做都要反复查复数题！犯罪成本太低了，绝不轻饶！",
        delta: { patience: -1 },
        isWarning: true
      };
    }
    if (/好|棒|清晰|喜欢|帅|感谢/.test(t)) {
      return {
        reply: "嚯，总算有个识货的！好棒呀~ 我就是要鼓励式教学~ 今儿心情不错，晚上少留两道题！",
        delta: { mood: 1, patience: 1 },
        isHappy: true
      };
    }
    const fallbacks = [
      "匿名为嘛呀？别以为匿名我就查不出来谁写的！赶紧把黑板那道题自个儿推一遍！",
      "行吧，这条评教我记小本本上了——教育的本质就是重复，下次小测见真章！",
      "您瞧瞧这评价写的……有这工夫编段子，不如多背两遍《伟伟道来》！"
    ];
    return {
      reply: fallbacks[Math.floor(Math.random() * fallbacks.length)],
      delta: { mood: 1 },
      isHappy: false
    };
  }

  function openClassboardModal() {
    if (!dom.classboardBackdrop) return;
    Sound.toggle();
    const now = new Date();
    if (dom.cbLiveTime) {
      dom.cbLiveTime.textContent = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    }
    renderClassReviews();
    dom.classboardBackdrop.classList.remove("hidden");
  }

  function closeClassboardModal() {
    if (!dom.classboardBackdrop) return;
    dom.classboardBackdrop.classList.add("hidden");
  }

  function handleSubmitClassReview(rawText) {
    const text = String(rawText || "").trim();
    if (!text) return;
    Storage.addClassReview(text);
    renderClassReviews();
    const res = buildReviewRebuttal(text);
    if (dom.cbReviewReply) {
      dom.cbReviewReply.textContent = `Bobby 现场批复：${res.reply}`;
    }
    if (res.delta) {
      const { appliedDelta } = Storage.updateState(res.delta);
      Bobby.state.renderStatusBars(appliedDelta);
    }
    Sound[res.isWarning ? "combo" : "feed"]();
    Bobby.interaction.showSpeechBubble(res.reply, { isWarning: Boolean(res.isWarning), isHappy: Boolean(res.isHappy) });
    Bobby.collection.record("review", res.reply);
    Bobby.interaction.triggerBobbyAnim(res.isWarning ? "bobby-shake" : "bobby-nod");
    if (dom.cbReviewInput) dom.cbReviewInput.value = "";
  }

  function bindEvents() {
    dom.classroomClassTablet = document.getElementById("classroom-class-tablet");
    dom.classboardBackdrop = document.getElementById("classboard-modal-backdrop");
    dom.cbCloseBtn = document.getElementById("cb-close-btn");
    dom.cbLiveTime = document.getElementById("cb-live-time");
    dom.cbDutyChalkBtn = document.getElementById("cb-duty-chalk-btn");
    dom.cbQuickTags = document.querySelectorAll(".cb-tag-chip");
    dom.cbReviewForm = document.getElementById("cb-review-form");
    dom.cbReviewInput = document.getElementById("cb-review-input");
    dom.cbReviewReply = document.getElementById("cb-review-reply");
    dom.cbReviewList = document.getElementById("cb-review-list");

    if (dom.classroomClassTablet) {
      dom.classroomClassTablet.addEventListener("click", openClassboardModal);
    }
    if (dom.cbCloseBtn) {
      dom.cbCloseBtn.addEventListener("click", closeClassboardModal);
    }
    if (dom.classboardBackdrop) {
      dom.classboardBackdrop.addEventListener("click", (e) => {
        if (e.target === dom.classboardBackdrop) closeClassboardModal();
      });
    }
    if (dom.cbDutyChalkBtn) {
      dom.cbDutyChalkBtn.addEventListener("click", () => {
        Sound.combo();
        const line = "粉笔掉了！低头一瞅今儿值日生是自己课代表，上去又多踩两脚——台下一片“好没素质——”！";
        if (dom.cbReviewReply) dom.cbReviewReply.textContent = `班务播报：${line}`;
        const { appliedDelta } = Storage.updateState({ mood: 1 });
        Bobby.state.renderStatusBars(appliedDelta);
        Bobby.interaction.showSpeechBubble(line, { isHappy: true });
        Bobby.interaction.triggerBobbyAnim("bobby-bounce");
        closeClassboardModal();
      });
    }
    dom.cbQuickTags.forEach((chip) => {
      chip.addEventListener("click", () => {
        handleSubmitClassReview(chip.dataset.text || chip.textContent);
      });
    });
    if (dom.cbReviewForm) {
      dom.cbReviewForm.addEventListener("submit", (e) => {
        e.preventDefault();
        handleSubmitClassReview(dom.cbReviewInput?.value || "");
      });
    }
  }

  return { openClassboardModal, bindEvents };
})();
