Bobby.mahjong = (function () {
  const Storage = window.BobbyStorage;
  const Sound = window.BobbySound;
  const { dom } = Bobby;

  // =========================================================
  // 🀄 Bobby 牌桌 · 期望值麻将（纯娱乐积分 + 概率教育彩蛋）
  // =========================================================
  const mjState = {
    phase: "idle", // "idle" | "playing" | "settled"
    bet: 100,
    deck: [],
    playerHand: [],
    bobbyHand: [],
    selectedSwapIdx: null,
    hasSwapped: false
  };

  const CN_NUMS = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
  const SUIT_META = {
    wan: { label: "萬", cls: "mj-tile--wan" },
    tiao: { label: "條", cls: "mj-tile--tiao" },
    tong: { label: "筒", cls: "mj-tile--tong" }
  };

  function buildMahjongDeck() {
    const deck = [];
    ["wan", "tiao", "tong"].forEach((suit) => {
      for (let v = 1; v <= 9; v++) {
        // 每种花色牌放 2 张，牌型出现更刺激
        for (let k = 0; k < 2; k++) {
          deck.push({ suit, val: v, numText: CN_NUMS[v], suitText: SUIT_META[suit].label, cls: SUIT_META[suit].cls });
        }
      }
    });
    const honors = [
      { suit: "honor", honorKey: "zhong", val: 10, numText: "中", suitText: "", cls: "mj-tile--honor-zhong" },
      { suit: "honor", honorKey: "fa", val: 10, numText: "發", suitText: "", cls: "mj-tile--honor-fa" },
      { suit: "honor", honorKey: "bai", val: 10, numText: "白", suitText: "", cls: "mj-tile--honor-bai" }
    ];
    honors.forEach((h) => {
      deck.push({ ...h }, { ...h });
    });
    // Fisher-Yates 洗牌
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }
    return deck;
  }

  function evaluateMahjongHand(hand) {
    if (!hand || hand.length !== 3) {
      return { tier: 0, score: 0, mult: 1, name: "--" };
    }
    const vals = hand.map((t) => t.val).sort((a, b) => a - b);
    const sum = vals[0] + vals[1] + vals[2];
    const allSameSuit = hand[0].suit === hand[1].suit && hand[1].suit === hand[2].suit && hand[0].suit !== "honor";
    const isTriple = vals[0] === vals[1] && vals[1] === vals[2];
    const isStraight = vals[0] + 1 === vals[1] && vals[1] + 1 === vals[2] && vals[2] <= 9;

    if (isTriple) {
      return { tier: 5, score: 5000 + vals[0] * 30, mult: 3, name: `豹子刻子 ×3（${sum}点）` };
    }
    if (isStraight && allSameSuit) {
      return { tier: 4, score: 4000 + sum, mult: 2.5, name: `清一色顺子 ×2.5（${sum}点）` };
    }
    if (isStraight) {
      return { tier: 3, score: 3000 + sum, mult: 2, name: `顺子 ×2（${sum}点）` };
    }
    if (vals[0] === vals[1] || vals[1] === vals[2]) {
      const pairVal = vals[1];
      const kicker = vals[0] === vals[1] ? vals[2] : vals[0];
      return { tier: 2, score: 2000 + pairVal * 20 + kicker, mult: 1.5, name: `对子 ×1.5（${sum}点）` };
    }
    return { tier: 1, score: 1000 + sum * 10 + vals[2], mult: 1, name: `散牌（共 ${sum} 点）` };
  }

  function createTileNode(tile, { faceDown = false, selectable = false, selected = false, onClick = null } = {}) {
    const el = document.createElement(selectable ? "button" : "div");
    if (faceDown) {
      el.className = "mj-tile mj-tile--back";
      return el;
    }
    el.className = `mj-tile ${tile.cls}${selectable ? " mj-tile--selectable" : ""}${selected ? " mj-tile--selected" : ""}`;
    el.title = tile.numText + tile.suitText;
    el.setAttribute("aria-label", el.title);
    if (selectable) el.setAttribute("aria-pressed", String(selected));
    else el.setAttribute("role", "img");
    el.innerHTML = Bobby.mahjongFace(tile);
    if (selectable && onClick) {
      el.addEventListener("click", onClick);
    }
    return el;
  }

  function setMjComment(text, tone = "") {
    if (!dom.mjBobbyComment) return;
    dom.mjBobbyComment.textContent = text;
    dom.mjBobbyComment.classList.remove("mj-bobby-comment--win", "mj-bobby-comment--lose");
    if (tone === "win") dom.mjBobbyComment.classList.add("mj-bobby-comment--win");
    else if (tone === "lose") dom.mjBobbyComment.classList.add("mj-bobby-comment--lose");
  }

  function renderMahjongUI() {
    const stats = Storage.getMahjongStats();
    if (dom.mjPlayerChips) dom.mjPlayerChips.textContent = String(stats.chips);
    if (dom.mjBobbyLost) dom.mjBobbyLost.textContent = `¥${stats.bobbyLost}`;
    if (dom.mjBailoutBtn) {
      dom.mjBailoutBtn.classList.toggle("hidden", stats.chips >= 50 || mjState.phase === "playing");
    }

    if (dom.mjPotPill) {
      dom.mjPotPill.textContent = `本局注码：${mjState.bet} 积分`;
    }

    // 样本期望值与胜率实时统计
    if (dom.mjMathStats) {
      const rate = stats.rounds > 0 ? `${Math.round((stats.wins / stats.rounds) * 100)}%` : "--";
      const ex = stats.rounds > 0 ? (stats.netProfit / stats.rounds).toFixed(1) : "0.0";
      const sign = Number(ex) > 0 ? "+" : "";
      dom.mjMathStats.textContent = `已玩 ${stats.rounds} 局 · 胜率 ${rate} · 样本期望 E[X] = ${sign}${ex} 分/局`;
    }

    // 注码按钮状态
    dom.mjBetChips.forEach((btn) => {
      const val = Number(btn.dataset.bet);
      btn.classList.toggle("active", val === mjState.bet);
      btn.disabled = mjState.phase === "playing" || (val > stats.chips && stats.chips >= 50);
    });

    // 渲染 Bobby 手牌
    if (dom.mjBobbyTiles) {
      dom.mjBobbyTiles.innerHTML = "";
      if (mjState.bobbyHand.length === 0) {
        for (let i = 0; i < 3; i++) dom.mjBobbyTiles.appendChild(createTileNode(null, { faceDown: true }));
      } else {
        mjState.bobbyHand.forEach((t, idx) => {
          const faceDown = mjState.phase === "playing" && idx > 0;
          dom.mjBobbyTiles.appendChild(createTileNode(t, { faceDown }));
        });
      }
    }

    // 渲染玩家手牌
    if (dom.mjPlayerTiles) {
      dom.mjPlayerTiles.innerHTML = "";
      if (mjState.playerHand.length === 0) {
        for (let i = 0; i < 3; i++) dom.mjPlayerTiles.appendChild(createTileNode(null, { faceDown: true }));
      } else {
        const canSelectSwap = mjState.phase === "playing" && !mjState.hasSwapped;
        mjState.playerHand.forEach((t, idx) => {
          dom.mjPlayerTiles.appendChild(
            createTileNode(t, {
              selectable: canSelectSwap,
              selected: canSelectSwap && mjState.selectedSwapIdx === idx,
              onClick: () => {
                Sound.poke();
                mjState.selectedSwapIdx = mjState.selectedSwapIdx === idx ? null : idx;
                renderMahjongUI();
              }
            })
          );
        });
      }
    }

    // 牌型标签
    if (dom.mjPlayerRank) {
      dom.mjPlayerRank.textContent =
        mjState.playerHand.length === 3 ? evaluateMahjongHand(mjState.playerHand).name : "选注码后发牌";
    }
    if (dom.mjBobbyRank) {
      if (mjState.phase === "playing") {
        dom.mjBobbyRank.textContent = "亮出一张明牌，另两张扣着…";
      } else if (mjState.phase === "settled" && mjState.bobbyHand.length === 3) {
        dom.mjBobbyRank.textContent = evaluateMahjongHand(mjState.bobbyHand).name;
      } else {
        dom.mjBobbyRank.textContent = "等你下注开局…";
      }
    }

    // 操作按钮显隐
    const isPlaying = mjState.phase === "playing";
    if (dom.mjDealBtn) {
      dom.mjDealBtn.classList.toggle("hidden", isPlaying);
      dom.mjDealBtn.textContent = mjState.phase === "settled" ? "🀄 再来一局" : "🀄 发牌开局";
      dom.mjDealBtn.disabled = stats.chips < 50;
    }
    if (dom.mjSwapBtn) {
      dom.mjSwapBtn.classList.toggle("hidden", !isPlaying);
      dom.mjSwapBtn.disabled = mjState.hasSwapped || mjState.selectedSwapIdx === null;
      dom.mjSwapBtn.textContent = mjState.hasSwapped ? "✓ 本局已换牌" : "🔄 换选中牌（限1次）";
    }
    if (dom.mjDoubleBtn) {
      dom.mjDoubleBtn.classList.toggle("hidden", !isPlaying);
      dom.mjDoubleBtn.disabled = stats.chips < mjState.bet * 2;
      dom.mjDoubleBtn.textContent = `🔥 加倍开牌（${mjState.bet * 2}）`;
    }
    if (dom.mjShowdownBtn) {
      dom.mjShowdownBtn.classList.toggle("hidden", !isPlaying);
    }
  }

  function dealMahjongRound() {
    const stats = Storage.getMahjongStats();
    if (stats.chips < 50) {
      setMjComment("“您这分儿都输光了！点右上角『借机票钱 +500』我先垫着——上个月我去澳门回来机票也是借钱买的。”", "lose");
      renderMahjongUI();
      return;
    }
    if (mjState.bet > stats.chips) {
      mjState.bet = Math.min(50, stats.chips);
    }
    Sound.feed();
    mjState.deck = buildMahjongDeck();
    mjState.playerHand = [mjState.deck.pop(), mjState.deck.pop(), mjState.deck.pop()];
    mjState.bobbyHand = [mjState.deck.pop(), mjState.deck.pop(), mjState.deck.pop()];
    mjState.selectedSwapIdx = null;
    mjState.hasSwapped = false;
    mjState.phase = "playing";
    setMjComment("“牌发好了！点选你手里最嫌弃的一张可以换一次牌，觉得稳赢就点『加倍开牌』，甭怂！”");
    renderMahjongUI();
  }

  function swapSelectedTile() {
    if (mjState.phase !== "playing" || mjState.hasSwapped || mjState.selectedSwapIdx === null) return;
    Sound.toggle();
    const newTile = mjState.deck.pop();
    mjState.playerHand[mjState.selectedSwapIdx] = newTile;
    mjState.selectedSwapIdx = null;
    mjState.hasSwapped = true;
    const evalP = evaluateMahjongHand(mjState.playerHand);
    setMjComment(`“嚯，换了张【${newTile.numText}${newTile.suitText}】！现在手牌是「${evalP.name}」，开牌还是加倍？”`);
    renderMahjongUI();
  }

  function showdownMahjong({ doubled = false } = {}) {
    if (mjState.phase !== "playing") return;
    const stats = Storage.getMahjongStats();
    const stake = doubled ? Math.min(stats.chips, mjState.bet * 2) : Math.min(stats.chips, mjState.bet);
    const pEval = evaluateMahjongHand(mjState.playerHand);
    const bEval = evaluateMahjongHand(mjState.bobbyHand);

    mjState.phase = "settled";
    stats.rounds += 1;

    if (pEval.score > bEval.score) {
      const winAmt = Math.round(stake * pEval.mult);
      stats.chips += winAmt;
      stats.bobbyLost += winAmt;
      stats.wins += 1;
      stats.netProfit += winAmt;
      Sound.feed();
      const winLines = [
        `“不儿！这手【${pEval.name}】给我打懵了，又输你 ${winAmt} 分！算上昨儿的，我今儿都输 ¥${stats.bobbyLost} 了，这马尔科夫链绝对有问题！”`,
        `“行行行，手气不错赢走 ${winAmt} 分！可别得意啊，这只是小样本方差波动，真上桌久赌必输！”`,
        `“诶~ 气笑了！你这把【${pEval.name}】直接把我筛选了！拿走 ${winAmt} 分，回头把概率统计第 7 册给我背熟！”`
      ];
      setMjComment(winLines[Math.floor(Math.random() * winLines.length)], "win");
      if (doubled || pEval.mult >= 2) {
        Storage.updateState({ mood: -1 });
        Bobby.state.renderStatusBars({ mood: -1 });
      }
    } else if (pEval.score < bEval.score) {
      const loseAmt = Math.min(stats.chips, Math.round(stake * bEval.mult));
      stats.chips = Math.max(0, stats.chips - loseAmt);
      stats.losses += 1;
      stats.netProfit -= loseAmt;
      Sound.combo();
      const loseLines = [
        `“哈哈哈哈承让！我这手【${bEval.name}】收你 ${loseAmt} 分！看见没，数学期望 E[X] 都没算明白就敢${doubled ? "加倍梭哈" : "硬刚"}？久赌必输！”`,
        `“得嘞，${loseAmt} 分归我了！这波算交学费——把条件概率和马尔科夫链整明白再跟我坐一桌！”`,
        `“哎哟喂，输了 ${loseAmt} 分吧？别学我上个月去澳门借钱买机票，娱乐积分玩玩得了，赶紧回去写高数！”`
      ];
      setMjComment(loseLines[Math.floor(Math.random() * loseLines.length)], "lose");
      Storage.updateState({ mood: 1 });
      Bobby.state.renderStatusBars({ mood: 1 });
    } else {
      Sound.poke();
      setMjComment(`“嚯，居然打了个平手（都是【${pEval.name}】）！注码原路退回，再来一局分高下！”`);
    }

    Storage.saveMahjongStats(stats);
    Bobby.collection.record("table", dom.mjBobbyComment.textContent);
    renderMahjongUI();
  }

  function openMahjongModal() {
    Bobby.closeClassroomGame();
    if (!dom.mahjongBackdrop) return;
    Sound.toggle();
    if (mjState.phase !== "playing") {
      mjState.phase = "idle";
      mjState.playerHand = [];
      mjState.bobbyHand = [];
    }
    renderMahjongUI();
    dom.mahjongBackdrop.classList.remove("hidden");
  }

  function closeMahjongModal() {
    if (!dom.mahjongBackdrop) return;
    dom.mahjongBackdrop.classList.add("hidden");
    Bobby.state.renderStatusBars();
  }

  function bindEvents() {
    dom.openMahjongBtn = document.getElementById("open-mahjong-btn");
    dom.mahjongBackdrop = document.getElementById("mahjong-modal-backdrop");
    dom.mjCloseBtn = document.getElementById("mj-close-btn");
    dom.mjPlayerChips = document.getElementById("mj-player-chips");
    dom.mjBobbyLost = document.getElementById("mj-bobby-lost");
    dom.mjBailoutBtn = document.getElementById("mj-bailout-btn");
    dom.mjBobbyRank = document.getElementById("mj-bobby-rank");
    dom.mjBobbyTiles = document.getElementById("mj-bobby-tiles");
    dom.mjPotPill = document.getElementById("mj-pot-pill");
    dom.mjPlayerRank = document.getElementById("mj-player-rank");
    dom.mjPlayerTiles = document.getElementById("mj-player-tiles");
    dom.mjBobbyComment = document.getElementById("mj-bobby-comment");
    dom.mjBetChips = document.querySelectorAll(".mj-chip-btn");
    dom.mjDealBtn = document.getElementById("mj-deal-btn");
    dom.mjSwapBtn = document.getElementById("mj-swap-btn");
    dom.mjDoubleBtn = document.getElementById("mj-double-btn");
    dom.mjShowdownBtn = document.getElementById("mj-showdown-btn");
    dom.mjMathStats = document.getElementById("mj-math-stats");

    if (dom.openMahjongBtn) {
      dom.openMahjongBtn.addEventListener("click", openMahjongModal);
    }
    if (dom.mjCloseBtn) {
      dom.mjCloseBtn.addEventListener("click", closeMahjongModal);
    }
    if (dom.mahjongBackdrop) {
      dom.mahjongBackdrop.addEventListener("click", (e) => {
        if (e.target === dom.mahjongBackdrop) closeMahjongModal();
      });
    }
    dom.mjBetChips.forEach((btn) => {
      btn.addEventListener("click", () => {
        if (mjState.phase === "playing") return;
        Sound.toggle();
        mjState.bet = Number(btn.dataset.bet) || 100;
        renderMahjongUI();
      });
    });
    if (dom.mjDealBtn) dom.mjDealBtn.addEventListener("click", dealMahjongRound);
    if (dom.mjSwapBtn) dom.mjSwapBtn.addEventListener("click", swapSelectedTile);
    if (dom.mjDoubleBtn) dom.mjDoubleBtn.addEventListener("click", () => showdownMahjong({ doubled: true }));
    if (dom.mjShowdownBtn) dom.mjShowdownBtn.addEventListener("click", () => showdownMahjong({ doubled: false }));
    if (dom.mjBailoutBtn) {
      dom.mjBailoutBtn.addEventListener("click", () => {
        Sound.feed();
        const stats = Storage.getMahjongStats();
        stats.chips += 500;
        Storage.saveMahjongStats(stats);
        setMjComment("“行吧，先借你 500 娱乐积分当回程机票钱！再输光了就乖乖去写《伟伟道来》！”");
        renderMahjongUI();
      });
    }
  }

  return { bindEvents };
})();
