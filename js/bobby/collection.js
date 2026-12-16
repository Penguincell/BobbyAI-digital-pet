Bobby.collection = (function () {
  const entries = [
    ["jianbing", "天津指定供应商", "给 Bobby 递一套煎饼果子。"],
    ["soda", "明天下午不考试？", "给连堂的老师续一瓶元气森林。"],
    ["weiweidaolai", "作者打假", "把《伟伟道来》交到作者手上。"],
    ["mahjong", "哪壶不开提哪壶", "给 Bobby 递一副麻将。"],
    ["faster_solution", "反向筛选", "试试比老师少写两行。"],
    ["canteen_birthday", "全食堂都认识我", "给寿星安排一次全班合唱。"],
    ["wooden_fish", "功德加一", "在课堂整活里敲一次木鱼。"],
    ["review", "匿名，但没完全匿名", "在电子班牌上留一条评教。"],
    ["table", "样本量为一", "在 Bobby 的牌桌上打完一局。"],
    ["packet", "今晚加一套卷子", "比 Bobby 先抢到红包。"],
    ["song", "安可！", "完整听一遍《长江之歌》。"],
    ["lesson", "今天居然没拖堂", "听到上课铃，答完随堂课的三个问题。"],
    ["combo", "耐心压力测试", "试试连续戳 Bobby，看他能忍几下。"]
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
    entries.forEach(([id, title, hint], index) => {
      if (foundOnly && !saved[id]) return;
      const page = document.createElement("article");
      page.classList.toggle("collected", Boolean(saved[id]));
      const heading = document.createElement("h3");
      heading.textContent = String(index + 1).padStart(2, "0") + "　" +
        (id === "combo" && !saved[id] ? "隐藏成就" : title);
      const line = document.createElement("p");
      line.textContent = saved[id] || hint;
      page.append(heading, line);
      list.append(page);
    });
    if (!list.childElementCount) list.textContent = "还没记下一句。回教室递一套煎饼果子试试？";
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
