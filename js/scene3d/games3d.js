(function () {
  window.Bobby = window.Bobby || {};

  // =========================================================
  // NATIVE 3D MINI-GAMES ENGINE (Runs directly inside the 3D World!)
  // 1. 3D 抛粉笔头 (Real 3D parabolic chalk projectile & popping targets on 3D desks!)
  // 2. 3D 抢红包雨 (3D golden-red packets raining across the Phoenix Plaza courtyard!)
  // 3. 3D 12:15 逃拖堂 (Real 3D Bobby turning around at the 3D chalkboard!)
  // 4. 3D 复数保命 & 3D 翻牌子躲筛选 (Live questions rendered right on the 3D green chalkboard!)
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
    { q: "求极限 lim(x→0) (sin x − x) / x³，最稳妥的首选方法？", opts: ["泰勒展开", "直接代入", "分部积分", "数学归纳法"], ans: 0, tip: "sin x = x − x³/6 + o(x³)，秒出 −1/6！" },
    { q: "计算 ∫ x·eˣ dx 时，最经典的求解方法是？", opts: ["分部积分法", "三角换元", "洛必达法则", "拉格朗日乘数"], ans: 0, tip: "反对幂指三：u = x, dv = eˣ dx，一招搞定！" },
    { q: "判断级数 ∑ (1 / n²) 收敛性，最直接的判别法是？", opts: ["p-级数判别", "莱布尼茨交错", "泰勒展开", "夹逼定理"], ans: 0, tip: "p = 2 > 1，收敛（巴塞尔问题 = π²/6）！" },
    { q: "求实对称矩阵 A 的正交对角化，核心第一步是？", opts: ["求特征值与特征向量", "直接求逆矩阵", "做初等行变换", "计算行列式平方"], ans: 0, tip: "先解 det(λI − A) = 0，不同特征值对应向量自动正交！" },
    { q: "求函数 f(x,y) 在约束 g(x,y)=0 下的极值，首选？", opts: ["拉格朗日乘数法", "牛顿迭代", "等价无穷小", "高斯消元"], ans: 0, tip: "构造 L = f + λg，偏导联立即可！" },
    { q: "判断含绝对值函数 f(x)=|x| 在 x=0 处是否可导？", opts: ["左右导数不等→不可导", "连续必可导", "用洛必达求导", "二阶导为0→可导"], ans: 0, tip: "左导 −1 ≠ 右导 +1，尖点不可导！" }
  ];

  function createGames3D(ctx) {
    const { scene, camera, renderer, classroom, naiwa, player, show3DBubble, playLaugh } = ctx;
    const gameGroup = new THREE.Group();
    gameGroup.name = "Native3DGamesLayer";
    scene.add(gameGroup);

    let activeGame = null; // null | "chalktoss" | "redpacket" | "escape" | "complex" | "fanpai"
    let hudOverlay = null;
    let state = {};

    // Ensure HUD overlay container exists
    function ensureOverlay() {
      if (hudOverlay) return hudOverlay;
      hudOverlay = document.createElement("div");
      hudOverlay.id = "scene3d-game-overlay";
      hudOverlay.className = "scene3d-game-overlay hidden";
      const homeView = document.getElementById("home-view");
      if (homeView) homeView.appendChild(hudOverlay);
      return hudOverlay;
    }

    function clearGameObjects() {
      while (gameGroup.children.length > 0) {
        const ch = gameGroup.children[0];
        gameGroup.remove(ch);
      }
    }

    function stopGame({ restoreBoard = true } = {}) {
      if (!activeGame) return;
      const prev = activeGame;
      activeGame = null;
      state = {};
      clearGameObjects();
      if (hudOverlay) {
        hudOverlay.classList.add("hidden");
        hudOverlay.innerHTML = "";
      }
      if (restoreBoard && classroom && classroom.boardCtrl && classroom.boardCtrl.setSlide) {
        classroom.boardCtrl.setSlide(0);
      }
      if (ctx.onGameEnd) ctx.onGameEnd(prev);
    }

    // =====================================================
    // GAME 1: 🎯 NATIVE 3D CHALK TOSS (3D 教室抛粉笔头狙击!)
    // =====================================================
    const DESK_COORDS = [];
    [-1.45, 0.75, 2.95].forEach((rz) => {
      [-3.4, -1.2, 1.2, 3.4].forEach((cx) => DESK_COORDS.push({ x: cx, z: rz }));
    });

    function startChalkToss3D() {
      stopGame({ restoreBoard: false });
      activeGame = "chalktoss";

      // Place Bobby on the podium facing the desks
      player.x = 1.9;
      player.z = -3.65;
      player.y = 1.06;
      player.vy = 0;
      player.yaw = 0;

      const wind = (Math.random() - 0.5) * 2.2;
      state = {
        timeLeft: 45,
        score: 0,
        combo: 0,
        wind,
        aimYaw: 0,
        aimPitch: 0.42,
        aimPower: 11.5,
        targets: [],
        projectiles: [],
        particles: [],
        spawnTimer: 0.4,
        arcDots: []
      };

      // Build 3D parabolic trajectory preview dots!
      const dotGeo = new THREE.SphereGeometry(0.055, 8, 8);
      const dotMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 });
      for (let i = 0; i < 16; i++) {
        const d = new THREE.Mesh(dotGeo, dotMat);
        gameGroup.add(d);
        state.arcDots.push(d);
      }

      const el = ensureOverlay();
      el.classList.remove("hidden");
      el.innerHTML = `
        <div class="g3d-bar">
          <div class="g3d-meta">
            <span class="g3d-pill g3d-pill--amber">🎯 3D 抛粉笔头狙击</span>
            <span id="g3d-ct-score">得分：<strong>0</strong></span>
            <span id="g3d-ct-combo">连击：×0</span>
            <span id="g3d-ct-wind">吊扇风：${Math.abs(wind) < 0.25 ? "无风" : (wind > 0 ? "右风 →" : "← 左风")}</span>
            <span id="g3d-ct-time" class="g3d-timer">45.0s</span>
          </div>
          <div class="g3d-controls">
            <span class="g3d-tip">移动鼠标瞄准 3D 课桌 · 点击左键 / 按空格发射粉笔头！</span>
            <button type="button" class="g3d-btn" id="g3d-ct-fire">🎯 发射</button>
            <button type="button" class="g3d-btn g3d-btn--exit" id="g3d-exit-btn">✕ 退出</button>
          </div>
        </div>
      `;
      el.querySelector("#g3d-exit-btn").addEventListener("click", () => stopGame());
      el.querySelector("#g3d-ct-fire").addEventListener("click", fireChalk3D);

      spawnChalkTarget();
      spawnChalkTarget();
      show3DBubble("3D 抛粉笔头开狙！移动鼠标瞄准课桌上冒头的摸鱼同学，点左键把粉笔头砸过去！", 4200);
    }

    function spawnChalkTarget() {
      if (state.targets.length >= 3) return;
      const free = DESK_COORDS.filter((d) => !state.targets.some((t) => t.desk === d));
      if (!free.length) return;
      const desk = free[Math.floor(Math.random() * free.length)];
      const g = new THREE.Group();
      g.position.set(desk.x, 0.78, desk.z + 0.15);

      // Cute 3D slacking student target (head + glowing red target halo!)
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 16, 14),
        new THREE.MeshStandardMaterial({ color: 0xfde2c4, roughness: 0.6 })
      );
      head.position.y = 0.26;
      g.add(head);
      const hair = new THREE.Mesh(
        new THREE.SphereGeometry(0.23, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 })
      );
      hair.position.y = 0.28;
      g.add(hair);
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.035, 10, 24),
        new THREE.MeshBasicMaterial({ color: 0xef4444 })
      );
      halo.position.y = 0.58;
      halo.rotation.x = Math.PI / 2;
      g.add(halo);

      gameGroup.add(g);
      state.targets.push({ desk, group: g, halo, life: 7.5, hit: false });
    }

    function fireChalk3D() {
      if (activeGame !== "chalktoss") return;
      const origin = new THREE.Vector3(player.x - 0.25, player.y + 1.05, player.z + 0.45);
      const speed = state.aimPower;
      const vx = Math.sin(state.aimYaw) * Math.cos(state.aimPitch) * speed;
      const vy = Math.sin(state.aimPitch) * speed;
      const vz = Math.cos(state.aimYaw) * Math.cos(state.aimPitch) * speed;

      const mesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.035, 0.035, 0.22, 10),
        new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfffbeb, emissiveIntensity: 0.4 })
      );
      mesh.position.copy(origin);
      gameGroup.add(mesh);
      state.projectiles.push({ mesh, vx, vy, vz, life: 3.0 });
      if (naiwa) naiwa.triggerEmote("wave", 0.45);
      if (window.BobbySound && window.BobbySound.pop) window.BobbySound.pop();
    }

    function spawnChalkBurst(pos, colorHex = 0xffffff) {
      for (let i = 0; i < 12; i++) {
        const m = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 8, 8),
          new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 })
        );
        m.position.copy(pos);
        gameGroup.add(m);
        state.particles.push({
          mesh: m,
          vx: (Math.random() - 0.5) * 4.5,
          vy: 1.5 + Math.random() * 3.5,
          vz: (Math.random() - 0.5) * 4.5,
          life: 0.65
        });
      }
    }

    // =====================================================
    // GAME 2: 🧧 NATIVE 3D COURTYARD RED PACKET RAIN (凤凰木广场 3D 抢红包雨!)
    // =====================================================
    function startRedPacket3D() {
      stopGame({ restoreBoard: false });
      activeGame = "redpacket";

      // Teleport Bobby to the Phoenix Plaza courtyard!
      player.x = 16.2;
      player.z = 1.6;
      player.y = 0.66;
      player.vy = 0;

      state = {
        timeLeft: 25,
        myScore: 0,
        bobbyRivalScore: 0,
        packets: [],
        spawnTimer: 0.3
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
            <span class="g3d-tip">用 WASD / 二段跳跑去接住空降的 3D 大红包，或直接用鼠标点它！</span>
            <button type="button" class="g3d-btn g3d-btn--exit" id="g3d-exit-btn">✕ 退出</button>
          </div>
        </div>
      `;
      el.querySelector("#g3d-exit-btn").addEventListener("click", () => stopGame());
      show3DBubble("深中凤凰木广场下红包雨啦！！快操控奶娃跑跳接红包，或者直接用鼠标狂点 3D 红包！", 4200);
    }

    function spawn3DRedPacket() {
      const g = new THREE.Group();
      const x = 11.5 + Math.random() * 9.4;
      const z = -4.2 + Math.random() * 8.4;
      g.position.set(x, 7.5 + Math.random() * 2.5, z);

      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.62, 0.08),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x991b1b, emissiveIntensity: 0.35, roughness: 0.3 })
      );
      g.add(body);
      const seal = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.09, 16),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75, roughness: 0.2 })
      );
      seal.rotation.x = Math.PI / 2;
      seal.position.y = 0.08;
      g.add(seal);

      gameGroup.add(g);
      state.packets.push({ group: g, vy: -2.4 - Math.random() * 1.4, life: 6.5, caught: false });
    }

    function collectRedPacket(pkt) {
      if (pkt.caught) return;
      pkt.caught = true;
      gameGroup.remove(pkt.group);
      state.myScore += 1;
      const el = document.getElementById("g3d-rp-score");
      if (el) el.innerHTML = `已抢红包：<strong>${state.myScore}</strong> 个`;
      if (window.BobbySound && window.BobbySound.feed) window.BobbySound.feed();
      if (naiwa) naiwa.triggerEmote("react", 0.7);
    }

    // =====================================================
    // GAME 3: 🏃 NATIVE 3D 12:15 逃拖堂 (3D 红绿灯潜行大逃亡!)
    // =====================================================
    function startEscape3D() {
      stopGame({ restoreBoard: false });
      activeGame = "escape";

      // Bobby stands at front chalkboard turning back & forth!
      player.x = 0.4;
      player.z = -4.25;
      player.y = 0.06;
      player.vy = 0;
      player.yaw = Math.PI; // Facing chalkboard (safe!)

      // Build cute 3D sneaking student runner avatar moving from back-left desk to back oak door!
      const runner = new THREE.Group();
      const body = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.26, 0.85, 16),
        new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.6 }) // SZMS blue-white uniform!
      );
      body.position.y = 0.45;
      runner.add(body);
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 16, 14),
        new THREE.MeshStandardMaterial({ color: 0xfde2c4, roughness: 0.55 })
      );
      head.position.y = 1.05;
      runner.add(head);
      runner.position.set(-3.4, 0, 4.25);
      gameGroup.add(runner);

      state = {
        timeLeft: 28,
        progress: 0, // 0..100 (x from -3.4 -> +4.8 right back oak door!)
        strikes: 0,
        sneaking: false,
        phase: "write", // write | warn | look
        phaseTimer: 2.2,
        runner
      };

      const el = ensureOverlay();
      el.classList.remove("hidden");
      el.innerHTML = `
        <div class="g3d-bar">
          <div class="g3d-meta">
            <span class="g3d-pill g3d-pill--green">🏃 3D 12:15 逃拖堂</span>
            <span id="g3d-esc-state" class="g3d-badge-safe">🟢 Bobby 背身写板书（快溜！）</span>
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

      show3DBubble("12:15 拖堂啦！盯紧讲台上背过身的 3D 奶娃，趁他写板书按住空格偷溜去后门！", 4200);
    }

    // =====================================================
    // GAME 4 & 5: ⚡ 3D 复数保命 & 🎴 3D 翻牌子 (Live on 3D Green Chalkboard!)
    // =====================================================
    function startQuiz3D(mode) {
      stopGame({ restoreBoard: false });
      activeGame = mode; // "complex" | "fanpai"

      // Stand Bobby right beside the 3D green chalkboard!
      player.x = 0.0;
      player.z = -3.4;
      player.y = 0.06;
      player.vy = 0;
      player.yaw = 0.25;

      const bank = (mode === "complex" ? COMPLEX_QUIZ : FANPAI_QUIZ).slice().sort(() => Math.random() - 0.5);
      state = {
        mode,
        bank,
        idx: 0,
        score: 0,
        timeLeft: mode === "complex" ? 60 : 45
      };

      renderQuizQuestion();
    }

    function renderQuizQuestion() {
      const q = state.bank[state.idx % state.bank.length];
      const title = state.mode === "complex" ? `⚡ 3D 复数保命 · 第 ${state.idx + 1} 题` : `🎴 3D 翻牌子躲筛选 · 第 ${state.idx + 1} 题`;

      // Render the question DIRECTLY onto the 3D Green Chalkboard CanvasTexture!
      if (classroom && classroom.boardCtrl && classroom.boardCtrl.drawCustom) {
        classroom.boardCtrl.drawCustom(title, [
          q.q,
          `A. ${q.opts[0]}        B. ${q.opts[1]}`,
          `C. ${q.opts[2]}        D. ${q.opts[3]}`,
          state.mode === "complex" ? "“复数题答错立刻触发奶娃狂笑处刑！”" : "“挑对解题方法，躲过人类筛选！”"
        ], state.mode === "complex" ? "#fca5a5" : "#fde047");
      }

      const el = ensureOverlay();
      el.classList.remove("hidden");
      el.innerHTML = `
        <div class="g3d-bar g3d-bar--quiz">
          <div class="g3d-meta">
            <span class="g3d-pill ${state.mode === "complex" ? "g3d-pill--red" : "g3d-pill--amber"}">${title}</span>
            <span id="g3d-q-score">连对：<strong>${state.score}</strong> 题</span>
            <span id="g3d-q-time" class="g3d-timer">${state.timeLeft.toFixed(1)}s</span>
            <button type="button" class="g3d-btn g3d-btn--exit" id="g3d-exit-btn">✕ 退出</button>
          </div>
          <div class="g3d-quiz-q">${q.q}</div>
          <div class="g3d-quiz-opts">
            ${q.opts.map((opt, i) => `<button type="button" class="g3d-opt-btn" data-opt="${i}"><kbd>${i + 1}</kbd> ${opt}</button>`).join("")}
          </div>
        </div>
      `;
      el.querySelector("#g3d-exit-btn").addEventListener("click", () => stopGame());
      el.querySelectorAll("[data-opt]").forEach((btn) => {
        btn.addEventListener("click", () => submitQuizAnswer(Number(btn.dataset.opt)));
      });
    }

    function submitQuizAnswer(choice) {
      if (activeGame !== "complex" && activeGame !== "fanpai") return;
      const q = state.bank[state.idx % state.bank.length];
      if (choice === q.ans) {
        state.score += 1;
        state.idx += 1;
        if (window.BobbySound && window.BobbySound.feed) window.BobbySound.feed();
        if (naiwa) naiwa.triggerEmote("react", 0.9);
        show3DBubble(`答对了！${q.tip}（已连对 ${state.score} 题）`, 2800);
        renderQuizQuestion();
      } else {
        if (playLaugh) playLaugh();
        if (state.mode === "complex") {
          show3DBubble(`💥 错啦！！正确答案是【${q.opts[q.ans]}】(${q.tip})！奶娃笑到满地打滚，本局连对 ${state.score} 题！`, 4800);
          state.score = 0;
          state.idx += 1;
          renderQuizQuestion();
        } else {
          show3DBubble(`被筛选啦！应该用【${q.opts[q.ans]}】(${q.tip})！下题稳住！`, 3600);
          state.idx += 1;
          renderQuizQuestion();
        }
      }
    }

    // =====================================================
    // INPUT & FRAME UPDATE HOOKS
    // =====================================================
    function handlePointerMove(e) {
      if (activeGame !== "chalktoss" || !renderer) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      state.aimYaw = -nx * 0.95;
      state.aimPitch = Math.max(0.14, Math.min(0.85, 0.48 - ny * 0.38));
      state.aimPower = 10.5 + (1 - Math.abs(ny)) * 3.5;
    }

    function handleCanvasClick(raycaster) {
      if (activeGame === "chalktoss") {
        fireChalk3D();
        return true;
      }
      if (activeGame === "redpacket" && state.packets) {
        for (const p of state.packets) {
          if (p.caught) continue;
          if (raycaster.intersectObject(p.group, true).length > 0) {
            collectRedPacket(p);
            return true;
          }
        }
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
      if ((activeGame === "complex" || activeGame === "fanpai") && ["1", "2", "3", "4"].includes(e.key)) {
        submitQuizAnswer(Number(e.key) - 1);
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
          state.spawnTimer = 1.6;
          spawnChalkTarget();
        }

        // Update 3D dotted parabola arc preview
        const origin = new THREE.Vector3(player.x - 0.25, player.y + 1.05, player.z + 0.45);
        const vx = Math.sin(state.aimYaw) * Math.cos(state.aimPitch) * state.aimPower;
        const vy = Math.sin(state.aimPitch) * state.aimPower;
        const vz = Math.cos(state.aimYaw) * Math.cos(state.aimPitch) * state.aimPower;
        for (let i = 0; i < state.arcDots.length; i++) {
          const t = (i + 1) * 0.075;
          state.arcDots[i].position.set(
            origin.x + vx * t + 0.5 * state.wind * t * t,
            origin.y + vy * t - 0.5 * 11.5 * t * t,
            origin.z + vz * t
          );
        }

        // Update targets
        for (let i = state.targets.length - 1; i >= 0; i--) {
          const tg = state.targets[i];
          tg.life -= dt;
          tg.halo.rotation.z += dt * 3;
          if (tg.life <= 0) {
            gameGroup.remove(tg.group);
            state.targets.splice(i, 1);
          }
        }

        // Update chalk projectiles & hit detection
        for (let i = state.projectiles.length - 1; i >= 0; i--) {
          const p = state.projectiles[i];
          p.life -= dt;
          p.vx += state.wind * dt;
          p.vy -= 11.5 * dt;
          p.mesh.position.x += p.vx * dt;
          p.mesh.position.y += p.vy * dt;
          p.mesh.position.z += p.vz * dt;
          p.mesh.rotation.x += dt * 14;

          let hit = false;
          for (let j = state.targets.length - 1; j >= 0; j--) {
            const tg = state.targets[j];
            const center = new THREE.Vector3(tg.desk.x, 1.12, tg.desk.z + 0.15);
            if (p.mesh.position.distanceTo(center) < 0.58) {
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

        // Particles
        for (let i = state.particles.length - 1; i >= 0; i--) {
          const pt = state.particles[i];
          pt.life -= dt;
          pt.vy -= 9.8 * dt;
          pt.mesh.position.x += pt.vx * dt;
          pt.mesh.position.y += pt.vy * dt;
          pt.mesh.position.z += pt.vz * dt;
          pt.mesh.material.opacity = Math.max(0, pt.life * 1.4);
          if (pt.life <= 0) {
            gameGroup.remove(pt.mesh);
            state.particles.splice(i, 1);
          }
        }

        return {
          camPos: new THREE.Vector3(player.x, 2.75, player.z - 1.35),
          camLook: new THREE.Vector3(player.x + Math.sin(state.aimYaw) * 4.5, 1.1, player.z + 5.2)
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
          if (p.group.position.y > 0.72) {
            p.group.position.y += p.vy * dt;
          }
          // Auto-collect if 奶娃 Bobby walks/jumps into the 3D red packet!
          const dist = Math.hypot(p.group.position.x - player.x, p.group.position.z - player.z);
          if (dist < 1.15 && Math.abs(p.group.position.y - (player.y + 0.7)) < 1.35) {
            collectRedPacket(p);
            state.packets.splice(i, 1);
            continue;
          }
          if (p.life <= 0) {
            gameGroup.remove(p.group);
            state.packets.splice(i, 1);
          }
        }
        return null; // Let player use normal follow camera & run/double-jump freely!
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
        const badge = document.getElementById("g3d-esc-state");
        if (state.phaseTimer <= 0) {
          if (state.phase === "write") {
            state.phase = "warn";
            state.phaseTimer = 0.42;
            if (badge) { badge.textContent = "🟡 Bobby 停笔要回头了！快松手！"; badge.className = "g3d-badge-warn"; }
          } else if (state.phase === "warn") {
            state.phase = "look";
            state.phaseTimer = 1.2 + Math.random() * 0.9;
            if (badge) { badge.textContent = "🔴 Bobby 转过身瞪着全班！不许动！"; badge.className = "g3d-badge-danger"; }
          } else {
            state.phase = "write";
            state.phaseTimer = 1.7 + Math.random() * 1.4;
            if (badge) { badge.textContent = "🟢 Bobby 背身写板书（按住快溜！）"; badge.className = "g3d-badge-safe"; }
          }
        }

        // Smoothly rotate 3D Bobby at the chalkboard!
        const targetYaw = state.phase === "look" ? 0 : Math.PI;
        let diff = targetYaw - player.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        player.yaw += diff * Math.min(1, dt * 16);

        if (state.sneaking) {
          if (state.phase === "look") {
            state.sneaking = false;
            state.strikes += 1;
            state.progress = Math.max(0, state.progress - 22);
            const stEl = document.getElementById("g3d-esc-strikes");
            if (stEl) stEl.textContent = `被抓：${state.strikes}/2`;
            if (playLaugh) playLaugh();
            if (state.strikes >= 2) {
              show3DBubble("🚨 被 3D 奶娃抓个正着！站后门把黑板上的题抄十遍！", 4800);
              stopGame();
              return null;
            } else {
              show3DBubble("👀 抓到你动了！进度 -22%，再动一次直接罚站！", 2600);
            }
          } else {
            state.progress = Math.min(100, state.progress + 12.8 * dt);
            state.runner.position.y = Math.abs(Math.sin(performance.now() * 0.015)) * 0.12;
          }
        } else {
          state.runner.position.y = 0;
        }

        state.runner.position.x = -3.4 + (state.progress / 100) * 8.4;
        const pEl = document.getElementById("g3d-esc-pct");
        if (pEl) pEl.innerHTML = `进度：<strong>${Math.round(state.progress)}%</strong>`;

        if (state.progress >= 100) {
          show3DBubble("🎉 成功从 3D 后门溜出教室！冲向泥岗食堂干饭！", 5000);
          stopGame();
          return null;
        }

        return {
          camPos: new THREE.Vector3(-0.6, 2.75, 5.2),
          camLook: new THREE.Vector3(0.8, 1.1, -2.6)
        };
      }

      if (activeGame === "complex" || activeGame === "fanpai") {
        state.timeLeft -= dt;
        const tEl = document.getElementById("g3d-q-time");
        if (tEl) tEl.textContent = `${Math.max(0, state.timeLeft).toFixed(1)}s`;
        if (state.timeLeft <= 0) {
          show3DBubble(`时间到！本轮 3D 黑板挑战共答对 ${state.score} 题！`, 4800);
          stopGame();
          return null;
        }
        return {
          camPos: new THREE.Vector3(1.15, 2.05, -1.25),
          camLook: new THREE.Vector3(1.15, 1.75, -5.0)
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
