Bobby.w2048 = (function () {
  const Sound = window.BobbySound;
  const Storage = window.BobbyStorage;

  const STATS_KEY = "bobby_w2048_stats_v1";

  // 2 -> 第1册, 4 -> 第2册 ... 2048 -> 第11册（每档高对比专属书脊配色，0.1 秒一眼区分）
  const BOOK_MAP = {
    2:    { vol: "第1册", bg: "#f9ece9", fg: "#8f2c22", bd: "#e5bdb6", img: "assets/books/book-01.jpg", line: "第 1 册预备知识，高中数学地基打牢咯！" },
    4:    { vol: "第2册", bg: "#fbeed9", fg: "#9a4b14", bd: "#ecc894", img: "assets/books/book-02.jpg", line: "合成第 2 册导数！别一上来就只会洛必达！" },
    8:    { vol: "第3册", bg: "#fcf4cc", fg: "#805a08", bd: "#e9d46e", img: "assets/books/book-03.jpg", line: "第 3 册三角向量解锁，辅助角公式别忘咯！" },
    16:   { vol: "第4册", bg: "#e2f5e6", fg: "#1b6b3a", bd: "#9cd9ad", img: "assets/books/book-04.jpg", line: "第 4 册数列不等式！裂项相消两秒收工！" },
    32:   { vol: "第5册", bg: "#2e7d5e", fg: "#ffffff", bd: "#1f5c44", img: "assets/books/book-05.jpg", line: "第 5 册圆锥曲线！这册不齐次化你就被筛选了！" },
    64:   { vol: "第6册", bg: "#286e9e", fg: "#ffffff", bd: "#1b5075", img: "assets/books/book-06.jpg", line: "第 6 册概率统计！记住：久赌必输，期望值为负！" },
    128:  { vol: "第7册", bg: "#76389c", fg: "#ffffff", bd: "#582478", img: "assets/books/book-07.jpg", line: "第 7 册立体几何！亲编正册全齐活了，算你有点悟性！" },
    256:  { vol: "第8册", bg: "#c94c7a", fg: "#ffffff", bd: "#9e335b", img: "assets/books/book-08.jpg", line: "不儿，第 8 册你们学生恶搞加进去的也合成了？！" },
    512:  { vol: "第9册", bg: "#1c5d6b", fg: "#ffffff", bd: "#12424d", img: "assets/books/book-09.jpg", line: "第 9 册大学线性代数！降阶公式得全文背诵啊！" },
    1024: { vol: "第10册", bg: "#8c4327", fg: "#ffffff", bd: "#662d17", img: "assets/books/book-10.jpg", line: "第 10 册微积分上！泰勒展开精度压制安排上了！" },
    2048: { vol: "第11册", bg: "#3a2e85", fg: "#ffe799", bd: "#251c5c", img: "assets/books/book-11.jpg", line: "🎉 2048 终极合成《伟伟道来》第 11 册！行，这回算你把 Bobby 筛选了！" },
    4096: { vol: "唯我独尊", bg: "#b83b2b", fg: "#fffef6", bd: "#d4962a", img: null, line: "🔥 天上天下，唯我独尊！4096 封神，深中数学组直接给你颁免修证！" }
  };

  const state = {
    open: false,
    grid: [],
    score: 0,
    maxTile: 2,
    over: false,
    won2048: false,
    touchStart: null
  };

  function getStats() {
    try {
      const raw = JSON.parse(localStorage.getItem(STATS_KEY) || "{}");
      return { bestScore: Number(raw.bestScore) || 0, bestTile: Number(raw.bestTile) || 2 };
    } catch (_) {
      return { bestScore: 0, bestTile: 2 };
    }
  }

  function saveStats(next) {
    try {
      localStorage.setItem(STATS_KEY, JSON.stringify(next));
    } catch (_) {}
  }

  function els() {
    return {
      backdrop: document.getElementById("w2048-backdrop"),
      closeBtn: document.getElementById("w2048-close-btn"),
      newBtn: document.getElementById("w2048-new-btn"),
      grid: document.getElementById("w2048-grid"),
      score: document.getElementById("w2048-score"),
      best: document.getElementById("w2048-best"),
      bobbyLine: document.getElementById("w2048-bobby-line")
    };
  }

  function spawnRandomTile() {
    const empties = [];
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        if (state.grid[r][c] === 0) empties.push([r, c]);
      }
    }
    if (!empties.length) return false;
    const [r, c] = empties[Math.floor(Math.random() * empties.length)];
    state.grid[r][c] = Math.random() < 0.88 ? 2 : 4;
    return true;
  }

  function slideLine(line) {
    const nums = line.filter((n) => n !== 0);
    const out = [];
    let gained = 0;
    let highestMerged = 0;
    for (let i = 0; i < nums.length; i++) {
      if (nums[i] === nums[i + 1]) {
        const merged = nums[i] * 2;
        out.push(merged);
        gained += merged;
        if (merged > highestMerged) highestMerged = merged;
        i += 1;
      } else {
        out.push(nums[i]);
      }
    }
    while (out.length < 4) out.push(0);
    return { out, gained, highestMerged };
  }

  function canMove() {
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const v = state.grid[r][c];
        if (v === 0) return true;
        if (c < 3 && v === state.grid[r][c + 1]) return true;
        if (r < 3 && v === state.grid[r + 1][c]) return true;
      }
    }
    return false;
  }

  function render() {
    const { grid, score, best } = els();
    const stats = getStats();
    if (score) score.textContent = String(state.score);
    if (best) best.textContent = String(Math.max(stats.bestScore, state.score));
    if (!grid) return;

    grid.innerHTML = "";
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const val = state.grid[r][c];
        const cell = document.createElement("div");
        cell.className = "w2048-cell";
        if (val > 0) {
          const meta = BOOK_MAP[val] || { vol: `${val}`, bg: "#2e4038", fg: "#ffffff", bd: "#1e2c26", img: null };
          if (meta.img) {
            const lgClass = val >= 1024 ? " w2048-tile--lg" : "";
            cell.innerHTML = `
              <div class="w2048-tile${lgClass}" style="--tile-bg:${meta.bg};--tile-fg:${meta.fg};--tile-border:${meta.bd};">
                <img class="w2048-tile-mini" src="${meta.img}" alt="" draggable="false" />
                <div class="w2048-tile-num">${val}</div>
                <div class="w2048-tile-vol">${meta.vol}</div>
              </div>
            `;
          } else {
            cell.innerHTML = `
              <div class="w2048-tile w2048-tile--ultimate">
                <div>天上天下<br/>唯我独尊</div>
                <span style="font-size:11px;opacity:0.9;">${val}</span>
              </div>
            `;
          }
        }
        grid.appendChild(cell);
      }
    }
  }

  function move(dir) {
    if (!state.open || state.over) return;
    let moved = false;
    let totalGained = 0;
    let bestMerged = 0;

    for (let i = 0; i < 4; i++) {
      let line = [];
      for (let j = 0; j < 4; j++) {
        if (dir === "left") line.push(state.grid[i][j]);
        else if (dir === "right") line.push(state.grid[i][3 - j]);
        else if (dir === "up") line.push(state.grid[j][i]);
        else if (dir === "down") line.push(state.grid[3 - j][i]);
      }
      const { out, gained, highestMerged } = slideLine(line);
      totalGained += gained;
      if (highestMerged > bestMerged) bestMerged = highestMerged;

      for (let j = 0; j < 4; j++) {
        const prev =
          dir === "left" ? state.grid[i][j]
          : dir === "right" ? state.grid[i][3 - j]
          : dir === "up" ? state.grid[j][i]
          : state.grid[3 - j][i];
        if (prev !== out[j]) moved = true;
        if (dir === "left") state.grid[i][j] = out[j];
        else if (dir === "right") state.grid[i][3 - j] = out[j];
        else if (dir === "up") state.grid[j][i] = out[j];
        else if (dir === "down") state.grid[3 - j][i] = out[j];
      }
    }

    if (!moved) return;
    state.score += totalGained;
    spawnRandomTile();

    const stats = getStats();
    if (state.score > stats.bestScore) stats.bestScore = state.score;
    if (bestMerged > stats.bestTile) stats.bestTile = bestMerged;
    saveStats(stats);

    const { bobbyLine } = els();
    if (bestMerged > state.maxTile) {
      state.maxTile = bestMerged;
      Sound.feed();
      const meta = BOOK_MAP[bestMerged];
      if (meta && bobbyLine) bobbyLine.textContent = `Bobby：“${meta.line}”`;
      if (bestMerged === 2048 && !state.won2048) {
        state.won2048 = true;
        const { appliedDelta } = Storage.updateState({ mood: 2, inspiration: 2 });
        Bobby.state.renderStatusBars(appliedDelta);
        Bobby.collection.record("w2048_win", "《伟伟道来》2048 合成第 11 册！");
      }
    } else if (totalGained > 0) {
      Sound.poke();
    } else {
      Sound.toggle();
    }

    if (!canMove()) {
      state.over = true;
      Sound.combo();
      if (bobbyLine) {
        bobbyLine.textContent = `Bobby：“棋盘堵死咯！本局 ${state.score} 分，最高合成到 ${BOOK_MAP[state.maxTile]?.vol || state.maxTile}，点「新开一局」再来！”`;
      }
    }

    render();
  }

  function startNewGame() {
    state.grid = [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0]
    ];
    state.score = 0;
    state.maxTile = 2;
    state.over = false;
    state.won2048 = false;
    spawnRandomTile();
    spawnRandomTile();
    Sound.toggle();
    const { bobbyLine } = els();
    if (bobbyLine) {
      bobbyLine.textContent = "Bobby：“用方向键 / WASD 或滑动屏幕，把两本《伟伟道来》合成下一册，看你能不能合出第 11 册！”";
    }
    render();
  }

  function open2048() {
    const { backdrop } = els();
    if (!backdrop) return;
    if (Bobby.escape?.closeEscapeModal) Bobby.escape.closeEscapeModal();
    if (Bobby.fanpai?.closeFanpai) Bobby.fanpai.closeFanpai();
    if (Bobby.complex?.closeComplex) Bobby.complex.closeComplex();
    if (Bobby.chalktoss?.closeChalkToss) Bobby.chalktoss.closeChalkToss();
    state.open = true;
    backdrop.classList.remove("hidden");
    if (!state.grid.length) startNewGame();
    else render();
  }

  function close2048() {
    state.open = false;
    const { backdrop } = els();
    if (backdrop) backdrop.classList.add("hidden");
  }

  function bindEvents() {
    const openBtn = document.getElementById("open-w2048-btn");
    const { backdrop, closeBtn, newBtn, grid } = els();
    if (openBtn) openBtn.addEventListener("click", open2048);
    if (closeBtn) closeBtn.addEventListener("click", close2048);
    if (newBtn) newBtn.addEventListener("click", startNewGame);
    if (backdrop) {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) close2048();
      });
    }

    window.addEventListener("keydown", (e) => {
      if (!state.open) return;
      if (e.key === "Escape") {
        close2048();
        return;
      }
      const map = {
        ArrowLeft: "left", a: "left", A: "left",
        ArrowRight: "right", d: "right", D: "right",
        ArrowUp: "up", w: "up", W: "up",
        ArrowDown: "down", s: "down", S: "down"
      };
      if (map[e.key]) {
        e.preventDefault();
        move(map[e.key]);
      }
    });

    if (grid) {
      grid.addEventListener("pointerdown", (e) => {
        state.touchStart = { x: e.clientX, y: e.clientY };
      });
      grid.addEventListener("pointerup", (e) => {
        if (!state.touchStart) return;
        const dx = e.clientX - state.touchStart.x;
        const dy = e.clientY - state.touchStart.y;
        state.touchStart = null;
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
        if (Math.abs(dx) > Math.abs(dy)) move(dx > 0 ? "right" : "left");
        else move(dy > 0 ? "down" : "up");
      });
    }
  }

  return { open2048, close2048, bindEvents };
})();
