Bobby.lesson = (function () {
  const dialog = document.getElementById("lesson");
  const choices = document.getElementById("lesson-choices");
  const talk = document.getElementById("lesson-talk");
  const steps = [
    {
      time: "11:30", title: "点名 · 今天坐第一排",
      board: "一枚均匀硬币，独立抛两次。",
      line: "最后一排那个，对，就你。先别急着算概率，等可能的结果一共几种？",
      options: ["2 种", "3 种", "4 种"], answer: 2,
      hint: "第一次正、第二次反，跟先反后正能算一回事儿吗？按顺序列。",
      reply: "正正、正反、反正、反反，各占四分之一。行，没白叫你起来。"
    },
    {
      time: "11:50", title: "划重点 · 至少一次",
      board: "正正　正反　反正　反反",
      line: "现在我告诉你，至少有一次是正面。两次都是正面的概率是多少？",
      options: ["1/4", "1/3", "1/2"], answer: 1,
      hint: "反反先划掉。剩下的结果等可能，有几个符合两次正面？",
      reply: "剩下正正、正反、反正，三选一。条件一变，分母跟着变。"
    },
    {
      time: "12:14", title: "下课前 · 我再改一个字眼",
      board: "已知第一次是正面。",
      line: "书包先别拉拉链！这回两次都是正面的概率呢？",
      options: ["1/2", "1/3", "1"], answer: 0,
      hint: "第一次钉死了，第二次那枚硬币知道第一次抛了嘛吗？",
      reply: "只剩正正、正反，各占一半。行啊，今天居然不用拖堂。下课！"
    }
  ];

  function button(label, click) {
    const el = document.createElement("button");
    el.textContent = label;
    el.onclick = click;
    choices.append(el);
  }

  function show(index) {
    const step = steps[index];
    document.getElementById("lesson-time").textContent = step.time + "　随堂课　" + (index + 1) + " / 3";
    document.getElementById("lesson-title").textContent = step.title;
    document.getElementById("lesson-board").textContent = step.board;
    talk.textContent = step.line;
    choices.replaceChildren();
    step.options.forEach((label, i) => button(label, event => {
      if (i !== step.answer) {
        event.currentTarget.disabled = true;
        talk.textContent = step.hint;
        return;
      }
      talk.textContent = step.reply;
      choices.replaceChildren();
      if (index + 1 < steps.length) {
        button("接着讲 →", () => show(index + 1));
      } else {
        Bobby.collection.record("lesson", step.reply);
        button("下课，回教室", () => {
          dialog.close();
          Bobby.interaction.showSpeechBubble(step.reply, { isHappy: true });
        });
      }
    }));
  }

  function bindEvents() {
    document.getElementById("lesson-start").onclick = () => {
      show(0);
      dialog.showModal();
    };
  }
  return { bindEvents };
})();
