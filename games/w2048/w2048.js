Bobby.w2048 = (function () {
  const Sound = window.BobbySound;
  const Storage = window.BobbyStorage;

  const STATS_KEY = "bobby_w2048_stats_v1";

  // 2 -> 第1册, 4 -> 第2册 ... 2048 -> 第11册，每册一个对应章节的线稿
  const BOOK_MAP = {
    2:    { vol: "第1册", color: "#a91e32", art: "M2 25H40M19 2V34M3 4Q19 46 35 4", line: "第 1 册预备知识，高中数学地基打牢咯！" },
    4:    { vol: "第2册", color: "#dc5a0a", art: "M2 32Q27 32 36 2M4 36L39 9M22 20a1.7 1.7 0 1 0 3.4 0a1.7 1.7 0 1 0 -3.4 0", line: "合成第 2 册导数！别一上来就只会洛必达！" },
    8:    { vol: "第3册", color: "#efad00", art: "M1 18H41M5 2V34M2 18C8 -4 16 -4 21 18S34 40 40 18", line: "第 3 册三角向量解锁，辅助角公式别忘咯！" },
    16:   { vol: "第4册", color: "#28921c", art: "M2 29H40M7 33V2M7 29L32 7V29M26 7H32V13", line: "第 4 册数列与复数！裂项相消两秒收工！" },
    32:   { vol: "第5册", color: "#167964", art: "M4 11H26V33H4ZM4 11L14 2H36V24L26 33M26 11L36 2M14 2V24H36M4 33L14 24", line: "第 5 册立体几何！辅助线画哪儿，先想明白。" },
    64:   { vol: "第6册", color: "#186db0", art: "M1 18H41M21 1V35M3 18A18 12 0 1 0 39 18A18 12 0 1 0 3 18M9 16V20M33 16V20", line: "第 6 册解析几何！椭圆的焦点找着了吗？" },
    128:  { vol: "第7册", color: "#8924b7", art: "M1 31H41M1 28C13 28 13 4 21 4S29 28 41 28M21 6V31M14 15V31M28 15V31", line: "第 7 册概率统计！亲编正册全齐活了，算你有点悟性！" },
    256:  { vol: "第8册", color: "#cf427d", art: "M1 30H40M10 35V2M10 30L30 7M23 7H30V14M10 30L34 19M28 18L34 19L31 25", line: "不儿，第 8 册你们学生恶搞加进去的也合成了？！" },
    512:  { vol: "第9册", color: "#155e76", art: "M1 28H40M7 34V2M2 26Q14 -13 39 29M13 9V28M19 9V28M25 13V28M31 19V28", line: "第 9 册微积分！分部积分，谁来给我背一下？" },
    1024: { vol: "第10册", color: "#9b452e", art: "M12 8L2 18L12 28M30 8L40 18L30 28M26 3L16 33", line: "第 10 册程序设计！循环写完了，能停下来吗？" },
    2048: { vol: "第11册", color: "#49378d", art: "M1 10H10M1 26H10M10 4H21A14 14 0 0 1 21 32H10ZM35 18H41", line: "🎉 2048 终极合成《伟伟道来》第 11 册！行，这回算你把 Bobby 筛选了！" },
    4096: { vol: "唯我独尊", color: "#192d3e", art: "M5 25L1 7L12 16L21 3L30 16L41 7L37 25ZM6 31H36", line: "🔥 天上天下，唯我独尊！4096 封神，深中数学组直接给你颁免修证！" }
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

  // 方形书封共用版式，数字保持在同一条视觉中线上。
  function tileCover(value) {
    const book = BOOK_MAP[value] || BOOK_MAP[4096];
    const ultimate = value >= 4096;
    const accent = ultimate ? "#f9d78d" : book.color;
    const size = [0, 62, 59, 51, 42, 34, 28][String(value).length];
    const text = value === 8 || ultimate ? "#241e1c" : "#fff";
    return `
      <svg class="w2048-tile" viewBox="0 0 120 120" role="img" aria-label="${value} · ${book.vol}">
        <rect width="120" height="120" fill="${ultimate ? book.color : '#fffefa'}"/>
        <g font-weight="900" letter-spacing="-1">
          <text x="8" y="21" font-size="17.5" fill="${accent}">BOBBY</text>
          <text x="8" y="35" font-size="15" fill="${ultimate ? '#fff' : '#191918'}">MATH</text>
        </g>
        <path transform="translate(80 9) scale(.76)" d="${book.art}" stroke="${accent}" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
        <circle cx="98" cy="78" r="36" fill="${accent}" opacity=".16"/>
        <path d="M0 59 Q62 21 120 64V120H0Z" fill="${accent}"/>
        <text x="59.2" y="${73 + size * .35}" font-size="${size}" text-anchor="middle" font-weight="900" letter-spacing="-1.6" fill="${text}">${value}</text>
        <text x="60" y="113" text-anchor="middle" fill="${text}" font-size="12" font-weight="bold">${book.vol}</text>
      </svg>`;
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
          cell.innerHTML = tileCover(val);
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
    Bobby.closeClassroomGame();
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
