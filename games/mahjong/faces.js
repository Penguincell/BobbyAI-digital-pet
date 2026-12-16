// 牌面共用 60 × 84 坐标，游戏逻辑仍以 suit 和 val 判定牌型。
Bobby.mahjongFace = (function () {
  const ink = { r: "#bb2422", g: "#087447", b: "#183966" };
  const paper = "#fff9e9";

  function rosette(x, y, radius, color) {
    const petals = Array.from({ length: 8 }, (_, i) =>
      '<ellipse cy="-6.6" rx="1.2" ry="2" transform="rotate(' + i * 45 + ')"/>'
    ).join("");
    return `<g transform="translate(${x} ${y}) scale(${radius / 10})" fill="${ink[color]}">
      <circle r="10"/><g fill="${paper}">${petals}<circle r="4.4"/></g>
      <circle r="3.2"/><circle r="1" fill="${paper}"/>
    </g>`;
  }

  function dots(n) {
    if (n === 1) return rosette(30,42,27,"g") + rosette(30,42,15,"b") + rosette(30,42,8,"r");
    const layouts = {
      2: [[30,24,"g"],[30,60,"b"]],
      3: [[14,16,"b"],[30,42,"r"],[46,68,"g"]],
      4: [[16,23,"b"],[44,23,"g"],[16,61,"g"],[44,61,"b"]],
      5: [[16,16,"b"],[44,16,"g"],[30,42,"r"],[16,68,"g"],[44,68,"b"]],
      6: [[16,15,"g"],[44,15,"g"],[16,43,"r"],[44,43,"r"],[16,69,"r"],[44,69,"r"]],
      7: [[10,11,"g"],[30,20,"g"],[50,29,"g"],[18,48,"r"],[42,48,"r"],[18,70,"r"],[42,70,"r"]]
    };
    if (n <= 7) {
      const radius = [0,0,16,12,13,11.5,11.5,9.5][n];
      return layouts[n].map(([x,y,c]) => rosette(x,y,radius,c)).join("");
    }
    const xs = n === 8 ? [18,42] : [10,30,50];
    return Array.from({ length: n }, (_, i) => {
      const row = Math.floor(i / xs.length);
      const y = n === 8 ? 12 + 20 * row : 16 + 26 * row;
      return rosette(xs[i % xs.length], y, 9.2, n === 8 ? "b" : "rgb"[row]);
    }).join("");
  }

  function bamboo(x, y, color, angle = 0, scale = 1) {
    return `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})" fill="${ink[color]}">
      <rect x="-3.6" y="-13" width="7.2" height="26" rx="2"/>
      <path d="M-5 -12H5 M-5 0H5 M-5 12H5" stroke="${ink[color]}" stroke-width="3.4" stroke-linecap="round"/>
      <path d="M-1.5 -9V-3 M-1.5 3V9" stroke="${paper}" stroke-width="1.7" stroke-linecap="round"/>
    </g>`;
  }

  function sticks(n) {
    if (n === 1) return `
      <path fill="#183966" d="M30 44Q26 70 5 81Q11 56 30 44M34 46Q37 68 17 80L26 52Z"/>
      <path fill="#087447" d="M6 9Q15 14 26 10Q41 6 42 21Q42 28 51 36Q60 49 39 58Q19 57 14 41Q12 32 25 23Q28 19 17 18Z"/>
      <path fill="#bb2422" d="M17 15L2 22L18 20ZM20 11Q14 3 7 5Q14 6 15 12ZM38 55L35 70H44L39 67L42 55ZM48 51L49 66H57L52 63L51 49Z"/>
      <path fill="#fff9e9" d="M26 24Q33 30 42 24Q42 34 51 39Q55 49 43 53Q44 37 26 24"/>
      <path fill="#183966" stroke="#fff9e9" stroke-width="1.4" d="M33 29Q45 39 29 50L6 63Q11 39 33 29Z"/>
      <path stroke="#fff9e9" stroke-width="2" fill="none" d="M12 55L28 39M19 54L33 40"/>
      <circle cx="29" cy="16" r="4.5" fill="white"/><circle cx="28" cy="16" r="2.8" fill="#183966"/>`;
    if (n === 8) {
      // 八条上下各排一个相向的折线。
      return [23,61].map((y,row) => [10,23,37,50].map((x,i) =>
        bamboo(x,y,i === 1 || i === 2 ? "b" : "g", (i % 2 === row ? 23 : -23),.87)
      ).join("")).join("");
    }
    const layouts = {
      2: [[30,23],[30,61]],
      3: [[30,21],[16,62],[44,62]],
      4: [[16,22],[44,22],[16,62],[44,62]],
      5: [[12,22],[48,22],[30,42,"r"],[12,62],[48,62]],
      6: [[12,22],[30,22],[48,22],[12,62],[30,62],[48,62]],
      7: [[30,14,"r"],[12,42],[30,42],[48,42],[12,70],[30,70],[48,70]],
      9: [14,42,70].flatMap(y => [[12,y],[30,y,"r"],[48,y]])
    };
    return layouts[n].map(([x,y,c]) => bamboo(x,y,c || "g",0,n >= 7 ? .82 : 1.15)).join("");
  }

  return function (tile) {
    let art;
    if (tile.suit === "tong") art = dots(tile.val);
    else if (tile.suit === "tiao") art = sticks(tile.val);
    else if (tile.honorKey === "bai") {
      art = '<g stroke="#183966" fill="none"><rect x="9" y="10" width="42" height="64" stroke-width="4"/><rect x="14" y="15" width="32" height="54" stroke-width="2" stroke-dasharray="6 3"/></g>';
    } else if (tile.suit === "wan") {
      art = `<text x="30" y="36" font-size="38" fill="#162033">${tile.numText}</text>
        <text x="30" y="76" font-size="40" fill="#bb2422">萬</text>`;
    } else {
      art = `<text x="30" y="62" font-size="56" fill="${tile.honorKey === "fa" ? ink.g : ink.r}">${tile.numText}</text>`;
    }
    return `<svg class="mj-face" viewBox="0 0 60 84" aria-hidden="true" text-anchor="middle">${art}</svg>`;
  };
})();
