(function () {
  window.Bobby = window.Bobby || {};

  function createWoodSlatTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#7a5436";
    ctx.fillRect(0, 0, 512, 512);
    const slats = 16;
    const h = 512 / slats;
    for (let i = 0; i < slats; i++) {
      const shade = (i % 3) * 7 - 7;
      ctx.fillStyle = `rgb(${124 + shade}, ${86 + Math.round(shade * 0.7)}, ${56 + Math.round(shade * 0.5)})`;
      ctx.fillRect(0, i * h + 2, 512, h - 3);
      ctx.fillStyle = "rgba(38, 22, 10, 0.45)";
      ctx.fillRect(0, i * h, 512, 2.5);
      // Subtle wood grain streaks
      ctx.fillStyle = "rgba(255, 232, 200, 0.05)";
      for (let g = 0; g < 4; g++) {
        ctx.fillRect((i * 73 + g * 129) % 420, i * h + 6 + g * 5, 90, 2);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.colorSpace = THREE.SRGBColorSpace || undefined;
    return tex;
  }

  function createTerrazzoFloorTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#dedcd4";
    ctx.fillRect(0, 0, 512, 512);

    // Subtle tile grid (2x2 tiles per texture)
    ctx.strokeStyle = "rgba(140, 136, 128, 0.35)";
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, 253, 253);
    ctx.strokeRect(257.5, 1.5, 253, 253);
    ctx.strokeRect(1.5, 257.5, 253, 253);
    ctx.strokeRect(257.5, 257.5, 253, 253);

    // Subtle terrazzo speckles
    const colors = ["#cbc8be", "#e9e7e0", "#c3bfb3", "#b8b3a6"];
    for (let i = 0; i < 600; i++) {
      ctx.fillStyle = colors[i % colors.length];
      const x = (i * 97 + 13) % 512;
      const y = (i * 53 + 29) % 512;
      ctx.fillRect(x, y, 2 + (i % 3), 2 + ((i + 1) % 2));
    }

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(7, 8);
    return tex;
  }

  function createRedBrickTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#c8b9ab"; // mortar
    ctx.fillRect(0, 0, 512, 512);

    const rows = 16;
    const cols = 6;
    const rh = 512 / rows;
    const cw = 512 / cols;
    const palette = ["#a84b39", "#9d4332", "#b35542", "#943e2e", "#ab4f3c"];
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        ctx.fillStyle = palette[(r * 7 + col * 3 + 10) % palette.length];
        ctx.fillRect(col * cw + offset + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 2);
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

    return new THREE.CanvasTexture(c);
  }

  function createClockDialTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#f9fafb";
    ctx.beginPath();
    ctx.arc(128, 128, 124, 0, Math.PI * 2);
    ctx.fill();

    // Ticks
    for (let i = 0; i < 60; i++) {
      const ang = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const major = i % 5 === 0;
      const r1 = major ? 102 : 110;
      const r2 = 118;
      ctx.strokeStyle = major ? "#1e293b" : "#94a3b8";
      ctx.lineWidth = major ? 3.5 : 1.5;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(ang) * r1, 128 + Math.sin(ang) * r1);
      ctx.lineTo(128 + Math.cos(ang) * r2, 128 + Math.sin(ang) * r2);
      ctx.stroke();
    }

    // Numerals 1-12
    ctx.fillStyle = "#1e293b";
    ctx.font = "bold 22px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let n = 1; n <= 12; n++) {
      const ang = (n / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(String(n), 128 + Math.cos(ang) * 84, 128 + Math.sin(ang) * 84);
    }
    return new THREE.CanvasTexture(c);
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
    let slideIndex = 0;

    function drawSlide(idx) {
      slideIndex = ((idx % BOARD_SLIDES.length) + BOARD_SLIDES.length) % BOARD_SLIDES.length;
      const slide = BOARD_SLIDES[slideIndex];

      // Deep matte classroom chalkboard green
      const grad = ctx.createLinearGradient(0, 0, 1024, 512);
      grad.addColorStop(0, "#1c382c");
      grad.addColorStop(0.5, "#1f3e31");
      grad.addColorStop(1, "#183026");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1024, 512);

      // Subtle chalk dust smudges
      ctx.fillStyle = "rgba(255, 255, 255, 0.03)";
      for (let i = 0; i < 18; i++) {
        ctx.beginPath();
        ctx.arc((i * 157 + 60) % 980, (i * 89 + 50) % 460, 35 + (i % 4) * 18, 0, Math.PI * 2);
        ctx.fill();
      }

      // Header
      ctx.fillStyle = slide.accent || "#f8e3a3";
      ctx.font = "bold 36px 'Noto Serif SC', sans-serif";
      ctx.fillText(slide.title, 48, 72);

      ctx.strokeStyle = "rgba(248, 227, 163, 0.4)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(48, 92);
      ctx.lineTo(960, 92);
      ctx.stroke();

      // Lines
      slide.lines.forEach((line, i) => {
        ctx.fillStyle = i === slide.lines.length - 1 ? (slide.accent || "#fde68a") : "rgba(248, 250, 245, 0.92)";
        ctx.font = i === slide.lines.length - 1 ? "italic 28px sans-serif" : "30px 'JetBrains Mono', monospace";
        ctx.fillText(line, 56, 158 + i * 72);
      });

      // Small parabola sketch on right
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

    drawSlide(0);
    return {
      texture: tex,
      nextSlide: () => {
        drawSlide(slideIndex + 1);
        return BOARD_SLIDES[slideIndex].title;
      },
      setSlide: drawSlide
    };
  }

  function createProjectionScreenTexture() {
    const c = document.createElement("canvas");
    c.width = 768;
    c.height = 480;
    const ctx = c.getContext("2d");

    // Soft bright white interactive whiteboard surface
    ctx.fillStyle = "#f4f6f4";
    ctx.fillRect(0, 0, 768, 480);

    // Subtle Windows taskbar at bottom (like in real classroom video!)
    ctx.fillStyle = "#e2e8f0";
    ctx.fillRect(0, 444, 768, 36);
    ctx.fillStyle = "#3b82f6";
    ctx.fillRect(16, 454, 18, 18);
    ctx.fillStyle = "#64748b";
    ctx.font = "14px sans-serif";
    ctx.fillText("SZMS · 高二(1)班多媒体教学一体机", 48, 467);

    // Slide card content
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(42, 34, 684, 386);
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.strokeRect(42, 34, 684, 386);

    // Top crimson bar (SZMS accent)
    ctx.fillStyle = "#9b2226";
    ctx.fillRect(42, 34, 684, 58);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 28px 'Noto Serif SC', sans-serif";
    ctx.fillText("深圳中学 · 泥岗校区   《伟伟道来》课堂实录", 68, 72);

    // Motto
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

    return new THREE.CanvasTexture(c);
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
    return new THREE.CanvasTexture(c);
  }

  function buildClassroom3D(scene) {
    const root = new THREE.Group();
    root.name = "ShenzhenMiddleSchoolClassroom";
    scene.add(root);

    const colliders = [];
    const interactables = [];

    function addCollider(minX, maxX, minZ, maxZ) {
      colliders.push({ minX, maxX, minZ, maxZ });
    }

    // Materials
    const wallWhiteMat = new THREE.MeshStandardMaterial({ color: 0xeae5db, roughness: 0.9 });
    const trimWoodMat = new THREE.MeshStandardMaterial({ color: 0xb89468, roughness: 0.65 });
    const darkWalnutMat = new THREE.MeshStandardMaterial({ color: 0x694930, roughness: 0.72 });
    const woodSlatMat = new THREE.MeshStandardMaterial({ map: createWoodSlatTexture(), roughness: 0.75 });
    const floorMat = new THREE.MeshStandardMaterial({ map: createTerrazzoFloorTexture(), color: 0xd2cdc2, roughness: 0.68, metalness: 0.04 });
    const redBrickMat = new THREE.MeshStandardMaterial({ map: createRedBrickTexture(), roughness: 0.85 });
    const bronzeFrameMat = new THREE.MeshStandardMaterial({ color: 0x736044, roughness: 0.42, metalness: 0.45 });
    const metalGreyMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.45, metalness: 0.55 });
    const deskTopMat = new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.58 });
    const chairDarkMat = new THREE.MeshStandardMaterial({ color: 0x333942, roughness: 0.68 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.22,
      roughness: 0.08,
      metalness: 0.1
    });

    // =====================================================
    // 1. FLOOR (Classroom + Nigang Red-Brick Corridor)
    // =====================================================
    const floorGeo = new THREE.PlaneGeometry(16.0, 14.0);
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(1.8, 0, 0.3);
    floorMesh.receiveShadow = true;
    floorMesh.name = "WalkableFloor";
    root.add(floorMesh);

    // Subtle platform step at front of classroom (podium strip)
    const frontStrip = new THREE.Mesh(
      new THREE.BoxGeometry(10.2, 0.06, 1.85),
      new THREE.MeshStandardMaterial({ color: 0xe3dfd5, roughness: 0.68 })
    );
    frontStrip.position.set(0, 0.03, -4.25);
    frontStrip.receiveShadow = true;
    root.add(frontStrip);

    // =====================================================
    // 2. WALLS & PITCHED GABLE ROOF (深中泥岗标志性坡屋顶)
    // =====================================================
    // Front wall (z = -5.2) rectangular base + triangular gable
    const frontWall = new THREE.Mesh(new THREE.BoxGeometry(10.6, 3.65, 0.25), wallWhiteMat);
    frontWall.position.set(0, 1.825, -5.32);
    frontWall.receiveShadow = true;
    root.add(frontWall);

    // Front gable triangle (from y=3.6 to y=5.25)
    const gableShape = new THREE.Shape();
    gableShape.moveTo(-5.3, 0);
    gableShape.lineTo(5.3, 0);
    gableShape.lineTo(0, 1.75);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.25, bevelEnabled: false });

    const frontGable = new THREE.Mesh(gableGeo, wallWhiteMat);
    frontGable.position.set(0, 3.6, -5.44);
    root.add(frontGable);

    // Back wall (z = 5.8)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(10.6, 3.65, 0.25), wallWhiteMat);
    backWall.position.set(0, 1.825, 5.92);
    backWall.receiveShadow = true;
    root.add(backWall);

    const backGable = new THREE.Mesh(gableGeo, wallWhiteMat);
    backGable.position.set(0, 3.6, 5.8);
    root.add(backGable);

    // Back bulletin board ("深中泥岗 · 班级文化墙")
    const backBoard = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 1.35, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x244234, roughness: 0.85 })
    );
    backBoard.position.set(0, 1.9, 5.76);
    root.add(backBoard);

    // Pitched walnut wood-slat ceiling (left & right slopes)
    const slopeLen = Math.hypot(5.4, 1.75);
    const slopeAngle = Math.atan2(1.75, 5.4);
    const leftRoof = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.16, 11.6), woodSlatMat);
    leftRoof.position.set(-2.65, 4.46, 0.3);
    leftRoof.rotation.z = slopeAngle;
    root.add(leftRoof);

    const rightRoof = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.16, 11.6), woodSlatMat);
    rightRoof.position.set(2.65, 4.46, 0.3);
    rightRoof.rotation.z = -slopeAngle;
    root.add(rightRoof);

    // Central dark-walnut ridge beam + cross rafters
    const ridgeBeam = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 11.5), darkWalnutMat);
    ridgeBeam.position.set(0, 5.2, 0.3);
    root.add(ridgeBeam);

    [-4.8, -1.8, 1.4, 4.6].forEach((rz) => {
      const lBeam = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.18, 0.22), darkWalnutMat);
      lBeam.position.set(-2.65, 4.35, rz);
      lBeam.rotation.z = slopeAngle;
      root.add(lBeam);

      const rBeam = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.18, 0.22), darkWalnutMat);
      rBeam.position.set(2.65, 4.35, rz);
      rBeam.rotation.z = -slopeAngle;
      root.add(rBeam);
    });

    // Hanging linear LED tube lights (tucked cleanly near the pitched ceiling!)
    const ledLampMats = [];
    const ledPositions = [
      [-2.4, 4.02, -3.2], [2.4, 4.02, -3.2],
      [-2.4, 4.02, 0.2], [2.4, 4.02, 0.2],
      [-2.4, 4.02, 3.4], [2.4, 4.02, 3.4],
      [-0.9, 4.38, -1.6], [0.9, 4.38, -1.6],
      [-0.9, 4.38, 1.8], [0.9, 4.38, 1.8]
    ];
    ledPositions.forEach(([lx, ly, lz]) => {
      const mat = new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xfff8e6,
        emissiveIntensity: 0.85,
        roughness: 0.2
      });
      ledLampMats.push(mat);
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 1.65), mat);
      bar.position.set(lx, ly, lz);
      root.add(bar);

      // Suspension cables
      const wireMat = new THREE.MeshBasicMaterial({ color: 0x334155 });
      [-0.6, 0.6].forEach((dz) => {
        const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.0, 6), wireMat);
        wire.position.set(lx, ly + 0.52, lz + dz);
        root.add(wire);
      });
    });

    // =====================================================
    // 3. LEFT WINDOW WALL (x = -5.2) + NIGANG RED-BRICK CAMPUS OUTSIDE
    // =====================================================
    const leftWallLow = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.92, 11.4), wallWhiteMat);
    leftWallLow.position.set(-5.3, 0.46, 0.3);
    root.add(leftWallLow);

    const leftWallTop = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.45, 11.4), wallWhiteMat);
    leftWallTop.position.set(-5.3, 3.42, 0.3);
    root.add(leftWallTop);

    // Window mullions + glass
    const windowGlass = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 2.3), glassMat);
    windowGlass.rotation.y = Math.PI / 2;
    windowGlass.position.set(-5.24, 2.06, 0.3);
    root.add(windowGlass);

    for (let wz = -4.6; wz <= 5.2; wz += 1.95) {
      const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 2.35, 0.1), metalGreyMat);
      mullion.position.set(-5.24, 2.06, wz);
      root.add(mullion);
    }
    const midTransom = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 11.1), metalGreyMat);
    midTransom.position.set(-5.24, 2.55, 0.3);
    root.add(midTransom);

    // Outside Shenzhen Middle School Nigang Campus vista!
    const exteriorGroup = new THREE.Group();
    root.add(exteriorGroup);

    // Courtyard ground
    const courtyard = new THREE.Mesh(
      new THREE.PlaneGeometry(34, 42),
      new THREE.MeshStandardMaterial({ color: 0xc2c5bc, roughness: 0.92 })
    );
    courtyard.rotation.x = -Math.PI / 2;
    courtyard.position.set(-18, -3.2, 0);
    exteriorGroup.add(courtyard);

    // Opposite Terracotta Red-Brick Teaching Building (泥岗教学楼)
    const oppBuilding = new THREE.Mesh(new THREE.BoxGeometry(7.5, 14.5, 28), redBrickMat);
    oppBuilding.position.set(-22, 3.5, 0);
    exteriorGroup.add(oppBuilding);

    // Lingnan grey pitched roof on opposite building
    const oppRoof = new THREE.Mesh(
      new THREE.ConeGeometry(16, 3.8, 4),
      new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.85 })
    );
    oppRoof.rotation.y = Math.PI / 4;
    oppRoof.scale.set(0.45, 1, 1.45);
    oppRoof.position.set(-22, 12.6, 0);
    exteriorGroup.add(oppRoof);

    // Recessed corridor windows on opposite red-brick building
    const oppWinMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0xfef3c7,
      emissiveIntensity: 0.12,
      roughness: 0.3
    });
    for (let fl = 0; fl < 3; fl++) {
      for (let wi = -3; wi <= 3; wi++) {
        const w = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.8, 2.4), oppWinMat);
        w.position.set(-18.2, -0.5 + fl * 4.1, wi * 3.5);
        exteriorGroup.add(w);
      }
    }

    // Green campus trees in courtyard
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4f35, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x4d7c4a, roughness: 0.82 });
    [[-12, -5.5], [-13.5, 1.2], [-11.5, 7.0]].forEach(([tx, tz]) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 4.2, 8), trunkMat);
      trunk.position.set(tx, -1.1, tz);
      exteriorGroup.add(trunk);
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(2.1, 1), leafMat);
      crown.position.set(tx, 1.8, tz);
      exteriorGroup.add(crown);
    });

    // =====================================================
    // 4. RIGHT WALL WITH TWO OPEN DOORWAYS + RED-BRICK CORRIDOR (x = 5.2 .. 8.5)
    // =====================================================
    // Wall segments leaving front door (z: -4.4..-2.8) and back door (z: 3.5..5.0) open!
    const rSeg1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.65, 0.9), wallWhiteMat);
    rSeg1.position.set(5.3, 1.825, -4.85);
    root.add(rSeg1);

    const rSegMid = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.65, 6.3), wallWhiteMat);
    rSegMid.position.set(5.3, 1.825, 0.35);
    rSegMid.receiveShadow = true;
    root.add(rSegMid);

    const rSegBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.65, 0.95), wallWhiteMat);
    rSegBack.position.set(5.3, 1.825, 5.45);
    root.add(rSegBack);

    // Door headers & light-oak frames (matching real photo!)
    [-3.6, 4.25].forEach((dz) => {
      const header = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.25, 1.6), wallWhiteMat);
      header.position.set(5.3, 3.025, dz);
      root.add(header);

      // Wood jambs & lintel
      const topJamb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 1.66), trimWoodMat);
      topJamb.position.set(5.3, 2.4, dz);
      root.add(topJamb);
      [-0.8, 0.8].forEach((off) => {
        const sideJamb = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.4, 0.1), trimWoodMat);
        sideJamb.position.set(5.3, 1.2, dz + off);
        root.add(sideJamb);
      });
    });

    // Electronic classboard mounted outside the front door in the corridor
    const classboardFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.72, 0.48),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 })
    );
    classboardFrame.position.set(5.46, 1.58, -2.25);
    root.add(classboardFrame);

    const classboardScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.64),
      new THREE.MeshBasicMaterial({ map: createClassboardTexture() })
    );
    classboardScreen.rotation.y = Math.PI / 2;
    classboardScreen.position.set(5.51, 1.58, -2.25);
    root.add(classboardScreen);

    // Nigang Red-Brick Corridor outside right doorways (walkable!)
    const corridorOuterWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.15, 12.2), redBrickMat);
    corridorOuterWall.position.set(8.65, 0.575, 0.3);
    root.add(corridorOuterWall);

    const corridorRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 12.2), metalGreyMat);
    corridorRail.position.set(8.65, 1.22, 0.3);
    root.add(corridorRail);

    [-4.8, -1.4, 2.0, 5.4].forEach((pz) => {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.8, 0.55), redBrickMat);
      pillar.position.set(8.6, 1.9, pz);
      root.add(pillar);
    });
    const corridorRoof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.22, 12.4), woodSlatMat);
    corridorRoof.position.set(7.1, 3.7, 0.3);
    root.add(corridorRoof);

    // Corridor end caps
    const corrEndFront = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.7, 0.25), redBrickMat);
    corrEndFront.position.set(7.0, 1.85, -5.4);
    root.add(corrEndFront);
    const corrEndBack = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.7, 0.25), redBrickMat);
    corrEndBack.position.set(7.0, 1.85, 6.0);
    root.add(corrEndBack);

    // =====================================================
    // 5. FRONT BLACKBOARD, INTERACTIVE WHITEBOARD, PROJECTOR, FLAG & CLOCK
    // =====================================================
    // Bronze aluminum outer frame
    const boardOuterFrame = new THREE.Mesh(new THREE.BoxGeometry(7.9, 1.82, 0.1), bronzeFrameMat);
    boardOuterFrame.position.set(-0.15, 1.92, -5.16);
    root.add(boardOuterFrame);

    // Left half: White Interactive Projection Board
    const projBoardMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.65, 1.62),
      new THREE.MeshStandardMaterial({
        map: createProjectionScreenTexture(),
        roughness: 0.38,
        emissive: 0xffffff,
        emissiveIntensity: 0.14
      })
    );
    projBoardMesh.position.set(-2.12, 1.92, -5.095);
    root.add(projBoardMesh);

    // Ultra-short-throw projector mounted above left board (matching real photo!)
    const projMount = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.58), wallWhiteMat);
    projMount.position.set(-2.12, 3.12, -4.92);
    root.add(projMount);
    const projBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.56, 0.14, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xe5e7eb, roughness: 0.35 })
    );
    projBody.position.set(-2.12, 3.04, -4.68);
    root.add(projBody);

    // Right half: Dynamic Matte Green Chalkboard
    const boardCtrl = createBlackboardController();
    const greenBoardMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.85, 1.62),
      new THREE.MeshStandardMaterial({ map: boardCtrl.texture, roughness: 0.85 })
    );
    greenBoardMesh.position.set(1.72, 1.92, -5.095);
    root.add(greenBoardMesh);

    // Chalk tray along bottom of board
    const chalkTray = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.06, 0.16), bronzeFrameMat);
    chalkTray.position.set(-0.15, 1.0, -5.08);
    root.add(chalkTray);

    // Chinese National Flag above blackboard (matching real photo!)
    const flagMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(1.18, 0.78),
      new THREE.MeshStandardMaterial({ map: createNationalFlagTexture(), roughness: 0.75 })
    );
    flagMesh.position.set(-0.55, 3.3, -5.18);
    root.add(flagMesh);

    // Silver-rimmed Analog Wall Clock with live moving hands!
    const clockGroup = new THREE.Group();
    clockGroup.position.set(0.68, 3.3, -5.16);
    root.add(clockGroup);

    const clockRim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.32, 0.07, 32),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.6 })
    );
    clockRim.rotation.x = Math.PI / 2;
    clockGroup.add(clockRim);

    const clockFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.285, 32),
      new THREE.MeshBasicMaterial({ map: createClockDialTexture() })
    );
    clockFace.position.z = 0.04;
    clockGroup.add(clockFace);

    const handMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const secMat = new THREE.MeshBasicMaterial({ color: 0xdc2626 });

    const hourPivot = new THREE.Group();
    hourPivot.position.z = 0.048;
    const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.14, 0.01), handMat);
    hourHand.position.y = 0.055;
    hourPivot.add(hourHand);
    clockGroup.add(hourPivot);

    const minPivot = new THREE.Group();
    minPivot.position.z = 0.052;
    const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.21, 0.01), handMat);
    minHand.position.y = 0.085;
    minPivot.add(minHand);
    clockGroup.add(minPivot);

    const secPivot = new THREE.Group();
    secPivot.position.z = 0.056;
    const secHand = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.23, 0.008), secMat);
    secHand.position.y = 0.095;
    secPivot.add(secHand);
    clockGroup.add(secPivot);

    // Small AC/breaker box on right side of front wall
    const acBox = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.32, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xd1d5db, roughness: 0.5 })
    );
    acBox.position.set(4.35, 2.25, -5.14);
    root.add(acBox);

    // =====================================================
    // 6. TEACHER'S PODIUM (x = 1.9, z = -3.65)
    // =====================================================
    const podiumGroup = new THREE.Group();
    podiumGroup.position.set(1.9, 0.06, -3.65);
    root.add(podiumGroup);

    const podiumBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.96, 0.65), trimWoodMat);
    podiumBase.position.y = 0.48;
    podiumBase.castShadow = true;
    podiumBase.receiveShadow = true;
    podiumGroup.add(podiumBase);

    const podiumTop = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.07, 0.74), darkWalnutMat);
    podiumTop.position.y = 0.99;
    podiumTop.castShadow = true;
    podiumGroup.add(podiumTop);

    // 《伟伟道来》 red textbook & chalk box on podium
    const podiumBook = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.04, 0.32),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.6 })
    );
    podiumBook.position.set(-0.28, 1.05, 0.04);
    podiumBook.rotation.y = 0.18;
    podiumGroup.add(podiumBook);

    const eraserMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.045, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x374151, roughness: 0.8 })
    );
    eraserMesh.position.set(0.3, 1.05, -0.1);
    podiumGroup.add(eraserMesh);

    addCollider(1.22, 2.58, -4.08, -3.22);

    // =====================================================
    // 7. STUDENT DESKS & CHAIRS (4 cols x 3 rows with wide walkable aisles!)
    // =====================================================
    const colXs = [-3.4, -1.2, 1.2, 3.4];
    const rowZs = [-1.45, 0.75, 2.95];
    const bookColors = [0xdc2626, 0x2563eb, 0x16a34a, 0xd97706, 0x7c3aed];

    function buildDeskAndChair(x, z, seed) {
      const g = new THREE.Group();
      g.position.set(x, 0, z);

      // Desk tabletop
      const top = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.05, 0.58), deskTopMat);
      top.position.y = 0.74;
      top.castShadow = true;
      top.receiveShadow = true;
      g.add(top);

      // Desk shelf
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.03, 0.44), metalGreyMat);
      shelf.position.y = 0.56;
      g.add(shelf);

      // 4 legs
      [[-0.54, -0.24], [0.54, -0.24], [-0.54, 0.24], [0.54, 0.24]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.74, 0.045), metalGreyMat);
        leg.position.set(lx, 0.37, lz);
        g.add(leg);
      });

      // Stacked books on desk
      const stackCount = 2 + (seed % 3);
      for (let b = 0; b < stackCount; b++) {
        const bk = new THREE.Mesh(
          new THREE.BoxGeometry(0.22, 0.038, 0.28),
          new THREE.MeshStandardMaterial({ color: bookColors[(seed + b) % bookColors.length], roughness: 0.72 })
        );
        bk.position.set(-0.36 + (seed % 2) * 0.72, 0.785 + b * 0.04, -0.06);
        bk.rotation.y = (b - 1) * 0.08;
        g.add(bk);
      }

      // Water / Genki Forest bottle on every other desk
      if (seed % 2 === 0) {
        const bottle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.038, 0.2, 10),
          new THREE.MeshStandardMaterial({
            color: seed % 4 === 0 ? 0xfda4af : 0x93c5fd,
            roughness: 0.2,
            transparent: true,
            opacity: 0.85
          })
        );
        bottle.position.set(0.38 - (seed % 2) * 0.7, 0.86, 0.14);
        g.add(bottle);
      }

      // Chair tucked behind desk
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.04, 0.42), chairDarkMat);
      seat.position.set(0, 0.44, 0.52);
      g.add(seat);

      const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.34, 0.04), chairDarkMat);
      backrest.position.set(0, 0.7, 0.72);
      g.add(backrest);

      [[-0.19, 0.34], [0.19, 0.34], [-0.19, 0.7], [0.19, 0.7]].forEach(([cx, cz]) => {
        const cleg = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.44, 0.032), metalGreyMat);
        cleg.position.set(cx, 0.22, cz);
        g.add(cleg);
      });

      root.add(g);
      // Generous aisle clearance around desk+chair
      addCollider(x - 0.66, x + 0.66, z - 0.34, z + 0.76);
    }

    let seed = 0;
    rowZs.forEach((rz) => {
      colXs.forEach((cx) => {
        buildDeskAndChair(cx, rz, seed++);
      });
    });

    // =====================================================
    // 8. ROOM & CORRIDOR BOUNDARY COLLIDERS
    // =====================================================
    // Outer bounds (handled via wall colliders so doors remain open!)
    addCollider(-5.8, -5.05, -5.6, 6.2); // Left window wall
    addCollider(-5.6, 9.0, -5.8, -5.05); // Front wall
    addCollider(-5.6, 9.0, 5.65, 6.4);   // Back wall
    addCollider(8.3, 9.2, -5.6, 6.2);    // Corridor outer parapet

    // Right classroom wall segments (leaving front door z:-4.35..-2.85 and back door z:3.55..4.95 open!)
    addCollider(5.08, 5.52, -5.2, -4.38);
    addCollider(5.08, 5.52, -2.82, 3.52);
    addCollider(5.08, 5.52, 4.98, 5.8);

    // =====================================================
    // 9. INTERACTIVE HOTSPOTS
    // =====================================================
    interactables.push(
      {
        id: "blackboard",
        label: "按 E 切换黑板板书",
        x: 0.2,
        z: -4.25,
        radius: 1.85
      },
      {
        id: "podium",
        label: "按 E 站上讲台抽课堂整活",
        x: 1.9,
        z: -2.85,
        radius: 1.45
      },
      {
        id: "classboard",
        label: "按 E 查看泥岗电子班牌",
        x: 6.1,
        z: -2.5,
        radius: 1.55
      },
      {
        id: "backdoor",
        label: "按 E 从后门开启「逃拖堂」",
        x: 4.5,
        z: 4.25,
        radius: 1.55
      },
      {
        id: "corridor",
        label: "按 E 在红砖连廊吹风摸鱼",
        x: 7.2,
        z: 0.5,
        radius: 1.9
      },
      {
        id: "frontdesk",
        label: "按 E 查前排同学作业 / 抛粉笔",
        x: -1.2,
        z: -2.3,
        radius: 1.35
      }
    );

    // =====================================================
    // 10. LIGHTING (Day / Night dynamic presets)
    // =====================================================
    const hemiLight = new THREE.HemisphereLight(0xf8fafc, 0xb8a898, 0.72);
    hemiLight.position.set(0, 8, 0);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff5e0, 0.95);
    sunLight.position.set(-10, 8.5, 2.5);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 28;
    sunLight.shadow.camera.left = -9;
    sunLight.shadow.camera.right = 9;
    sunLight.shadow.camera.top = 9;
    sunLight.shadow.camera.bottom = -9;
    sunLight.shadow.bias = -0.0008;
    scene.add(sunLight);

    const roomLight1 = new THREE.PointLight(0xfff4dd, 0.45, 15);
    roomLight1.position.set(0, 3.3, -2.0);
    scene.add(roomLight1);

    const roomLight2 = new THREE.PointLight(0xfff4dd, 0.4, 15);
    roomLight2.position.set(0, 3.3, 2.5);
    scene.add(roomLight2);

    const corridorLight = new THREE.PointLight(0xffedd5, 0.35, 11);
    corridorLight.position.set(6.9, 3.1, 0.2);
    scene.add(corridorLight);

    function setNightMode(isNight) {
      if (isNight) {
        scene.background = new THREE.Color(0x131d33);
        scene.fog = new THREE.Fog(0x131d33, 18, 42);
        hemiLight.color.setHex(0x8fa8d8);
        hemiLight.groundColor.setHex(0x3a322c);
        hemiLight.intensity = 0.42;
        sunLight.color.setHex(0x7aa2f7);
        sunLight.intensity = 0.28;
        roomLight1.intensity = 0.92;
        roomLight2.intensity = 0.85;
        corridorLight.intensity = 0.72;
        oppWinMat.emissiveIntensity = 0.65;
        ledLampMats.forEach((m) => { m.emissiveIntensity = 1.35; });
      } else {
        scene.background = new THREE.Color(0xb8dcf5);
        scene.fog = new THREE.Fog(0xdbeafe, 24, 52);
        hemiLight.color.setHex(0xf1f5f9);
        hemiLight.groundColor.setHex(0x8c7b6b);
        hemiLight.intensity = 0.56;
        sunLight.color.setHex(0xfff1d6);
        sunLight.intensity = 0.82;
        roomLight1.intensity = 0.16;
        roomLight2.intensity = 0.14;
        corridorLight.intensity = 0.18;
        oppWinMat.emissiveIntensity = 0.08;
        ledLampMats.forEach((m) => { m.emissiveIntensity = 0.45; });
      }
    }

    function updateClockHands(date) {
      const d = date || new Date();
      const s = d.getSeconds();
      const m = d.getMinutes() + s / 60;
      const h = (d.getHours() % 12) + m / 60;
      hourPivot.rotation.z = -(h / 12) * Math.PI * 2;
      minPivot.rotation.z = -(m / 60) * Math.PI * 2;
      secPivot.rotation.z = -(s / 60) * Math.PI * 2;
    }

    setNightMode(false);
    updateClockHands(new Date());

    return {
      root,
      floorMesh,
      colliders,
      interactables,
      boardCtrl,
      setNightMode,
      updateClockHands
    };
  }

  window.Bobby.buildClassroom3D = buildClassroom3D;
})();
