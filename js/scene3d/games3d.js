(function () {
  window.Bobby = window.Bobby || {};

  // =========================================================
  // NATIVE 3D MINI-GAMES ENGINE (Runs 100% natively in the 3D World!)
  // 1. 🎯 3D 抛粉笔头 (Exact 3D raycast ballistic aiming + glowing landing ring + 12 desks)
  // 2. 🧧 3D 凤凰木广场红包雨 (Wide elevated courtyard camera + glowing crimson packets + click/jump catch)
  // 3. 🏃 3D 12:15 逃拖堂 (Diagonal classroom view showing BOTH Bobby & sneaking student + 180ms grace)
  // 4. ⚡ 3D 复数保命 (Live 3D chalkboard math + shuffled options + dramatic red execution flash & shake)
  // 5. 🎴 3D 翻牌子躲筛选 (4 physical 3D floating cards flipping 180° in front of the left whiteboard!)
  // =========================================================

  const COMPLEX_QUIZ = [
    { q: "计算 i²⁰²⁵ 的值等于：", opts: ["1", "-1", "i", "-i"], ans: 2, tip: "i⁴ = 1，2025 = 4×506 + 1 ⇒ i¹ = i" },
    { q: "若 z = 3 − 4i，则模长 |z| = ？", opts: ["5", "7", "√7", "25"], ans: 0, tip: "|3 − 4i| = √(3² + (-4)²) = 5" },
    { q: "欧拉公式 e^(iπ) + 1 等于：", opts: ["i", "0", "2", "-1"], ans: 1, tip: "上帝公式：e^(iπ) = cos π + i sin π = -1" },
    { q: "计算 (1 + i)² 的结果是：", opts: ["2", "2i", "-2i", "1 + i"], ans: 1, tip: "(1+i)² = 1 + 2i + i² = 2i" },
    { q: "复数 z = (1 + i) / (1 − i) 化简为：", opts: ["1", "-1", "i", "-i"], ans: 2, tip: "分子分母同乘 (1+i)：2i / 2 = i" },
    { q: "设 ω 为三次单位根 (ω≠1)，则 1 + ω + ω² = ？", opts: ["0", "1", "3", "-1"], ans: 0, tip: "ω³ - 1 = (ω-1)(1+ω+ω²) = 0" },
    { q: "z = 2(cos 60° + i sin 60°)，则 z³ = ？", opts: ["8", "-8", "8i", "-8i"], ans: 1, tip: "棣莫弗公式：2³(cos 180° + i sin 180°) = -8" },
    { q: "若 z + z̄ = 6 且 z·z̄ = 13，则 |Im(z)| = ？", opts: ["2", "3", "4", "√13"], ans: 0, tip: "Re(z)=3，3² + y² = 13 ⇒ |y| = 2" }
  ];

  const FANPAI_QUIZ = [
    { q: "求极限 lim(x→0) (sin x − x) / x³，最稳妥的方法？", opts: ["泰勒展开", "直接代入", "分部积分", "数学归纳法"], ans: 0, tip: "sin x = x − x³/6 + o(x³)，秒出 −1/6！" },
    { q: "计算 ∫ x·eˣ dx 时，最经典的求解方法是？", opts: ["分部积分法", "三角换元", "洛必达法则", "拉格朗日乘数"], ans: 0, tip: "反对幂指三：u = x, dv = eˣ dx！" },
    { q: "判断级数 ∑ (1 / n²) 收敛性，最直接的判别法是？", opts: ["p-级数判别", "莱布尼茨交错", "泰勒展开", "夹逼定理"], ans: 0, tip: "p = 2 > 1，直接收敛！" },
    { q: "实对称矩阵 A 正交对角化，核心第一步是？", opts: ["求特征值与特征向量", "直接求逆矩阵", "初等行变换", "算行列式平方"], ans: 0, tip: "解 det(λI − A) = 0，不同特征值自动正交！" },
    { q: "求 f(x,y) 在约束 g(x,y)=0 下的极值，首选？", opts: ["拉格朗日乘数法", "牛顿迭代", "等价无穷小", "高斯消元"], ans: 0, tip: "构造 L = f + λg，偏导联立即可！" },
    { q: "判断 f(x) = |x| 在 x = 0 处是否可导？", opts: ["左右导数不等→不可导", "连续必可导", "洛必达求导", "二阶导为0→可导"], ans: 0, tip: "左导 −1 ≠ 右导 +1，尖点不可导！" }
  ];

  const LETTERS = ["A", "B", "C", "D"];

  function shuffleQuestion(raw) {
    const tagged = raw.opts.map((text, idx) => ({ text, correct: idx === raw.ans }));
    for (let i = tagged.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [tagged[i], tagged[j]] = [tagged[j], tagged[i]];
    }
    return {
      q: raw.q,
      tip: raw.tip,
      opts: tagged.map((t) => t.text),
      ans: tagged.findIndex((t) => t.correct)
    };
  }

  function createCardFaceTexture(letter, label, bgTop, bgBot, borderHex) {
    const c = document.createElement("canvas");
    c.width = 320;
    c.height = 420;
    const ctx = c.getContext("2d");

    const grad = ctx.createLinearGradient(0, 0, 0, 420);
    grad.addColorStop(0, bgTop);
    grad.addColorStop(1, bgBot);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 320, 420);

    ctx.strokeStyle = borderHex;
    ctx.lineWidth = 12;
    ctx.strokeRect(10, 10, 300, 400);

    // Top letter badge
    ctx.fillStyle = borderHex;
    ctx.beginPath();
    ctx.arc(160, 86, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 46px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(letter, 160, 88);

    // Wrapped label text
    ctx.fillStyle = "#0f172a";
    ctx.font = "bold 32px 'Noto Serif SC', sans-serif";
    let line = "";
    const lines = [];
    for (let i = 0; i < label.length; i++) {
      const test = line + label[i];
      if (ctx.measureText(test).width > 250 && line.length > 0) {
        lines.push(line);
        line = label[i];
      } else {
        line = test;
      }
    }
    if (line) lines.push(line);
    const startY = 235 - ((lines.length - 1) * 44) / 2;
    lines.forEach((ln, idx) => ctx.fillText(ln, 160, startY + idx * 44));

    ctx.fillStyle = "#64748b";
    ctx.font = "600 20px sans-serif";
    ctx.fillText("点击 3D 牌面翻开", 160, 366);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function createCardBackTexture(isCorrect, tip) {
    const c = document.createElement("canvas");
    c.width = 320;
    c.height = 420;
    const ctx = c.getContext("2d");

    ctx.fillStyle = isCorrect ? "#065f46" : "#991b1b";
    ctx.fillRect(0, 0, 320, 420);
    ctx.strokeStyle = isCorrect ? "#34d399" : "#f87171";
    ctx.lineWidth = 14;
    ctx.strokeRect(10, 10, 300, 400);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 72px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(isCorrect ? "✅" : "💀", 160, 130);

    ctx.font = "bold 36px sans-serif";
    ctx.fillText(isCorrect ? "躲过筛选！" : "被筛选了！", 160, 225);

    ctx.fillStyle = "rgba(255,255,255,0.9)";
    ctx.font = "22px sans-serif";
    const shortTip = (tip || "").slice(0, 14);
    ctx.fillText(shortTip, 160, 295);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;
    return tex;
  }

  function createGames3D(ctx) {
    const { scene, camera, renderer, classroom, naiwa, player, show3DBubble, hide3DBubble, playLaugh } = ctx;
    const gameGroup = new THREE.Group();
    gameGroup.name = "Native3DGamesLayer";
    scene.add(gameGroup);

    const aimRaycaster = new THREE.Raycaster();
    const deskAimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.12); // y = 1.12m desk-head height

    let activeGame = null;
    let hudOverlay = null;
    let flashOverlay = null;
    let state = {};

    function ensureOverlay() {
      if (hudOverlay) return hudOverlay;
      hudOverlay = document.createElement("div");
      hudOverlay.id = "scene3d-game-overlay";
      hudOverlay.className = "scene3d-game-overlay hidden";
      const homeView = document.getElementById("home-view");
      if (homeView) homeView.appendChild(hudOverlay);
      return hudOverlay;
    }

    function showExecutionFlash(msg, durationMs = 1500) {
      if (flashOverlay) {
        flashOverlay.remove();
        flashOverlay = null;
      }
      flashOverlay = document.createElement("div");
      flashOverlay.className = "g3d-exec-flash";
      flashOverlay.innerHTML = `<div class="g3d-exec-banner">${msg}</div>`;
      document.body.appendChild(flashOverlay);
      setTimeout(() => {
        if (flashOverlay) {
          flashOverlay.remove();
          flashOverlay = null;
        }
      }, durationMs);
    }

    function clearGameObjects() {
      while (gameGroup.children.length > 0) {
        gameGroup.remove(gameGroup.children[0]);
      }
    }

    function stopGame({ restoreBoard = true } = {}) {
      if (!activeGame) return;
      const prev = activeGame;
      activeGame = null;
      if (state.pendingTimer) clearTimeout(state.pendingTimer);
      state = {};
      clearGameObjects();
      if (flashOverlay) {
        flashOverlay.remove();
        flashOverlay = null;
      }
      if (hudOverlay) {
        hudOverlay.classList.add("hidden");
        hudOverlay.innerHTML = "";
      }
      document.body.classList.remove("in-3d-game");
      // Safely place Bobby back on the classroom floor if exiting podium-based chalktoss
      if (prev === "chalktoss") {
        player.x = 0.2;
        player.z = -3.1;
        player.y = 0.06;
        player.vy = 0;
        player.yaw = 0;
      }
      if (restoreBoard && classroom && classroom.boardCtrl && classroom.boardCtrl.setSlide) {
        classroom.boardCtrl.setSlide(0);
      }
      if (ctx.onGameEnd) ctx.onGameEnd(prev);
    }

    // =====================================================
    // GAME 1: 🎯 NATIVE 3D CHALK TOSS (精准 3D 射线弹道抛粉笔头!)
    // =====================================================
    const DESK_COORDS = [];
    [-1.45, 0.75, 2.95].forEach((rz) => {
      [-3.4, -1.2, 1.2, 3.4].forEach((cx) => DESK_COORDS.push({ x: cx, z: rz }));
    });

    function computeChalkBallistics(origin, targetPt, wind) {
      const dx = targetPt.x - origin.x;
      const dy = targetPt.y - origin.y;
      const dz = targetPt.z - origin.z;
      const dist = Math.hypot(dx, dz);
      const flightT = Math.max(0.36, Math.min(0.76, dist / 7.2));
      const g = 11.5;
      // Exact initial velocity to hit targetPt when wind=0; wind visibly curves the arc!
      const vx = dx / flightT;
      const vz = dz / flightT;
      const vy = (dy + 0.5 * g * flightT * flightT) / flightT;
      const landX = origin.x + vx * flightT + 0.5 * wind * flightT * flightT;
      const landZ = origin.z + vz * flightT;
      return { vx, vy, vz, flightT, g, landX, landZ };
    }

    function startChalkToss3D() {
      stopGame({ restoreBoard: false });
      if (hide3DBubble) hide3DBubble();
      activeGame = "chalktoss";

      // Place Bobby on the right side of the podium so he NEVER blocks the center camera view!
      player.x = 2.25;
      player.z = -3.55;
      player.y = 1.06;
      player.vy = 0;
      player.yaw = -0.35;

      const wind = (Math.random() - 0.5) * 1.8;
      state = {
        timeLeft: 45,
        score: 0,
        combo: 0,
        wind,
        aimWorld: new THREE.Vector3(0, 1.12, 0.75),
        targets: [],
        projectiles: [],
        particles: [],
        spawnTimer: 0.35,
        arcDots: [],
        reticle: null
      };

      // 18 glowing parabolic trajectory dots
      const dotGeo = new THREE.SphereGeometry(0.055, 8, 8);
      const dotMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92 });
      for (let i = 0; i < 18; i++) {
        const d = new THREE.Mesh(dotGeo, dotMat);
        gameGroup.add(d);
        state.arcDots.push(d);
      }

      // Bright 3D landing reticle ring right where the chalk will actually hit!
      const reticle = new THREE.Mesh(
        new THREE.RingGeometry(0.24, 0.34, 28),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
      );
      reticle.rotation.x = -Math.PI / 2;
      reticle.position.set(0, 1.14, 0.75);
      gameGroup.add(reticle);
      state.reticle = reticle;

      const el = ensureOverlay();
      el.classList.remove("hidden");
      el.innerHTML = `
        <div class="g3d-bar">
          <div class="g3d-meta">
            <span class="g3d-pill g3d-pill--amber">🎯 3D 抛粉笔头狙击</span>
            <span id="g3d-ct-score">得分：<strong>0</strong></span>
            <span id="g3d-ct-combo">连击：×0</span>
            <span id="g3d-ct-wind">吊扇风：${Math.abs(wind) < 0.2 ? "无风" : (wind > 0 ? "右偏风 →" : "← 左偏风")}</span>
            <span id="g3d-ct-time" class="g3d-timer">45.0s</span>
          </div>
          <div class="g3d-controls">
            <span class="g3d-tip">移动鼠标让蓝色落点圈套住课桌上的红圈摸鱼同学，点左键 / 空格发射！</span>
            <button type="button" class="g3d-btn" id="g3d-ct-fire">🎯 发射</button>
            <button type="button" class="g3d-btn g3d-btn--exit" id="g3d-exit-btn">✕ 退出</button>
          </div>
        </div>
      `;
      el.querySelector("#g3d-exit-btn").addEventListener("click", () => stopGame());
      el.querySelector("#g3d-ct-fire").addEventListener("click", fireChalk3D);

      spawnChalkTarget();
      spawnChalkTarget();
      spawnChalkTarget();
    }

    function spawnChalkTarget() {
      if (state.targets.length >= 3) return;
      const free = DESK_COORDS.filter((d) => !state.targets.some((t) => t.desk === d));
      if (!free.length) return;
      const desk = free[Math.floor(Math.random() * free.length)];
      const g = new THREE.Group();
      g.position.set(desk.x, 0.78, desk.z + 0.15);

      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 16, 14),
        new THREE.MeshStandardMaterial({ color: 0xfde2c4, roughness: 0.55 })
      );
      head.position.y = 0.28;
      g.add(head);
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.25, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
      );
      hair.position.y = 0.30;
      g.add(hair);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.36, 0.045, 10, 24),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      halo.position.y = 0.62;
      halo.rotation.x = Math.PI / 2;
      g.add(halo);

      gameGroup.add(g);
      state.targets.push({ desk, group: g, halo, life: 9.0 });
    }

    function fireChalk3D() {
      if (activeGame !== "chalktoss") return;
      const origin = new THREE.Vector3(player.x - 0.35, player.y + 0.95, player.z + 0.35);
      const bal = computeChalkBallistics(origin, state.aimWorld, state.wind);

      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.045, 0.045, 0.26, 10),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 0.65 })
      );
      mesh.position.copy(origin);
      gameGroup.add(mesh);
      state.projectiles.push({ mesh, vx: bal.vx, vy: bal.vy, vz: bal.vz, life: 2.2 });
      if (naiwa) naiwa.triggerEmote("wave", 0.45);
      if (window.BobbySound && window.BobbySound.pop) window.BobbySound.pop();
    }

    function spawnChalkBurst(pos, colorHex = 0xffffff) {
      for (let i = 0; i < 14; i++) {
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(0.06, 8, 8),
          new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95 })
        );
        m.position.copy(pos);
        gameGroup.add(m);
        state.particles.push({
          mesh: m,
          vx: (Math.random() - 0.5) * 4.5,
          vy: 1.5 + Math.random() * 3.5,
          vz: (Math.random() - 0.5) * 4.5,
          life: 0.6
        });
      }
    }

    // =====================================================
    // GAME 2: 🧧 NATIVE 3D COURTYARD RED PACKET RAIN
    // =====================================================
    function startRedPacket3D() {
      stopGame({ restoreBoard: false });
      if (hide3DBubble) hide3DBubble();
      activeGame = "redpacket";

      player.x = 16.2;
      player.z = 1.4;
      player.y = 0.66;
      player.vy = 0;

      state = {
        timeLeft: 25,
        myScore: 0,
        packets: [],
        spawnTimer: 0.25
      };

      const el = ensureOverlay();
      el.classList.remove("hidden");
      el.innerHTML = `
        <div class="g3d-bar">
          <div class="g3d-meta">
            <span class="g3d-pill g3d-pill--red">🧧 3D 凤凰木广场红包雨</span>
            <span id="g3d-rp-score">已抢红包：<strong>0</strong> 个</span>
            <span id="g3d-rp-time" class="g3d-timer">25.0s</span>
          </div>
          <div class="g3d-controls">
            <span class="g3d-tip">用 <kbd>WASD</kbd> 或 <kbd>↑↓←→</kbd> 方向键（可按 <kbd>Space</kbd> 二段跳）操控奶娃接住空降 3D 红包！</span>
            <button type="button" class="g3d-btn g3d-btn--exit" id="g3d-exit-btn">✕ 退出</button>
          </div>
        </div>
      `;
      el.querySelector("#g3d-exit-btn").addEventListener("click", () => stopGame());
      spawn3DRedPacket();
      spawn3DRedPacket();
    }

    function spawn3DRedPacket() {
      const g = new THREE.Group();
      const x = 11.8 + Math.random() * 8.8;
      const z = -3.8 + Math.random() * 7.6;
      g.position.set(x, 7.2 + Math.random() * 2.2, z);

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.72, 0.1),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0xbe123c, emissiveIntensity: 0.6, roughness: 0.28 })
      );
      g.add(body);
      const seal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.13, 0.13, 0.12, 18),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.45, metalness: 0.7, roughness: 0.2 })
      );
      seal.rotation.x = Math.PI / 2;
      seal.position.y = 0.08;
      g.add(seal);

      // Ground landing indicator ring directly beneath the packet
      const groundRing = new THREE.Mesh(
        new THREE.RingGeometry(0.28, 0.42, 24),
        new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, transparent: true, opacity: 0.75 })
      );
      groundRing.rotation.x = -Math.PI / 2;
      groundRing.position.set(x, 0.69, z);
      gameGroup.add(groundRing);

      gameGroup.add(g);
      state.packets.push({ group: g, groundRing, vy: -2.2 - Math.random() * 1.2, life: 7.0, caught: false });
    }

    function collectRedPacket(pkt) {
      if (pkt.caught) return;
      pkt.caught = true;
      gameGroup.remove(pkt.group);
      if (pkt.groundRing) gameGroup.remove(pkt.groundRing);
      state.myScore += 1;
      const el = document.getElementById("g3d-rp-score");
      if (el) el.innerHTML = `已抢红包：<strong>${state.myScore}</strong> 个`;
      if (window.BobbySound && window.BobbySound.feed) window.BobbySound.feed();
      if (naiwa) naiwa.triggerEmote("react", 0.6);
    }

    // =====================================================
    // GAME 3: 🏃 NATIVE 3D 12:15 逃拖堂 (斜向全景同框 Bobby + 偷溜同学 + 后门!)
    // =====================================================
    function startEscape3D() {
      stopGame({ restoreBoard: false });
      if (hide3DBubble) hide3DBubble();
      activeGame = "escape";

      // Bobby stands at front chalkboard turning back & forth
      player.x = 0.8;
      player.z = -4.15;
      player.y = 0.06;
      player.vy = 0;
      player.yaw = Math.PI; // Facing chalkboard

      // 3D sneaking student runner clearly visible in mid-back aisle heading to the right back oak door!
      const runner = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.28, 0.88, 16),
        new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.55 })
      );
      body.position.y = 0.46;
      runner.add(body);
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 16, 14),
        new THREE.MeshStandardMaterial({ color: 0xfde2c4, roughness: 0.5 })
      );
      head.position.y = 1.08;
      runner.add(head);
      const marker = new THREE.Mesh(
        new THREE.RingGeometry(0.32, 0.44, 24),
        new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide })
      );
      marker.rotation.x = -Math.PI / 2;
      marker.position.y = 0.04;
      runner.add(marker);
      runner.position.set(-2.8, 0, 2.05);
      gameGroup.add(runner);

      // Glowing green goal beacon at the back doorway
      const goalBeacon = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 2.2, 20, 1, true),
        new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.28, side: THREE.DoubleSide })
      );
      goalBeacon.position.set(4.55, 1.1, 2.05);
      gameGroup.add(goalBeacon);

      state = {
        timeLeft: 28,
        progress: 0,
        strikes: 0,
        sneaking: false,
        phase: "write",
        phaseTimer: 2.2,
        lookGrace: 0,
        runner
      };

      const el = ensureOverlay();
      el.classList.remove("hidden");
      el.innerHTML = `
        <div class="g3d-bar">
          <div class="g3d-meta">
            <span class="g3d-pill g3d-pill--green">🏃 3D 12:15 逃拖堂</span>
            <span id="g3d-esc-state" class="g3d-badge-safe">🟢 Bobby 背身写板书（按住快溜！）</span>
            <span id="g3d-esc-pct">进度：<strong>0%</strong></span>
            <span id="g3d-esc-strikes">被抓：0/2</span>
            <span id="g3d-esc-time" class="g3d-timer">28.0s</span>
          </div>
          <div class="g3d-controls">
            <button type="button" class="g3d-btn g3d-btn--primary" id="g3d-esc-sneak">🏃 按住偷溜（或按住空格）</button>
            <button type="button" class="g3d-btn g3d-btn--exit" id="g3d-exit-btn">✕ 退出</button>
          </div>
        </div>
      `;
      const sneakBtn = el.querySelector("#g3d-esc-sneak");
      sneakBtn.addEventListener("pointerdown", () => { state.sneaking = true; });
      sneakBtn.addEventListener("pointerup", () => { state.sneaking = false; });
      sneakBtn.addEventListener("pointerleave", () => { state.sneaking = false; });
      el.querySelector("#g3d-exit-btn").addEventListener("click", () => stopGame());
    }

    // =====================================================
    // GAME 4: ⚡ 3D 复数保命 (Live 3D Chalkboard + Dramatic Red Execution!)
    // =====================================================
    function startComplex3D() {
      stopGame({ restoreBoard: false });
      if (hide3DBubble) hide3DBubble();
      activeGame = "complex";

      // Bobby stands right beside the 3D green chalkboard, clearly in frame!
      player.x = -0.75;
      player.z = -3.45;
      player.y = 0.06;
      player.vy = 0;
      player.yaw = 0.35;

      const bank = COMPLEX_QUIZ.map(shuffleQuestion).sort(() => Math.random() - 0.5);
      state = {
        bank,
        idx: 0,
        score: 0,
        timeLeft: 60,
        locked: false,
        shakeTime: 0,
        pendingTimer: null
      };
      renderComplexQuestion();
    }

    function renderComplexQuestion() {
      const q = state.bank[state.idx % state.bank.length];
      const title = `⚡ 3D 复数保命 · 第 ${state.idx + 1} 题`;

      if (classroom && classroom.boardCtrl && classroom.boardCtrl.drawCustom) {
        classroom.boardCtrl.drawCustom(title, [
          q.q,
          `A. ${q.opts[0]}        B. ${q.opts[1]}`,
          `C. ${q.opts[2]}        D. ${q.opts[3]}`,
          "“复数题答错立刻触发 Bobby 现场处刑！”"
        ], "#fca5a5");
      }

      const el = ensureOverlay();
      el.classList.remove("hidden");
      el.innerHTML = `
        <div class="g3d-bar g3d-bar--quiz">
          <div class="g3d-meta">
            <span class="g3d-pill g3d-pill--red">${title}</span>
            <span id="g3d-q-score">连对：<strong>${state.score}</strong> 题</span>
            <span id="g3d-q-time" class="g3d-timer">${state.timeLeft.toFixed(1)}s</span>
            <button type="button" class="g3d-btn g3d-btn--exit" id="g3d-exit-btn">✕ 退出</button>
          </div>
          <div class="g3d-quiz-q">${q.q}</div>
          <div class="g3d-quiz-opts">
            ${q.opts.map((opt, i) => `<button type="button" class="g3d-opt-btn" data-opt="${i}"><kbd>${LETTERS[i]}</kbd> ${opt}</button>`).join("")}
          </div>
        </div>
      `;
      el.querySelector("#g3d-exit-btn").addEventListener("click", () => stopGame());
      el.querySelectorAll("[data-opt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          btn.blur();
          submitComplexAnswer(Number(btn.dataset.opt));
        });
      });
    }

    function submitComplexAnswer(choice) {
      if (activeGame !== "complex" || state.locked) return;
      const q = state.bank[state.idx % state.bank.length];
      if (choice === q.ans) {
        state.score += 1;
        state.idx += 1;
        if (window.BobbySound && window.BobbySound.feed) window.BobbySound.feed();
        if (naiwa) naiwa.triggerEmote("react", 0.9);
        show3DBubble(`✅ 答对了！${q.tip}`, 2400);
        renderComplexQuestion();
      } else {
        state.locked = true;
        state.shakeTime = 0.65;
        if (playLaugh) playLaugh();
        showExecutionFlash(`💥 复数算错！Bobby 现场处刑！<br><span style="font-size:14px;font-weight:500;">正解：${LETTERS[q.ans]}. ${q.opts[q.ans]}（${q.tip}）</span>`, 1700);
        state.score = 0;
        state.pendingTimer = setTimeout(() => {
          if (activeGame !== "complex") return;
          state.locked = false;
          state.idx += 1;
          renderComplexQuestion();
        }, 1750);
      }
    }

    // =====================================================
    // GAME 5: 🎴 3D 翻牌子躲筛选 (4 张真实 3D 悬浮立体卡牌 180° 翻转!)
    // =====================================================
    function startFanpai3D() {
      stopGame({ restoreBoard: false });
      if (hide3DBubble) hide3DBubble();
      activeGame = "fanpai";

      // Bobby stands beside the left whiteboard!
      player.x = -4.15;
      player.z = -3.15;
      player.y = 0.06;
      player.vy = 0;
      player.yaw = 0.85;

      const bank = FANPAI_QUIZ.map(shuffleQuestion).sort(() => Math.random() - 0.5);
      state = {
        bank,
        idx: 0,
        score: 0,
        timeLeft: 50,
        locked: false,
        cards: [],
        pendingTimer: null
      };

      spawnFanpai3DCards();
    }

    function spawnFanpai3DCards() {
      clearGameObjects();
      state.cards = [];
      const q = state.bank[state.idx % state.bank.length];
      const title = `🎴 3D 翻牌子躲筛选 · 第 ${state.idx + 1} 题`;

      // Build 4 physical 3D cards: 2x2 grid on portrait phones, 1x4 row on desktop/landscape!
      const isPortrait = camera && camera.aspect < 0.85;
      const cardCoords = isPortrait
        ? [
            { x: -1.85, y: 2.38 },
            { x: -0.85, y: 2.38 },
            { x: -1.85, y: 1.25 },
            { x: -0.85, y: 1.25 }
          ]
        : [
            { x: -2.45, y: 1.68 },
            { x: -1.55, y: 1.68 },
            { x: -0.65, y: 1.68 },
            { x: 0.25, y: 1.68 }
          ];
      const palettes = [
        ["#fefce8", "#fef08a", "#d97706"],
        ["#eff6ff", "#bfdbfe", "#2563eb"],
        ["#fdf2f8", "#fbcfe8", "#db2777"],
        ["#ecfdf5", "#a7f3d0", "#059669"]
      ];

      q.opts.forEach((opt, i) => {
        const isCorrect = i === q.ans;
        const frontTex = createCardFaceTexture(LETTERS[i], opt, palettes[i][0], palettes[i][1], palettes[i][2]);
        const backTex = createCardBackTexture(isCorrect, q.tip);

        const cardGroup = new THREE.Group();
        cardGroup.position.set(cardCoords[i].x, cardCoords[i].y, -2.55);

        const sideMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
        const frontMat = new THREE.MeshBasicMaterial({ map: frontTex });
        const backMat = new THREE.MeshBasicMaterial({ map: backTex });
        // BoxGeometry material order: +x, -x, +y, -y, +z (front), -z (back)
        const cardMesh = new THREE.Mesh(
          new THREE.BoxGeometry(0.76, 1.02, 0.055),
          [sideMat, sideMat, sideMat, sideMat, frontMat, backMat]
        );
        cardMesh.userData.cardIndex = i;
        cardGroup.add(cardMesh);
        gameGroup.add(cardGroup);

        state.cards.push({
          idx: i,
          group: cardGroup,
          mesh: cardMesh,
          flipped: false,
          targetRotY: 0,
          baseY: cardCoords[i].y
        });
      });

      const el = ensureOverlay();
      el.classList.remove("hidden");
      el.innerHTML = `
        <div class="g3d-bar g3d-bar--quiz">
          <div class="g3d-meta">
            <span class="g3d-pill g3d-pill--amber">${title}</span>
            <span id="g3d-q-score">躲过筛选：<strong>${state.score}</strong> 轮</span>
            <span id="g3d-q-time" class="g3d-timer">${state.timeLeft.toFixed(1)}s</span>
            <button type="button" class="g3d-btn g3d-btn--exit" id="g3d-exit-btn">✕ 退出</button>
          </div>
          <div class="g3d-quiz-q">${q.q}</div>
          <div class="g3d-quiz-opts">
            ${q.opts.map((opt, i) => `<button type="button" class="g3d-opt-btn" data-card="${i}"><kbd>${LETTERS[i]}</kbd> ${opt}</button>`).join("")}
          </div>
        </div>
      `;
      el.querySelector("#g3d-exit-btn").addEventListener("click", () => stopGame());
      el.querySelectorAll("[data-card]").forEach((btn) => {
        btn.addEventListener("click", () => {
          btn.blur();
          flipFanpaiCard(Number(btn.dataset.card));
        });
      });
    }

    function flipFanpaiCard(cardIdx) {
      if (activeGame !== "fanpai" || state.locked) return;
      const card = state.cards[cardIdx];
      if (!card) return;
      state.locked = true;
      card.flipped = true;
      card.targetRotY = Math.PI;

      const q = state.bank[state.idx % state.bank.length];
      if (cardIdx === q.ans) {
        state.score += 1;
        if (window.BobbySound && window.BobbySound.feed) window.BobbySound.feed();
        if (naiwa) naiwa.triggerEmote("react", 0.9);
        show3DBubble(`🎴 翻中正解【${q.opts[q.ans]}】！${q.tip}`, 2200);
      } else {
        // Also flip the true card slightly after so player sees the answer
        const trueCard = state.cards[q.ans];
        if (trueCard) trueCard.targetRotY = Math.PI;
        if (playLaugh) playLaugh();
        show3DBubble(`💀 被筛选了！应该翻【${LETTERS[q.ans]}. ${q.opts[q.ans]}】！`, 2400);
      }

      state.pendingTimer = setTimeout(() => {
        if (activeGame !== "fanpai") return;
        state.locked = false;
        state.idx += 1;
        spawnFanpai3DCards();
      }, 1500);
    }

    function startQuiz3D(mode) {
      if (mode === "fanpai") startFanpai3D();
      else startComplex3D();
    }

    // =====================================================
    // INPUT & FRAME UPDATE HOOKS
    // =====================================================
    function handlePointerMove(e) {
      if (activeGame !== "chalktoss" || !renderer || !camera) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      aimRaycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);
      const hitPt = new THREE.Vector3();
      if (aimRaycaster.ray.intersectPlane(deskAimPlane, hitPt)) {
        state.aimWorld.set(
          Math.max(-4.2, Math.min(4.2, hitPt.x)),
          1.12,
          Math.max(-2.1, Math.min(3.6, hitPt.z))
        );
      }
    }

    function handleCanvasClick(raycaster) {
      if (activeGame === "chalktoss") {
        fireChalk3D();
        return true;
      }
      if (activeGame === "fanpai" && state.cards && !state.locked) {
        for (const c of state.cards) {
          if (raycaster.intersectObject(c.mesh, false).length > 0) {
            flipFanpaiCard(c.idx);
            return true;
          }
        }
        return true;
      }
      if (activeGame === "redpacket" || activeGame === "escape" || activeGame === "complex") {
        return true; // Prevent accidental click-to-walk during 3D mini-games
      }
      return false;
    }

    function handleKeyDown(e) {
      if (!activeGame) return false;
      if (e.key === "Escape") {
        stopGame();
        return true;
      }
      if (activeGame === "chalktoss" && e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) fireChalk3D();
        return true;
      }
      if (activeGame === "escape" && e.code === "Space") {
        e.preventDefault();
        state.sneaking = true;
        return true;
      }
      if (activeGame === "complex" && ["1", "2", "3", "4"].includes(e.key)) {
        submitComplexAnswer(Number(e.key) - 1);
        return true;
      }
      if (activeGame === "fanpai" && ["1", "2", "3", "4"].includes(e.key)) {
        flipFanpaiCard(Number(e.key) - 1);
        return true;
      }
      return false;
    }

    function handleKeyUp(e) {
      if (activeGame === "escape" && e.code === "Space") {
        state.sneaking = false;
        return true;
      }
      return false;
    }

    function update(dt) {
      if (!activeGame) return null;

      if (activeGame === "chalktoss") {
        state.timeLeft -= dt;
        const tEl = document.getElementById("g3d-ct-time");
        if (tEl) tEl.textContent = `${Math.max(0, state.timeLeft).toFixed(1)}s`;
        if (state.timeLeft <= 0) {
          show3DBubble(`🎯 3D 抛粉笔头结束！本局总得分 ${state.score} 分！`, 4800);
          stopGame();
          return null;
        }

        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          state.spawnTimer = 1.4;
          spawnChalkTarget();
        }

        // Update exact 3D parabola arc & landing reticle
        const origin = new THREE.Vector3(player.x - 0.35, player.y + 0.95, player.z + 0.35);
        const bal = computeChalkBallistics(origin, state.aimWorld, state.wind);
        for (let i = 0; i < state.arcDots.length; i++) {
          const t = ((i + 1) / state.arcDots.length) * bal.flightT;
          state.arcDots[i].position.set(
            origin.x + bal.vx * t + 0.5 * state.wind * t * t,
            origin.y + bal.vy * t - 0.5 * bal.g * t * t,
            origin.z + bal.vz * t
          );
        }
        if (state.reticle) {
          state.reticle.position.set(bal.landX, 1.14, bal.landZ);
          const s = 1 + Math.sin(performance.now() * 0.01) * 0.12;
          state.reticle.scale.set(s, s, 1);
        }

        for (let i = state.targets.length - 1; i >= 0; i--) {
          const tg = state.targets[i];
          tg.life -= dt;
          tg.halo.rotation.z += dt * 3;
          tg.group.position.y = 0.78 + Math.sin(performance.now() * 0.006 + i) * 0.06;
          if (tg.life <= 0) {
            gameGroup.remove(tg.group);
            state.targets.splice(i, 1);
          }
        }

        for (let i = state.projectiles.length - 1; i >= 0; i--) {
          const p = state.projectiles[i];
          p.life -= dt;
          p.vx += state.wind * dt;
          p.vy -= 11.5 * dt;
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y += p.vy * dt;
          p.mesh.position.z += p.vz * dt;
          p.mesh.rotation.x += dt * 16;

          let hit = false;
          for (let j = state.targets.length - 1; j >= 0; j--) {
            const tg = state.targets[j];
            const center = new THREE.Vector3(tg.desk.x, 1.14, tg.desk.z + 0.15);
            if (p.mesh.position.distanceTo(center) < 0.78) {
              hit = true;
              state.combo += 1;
              state.score += 10 * state.combo;
              spawnChalkBurst(center, 0xfde047);
              gameGroup.remove(tg.group);
              state.targets.splice(j, 1);
              const sEl = document.getElementById("g3d-ct-score");
              const cEl = document.getElementById("g3d-ct-combo");
              if (sEl) sEl.innerHTML = `得分：<strong>${state.score}</strong>`;
              if (cEl) cEl.textContent = `连击：×${state.combo}`;
              if (window.BobbySound && window.BobbySound.feed) window.BobbySound.feed();
              break;
            }
          }
          if (hit || p.life <= 0 || p.mesh.position.y < 0.05) {
            if (!hit && p.mesh.position.y < 0.15) {
              spawnChalkBurst(p.mesh.position, 0xffffff);
              state.combo = 0;
              const cEl = document.getElementById("g3d-ct-combo");
              if (cEl) cEl.textContent = `连击：×0`;
            }
            gameGroup.remove(p.mesh);
            state.projectiles.splice(i, 1);
          }
        }

        for (let i = state.particles.length - 1; i >= 0; i--) {
          const pt = state.particles[i];
          pt.life -= dt;
          pt.vy -= 9.8 * dt;
          pt.mesh.position.x += pt.vx * dt;
          pt.mesh.position.y += pt.vy * dt;
          pt.mesh.position.z += pt.vz * dt;
          pt.mesh.material.opacity = Math.max(0, pt.life * 1.5);
          if (pt.life <= 0) {
            gameGroup.remove(pt.mesh);
            state.particles.splice(i, 1);
          }
        }

        return {
          camPos: new THREE.Vector3(-0.35, 3.05, -4.35),
          camLook: new THREE.Vector3(0.0, 0.95, 1.35)
        };
      }

      if (activeGame === "redpacket") {
        state.timeLeft -= dt;
        const tEl = document.getElementById("g3d-rp-time");
        if (tEl) tEl.textContent = `${Math.max(0, state.timeLeft).toFixed(1)}s`;
        if (state.timeLeft <= 0) {
          show3DBubble(`🧧 3D 凤凰木广场红包雨结束！你一共抢到了 ${state.myScore} 个大红包！`, 5000);
          stopGame();
          return null;
        }
        state.spawnTimer -= dt;
        if (state.spawnTimer <= 0) {
          state.spawnTimer = 0.55;
          spawn3DRedPacket();
        }
        for (let i = state.packets.length - 1; i >= 0; i--) {
          const p = state.packets[i];
          if (p.caught) {
            state.packets.splice(i, 1);
            continue;
          }
          p.life -= dt;
          p.group.rotation.y += dt * 2.8;
          if (p.group.position.y > 0.92) {
            p.group.position.y += p.vy * dt;
          }
          const dist = Math.hypot(p.group.position.x - player.x, p.group.position.z - player.z);
          if (dist < 1.42 && Math.abs(p.group.position.y - (player.y + 0.75)) < 1.55) {
            collectRedPacket(p);
            state.packets.splice(i, 1);
            continue;
          }
          if (p.life <= 0) {
            gameGroup.remove(p.group);
            if (p.groundRing) gameGroup.remove(p.groundRing);
            state.packets.splice(i, 1);
          }
        }
        // Wide elevated courtyard follow camera so all incoming packets are clearly visible!
        return {
          camPos: new THREE.Vector3(player.x, 5.4, player.z + 7.4),
          camLook: new THREE.Vector3(player.x, 1.2, player.z - 0.8)
        };
      }

      if (activeGame === "escape") {
        state.timeLeft -= dt;
        const tEl = document.getElementById("g3d-esc-time");
        if (tEl) tEl.textContent = `${Math.max(0, state.timeLeft).toFixed(1)}s`;
        if (state.timeLeft <= 0) {
          show3DBubble("⏰ 时间到！泥岗食堂糖醋排骨卖光啦！", 4600);
          stopGame();
          return null;
        }

        state.phaseTimer -= dt;
        if (state.lookGrace > 0) state.lookGrace -= dt;
        const badge = document.getElementById("g3d-esc-state");
        if (state.phaseTimer <= 0) {
          if (state.phase === "write") {
            state.phase = "warn";
            state.phaseTimer = 0.48;
            if (badge) { badge.textContent = "🟡 Bobby 停笔要回头了！快松手！"; badge.className = "g3d-badge-warn"; }
          } else if (state.phase === "warn") {
            state.phase = "look";
            state.phaseTimer = 1.25 + Math.random() * 0.85;
            state.lookGrace = 0.18; // 180ms grace buffer so 3D turn finishes visibly before catching!
            if (badge) { badge.textContent = "🔴 Bobby 转过身瞪着全班！不许动！"; badge.className = "g3d-badge-danger"; }
          } else {
            state.phase = "write";
            state.phaseTimer = 1.8 + Math.random() * 1.3;
            if (badge) { badge.textContent = "🟢 Bobby 背身写板书（按住快溜！）"; badge.className = "g3d-badge-safe"; }
          }
        }

        const targetYaw = state.phase === "look" ? 0 : Math.PI;
        let diff = targetYaw - player.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        player.yaw += diff * Math.min(1, dt * 18);

        if (state.sneaking) {
          if (state.phase === "look" && state.lookGrace <= 0) {
            state.sneaking = false;
            state.strikes += 1;
            state.progress = Math.max(0, state.progress - 20);
            const stEl = document.getElementById("g3d-esc-strikes");
            if (stEl) stEl.textContent = `被抓：${state.strikes}/2`;
            if (playLaugh) playLaugh();
            if (state.strikes >= 2) {
              show3DBubble("🚨 被 3D 奶娃抓个正着！站后门把黑板上的题抄十遍！", 4800);
              stopGame();
              return null;
            } else {
              show3DBubble("👀 抓到你动了！进度 -20%，再动一次直接罚站！", 2400);
            }
          } else if (state.phase !== "look") {
            state.progress = Math.min(100, state.progress + 13.5 * dt);
            state.runner.position.y = Math.abs(Math.sin(performance.now() * 0.015)) * 0.14;
          }
        } else {
          state.runner.position.y = 0;
        }

        state.runner.position.x = -2.8 + (state.progress / 100) * 7.35;
        const pEl = document.getElementById("g3d-esc-pct");
        if (pEl) pEl.innerHTML = `进度：<strong>${Math.round(state.progress)}%</strong>`;

        if (state.progress >= 100) {
          show3DBubble("🎉 成功从 3D 后门溜出教室！冲向泥岗食堂干饭！", 5000);
          stopGame();
          return null;
        }

        // Diagonal classroom camera framing BOTH Bobby at the front chalkboard AND the sneaking runner + green back door!
        return {
          camPos: new THREE.Vector3(-4.15, 2.75, 4.55),
          camLook: new THREE.Vector3(1.15, 1.05, -0.45)
        };
      }

      if (activeGame === "complex") {
        state.timeLeft -= dt;
        const tEl = document.getElementById("g3d-q-time");
        if (tEl) tEl.textContent = `${Math.max(0, state.timeLeft).toFixed(1)}s`;
        if (state.timeLeft <= 0) {
          show3DBubble(`时间到！本轮 3D 复数保命共连对 ${state.score} 题！`, 4800);
          stopGame();
          return null;
        }
        let sx = 0, sy = 0;
        if (state.shakeTime > 0) {
          state.shakeTime -= dt;
          sx = (Math.random() - 0.5) * 0.18;
          sy = (Math.random() - 0.5) * 0.14;
        }
        return {
          camPos: new THREE.Vector3(0.85 + sx, 1.85 + sy, -0.35),
          camLook: new THREE.Vector3(0.85, 1.65, -4.8)
        };
      }

      if (activeGame === "fanpai") {
        state.timeLeft -= dt;
        const tEl = document.getElementById("g3d-q-time");
        if (tEl) tEl.textContent = `${Math.max(0, state.timeLeft).toFixed(1)}s`;
        if (state.timeLeft <= 0) {
          show3DBubble(`时间到！本轮 3D 翻牌子躲过了 ${state.score} 轮筛选！`, 4800);
          stopGame();
          return null;
        }
        const now = performance.now() * 0.0025;
        state.cards.forEach((c, i) => {
          c.group.rotation.y += (c.targetRotY - c.group.rotation.y) * Math.min(1, dt * 11);
          c.group.position.y = c.baseY + Math.sin(now + i * 0.9) * 0.055;
        });
        return {
          camPos: new THREE.Vector3(-1.35, 1.82, 0.55),
          camLook: new THREE.Vector3(-1.35, 1.65, -3.5)
        };
      }

      return null;
    }

    return {
      isActive: () => Boolean(activeGame),
      getActiveGame: () => activeGame,
      startChalkToss3D,
      startRedPacket3D,
      startEscape3D,
      startQuiz3D,
      stopGame,
      handlePointerMove,
      handleCanvasClick,
      handleKeyDown,
      handleKeyUp,
      update
    };
  }

  window.Bobby.createGames3D = createGames3D;
})();
