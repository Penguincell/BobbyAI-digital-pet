(function () {
  window.Bobby = window.Bobby || {};

  function createWallPlasterTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    // Subtle vertical ambient-occlusion gradient (warmer near ceiling/floor like real room!)
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#e2ddd4");
    grad.addColorStop(0.15, "#ece8e1");
    grad.addColorStop(0.85, "#eae5dd");
    grad.addColorStop(1, "#dad4c9");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);
    // Fine plaster micro-grain
    for (let i = 0; i < 2400; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(0,0,0,0.018)" : "rgba(255,255,255,0.03)";
      ctx.fillRect((i * 131 + 17) % 512, (i * 83 + 29) % 512, 2, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createCampusPosterTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 384;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#fdf8f2";
    ctx.fillRect(0, 0, 256, 384);
    ctx.fillStyle = "#c8232c";
    ctx.fillRect(0, 0, 256, 76);
    ctx.fillStyle = "#fde047";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("社会主义核心价值观", 128, 48);

    const rows = [
      ["国家", "富强 民主 文明 和谐"],
      ["社会", "自由 平等 公正 法治"],
      ["公民", "爱国 敬业 诚信 友善"]
    ];
    rows.forEach(([tag, words], i) => {
      const y = 128 + i * 74;
      ctx.strokeStyle = "#b91c1c";
      ctx.lineWidth = 2;
      ctx.strokeRect(20, y - 24, 52, 34);
      ctx.fillStyle = "#b91c1c";
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(tag, 46, y - 2);
      ctx.fillStyle = "#1e293b";
      ctx.font = "bold 15px sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(words, 84, y - 2);
    });
    ctx.fillStyle = "#c8232c";
    ctx.fillRect(0, 354, 256, 30);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.flipY = false;
    return tex;
  }

  function createOakWoodTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#c29b6c";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 90; i++) {
      const shade = ((i * 23) % 20) - 10;
      ctx.fillStyle = `rgb(${190 + shade}, ${152 + Math.round(shade * 0.8)}, ${105 + Math.round(shade * 0.6)})`;
      ctx.fillRect(0, i * 6, 512, 5);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createCampusSignTexture(title, subtitle, bgHex, accentHex) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 192;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 192);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, 492, 172);
    ctx.fillStyle = accentHex;
    ctx.font = "bold 40px 'Noto Serif SC', serif";
    ctx.textAlign = "center";
    ctx.fillText(title, 256, 86);
    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "22px sans-serif";
    ctx.fillText(subtitle, 256, 142);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.flipY = false;
    return tex;
  }

  function createPavingTexture() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#4d4944"; // deep realistic stone grout
    ctx.fillRect(0, 0, 1024, 1024);
    const step = 256;
    for (let y = 0; y < 1024; y += step) {
      for (let x = 0; x < 1024; x += step) {
        const s = (((x * 3 + y * 5) / step) % 7) * 3 - 10;
        const grad = ctx.createLinearGradient(x, y, x + step, y + step);
        grad.addColorStop(0, `rgb(${136 + s}, ${131 + s}, ${123 + s})`);
        grad.addColorStop(1, `rgb(${124 + s}, ${119 + s}, ${112 + s})`);
        ctx.fillStyle = grad;
        ctx.fillRect(x + 4, y + 4, step - 8, step - 8);
      }
    }
    // Multi-scale realistic granite & weathering mineral speckles
    for (let i = 0; i < 6500; i++) {
      const px = (i * 197 + 13) % 1024;
      const py = (i * 131 + 37) % 1024;
      const sz = i % 7 === 0 ? 3 : 2;
      ctx.fillStyle = i % 3 === 0 ? "rgba(30,26,22,0.08)" : (i % 3 === 1 ? "rgba(255,250,242,0.07)" : "rgba(85,78,70,0.06)");
      ctx.fillRect(px, py, sz, sz);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(12, 18);
    tex.anisotropy = 8;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createFoliageTexture(isBlossom) {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = isBlossom ? "#7a1d13" : "#24401d";
    ctx.fillRect(0, 0, 512, 512);
    const palette = isBlossom
      ? ["#8f2216", "#a82d1a", "#c4421f", "#6b1810", "#d95b2b", "#3a4f22"]
      : ["#233d1c", "#2d4f24", "#3b662d", "#1c3316", "#4b7a38", "#335927"];
    for (let i = 0; i < 1600; i++) {
      const x = (i * 163 + 19) % 512;
      const y = (i * 97 + 41) % 512;
      const rx = 5 + (i % 7) * 2.2;
      const ry = 3 + (i % 4) * 1.4;
      const ang = ((i * 37) % 314) / 100;
      ctx.fillStyle = palette[i % palette.length];
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, ang, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createArchGlassTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    // Deep architectural glass gradient reflecting blue sky + warm horizon
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, "#132338");
    grad.addColorStop(0.55, "#1f3854");
    grad.addColorStop(1, "#2f4e6d");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle diagonal glass reflection sheen
    ctx.fillStyle = "rgba(219, 234, 254, 0.08)";
    ctx.beginPath();
    ctx.moveTo(0, 120);
    ctx.lineTo(260, 0);
    ctx.lineTo(390, 0);
    ctx.lineTo(0, 260);
    ctx.closePath();
    ctx.fill();

    // Subtle interior warm classroom hints behind panes
    ctx.fillStyle = "rgba(254, 240, 199, 0.09)";
    ctx.fillRect(24, 260, 200, 180);
    ctx.fillRect(280, 120, 200, 160);

    // Dark aluminum mullions
    ctx.strokeStyle = "#18202c";
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 502);
    ctx.beginPath();
    ctx.moveTo(256, 0); ctx.lineTo(256, 512);
    ctx.moveTo(0, 256); ctx.lineTo(512, 256);
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createSkyDomeTexture(mode) {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext("2d");
    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    if (mode === "night") {
      grad.addColorStop(0, "#070d1c");
      grad.addColorStop(0.55, "#12213d");
      grad.addColorStop(1, "#1e2e4f");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 260; i++) {
        ctx.fillStyle = `rgba(255,255,255,${0.25 + (i % 5) * 0.14})`;
        ctx.fillRect((i * 197 + 13) % 1024, (i * 73 + 11) % 280, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
      }
    } else if (mode === "sunset") {
      grad.addColorStop(0, "#2c4c82");
      grad.addColorStop(0.38, "#8c5b7c");
      grad.addColorStop(0.68, "#e68a65");
      grad.addColorStop(0.88, "#f7c47c");
      grad.addColorStop(1, "#f2b880");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 18; i++) {
        const cx = (i * 157 + 40) % 1024;
        const cy = 120 + (i * 41) % 150;
        const rx = 68 + (i % 4) * 32;
        const ry = 18 + (i % 3) * 9;
        const cg = ctx.createRadialGradient(cx, cy, 4, cx, cy, rx);
        cg.addColorStop(0, "rgba(255, 214, 165, 0.58)");
        cg.addColorStop(1, "rgba(255, 214, 165, 0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (mode === "rain") {
      grad.addColorStop(0, "#334155");
      grad.addColorStop(0.45, "#475569");
      grad.addColorStop(0.8, "#64748b");
      grad.addColorStop(1, "#7c8ea3");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);
    } else {
      // Vibrant Shenzhen Azure Blue Sky + Fluffy Cumulus Clouds (matched to Photos 1, 2, 7!)
      grad.addColorStop(0, "#1d5fb3");
      grad.addColorStop(0.32, "#468cd8");
      grad.addColorStop(0.64, "#9acbf2");
      grad.addColorStop(0.86, "#e6f2fa");
      grad.addColorStop(1, "#e0e8ef");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 34; i++) {
        const cx = (i * 137 + 45) % 1024;
        const cy = 92 + (i * 31) % 165;
        const rx = 58 + (i % 5) * 32;
        const ry = 22 + (i % 4) * 12;
        const cg = ctx.createRadialGradient(cx, cy - ry * 0.2, 6, cx, cy, rx);
        cg.addColorStop(0, "rgba(255, 255, 255, 0.92)");
        cg.addColorStop(0.55, "rgba(241, 245, 249, 0.62)");
        cg.addColorStop(1, "rgba(226, 232, 240, 0)");
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createFloatingBadgeSprite(label, bgColor, borderColor) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 76;
    const ctx = c.getContext("2d");
    ctx.fillStyle = bgColor;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(8, 8, 240, 60, 26);
    else ctx.rect(8, 8, 240, 60);
    ctx.fill();
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 26px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, 128, 39);
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: true });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(1.35, 0.40, 1);
    return sp;
  }

  function createTerrazzoFloorTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#d9d6ce";
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = "rgba(130, 126, 118, 0.32)";
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, 253, 253);
    ctx.strokeRect(257.5, 1.5, 253, 253);
    ctx.strokeRect(1.5, 257.5, 253, 253);
    ctx.strokeRect(257.5, 257.5, 253, 253);

    const colors = ["#c6c2b8", "#e8e5dd", "#beb9ad", "#b2ada0"];
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect((i * 97 + 13) % 512, (i * 53 + 29) % 512, 2 + (i % 3), 2 + ((i + 1) % 2));
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(7, 8);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createGateClockTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 512, 512);
    // Luminous stained-glass blue-white clock face (faithful to Photo 6!)
    const g = ctx.createRadialGradient(256, 256, 30, 256, 256, 240);
    g.addColorStop(0, "#f0f9ff");
    g.addColorStop(0.65, "#bae6fd");
    g.addColorStop(1, "#7dd3fc");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(256, 256, 240, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#1e3a5f";
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(256, 256, 178, 0, Math.PI * 2);
    ctx.lineWidth = 5;
    ctx.stroke();
    // Stained-glass radial lead lines
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * 40, 256 + Math.sin(a) * 40);
      ctx.lineTo(256 + Math.cos(a) * 240, 256 + Math.sin(a) * 240);
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    const romans = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 32px serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    romans.forEach((rm, i) => {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(rm, 256 + Math.cos(a) * 208, 256 + Math.sin(a) * 208);
    });
    // Classic clock hands
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 12;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(256, 256);
    ctx.lineTo(185, 228);
    ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(256, 256);
    ctx.lineTo(368, 298);
    ctx.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.flipY = false;
    return tex;
  }

  function createRedBrickTexture() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const ctx = c.getContext("2d");
    // Authentic Shenzhen Middle School sun-warmed pale-grey mortar (Photos 1, 2, 7!)
    ctx.fillStyle = "#a89d92";
    ctx.fillRect(0, 0, 1024, 1024);

    const rows = 32;
    const cols = 14;
    const rh = 1024 / rows;
    const cw = 1024 / cols;
    // Exact sun-drenched warm clay terracotta palette matched to real SZMS photos!
    const palette = ["#b57352", "#a86646", "#bf7d5b", "#9e5e40", "#b06e4d", "#c48463", "#97593c"];
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const bx = col * cw + off + 2;
        const by = r * rh + 2;
        const bw = cw - 4;
        const bh = rh - 4;
        ctx.fillStyle = palette[(r * 7 + col * 5 + 21) % palette.length];
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = "rgba(255,235,215,0.08)";
        ctx.fillRect(bx, by, bw, 3);
        ctx.fillStyle = "rgba(45,22,12,0.12)";
        ctx.fillRect(bx, by + bh - 3, bw, 3);
      }
    }
    for (let i = 0; i < 8000; i++) {
      ctx.fillStyle = i % 2 === 0 ? "rgba(35,16,8,0.07)" : "rgba(245,218,195,0.07)";
      ctx.fillRect((i * 211 + 17) % 1024, (i * 139 + 29) % 1024, 3, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.center.set(0.5, 0.5);
    tex.rotation = Math.PI / 2;
    tex.repeat.set(4, 4);
    tex.anisotropy = 8;
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createWoodGrainTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#775134";
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 64; i++) {
      const shade = ((i * 19) % 18) - 9;
      ctx.fillStyle = `rgb(${118 + shade}, ${80 + Math.round(shade * 0.7)}, ${52 + Math.round(shade * 0.5)})`;
      ctx.fillRect(0, i * 8, 512, 7);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 2);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createNationalFlagTexture() {
    const c = document.createElement("canvas");
    c.width = 360;
    c.height = 240;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#de2910";
    ctx.fillRect(0, 0, 360, 240);

    function drawStar(cx, cy, r, rot) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.beginPath();
      for (let i = 0; i < 5; i++) {
        const a1 = (i * 72 - 90) * Math.PI / 180;
        const a2 = ((i * 72 + 36) - 90) * Math.PI / 180;
        if (i === 0) ctx.moveTo(Math.cos(a1) * r, Math.sin(a1) * r);
        else ctx.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
        ctx.lineTo(Math.cos(a2) * r * 0.38, Math.sin(a2) * r * 0.38);
      }
      ctx.closePath();
      ctx.fillStyle = "#ffde00";
      ctx.fill();
      ctx.restore();
    }

    drawStar(60, 60, 32, 0);
    drawStar(120, 24, 11, -0.35);
    drawStar(144, 48, 11, -0.1);
    drawStar(144, 84, 11, 0.25);
    drawStar(120, 108, 11, 0.55);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.flipY = false;
    return tex;
  }

  function createClockDialTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = "#f9fafb";
    ctx.beginPath();
    ctx.arc(128, 128, 124, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 60; i++) {
      const ang = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const major = i % 5 === 0;
      ctx.strokeStyle = major ? "#1e293b" : "#94a3b8";
      ctx.lineWidth = major ? 3.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(ang) * (major ? 100 : 109), 128 + Math.sin(ang) * (major ? 100 : 109));
      ctx.lineTo(128 + Math.cos(ang) * 118, 128 + Math.sin(ang) * 118);
      ctx.stroke();
    }

    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let n = 1; n <= 12; n++) {
      const ang = (n / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(String(n), 128 + Math.cos(ang) * 82, 128 + Math.sin(ang) * 82);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.flipY = false;
    return tex;
  }

  const BOARD_SLIDES = [
    {
      title: "深圳中学 · 数学竞赛课",
      lines: [
        "§3.2  特征值与线性变换",
        "A v = λ v ,   det(λI − A) = 0",
        "几何直觉：det(A) = 面积/体积缩放倍数",
        "奇异值分解：A = U Σ Vᵀ",
        "“这题讲三遍了！还错就站后门听！”"
      ]
    },
    {
      title: "微积分 · 洛必达与泰勒展开",
      lines: [
        "eˣ = 1 + x + x²/2! + x³/3! + o(x³)",
        "lim(x→0) (sin x − x) / x³ = −1/6",
        "∫₀^∞ e^(−x²) dx = √π / 2",
        "切记：先化简等价无穷小再洛必达！",
        "—— 《伟伟道来》第 4 册 P.118"
      ]
    },
    {
      title: "复数保命法则 · 欧拉公式",
      lines: [
        "e^(iθ) = cos θ + i sin θ",
        "e^(iπ) + 1 = 0   (上帝公式)",
        "|z₁ + z₂| ≤ |z₁| + |z₂|",
        "ω³ = 1  ⇒  1 + ω + ω² = 0",
        "“复数题错了就枪毙！全班互相举报！”"
      ]
    },
    {
      title: "祝 Bobby 生日快乐！",
      lines: [
        "★ 祝 Bobby 老师生日快乐 ★",
        "布置一题胖一斤  |  把把役满",
        "天上天下，唯我独尊",
        "早日脱发(划掉)  永远年轻！",
        "—— 深中泥岗全体学生敬上"
      ],
      accent: "#fde047"
    }
  ];

  function createBlackboardController() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext("2d");
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.flipY = false;
    let slideIndex = 0;

    function drawSlide(idx) {
      slideIndex = ((idx % BOARD_SLIDES.length) + BOARD_SLIDES.length) % BOARD_SLIDES.length;
      const slide = BOARD_SLIDES[slideIndex];

      const grad = ctx.createLinearGradient(0, 0, 1024, 512);
      grad.addColorStop(0, "#193328");
      grad.addColorStop(0.5, "#1d3b2e");
      grad.addColorStop(1, "#152b22");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);

      ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
      for (let i = 0; i < 18; i++) {
        ctx.beginPath();
        ctx.arc((i * 157 + 60) % 980, (i * 89 + 50) % 460, 35 + (i % 4) * 18, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = slide.accent || "#f8e3a3";
      ctx.font = "bold 36px 'Noto Serif SC', sans-serif";
      ctx.fillText(slide.title, 48, 72);

      ctx.strokeStyle = "rgba(248, 227, 163, 0.4)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(48, 92);
      ctx.lineTo(960, 92);
      ctx.stroke();

      slide.lines.forEach((line, i) => {
        ctx.fillStyle = i === slide.lines.length - 1 ? (slide.accent || "#fde68a") : "rgba(248, 250, 245, 0.94)";
        ctx.font = i === slide.lines.length - 1 ? "italic 28px sans-serif" : "30px 'JetBrains Mono', monospace";
        ctx.fillText(line, 56, 158 + i * 72);
      });

      ctx.strokeStyle = "rgba(186, 230, 253, 0.55)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(760, 350);
      ctx.lineTo(950, 350);
      ctx.moveTo(855, 390);
      ctx.lineTo(855, 200);
      ctx.stroke();

      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      for (let t = -70; t <= 70; t += 4) {
        const px = 855 + t;
        const py = 345 - (70 * 70 - t * t) * 0.025;
        if (t === -70) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      tex.needsUpdate = true;
    }

    function drawWrappedText(text, x, y, maxWidth, lineHeight) {
      let line = "";
      let cy = y;
      for (let i = 0; i < text.length; i++) {
        const ch = text[i];
        const test = line + ch;
        if (ctx.measureText(test).width > maxWidth && line.length > 0) {
          ctx.fillText(line, x, cy);
          line = ch;
          cy += lineHeight;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, x, cy);
      return cy + lineHeight;
    }

    function drawCustom(title, lines, accent) {
      const grad = ctx.createLinearGradient(0, 0, 1024, 512);
      grad.addColorStop(0, "#193328");
      grad.addColorStop(0.5, "#1d3b2e");
      grad.addColorStop(1, "#152b22");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);

      ctx.fillStyle = accent || "#fde047";
      ctx.font = "bold 36px 'Noto Serif SC', sans-serif";
      ctx.fillText(title, 48, 72);

      ctx.strokeStyle = "rgba(248, 227, 163, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(48, 92);
      ctx.lineTo(968, 92);
      ctx.stroke();

      let curY = 152;
      (lines || []).forEach((line, i) => {
        ctx.fillStyle = i === lines.length - 1 ? (accent || "#fde68a") : "rgba(248, 250, 245, 0.96)";
        ctx.font = i === 0 ? "bold 32px sans-serif" : "28px 'JetBrains Mono', sans-serif";
        curY = drawWrappedText(line, 52, curY, 916, i === 0 ? 46 : 54) + 10;
      });
      tex.needsUpdate = true;
    }

    drawSlide(0);
    return {
      texture: tex,
      nextSlide: () => {
        drawSlide(slideIndex + 1);
        return BOARD_SLIDES[slideIndex].title;
      },
      setSlide: drawSlide,
      drawCustom
    };
  }

  function createProjectionScreenTexture() {
    const c = document.createElement("canvas");
    c.width = 768;
    c.height = 480;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#f4f6f4";
    ctx.fillRect(0, 0, 768, 480);

    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(0, 444, 768, 36);
    ctx.fillStyle = "#3b82f6";
    ctx.fillRect(16, 454, 18, 18);
    ctx.fillStyle = "#64748b";
    ctx.font = "14px sans-serif";
    ctx.fillText("SZMS · 高二(1)班多媒体教学一体机", 48, 467);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(42, 34, 684, 386);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 34, 684, 386);

    ctx.fillStyle = "#9b2226";
    ctx.fillRect(42, 34, 684, 58);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 28px 'Noto Serif SC', sans-serif";
    ctx.fillText("深圳中学 · 泥岗校区   《伟伟道来》课堂实录", 68, 72);

    ctx.fillStyle = "#1e293b";
    ctx.font = "bold 46px 'Noto Serif SC', serif";
    ctx.textAlign = "center";
    ctx.fillText("天上天下，唯我独尊", 384, 182);

    ctx.fillStyle = "#475569";
    ctx.font = "24px sans-serif";
    ctx.fillText("WASD / 方向键控制 3D 奶娃 Bobby 满教室溜达", 384, 248);
    ctx.fillStyle = "#b45309";
    ctx.font = "bold 22px sans-serif";
    ctx.fillText("走到黑板 / 讲台 / 前门 / 后门按 E 触发互动", 384, 304);

    ctx.fillStyle = "#64748b";
    ctx.font = "19px monospace";
    ctx.fillText("Space 跳跃  ·  F 奶娃爆笑  ·  拖拽鼠标转视角", 384, 364);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.flipY = false;
    return tex;
  }

  function createClassboardTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 384;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(0, 0, 256, 384);
    ctx.fillStyle = "#1e3a5f";
    ctx.fillRect(12, 12, 232, 76);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 24px sans-serif";
    ctx.fillText("高二 (1) 班", 28, 48);
    ctx.fillStyle = "#93c5fd";
    ctx.font = "15px sans-serif";
    ctx.fillText("深圳中学 · 泥岗校区", 28, 74);

    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("当前课程：数学竞赛", 24, 134);
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "17px sans-serif";
    ctx.fillText("任课教师：Bobby 老师", 24, 174);
    ctx.fillText("状态：随时可能拖堂", 24, 210);
    ctx.fillStyle = "#fde047";
    ctx.fillText("值日生：全班同学", 24, 252);

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(16, 290, 224, 72);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "15px sans-serif";
    ctx.fillText("点击或按 E 查看电子班牌", 34, 332);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.flipY = false;
    return tex;
  }

  function buildClassroom3D(scene) {
    const root = new THREE.Group();
    root.name = "ShenzhenMiddleSchoolClassroom";
    scene.add(root);

    const colliders = [];
    const interactables = [];
    const ledLampMats = [];
    const oppWinMats = [];
    let hourPivot = null;
    let minPivot = null;
    let secPivot = null;

    function addCollider(minX, maxX, minZ, maxZ, topY = 5.0, tag = "wall") {
      colliders.push({ minX, maxX, minZ, maxZ, topY, tag });
    }

    // Invisible walkable floor raycast plane covering BOTH classroom + grand campus courtyard!
    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(36.0, 38.0),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(9.0, 0.01, 0.5);
    root.add(floorMesh);

    const boardCtrl = createBlackboardController();
    const projTex = createProjectionScreenTexture();
    const flagTex = createNationalFlagTexture();
    const clockTex = createClockDialTexture();
    const classboardTex = createClassboardTexture();
    const floorTex = createTerrazzoFloorTexture();
    const pavingTex = createPavingTexture();
    const brickTex = createRedBrickTexture();
    const woodTex = createWoodGrainTexture();
    const wallTex = createWallPlasterTexture();
    const oakTex = createOakWoodTexture();
    const posterTex = createCampusPosterTexture();
    const monumentTex = createCampusSignTexture("深圳中学 · 泥岗校区", "凤凰木广场 · 深圳小斯坦福", "#8b1e1a", "#fde047");
    const libraryTex = createCampusSignTexture("深圳中学图书馆 · 资源中心", "SHENZHEN MIDDLE SCHOOL LIBRARY", "#162032", "#f8fafc");
    const canteenTex = createCampusSignTexture("SHENZHEN MIDDLE SCHOOL", "深圳中学 · 泥岗校区正门 / 斯善楼食堂", "#d8d3c8", "#3f3a34");
    const gateClockTex = createGateClockTexture();
    const backCultureTex = createCampusSignTexture("高二(1)班 · 深圳中学数学竞赛光荣榜", "天上天下，唯我独尊  ·  《伟伟道来》每日一题  ·  CMO 冲金班", "#1a3529", "#fde68a");
    const escapeCorridorTex = createCampusSignTexture("🏃 12:15 逃拖堂冲刺通道 →", "趁 Bobby 写板书，全速冲向泥岗食堂！", "#0f3d2e", "#6ee7b7");
    const archGlassTex = createArchGlassTexture();
    const foliageGreenTex = createFoliageTexture(false);
    const foliageBlossomTex = createFoliageTexture(true);
    const daySkyTex = createSkyDomeTexture("day");
    const sunsetSkyTex = createSkyDomeTexture("sunset");
    const rainSkyTex = createSkyDomeTexture("rain");
    const nightSkyTex = createSkyDomeTexture("night");

    // Panoramic Sky Dome (day / sunset / rain / starry night!)
    const skyDomeMat = new THREE.MeshBasicMaterial({ map: daySkyTex, side: THREE.BackSide, fog: false });
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 20), skyDomeMat);
    skyDome.position.set(10, 0, 0);
    root.add(skyDome);

    // Load dual-2K 64-sample Cycles Raytraced GI + AO Lightmaps (UV2) with cache-busting!
    const ASSET_VER = "szms_v5";
    const texLoader = new THREE.TextureLoader();
    const lightmapTex = texLoader.load(`assets/models/szms_lightmap.webp?v=${ASSET_VER}`);
    lightmapTex.flipY = false;
    lightmapTex.encoding = THREE.sRGBEncoding;

    const courtyardLmTex = texLoader.load(`assets/models/szms_courtyard_lm.webp?v=${ASSET_VER}`);
    courtyardLmTex.flipY = false;
    courtyardLmTex.encoding = THREE.sRGBEncoding;

    const shellMats = [];
    const courtyardPavingMats = [];
    const campusLampMats = [];
    let poolWaterMesh = null;
    let fanPivot = null;

    // Load high-detail Blender 5.3.0 ArchViz Shenzhen Middle School Nigang Classroom GLB!
    if (THREE.GLTFLoader) {
      const loader = new THREE.GLTFLoader();
      loader.load(
        `assets/models/szms_classroom.glb?v=${ASSET_VER}`,
        (gltf) => {
          const model = gltf.scene;
          model.traverse((obj) => {
            if (obj.name === "ClockHourHand") hourPivot = obj;
            else if (obj.name === "ClockMinHand") minPivot = obj;
            else if (obj.name === "ClockSecHand") secPivot = obj;
            else if (obj.name === "CeilingFanPivot") fanPivot = obj;

            if (!obj.isMesh) return;

            const n = obj.name || "";
            const matName = (obj.material && obj.material.name) || "";
            const hasUv2 = Boolean(obj.geometry && obj.geometry.attributes && obj.geometry.attributes.uv2);

            if (n.startsWith("Desk") || n.startsWith("Chair") || n.startsWith("Podium") || n.startsWith("Book") || n.startsWith("Bottle") || n.startsWith("Rafter") || n.startsWith("CorridorPillar") || n.startsWith("FrontDoorLeaf") || n.startsWith("Bench") || n.startsWith("Tree") || n.startsWith("Monument") || n.startsWith("LampPole")) {
              obj.castShadow = true;
              obj.receiveShadow = true;
            } else if (matName === "TerrazzoFloor" || matName === "WallCream" || matName === "WallSkirt" || n.startsWith("ClassroomShell") || n === "GrandCourtyardFloor" || n === "CorridorFloor" || n.startsWith("Plaza") || n === "PoolBridgeDeck") {
              obj.receiveShadow = true;
            }

            // Bind crisp dynamic CanvasTextures & Cycles 2K GI Lightmap!
            if (n === "DynamicChalkboard") {
              obj.material = new THREE.MeshStandardMaterial({ map: boardCtrl.texture, roughness: 0.85, metalness: 0.02 });
            } else if (n === "DynamicProjBoard") {
              obj.material = new THREE.MeshStandardMaterial({
                map: projTex,
                roughness: 0.32,
                emissive: new THREE.Color(0xffffff),
                emissiveIntensity: 0.10
              });
            } else if (n === "NationalFlag") {
              obj.material = new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.72 });
            } else if (n === "ClockFace") {
              obj.material = new THREE.MeshBasicMaterial({ map: clockTex, transparent: true, alphaTest: 0.4 });
            } else if (n === "ClassboardScreen") {
              obj.material = new THREE.MeshBasicMaterial({ map: classboardTex });
            } else if (n === "WallPoster") {
              obj.material = new THREE.MeshStandardMaterial({ map: posterTex, roughness: 0.55 });
            } else if (n === "MonumentSign" || n === "MonumentSignBack") {
              obj.material = new THREE.MeshStandardMaterial({ map: monumentTex, roughness: 0.45 });
            } else if (n === "LibrarySign") {
              obj.material = new THREE.MeshStandardMaterial({ map: libraryTex, roughness: 0.35, emissive: new THREE.Color(0x1e293b), emissiveIntensity: 0.18 });
            } else if (n === "CanteenSign") {
              obj.material = new THREE.MeshStandardMaterial({ map: canteenTex, roughness: 0.65 });
            } else if (n === "GateClockFace") {
              obj.material = new THREE.MeshStandardMaterial({
                map: gateClockTex,
                transparent: true,
                alphaTest: 0.25,
                emissive: new THREE.Color(0xbae6fd),
                emissiveMap: gateClockTex,
                emissiveIntensity: 0.85,
                roughness: 0.22
              });
            } else if (n === "BackCultureBoard") {
              obj.material = new THREE.MeshStandardMaterial({ map: backCultureTex, roughness: 0.72 });
            } else if (n === "EscapeCorridorSign") {
              obj.material = new THREE.MeshStandardMaterial({
                map: escapeCorridorTex,
                roughness: 0.3,
                emissive: new THREE.Color(0x10b981),
                emissiveIntensity: 0.28
              });
            } else if (matName === "CourtyardPaving" || n === "GrandCourtyardFloor" || n === "CorridorFloor") {
              const m = new THREE.MeshStandardMaterial({
                map: pavingTex,
                bumpMap: pavingTex,
                bumpScale: 0.014,
                lightMap: hasUv2 ? courtyardLmTex : null,
                lightMapIntensity: 1.15,
                roughness: 0.68,
                metalness: 0.05
              });
              obj.material = m;
              courtyardPavingMats.push(m);
            } else if (n === "PoolWater") {
              poolWaterMesh = obj;
              obj.material = new THREE.MeshStandardMaterial({
                color: 0x1e6b7b,
                roughness: 0.08,
                metalness: 0.32,
                transparent: true,
                opacity: 0.86
              });
            } else if (matName === "CampusStone" && hasUv2) {
              obj.material = new THREE.MeshStandardMaterial({
                map: pavingTex,
                color: 0xc8c2b8,
                lightMap: courtyardLmTex,
                lightMapIntensity: 1.15,
                roughness: 0.65
              });
            } else if (matName === "TerrazzoFloor") {
              const m = new THREE.MeshStandardMaterial({
                map: floorTex,
                bumpMap: floorTex,
                bumpScale: 0.008,
                color: 0xeae4da,
                lightMap: hasUv2 ? lightmapTex : null,
                lightMapIntensity: 1.25,
                roughness: 0.26,
                metalness: 0.08,
                envMapIntensity: 0.65
              });
              obj.material = m;
              shellMats.push(m);
            } else if (matName === "WallCream" || matName === "WallSkirt") {
              const m = new THREE.MeshStandardMaterial({
                map: wallTex,
                bumpMap: wallTex,
                bumpScale: 0.005,
                color: matName === "WallSkirt" ? 0xc8c1b6 : 0xebe5da,
                lightMap: hasUv2 ? lightmapTex : null,
                lightMapIntensity: 1.25,
                roughness: 0.90,
                metalness: 0.0
              });
              obj.material = m;
              shellMats.push(m);
            } else if (matName === "DeskTopWood" || n.startsWith("DeskTop")) {
              obj.material = new THREE.MeshStandardMaterial({
                map: oakTex,
                bumpMap: oakTex,
                bumpScale: 0.007,
                color: 0xf4e2c8,
                roughness: 0.40,
                metalness: 0.02,
                envMapIntensity: 0.45
              });
            } else if (n === "PodiumBody" || n === "FrontDoorLeaf" || n.includes("Jamb") || n.includes("SideL") || n.includes("SideR")) {
              obj.material = new THREE.MeshStandardMaterial({
                map: oakTex,
                bumpMap: oakTex,
                bumpScale: 0.012,
                color: 0xe6cfa8,
                roughness: 0.46,
                envMapIntensity: 0.42
              });
            } else if (matName === "NigangRedBrick" || n === "NigangOppBuilding" || n.startsWith("CorridorPillar") || n.startsWith("EastWingMain") || n.startsWith("EastGableStep") || n.startsWith("NorthLibMain") || n.startsWith("PortholeBridgeBody") || n.startsWith("SouthWing") || n === "GateAtticBrick" || n.startsWith("ClassroomExt") || n === "MonumentBody" || n.startsWith("EastCol") || n.startsWith("NorthLibCol") || n === "CorridorFascia") {
              obj.material = new THREE.MeshStandardMaterial({
                map: brickTex,
                bumpMap: brickTex,
                bumpScale: 0.032,
                color: 0xf4e8df,
                roughness: 0.84,
                metalness: 0.02
              });
            } else if (n.startsWith("TreeCrown") || n.startsWith("SillPlant")) {
              const isBlossom = matName.includes("Phoenix");
              const fTex = isBlossom ? foliageBlossomTex : foliageGreenTex;
              obj.material = new THREE.MeshStandardMaterial({
                map: fTex,
                bumpMap: fTex,
                bumpScale: 0.045,
                color: isBlossom ? 0xebcfc2 : 0xdbe6d5,
                roughness: 0.86,
                metalness: 0.0
              });
            } else if (n.startsWith("CeilingSlat") || n.startsWith("RoofBack") || n.startsWith("Rafter") || n === "CentralRidgeBeam" || n === "CorridorCeiling") {
              obj.material = new THREE.MeshStandardMaterial({
                map: woodTex,
                bumpMap: woodTex,
                bumpScale: 0.014,
                color: n.startsWith("CeilingSlat") ? 0xd4ba9c : 0x947354,
                roughness: 0.60
              });
            } else if (n.startsWith("LedGlow")) {
              const m = new THREE.MeshStandardMaterial({
                color: 0xffffff,
                emissive: 0xfff8e6,
                emissiveIntensity: 0.65,
                roughness: 0.2
              });
              obj.material = m;
              ledLampMats.push(m);
            } else if (n.startsWith("CampusLampGlow")) {
              const m = new THREE.MeshStandardMaterial({
                color: 0xfff7e0,
                emissive: 0xffd27d,
                emissiveIntensity: 0.35,
                roughness: 0.2
              });
              obj.material = m;
              campusLampMats.push(m);
            } else if (matName === "ArchCurtainGlass" || n.startsWith("OppWin") || n.startsWith("EastWin") || n === "NorthLibGlass" || n === "SouthSkybridgeGlass") {
              const m = new THREE.MeshStandardMaterial({
                map: archGlassTex,
                color: 0xffffff,
                emissive: 0xffe4b5,
                emissiveIntensity: 0.06,
                roughness: 0.14,
                metalness: 0.35
              });
              obj.material = m;
              oppWinMats.push(m);
            }
          });

          root.add(model);
          updateClockHands(Bobby.clock && Bobby.clock.now ? Bobby.clock.now() : new Date());
        },
        undefined,
        (err) => {
          console.error("Failed to load szms_classroom.glb:", err);
        }
      );
    }

    // =====================================================
    // 3D PLATFORM COLLIDERS (Jumpable podium, desks & chairs + solid walls!)
    // =====================================================
    // Front low podium platform step (auto step-up!)
    addCollider(-5.05, 5.05, -5.05, -3.30, 0.06, "platform");

    // Teacher's Podium (jumpable! topY = 1.06m)
    addCollider(1.28, 2.52, -4.02, -3.28, 1.06, "podium");

    // 4x3 Student Desks (topY = 0.765m) & Chairs (topY = 0.46m) — all jumpable!
    [-1.45, 0.75, 2.95].forEach((rz) => {
      [-3.4, -1.2, 1.2, 3.4].forEach((cx) => {
        addCollider(cx - 0.61, cx + 0.61, rz - 0.29, rz + 0.29, 0.765, "desk");
        addCollider(cx - 0.23, cx + 0.23, rz + 0.31, rz + 0.72, 0.46, "chair");
      });
    });

    // Classroom walls (leaving front & back right doorways open into the corridor & grand campus!)
    addCollider(-5.8, -5.05, -5.6, 6.2, 5.0, "wall"); // Left window wall
    addCollider(-5.6, 5.5, -5.8, -5.05, 5.0, "wall"); // Front classroom wall
    addCollider(-5.6, 5.5, 5.65, 6.4, 5.0, "wall");   // Back classroom wall
    addCollider(5.08, 5.52, -5.2, -4.38, 5.0, "wall");
    addCollider(5.08, 5.52, -2.82, 3.52, 5.0, "wall");
    addCollider(5.08, 5.52, 4.98, 5.8, 5.0, "wall");

    // Grand Campus Courtyard outer building boundaries (x: 5.5..22.8, z: -12.6..+14.5)
    addCollider(5.5, 24.0, -14.2, -12.4, 8.0, "wall"); // North Library wall
    addCollider(5.5, 24.0, 14.3, 16.0, 8.0, "wall");   // South Canteen/Sishan Wing
    addCollider(22.6, 24.5, -14.0, 15.5, 8.0, "wall"); // East Chengde Building
    addCollider(4.5, 5.5, -14.0, -5.6, 8.0, "wall");   // West courtyard north edge
    addCollider(4.5, 5.5, 6.2, 15.5, 8.0, "wall");     // West courtyard south edge

    // Walkable & Jumpable Grand Campus Features!
    // Central Raised Landmark Plaza steps (凤凰木广场开放阶梯)
    addCollider(13.3, 19.1, -3.6, 3.6, 0.22, "plaza");
    addCollider(13.8, 18.6, -3.1, 3.1, 0.44, "plaza");
    addCollider(14.3, 18.1, -2.6, 2.6, 0.66, "plaza");
    addCollider(15.0, 17.4, -1.96, -1.24, 0.94, "monument");
    addCollider(15.15, 17.25, -1.82, -1.38, 2.28, "monument");

    // Reflecting Pool stone bridge (walkable!) & lawn planters (jumpable!)
    addCollider(14.6, 17.8, 4.8, 8.8, 0.33, "bridge");
    addCollider(10.4, 14.8, -9.7, -5.9, 0.36, "planter");
    addCollider(17.4, 21.8, -9.7, -5.9, 0.36, "planter");

    // Jumpable campus benches, Mahjong Pavilion deck & HIGH-FREEDOM FLYABLE ROOFTOPS!
    addCollider(5.95, 6.45, 0.0, 1.6, 0.48, "bench");
    addCollider(20.15, 20.65, -0.8, 0.8, 0.48, "bench");
    addCollider(15.4, 17.0, -4.85, -4.35, 0.48, "bench");
    addCollider(9.6, 13.2, -1.8, 1.8, 0.12, "plaza");
    // Library grand entrance steps (auto step-up!)
    addCollider(10.4, 22.0, -12.5, -10.3, 0.16, "plaza");
    addCollider(10.9, 21.5, -12.5, -11.0, 0.32, "plaza");
    // Walkable rooftops & canopies (reachable via Free Flight / Jetpack!)
    addCollider(9.6, 13.2, -1.8, 1.8, 3.16, "roof");       // Mahjong Pavilion timber pergola roof
    addCollider(5.3, 9.3, -11.5, 12.5, 3.88, "roof");      // Red-brick corridor roof
    addCollider(10.2, 22.2, -14.0, -10.8, 4.45, "roof");   // Library glass canopy roof
    addCollider(-5.5, 5.5, -5.5, 6.1, 7.15, "roof");       // Classroom building outer roof
    addCollider(11.2, 21.8, 14.9, 19.5, 8.92, "roof");     // South Canteen skybridge deck

    // =====================================================
    // 3D BESPOKE MINI-GAME PROPS & GLOWING STATION BEACONS
    // =====================================================
    const animatedProps = [];

    // 1. 🀄 Outdoor Green-Felt Mahjong Table inside the Timber Pavilion + 4 Stools + Tiles + Tea Cups (x = 11.4, y = 0.12, z = 0.0)
    const mjGroup = new THREE.Group();
    mjGroup.position.set(11.4, 0.12, 0.0);
    const mjWoodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.52 });
    const mjFeltMat = new THREE.MeshStandardMaterial({ color: 0x156b43, roughness: 0.88 });
    const mjTileMat = new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.35 });
    const mjTileBackMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.38 });
    const mjPedestal = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.72, 0.42), mjWoodMat);
    mjPedestal.position.y = 0.36;
    mjPedestal.castShadow = true;
    mjGroup.add(mjPedestal);
    const mjFrame = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 1.18), mjWoodMat);
    mjFrame.position.y = 0.74;
    mjFrame.castShadow = true;
    mjFrame.receiveShadow = true;
    mjGroup.add(mjFrame);
    const mjFelt = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.02, 1.02), mjFeltMat);
    mjFelt.position.y = 0.785;
    mjFelt.receiveShadow = true;
    mjGroup.add(mjFelt);
    // Two-tone green-backed ivory mahjong tile walls on 4 sides + dice center
    [
      [0, -0.34, 0.54, 0.06], [0, 0.34, 0.54, 0.06],
      [-0.34, 0, 0.06, 0.54], [0.34, 0, 0.06, 0.54]
    ].forEach(([tx, tz, sx, sz]) => {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.036, sz), mjTileMat);
      wall.position.set(tx, 0.812, tz);
      mjGroup.add(wall);
      const topGreen = new THREE.Mesh(new THREE.BoxGeometry(sx, 0.012, sz), mjTileBackMat);
      topGreen.position.set(tx, 0.836, tz);
      mjGroup.add(topGreen);
    });
    // Porcelain tea cups on two corners
    const cupMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.22 });
    [[-0.46, -0.46], [0.46, 0.46]].forEach(([cx, cz]) => {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.026, 0.07, 12), cupMat);
      cup.position.set(cx, 0.82, cz);
      mjGroup.add(cup);
    });
    // 4 stools around the mahjong table
    [[-0.82, 0], [0.82, 0], [0, -0.82], [0, 0.82]].forEach(([sx, sz]) => {
      const stoolTop = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.05, 16), mjWoodMat);
      stoolTop.position.set(sx, 0.46, sz);
      stoolTop.castShadow = true;
      mjGroup.add(stoolTop);
      const stoolLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.45, 10), new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 }));
      stoolLeg.position.set(sx, 0.225, sz);
      mjGroup.add(stoolLeg);
    });
    root.add(mjGroup);
    addCollider(10.8, 12.0, -0.6, 0.6, 0.91, "mahjong");

    // 2. 🧧 Floating Spinning Giant 3D Lucky Red Packet above Phoenix Plaza (x = 16.2, y = 1.55, z = 0.6)
    const rpGroup = new THREE.Group();
    rpGroup.position.set(16.2, 1.55, 0.6);
    const rpBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.66, 0.07),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, emissive: 0x7f1d1d, emissiveIntensity: 0.25 })
    );
    rpBody.castShadow = true;
    rpGroup.add(rpBody);
    const rpSeal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.11, 0.085, 20),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.25, metalness: 0.75, emissive: 0x854d0e, emissiveIntensity: 0.2 })
    );
    rpSeal.rotation.x = Math.PI / 2;
    rpSeal.position.y = 0.08;
    rpGroup.add(rpSeal);
    root.add(rpGroup);
    animatedProps.push({ type: "spinFloat", obj: rpGroup, baseY: 1.55, speed: 1.8 });

    // 3. Subtle Glowing Floor Beacon Rings at all Mini-Game Stations
    const stationBadgesGroup = new THREE.Group();
    root.add(stationBadgesGroup);

    function addStationBeacon(x, y, z, colorHex, badgeLabel, badgeYOffset) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.32, 0.44, 28),
        new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.72 })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(x, y + 0.025, z);
      root.add(ring);
      animatedProps.push({ type: "pulse", obj: ring, baseScale: 1.0 });

      if (badgeLabel) {
        const sp = createFloatingBadgeSprite(badgeLabel, "rgba(15, 23, 42, 0.64)", `#${colorHex.toString(16).padStart(6, "0")}`);
        sp.scale.set(0.76, 0.21, 1);
        const by = y + (badgeYOffset || 2.15);
        sp.position.set(x, by, z);
        stationBadgesGroup.add(sp);
        animatedProps.push({ type: "floatOnly", obj: sp, baseY: by });
      }
    }
    addStationBeacon(1.9, 0.06, -2.55, 0xf59e0b, "🎯 3D 抛粉笔", 2.45);
    addStationBeacon(3.2, 0.06, -4.35, 0xef4444, "⚡ 复数保命", 2.85);
    addStationBeacon(-2.5, 0.06, -4.2, 0x6366f1, "🎴 3D 翻牌子", 2.85);
    addStationBeacon(4.5, 0.0, 4.25, 0x10b981, "🏃 3D 逃拖堂", 2.25);
    addStationBeacon(11.4, 0.0, 0.0, 0x16a34a, "🀄 庭院麻将", 2.15);
    addStationBeacon(18.0, 0.66, 0.6, 0xef4444, "🧧 红包雨", 2.15);
    addStationBeacon(16.2, 0.0, -10.5, 0x3b82f6, "🧩 图书馆 2048", 2.35);

    // =====================================================
    // INTERACTIVE HOTSPOTS (All 7 Mini-Games + Classboard + Landmarks!)
    // =====================================================
    interactables.push(
      { id: "fanpai", label: "按 E 玩「🎴 翻牌子躲筛选」", x: -2.1, z: -4.2, radius: 1.55 },
      { id: "blackboard", label: "按 E 切换黑板板书", x: 0.2, z: -4.25, radius: 1.4 },
      { id: "complex", label: "按 E 玩「⚡ 复数题错了就枪毙」", x: 2.7, z: -4.35, radius: 1.45 },
      { id: "chalktoss", label: "按 E 在讲台玩「🎯 抛粉笔头」", x: 1.9, z: -2.85, radius: 1.45 },
      { id: "frontdesk", label: "按 E 在学霸桌玩「🧩 伟伟道来 2048」", x: -1.2, z: -2.3, radius: 1.35 },
      { id: "backdoor", label: "按 E 从后门开启「🏃 12:15 逃拖堂」", x: 4.5, z: 4.25, radius: 1.55 },
      { id: "classboard", label: "按 E 查看「📋 泥岗电子班牌」", x: 6.2, z: -2.2, radius: 1.55 },
      { id: "corridor", label: "按 E 在立心楼红砖连廊吹风", x: 7.5, z: 1.8, radius: 1.6 },
      { id: "mahjong", label: "按 E 上桌玩「🀄 期望值麻将」", x: 11.4, z: 0.0, radius: 1.85 },
      { id: "redpacket", label: "按 E 在凤凰木广场玩「🧧 抢红包拼手速」", x: 16.2, z: 0.6, radius: 2.2 },
      { id: "library", label: "按 E 在深中图书馆玩「🧩 伟伟道来 2048」", x: 16.2, z: -10.5, radius: 2.6 },
      { id: "bridge", label: "按 E 站在笔架山河景观小桥看风景", x: 16.2, z: 6.8, radius: 2.2 },
      { id: "canteen", label: "按 E 冲向泥岗食堂（逃拖堂终点！）", x: 16.5, z: 12.6, radius: 2.6 }
    );

    // =====================================================
    // ARCHITECTURAL PBR LIGHTING (Day / Night)
    // =====================================================
    const hemiLight = new THREE.HemisphereLight(0xf6f9fc, 0x8f7e6c, 0.62);
    hemiLight.position.set(0, 8, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.25);
    sunLight.position.set(-14, 18, 6);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 65;
    sunLight.shadow.camera.left = -24;
    sunLight.shadow.camera.right = 28;
    sunLight.shadow.camera.top = 24;
    sunLight.shadow.camera.bottom = -24;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);

    const roomLight1 = new THREE.PointLight(0xfff4df, 0.22, 16);
    roomLight1.position.set(0, 3.6, -2.2);
    scene.add(roomLight1);

    const roomLight2 = new THREE.PointLight(0xfff4df, 0.20, 16);
    roomLight2.position.set(0, 3.6, 2.4);
    scene.add(roomLight2);

    const corridorLight = new THREE.PointLight(0xffedd5, 0.28, 18);
    corridorLight.position.set(7.2, 3.2, 0.2);
    scene.add(corridorLight);

    const courtyardLight = new THREE.PointLight(0xffdf9e, 0.15, 28);
    courtyardLight.position.set(16.2, 6.5, 0.0);
    scene.add(courtyardLight);

    const pavilionLight = new THREE.PointLight(0xffcf82, 0.48, 10);
    pavilionLight.position.set(11.4, 2.35, 0.0);
    scene.add(pavilionLight);

    let lastWeather = "sunny";
    let lastNight = false;
    let baseSunIntensity = 1.05;

    function applyWeatherLighting(weather, isNight) {
      lastWeather = weather || "sunny";
      lastNight = Boolean(isNight);

      const isNightNow = lastWeather === "night" || (lastNight && lastWeather !== "sunny" && lastWeather !== "petals" && lastWeather !== "snow" && lastWeather !== "sunset");
      const lmScale = isNightNow ? 0.42 : (lastWeather === "rain" ? 0.78 : 1.22);
      shellMats.forEach((m) => { if (m.lightMap) m.lightMapIntensity = lmScale; });
      courtyardPavingMats.forEach((m) => { if (m.lightMap) m.lightMapIntensity = lmScale; });

      const isWet = lastWeather === "rain";
      courtyardPavingMats.forEach((m) => {
        m.roughness = isWet ? 0.16 : 0.68;
        m.metalness = isWet ? 0.25 : 0.05;
      });

      if (lastWeather === "sunset") {
        skyDomeMat.map = sunsetSkyTex;
        skyDomeMat.needsUpdate = true;
        scene.background = new THREE.Color(0xc96c4c);
        scene.fog = new THREE.Fog(0xdf885a, 24, 78);
        hemiLight.color.setHex(0xffb574);
        hemiLight.groundColor.setHex(0x613928);
        hemiLight.intensity = 0.56;
        sunLight.color.setHex(0xff7e33);
        sunLight.position.set(-24, 7.5, 9);
        baseSunIntensity = 1.45;
        sunLight.intensity = baseSunIntensity;
        roomLight1.intensity = 0.34;
        roomLight2.intensity = 0.30;
        corridorLight.intensity = 0.55;
        courtyardLight.intensity = 0.72;
        oppWinMats.forEach((m) => { m.emissiveIntensity = 0.30; });
        ledLampMats.forEach((m) => { m.emissiveIntensity = 0.95; });
        campusLampMats.forEach((m) => { m.emissiveIntensity = 1.4; });
      } else if (lastWeather === "night" || (lastNight && lastWeather !== "sunny" && lastWeather !== "petals" && lastWeather !== "snow")) {
        skyDomeMat.map = nightSkyTex;
        skyDomeMat.needsUpdate = true;
        scene.background = new THREE.Color(0x0b1324);
        scene.fog = new THREE.Fog(0x0f192e, isWet ? 20 : 28, isWet ? 62 : 86);
        hemiLight.color.setHex(0x88a4d8);
        hemiLight.groundColor.setHex(0x362e28);
        hemiLight.intensity = 0.36;
        sunLight.color.setHex(0x7aa2f7);
        baseSunIntensity = 0.28;
        sunLight.intensity = baseSunIntensity;
        roomLight1.intensity = 0.95;
        roomLight2.intensity = 0.88;
        corridorLight.intensity = 0.85;
        courtyardLight.intensity = 1.25;
        oppWinMats.forEach((m) => { m.emissiveIntensity = 0.55; });
        ledLampMats.forEach((m) => { m.emissiveIntensity = 1.45; });
        campusLampMats.forEach((m) => { m.emissiveIntensity = 2.0; });
      } else if (lastWeather === "rain") {
        skyDomeMat.map = rainSkyTex;
        skyDomeMat.needsUpdate = true;
        scene.background = new THREE.Color(0x364557);
        scene.fog = new THREE.Fog(0x46576b, 16, 54);
        hemiLight.color.setHex(0x88a1bd);
        hemiLight.groundColor.setHex(0x3c434d);
        hemiLight.intensity = 0.44;
        sunLight.color.setHex(0xa3bad4);
        baseSunIntensity = 0.34;
        sunLight.intensity = baseSunIntensity;
        roomLight1.intensity = 0.72;
        roomLight2.intensity = 0.68;
        corridorLight.intensity = 0.65;
        courtyardLight.intensity = 0.65;
        oppWinMats.forEach((m) => { m.emissiveIntensity = 0.38; });
        ledLampMats.forEach((m) => { m.emissiveIntensity = 1.2; });
        campusLampMats.forEach((m) => { m.emissiveIntensity = 1.3; });
      } else {
        skyDomeMat.map = daySkyTex;
        skyDomeMat.needsUpdate = true;
        scene.background = new THREE.Color(0x8bc2ec);
        scene.fog = new THREE.Fog(0xd8e8f5, 38, 105);
        hemiLight.color.setHex(0xd4e6fc);
        hemiLight.groundColor.setHex(0x6e5a47);
        hemiLight.intensity = 0.36;
        sunLight.color.setHex(0xffdfad);
        sunLight.position.set(-16, 16, 7);
        baseSunIntensity = 1.48;
        sunLight.intensity = baseSunIntensity;
        roomLight1.intensity = 0.16;
        roomLight2.intensity = 0.14;
        corridorLight.intensity = 0.18;
        courtyardLight.intensity = 0.12;
        oppWinMats.forEach((m) => { m.emissiveIntensity = 0.05; });
        ledLampMats.forEach((m) => { m.emissiveIntensity = 0.65; });
        campusLampMats.forEach((m) => { m.emissiveIntensity = 0.20; });
      }
    }

    function setNightMode(isNight) {
      applyWeatherLighting(lastWeather, isNight);
    }

    function setLightningBoost(val) {
      sunLight.intensity = baseSunIntensity + val * 2.4;
    }

    function updateClockHands(date) {
      if (!hourPivot || !minPivot || !secPivot) return;
      const d = date || new Date();
      const s = d.getSeconds();
      const m = d.getMinutes() + s / 60;
      const h = (d.getHours() % 12) + m / 60;
      hourPivot.rotation.z = -(h / 12) * Math.PI * 2;
      minPivot.rotation.z = -(m / 60) * Math.PI * 2;
      secPivot.rotation.z = -(s / 60) * Math.PI * 2;
    }

    function updateProps(timeSec) {
      if (fanPivot) {
        fanPivot.rotation.y = timeSec * 4.2;
      }
      for (const p of animatedProps) {
        if (p.type === "spinFloat") {
          p.obj.rotation.y = timeSec * p.speed;
          p.obj.position.y = p.baseY + Math.sin(timeSec * 2.6) * 0.14;
        } else if (p.type === "pulse") {
          const s = p.baseScale + Math.sin(timeSec * 3.2) * 0.1;
          p.obj.scale.set(s, s, 1);
        } else if (p.type === "floatOnly") {
          p.obj.position.y = p.baseY + Math.sin(timeSec * 2.2) * 0.09;
        }
      }
      // Subtle animated water shimmer in Bijiashan River reflecting pool
      if (poolWaterMesh && poolWaterMesh.material) {
        poolWaterMesh.material.roughness = 0.06 + Math.sin(timeSec * 2.5) * 0.03;
      }
    }

    function setBadgesVisible(visible) {
      stationBadgesGroup.visible = Boolean(visible);
    }

    setNightMode(false);

    return {
      root,
      floorMesh,
      colliders,
      interactables,
      boardCtrl,
      setNightMode,
      applyWeatherLighting,
      setLightningBoost,
      setBadgesVisible,
      updateClockHands,
      updateProps
    };
  }

  window.Bobby.buildClassroom3D = buildClassroom3D;
})();
