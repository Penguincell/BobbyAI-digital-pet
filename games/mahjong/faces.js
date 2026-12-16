// 牌面共用 60 × 84 坐标，游戏逻辑仍以 suit 和 val 判定牌型。
Bobby.mahjongFace = (function () {
  const ink = { r: "#bb2422", g: "#087447", b: "#183966" };
  const paper = "#fff9e9";

  function ring(x, y, radius, c) {
    return `<g transform="translate(${x} ${y}) scale(${radius / 10})" fill="${ink[c]}">
      <circle r="10"/><circle r="7.3" fill="${paper}"/>
      <circle r="5.5"/><circle r="3.4" fill="${paper}"/><circle r="1.45"/>
    </g>`;
  }

  function flower() {
    const petals = Array.from({ length: 16 }, (_, i) =>
      `<path transform="rotate(${22.5 * i})" d="M-2.7 -13L-4.3 -21Q0 -29 4.3 -21L2.7 -13Z"/>`
    ).join("");
    return `<g transform="translate(30 42)" fill="none">
      <circle r="27" stroke="${ink.b}" stroke-width="2.6"/>
      <g stroke="${ink.g}" stroke-width="1.5">${petals}</g>
      <circle r="12.8" stroke="${ink.g}" stroke-width="1.7"/>
      <g stroke="${ink.r}" stroke-width="2.6">
        <circle r="9.5"/><path d="M0 -8V8M-8 0H8"/>
      </g>
    </g>`;
  }

  function dots(n) {
    if (n === 1) return flower();
    const layouts = {
      2: [[30,23,"b"],[30,61,"g"]],
      3: [[15,18,"b"],[30,42,"r"],[45,66,"g"]],
      4: [[15,21,"g"],[45,21,"b"],[15,63,"b"],[45,63,"g"]],
      5: [[15,17,"g"],[45,17,"b"],[30,42,"r"],[15,67,"b"],[45,67,"g"]],
      6: [[18,14,"g"],[42,14,"g"],[18,46,"r"],[42,46,"r"],[18,69,"r"],[42,69,"r"]],
      7: [[10,12,"g"],[30,20,"g"],[50,28,"g"],[19,48,"r"],[41,48,"r"],[19,69,"r"],[41,69,"r"]],
      8: [12,32,52,72].flatMap(y => [[19,y,"b"],[41,y,"b"]]),
      9: ["b","r","g"].flatMap((c,row) => [10,30,50].map(x => [x,16+26*row,c]))
    };
    const radius = [0,0,14,11.5,11.5,11.5,10.7,9.7,9.6,9.6][n];
    return layouts[n].map(([x,y,c]) => ring(x,y,radius,c)).join("");
  }
  // 条子留白，沿竹节外轮廓勾线。七条、九条使用较短的竹节。
  function bamboo(x, y, color, short) {
    const d = short
      ? "M-3.2 -6.3 C-5 -13 5 -13 3.2 -6.3 Q2.5 -4.5 3.2 -2.2 Q3.9 0 3.2 2.2 Q2.5 4.5 3.2 6.3 C5 13 -5 13 -3.2 6.3 Q-2.5 4.5 -3.2 2.2 Q-3.9 0 -3.2 -2.2 Q-2.5 -4.5 -3.2 -6.3Z"
      : "M-3.7 -10 C-6 -18 6 -18 3.7 -10 Q2.6 -7 3.7 -3 Q4.6 0 3.7 3 Q2.6 7 3.7 10 C6 18 -6 18 -3.7 10 Q-2.6 7 -3.7 3 Q-4.6 0 -3.7 -3 Q-2.6 -7 -3.7 -10Z";
    return `<path transform="translate(${x} ${y})" d="${d}" fill="${paper}" stroke="${ink[color]}" stroke-width="2.8"/>`;
  }

  function sticks(n) {
    if (n === 1) return `
      <g stroke-linecap="round" stroke-linejoin="round">
        <path d="M4 39Q5 52 18 50T40 54M21 48Q10 64 17 76M14 63Q16 55 25 56Q22 62 14 63M34 25Q47 20 48 14T54 6M40 21Q45 13 49 16Q51 22 40 21" stroke="#118238" stroke-width="2.2" fill="none"/>
        <path d="M21 18L10 9L22 12L17 5Q27 10 34 6Q28 13 23 11L25 17Z M35 41Q53 54 58 78Q51 61 28 45Z" fill="#bf2522" stroke="#a6201d" stroke-width="1.4"/>
        <g stroke="#18265e" stroke-width="2" fill="${paper}">
          <path d="M24 26Q38 17 44 27T58 29Q44 38 24 32Z"/>
          <path d="M33 26L47 32M36 23L48 30M19 18L9 17L18 21M22 43L18 50M28 44L25 50"/>
          <path d="M18 18Q25 11 30 23Q34 34 45 50L24 42Q8 45 15 27Z"/>
          <path d="M29 30L40 45L26 38M18 28L17 37M21 29L21 39M24 29L25 38" fill="none"/>
          <circle cx="22" cy="21" r="2.3"/>
        </g>
      </g>`;
    if (n === 8) {
      // 两侧直条，中间两根连成折线，下排镜像。
      const row = `<path d="M12 29Q16 22 20 20L26 12Q30 6 34 12L40 20Q44 22 48 29L48 37Q44 37 36 27L30 20L24 27Q16 37 12 37Z"
        fill="${paper}" stroke="${ink.g}" stroke-linejoin="round" stroke-width="2.8"/>
        ${bamboo(11,22,"g")}${bamboo(49,22,"g")}`;
      return row + `<g transform="translate(0 84) scale(1 -1)">${row}</g>`;
    }
    const layouts = {
      2: [[30,23],[30,61]],
      3: [[30,23],[12,61],[48,61]],
      4: [[17,23],[43,23],[17,61],[43,61]],
      5: [[12,23],[48,23],[30,42,"r"],[12,61],[48,61]],
      6: [[12,23],[30,23],[48,23],[12,61],[30,61],[48,61]],
      7: [[30,15,"r"],[12,42],[30,42,"b"],[48,42],[12,69],[30,69,"b"],[48,69]],
      9: [15,42,69].flatMap(y => [[12,y],[30,y,"r"],[48,y]])
    };
    return layouts[n].map(([x,y,c]) => bamboo(x,y,c || "g",n >= 7)).join("");
  }
  // 用固定笔形，避免手机字体回退把万子排成印刷体。
  const numbers = [
    "",
    "M7 20Q16 20 36 15Q49 12 53 20Q53 22 46 21Q34 19 15 25Q10 26 7 20Z",
    "M15 10Q21 11 38 7Q46 6 44 11Q41 14 20 15Q17 15 15 10ZM7 28Q14 28 39 24Q50 22 53 29Q53 31 46 30Q34 28 14 33Q9 33 7 28Z",
    "M15 6Q24 6 37 3Q43 2 45 7Q44 9 21 11Q17 11 15 6ZM18 17Q22 18 36 14Q42 13 42 18Q40 20 23 22Q19 22 18 17ZM7 29Q15 30 39 26Q50 24 53 31Q53 33 47 32Q35 30 14 34Q9 34 7 29Z",
    "M8 8Q13 8 16 12L18 31Q16 37 13 30ZM14 10Q26 9 43 6Q47 5 52 11L47 31Q44 37 41 30L44 11Q35 10 16 14ZM23 12L29 11Q30 21 18 26Q23 20 23 12ZM32 11L37 10Q34 20 42 17L42 22Q28 27 32 11ZM16 27L44 24L43 29L17 31Z",
    "M14 7Q25 7 39 4Q46 4 45 8L18 12ZM26 10L32 9L25 30L19 31ZM16 18L38 14Q45 15 43 19L39 29H33L36 19L20 22ZM6 30L43 26Q51 25 54 32Q38 30 13 35Z",
    "M23 3Q35 4 34 11Q30 15 23 3ZM9 16Q18 16 42 11Q49 10 51 16Q40 15 15 21ZM21 21Q25 20 27 25Q22 32 8 35Q17 28 21 21ZM33 21Q49 23 50 33Q48 39 41 31Z",
    "M6 21Q16 20 43 11Q51 9 53 15Q35 17 13 26ZM20 5Q26 1 29 7L28 24Q28 32 44 27L47 19Q55 30 48 33Q23 40 22 26L22 11Z",
    "M17 13Q22 12 24 17Q20 30 4 35Q14 25 17 13ZM22 7L32 4Q37 4 39 11Q45 23 57 29Q49 34 43 30Q37 24 32 10L25 11Z",
    "M23 2Q32 1 32 7Q29 29 7 36Q23 21 23 2ZM10 16L38 9Q44 8 45 14Q35 26 40 29Q44 31 49 26L51 20Q60 34 46 35Q25 37 37 15L16 21Z"
  ];
  const wan = "M8 10Q19 10 43 6Q51 5 53 10Q33 10 13 14ZM17 3Q23 2 24 6L25 16Q21 17 20 12ZM37 1Q44 1 42 6L34 16Q37 7 37 1Z M15 17L20 19L22 30L18 31ZM18 17L41 14Q46 14 45 18L41 29L37 29L39 18L20 20ZM20 23L40 20V23L20 26ZM20 28L40 25L39 28L20 31ZM27 18L33 17L32 39L28 40ZM7 33Q14 32 15 37L15 47L11 46ZM12 33L46 29Q53 29 52 34L49 45Q48 51 44 49L38 44L44 45L46 33L14 37ZM18 40L38 37L40 40L22 44ZM35 35Q44 36 42 42Q41 44 35 35Z";

  function characters(n) {
    return `<path fill="#17194e" d="${numbers[n]}"/>
      <path fill="#b31f20" transform="translate(0 36) scale(1 .94)" d="${wan}"/>`;
  }

  return function (tile) {
    let art;
    if (tile.suit === "tong") art = dots(tile.val);
    else if (tile.suit === "tiao") art = sticks(tile.val);
    else if (tile.honorKey === "bai") {
      art = '<g stroke="#183966" fill="none"><rect x="9" y="10" width="42" height="64" stroke-width="4"/><rect x="14" y="15" width="32" height="54" stroke-width="2" stroke-dasharray="6 3"/></g>';
    } else if (tile.suit === "wan") {
      art = characters(tile.val);
    } else {
      art = `<text x="30" y="62" font-size="56" fill="${tile.honorKey === "fa" ? ink.g : ink.r}">${tile.numText}</text>`;
    }
    return `<svg class="mj-face" viewBox="0 0 60 84" aria-hidden="true" text-anchor="middle">${art}</svg>`;
  };
})();
