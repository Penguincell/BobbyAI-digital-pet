Bobby.clock = (function () {
  const { runtime, dom } = Bobby;
  const dialog = document.getElementById("clock-dialog");
  const edit = document.getElementById("clock-edit");
  const form = document.getElementById("clock-form");
  const value = document.getElementById("clock-value");
  let start = null;
  let rate = 1;

  // 从设置时间起计算经过的真实时长，切换标签页后也不会走慢。
  function now() {
    if (!start) return new Date();
    return new Date(start.time + (Date.now() - start.real) * rate);
  }

  function format(date) {
    return [date.getHours(), date.getMinutes()].map(n => String(n).padStart(2, "0")).join(":");
  }

  function tick(force = false) {
    clearTimeout(runtime.clockTimer);
    Bobby.scene.updateLedClock(force);
    const date = now();
    const remaining = 60000 - date.getSeconds() * 1000 - date.getMilliseconds();
    runtime.clockTimer = setTimeout(tick, Math.ceil(remaining / rate));
  }

  function setClock(time, speed) {
    dom.homeView.querySelector(".clock-party")?.remove();
    rate = speed;
    start = null;
    if (time) {
      const [hour, minute] = time.split(":").map(Number);
      const date = new Date();
      const real = date.getTime();
      start = { real, time: date.setHours(hour, minute, 0, 0) };
    }
    edit.classList.toggle("custom", Boolean(start));
    edit.title = start ? "自定义时间 · " + rate + " 倍速" : "调整教室时间";
    dialog.close();
    tick(true);
  }

  function isBirthday(date = now()) {
    return date.getHours() === 10 && date.getMinutes() === 13;
  }

  function showPartyRibbons(text = "", { durationMs = 5600, repeatRibbons = false, autoRemove = true } = {}) {
    const party = document.createElement("div");
    party.className = "clock-party";
    if (repeatRibbons) party.classList.add("clock-party--music");
    if (durationMs !== 5600) party.style.animationDuration = `${durationMs}ms`;
    party.setAttribute("aria-hidden", "true");
    if (text) party.textContent = text;
    dom.homeView.querySelector(".clock-party")?.remove();
    dom.homeView.append(party);
    for (let i = 0; i < 64; i++) {
      const ribbon = document.createElement("i");
      ribbon.style.left = Math.random() * 100 + "%";
      ribbon.style.animationDelay = Math.random() * 1.6 + "s";
      ribbon.style.background = ["#fbd979", "#e87d62", "#70c6a5", "#ffb5cf"][i % 4];
      party.append(ribbon);
    }
    if (autoRemove) setTimeout(() => party.remove(), durationMs);
    return party;
  }

  function celebrate() {
    document.getElementById("clock-birthday").hidden = true;
    clearTimeout(runtime.idleTimer);
    showPartyRibbons("10.13　Bobby 生日快乐！");
  }

  function init() {
    edit.onclick = () => {
      value.value = format(now());
      form.elements.speed.value = String(rate);
      dialog.showModal();
    };
    form.onsubmit = event => {
      event.preventDefault();
      setClock(value.value, Number(form.elements.speed.value));
    };
    document.getElementById("clock-reset").onclick = () => setClock(null, 1);
    document.getElementById("clock-close").onclick = () => dialog.close();
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) tick();
    });
    tick();
  }

  return { init, now, format, isBirthday, celebrate, showPartyRibbons };
})();
