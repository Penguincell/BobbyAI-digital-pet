Bobby.collection = (function () {
  const entries = [
    ["jianbing", "天津指定供应商", "给 Bobby 递一套煎饼果子。"],
    ["soda", "明天下午不考试？", "给连堂的老师续一瓶元气森林。"],
    ["weiweidaolai", "作者打假", "把《伟伟道来》交到作者手上。"],
    ["mahjong", "哪壶不开提哪壶", "给 Bobby 递一副麻将。"],
    ["faster_solution", "反向筛选", "在课堂整活中选择「秀更快神解法」。"],
    ["canteen_birthday", "全食堂都认识我", "在课堂整活中选择「食堂唱生日歌」。"],
    ["wooden_fish", "功德加一", "在课堂整活里敲一次木鱼。"],
    ["review", "匿名，但没完全匿名", "在电子班牌上留一条评教。"],
    ["table", "样本量为一", "在 Bobby 的牌桌上打完一局。"],
    ["packet", "今晚加一套卷子", "比 Bobby 先抢到红包。"],
    ["song", "安可！", "完整听一遍《长江之歌》。"],
    ["escape_win", "食堂先锋", "在拖堂大逃亡中成功溜出教室。"],
    ["fanpai_perfect", "零筛选", "翻牌子连续 6 题都没被筛选。"],
    ["complex_survive", "复数保命指南", "复数挑战坚持 60 秒，一题不错。"],
    ["chalktoss_ace", "粉笔神投手", "抛粉笔头单局得到至少 800 分。"],
    ["w2048_win", "一路合到大学", "在《伟伟道来》2048 中合出第 11 册。"],
    ["combo", "耐心压力测试", "连续戳 Bobby 6 次，每次间隔不超过 2.6 秒。"]
  ];
  const dialog = document.getElementById("collection");
  const toast = document.getElementById("collection-toast");
  let timer;

  function updateCount(saved) {
    const count = entries.filter(([id]) => saved[id]).length;
    const label = count + " / " + entries.length;
    document.getElementById("collection-count").textContent = "已收录 " + label + "  →";
    document.getElementById("collection-progress").textContent = label;
    const meter = document.getElementById("collection-meter");
    meter.max = entries.length;
    meter.value = count;
  }

  function record(id, quote) {
    const entry = entries.find(item => item[0] === id);
    if (!entry) return;
    const saved = BobbyStorage.getCollection();
    if (saved[id]) return;
    saved[id] = quote;
    BobbyStorage.saveCollection(saved);
    updateCount(saved);
    if (dialog.open) render(document.getElementById("found-pages").getAttribute("aria-pressed") === "true");
    toast.textContent = "第 0 册新收录 · " + entry[1];
    toast.hidden = false;
    clearTimeout(timer);
    timer = setTimeout(() => { toast.hidden = true; }, 2600);
  }

  function render(foundOnly) {
    const saved = BobbyStorage.getCollection();
    updateCount(saved);
    const list = document.getElementById("collection-list");
    list.replaceChildren();
    document.getElementById("all-pages").setAttribute("aria-pressed", !foundOnly);
    document.getElementById("found-pages").setAttribute("aria-pressed", foundOnly);
    entries.forEach(([id, title, method], index) => {
      if (foundOnly && !saved[id]) return;
      const page = document.createElement("article");
      page.classList.toggle("collected", Boolean(saved[id]));
      const heading = document.createElement("h3");
      heading.textContent = String(index + 1).padStart(2, "0") + "　" + title;
      page.append(heading);
      if (saved[id]) {
        const line = document.createElement("p");
        line.textContent = saved[id];
        const detail = document.createElement("small");
        detail.textContent = "触发方式 · " + method;
        page.append(line, detail);
      }
      list.append(page);
    });
    if (!list.childElementCount) list.textContent = "还没有收录语录，看看成就名，猜猜怎么解锁？";
    list.scrollTop = 0;
  }

  function open() {
    render(false);
    dialog.showModal();
  }

  function bindEvents() {
    document.getElementById("open-collection").onclick = open;
    document.getElementById("mobile-collection").onclick = open;
    document.getElementById("all-pages").onclick = () => render(false);
    document.getElementById("found-pages").onclick = () => render(true);
    updateCount(BobbyStorage.getCollection());
  }

  return { open, record, bindEvents };
})();
