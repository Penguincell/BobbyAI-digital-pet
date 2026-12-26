(function () {
  window.Bobby = window.Bobby || {};

  Bobby.scene3d = (function () {
    let active = false;
    let initialized = false;
    let renderer = null;
    let scene = null;
    let camera = null;
    let classroom = null;
    let naiwa = null;
    let weather3d = null;
    let games3d = null;
    let sandbox3d = null;
    let rafId = null;
    let lastTime = 0;

    // DOM refs
    let hostEl = null;
    let hudEl = null;
    let bubbleEl = null;
    let bubbleTextEl = null;
    let promptEl = null;
    let modeToggleBtn = null;
    let locationBadgeEl = null;
    let bubbleHideTimer = null;

    // Movement & 3D platforming physics state
    const player = {
      x: 0.2,
      z: -2.85,
      y: 0,
      vy: 0,
      groundY: 0,
      surfaceTag: "floor",
      jumpsUsed: 0,
      maxJumps: 2,
      airLaughUntil: 0,
      scale: 1.0,
      targetScale: 1.0,
      isDeflating: false,
      flying: false,
      skating: false,
      yaw: 0, // 0 faces +Z (towards classroom desks)
      radius: 0.34,
      walkSpeed: 3.1,
      sprintSpeed: 5.0,
      target: null // { x, z } for click-to-walk
    };
    let celebratedDesk = false;
    let celebratedPodium = false;

    const keys = {
      w: false, a: false, s: false, d: false,
      q: false, r: false, c: false, space: false,
      shift: false
    };

    // Mobile joystick vector (-1..1)
    const joy = { x: 0, y: 0, active: false };

    // Camera orbit & presets ("chase" = 樱花校园模拟器第三人称背后跟随)
    let camMode = "chase"; // "chase" | "overview" | "podium" | "drone"
    const orbit = {
      yaw: Math.PI, // Starts behind 奶娃 Bobby facing the classroom desks!
      pitch: 0.28,
      dist: 3.7,
      manualCooldown: 0,
      dragging: false,
      lastX: 0,
      lastY: 0,
      moved: false
    };
    // Free-roam WASD Drone Camera state for 「校园航拍」
    const drone = {
      x: 15.6,
      y: 9.2,
      z: 13.8,
      yaw: 0,      // 0 looks toward -Z (North Library & Porthole Bridge)
      pitch: 0.28  // positive tilts downward toward courtyard
    };
    const camPosCurrent = new THREE.Vector3(0.5, 3.2, 2.2);
    const camLookCurrent = new THREE.Vector3(0.2, 1.1, -2.8);

    // Click-to-walk ring marker
    let targetRing = null;
    let nearestInteractable = null;
    let returnTo3DAfterGame = false;
    let gameDrawerEl = null;

    const GAME_STATIONS = [
      { id: "chalktoss", icon: "🎯", title: "抛粉笔头", place: "教室讲台", x: 1.9, z: -2.85, needs2D: true },
      { id: "complex", icon: "⚡", title: "复数题错了就枪毙", place: "右黑板前", x: 2.7, z: -4.2, needs2D: true },
      { id: "fanpai", icon: "🎴", title: "翻牌子躲筛选", place: "左投影白板", x: -2.1, z: -4.05, needs2D: true },
      { id: "escape", icon: "🏃", title: "12:15 逃拖堂", place: "教室后门", x: 4.5, z: 4.25, needs2D: true },
      { id: "mahjong", icon: "🀄", title: "期望值麻将", place: "庭院麻将桌", x: 10.2, z: 0.0, needs2D: false },
      { id: "redpacket", icon: "🧧", title: "抢红包拼手速", place: "凤凰木广场", x: 16.2, z: 1.6, needs2D: false },
      { id: "w2048", icon: "🧩", title: "伟伟道来 2048", place: "图书馆 / 前排桌", x: 16.2, z: -10.0, needs2D: false },
      { id: "classboard", icon: "📋", title: "泥岗电子班牌", place: "前门红砖连廊", x: 6.3, z: -2.2, needs2D: false }
    ];

    function launchGameById(gameId) {
      if (gameDrawerEl) gameDrawerEl.classList.add("hidden");
      // Launch NATIVE 3D MINI-GAMES directly inside the 3D World (no 2D fallback)!
      if (active && games3d) {
        if (gameId === "chalktoss") { games3d.startChalkToss3D(); return; }
        if (gameId === "redpacket") { games3d.startRedPacket3D(); return; }
        if (gameId === "escape" || gameId === "backdoor") { games3d.startEscape3D(); return; }
        if (gameId === "complex") { games3d.startQuiz3D("complex"); return; }
        if (gameId === "fanpai") { games3d.startQuiz3D("fanpai"); return; }
      }
      // Modal board games & classboard open cleanly right over the 3D scene!
      if (gameId === "mahjong") {
        const mjBtn = document.getElementById("open-mahjong-btn");
        if (mjBtn) mjBtn.click();
      } else if (gameId === "redpacket" && Bobby.redpacket && Bobby.redpacket.openRedPacketModal) {
        Bobby.redpacket.openRedPacketModal();
      } else if ((gameId === "w2048" || gameId === "frontdesk" || gameId === "library") && Bobby.w2048 && Bobby.w2048.open2048) {
        Bobby.w2048.open2048();
      } else if (gameId === "classboard" && Bobby.classboard && Bobby.classboard.openClassboardModal) {
        Bobby.classboard.openClassboardModal();
      }
    }

    function teleportToStation(st) {
      if (!st) return;
      player.x = st.x;
      player.z = st.z;
      player.y = getGroundSupport(st.x, st.z, 3.0).y;
      player.vy = 0;
      player.target = null;
      camMode = "chase";
      if (hudEl) {
        hudEl.querySelectorAll("[data-cam]").forEach((b) => b.classList.toggle("active", b.dataset.cam === "chase"));
      }
      if (gameDrawerEl) gameDrawerEl.classList.add("hidden");
      show3DBubble(`已传送到「${st.place}」！按 E 即可开玩【${st.title}】！`, 3800);
    }

    // Shared raycaster & vectors
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    const headProjVec = new THREE.Vector3();
    let laughAudio = null;

    function playNaiwaLaughAudio() {
      const enabled = window.BobbyStorage ? window.BobbyStorage.getSoundEnabled() : true;
      if (!enabled) return;
      try {
        if (!laughAudio) {
          laughAudio = new Audio("assets/audio/baby-laugh.mp3");
          laughAudio.volume = 0.72;
        }
        laughAudio.currentTime = 0;
        laughAudio.play().catch(() => {});
      } catch (_) {}
    }

    function hide3DBubble() {
      if (!bubbleEl) return;
      if (bubbleHideTimer) clearTimeout(bubbleHideTimer);
      bubbleEl.classList.remove("visible");
    }

    function show3DBubble(text, durationMs = 5200) {
      if (!bubbleEl || !bubbleTextEl || !text) return;
      bubbleTextEl.textContent = text;
      bubbleEl.classList.add("visible");
      if (bubbleHideTimer) clearTimeout(bubbleHideTimer);
      bubbleHideTimer = setTimeout(() => {
        bubbleEl.classList.remove("visible");
      }, durationMs);
    }

    function isInputFocused() {
      const el = document.activeElement;
      if (!el) return false;
      const tag = el.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || el.isContentEditable;
    }

    function isAnyModalOpen() {
      const chatView = document.getElementById("chat-view");
      if (chatView && chatView.classList.contains("view--active")) return true;
      const modals = document.querySelectorAll(".modal-backdrop:not(.hidden), .w2048-backdrop:not(.hidden), dialog[open]");
      return modals.length > 0;
    }

    function playDeflateSound() {
      const enabled = window.BobbyStorage ? window.BobbyStorage.getSoundEnabled() : true;
      if (!enabled) return;
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const dur = 1.7;
        // Filtered white noise hiss ("嘶————")
        const bufSize = Math.floor(ctx.sampleRate * dur);
        const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < bufSize; i++) data[i] = (Math.random() * 2 - 1) * 0.55;
        const noise = ctx.createBufferSource();
        noise.buffer = buf;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(1600, ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(340, ctx.currentTime + dur);
        filter.Q.value = 3.2;
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.32, ctx.currentTime);
        nGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + dur);
        noise.connect(filter).connect(nGain).connect(ctx.destination);
        noise.start();

        // Comedic falling balloon whistle
        const osc = ctx.createOscillator();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(680, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + dur);
        const oGain = ctx.createGain();
        oGain.gain.setValueAtTime(0.14, ctx.currentTime);
        oGain.gain.exponentialRampToValueAtTime(0.005, ctx.currentTime + dur);
        osc.connect(oGain).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + dur);
      } catch (_) {}
    }

    function getCeilingHeight(px, pz, curY = 0) {
      // If free-flying or already above the roof, open sky!
      if (player.flying || curY >= 4.4) return Infinity;
      // Solid pitched walnut classroom roof (5.12m at ridge x=0, sloping down to ~3.54m at walls)
      if (px < 5.15 && pz > -5.25 && pz < 5.85) {
        return 5.12 - Math.abs(px) * (1.58 / 5.20);
      }
      // Solid covered red-brick corridor ceiling (3.62m)
      if (px >= 5.15 && px <= 9.25 && pz > -11.6 && pz < 12.6) {
        return 3.62;
      }
      return Infinity; // Open sky in courtyard
    }

    function startDeflation(reason) {
      if (player.isDeflating) return;
      player.isDeflating = true;
      player.targetScale = 1.0;
      playDeflateSound();
      if (reason === "ceiling") {
        show3DBubble("嘶————！！哎哟顶到教室实体顶棚了！漏气了漏气了！！噗嗤嗤嗤……", 4000);
      } else {
        show3DBubble("嘶————！！膨胀到极限啦！开始泄气回原形！！噗嗤嗤……", 4000);
      }
    }

    function onFeedItem(item) {
      if (!active || !item) return;
      const id = String(item.id || "").toLowerCase();
      const name = String(item.name || "");
      const isJianbing = name.includes("煎饼") || id.includes("jianbing");
      const isGenki = name.includes("元气") || id.includes("genki") || id.includes("sparkling") || id.includes("water");
      if (!isJianbing && !isGenki) return;
      if (player.isDeflating) return;

      player.targetScale = Math.min(3.5, player.targetScale + 0.38);
      if (naiwa) naiwa.triggerEmote("react", 1.1);
      const ratioStr = player.targetScale.toFixed(2);
      if (isJianbing) {
        show3DBubble(`嗝——煎饼果子薄脆太香了！奶娃等比例膨胀到 ${ratioStr}×！（小心顶到教室顶棚哦）`, 3600);
      } else {
        show3DBubble(`吨吨吨——元气森林气泡上头！奶娃等比例膨胀到 ${ratioStr}×！（再喝就要顶棚泄气啦）`, 3600);
      }
    }

    function getGroundSupport(px, pz, curY) {
      let bestY = 0;
      let bestTag = "floor";
      if (!classroom) return { y: 0, tag: "floor" };
      const footR = 0.24;
      for (const box of classroom.colliders) {
        if (box.tag === "wall") continue;
        if (px + footR > box.minX && px - footR < box.maxX && pz + footR > box.minZ && pz - footR < box.maxZ) {
          // Can land on or step up onto this platform if we're at/above its top (generous 0.26m step-up for plaza/bridge stairs!)
          const stepMargin = (box.tag === "plaza" || box.tag === "bridge" || box.tag === "platform") ? 0.26 : 0.16;
          if (curY >= box.topY - stepMargin && box.topY > bestY) {
            bestY = box.topY;
            bestTag = box.tag || "platform";
          }
        }
      }
      return { y: bestY, tag: bestTag };
    }

    function resolveCollisions(nx, nz, curY = 0) {
      if (!classroom) return { x: nx, z: nz };
      // When free-flying high above buildings, soar freely across the entire Shenzhen Middle School campus!
      if (player.flying && curY >= 4.2) {
        return {
          x: Math.max(-24.0, Math.min(28.0, nx)),
          z: Math.max(-18.5, Math.min(20.0, nz))
        };
      }
      const r = player.radius;
      let rx = nx;
      let rz = nz;

      for (let pass = 0; pass < 2; pass++) {
        for (const box of classroom.colliders) {
          // Roofs & overhead canopies are landing surfaces ONLY — never block walking underneath them!
          if (box.tag === "roof") continue;
          // If Bobby jumped high enough to clear a desk/chair/podium (or walkable plaza/bridge step), don't block horizontally!
          const clearMargin = (box.tag === "plaza" || box.tag === "bridge" || box.tag === "platform") ? 0.26 : 0.14;
          if (box.tag !== "wall" && curY >= box.topY - clearMargin) continue;

          const minX = box.minX - r;
          const maxX = box.maxX + r;
          const minZ = box.minZ - r;
          const maxZ = box.maxZ + r;

          if (rx > minX && rx < maxX && rz > minZ && rz < maxZ) {
            const dLeft = rx - minX;
            const dRight = maxX - rx;
            const dTop = rz - minZ;
            const dBottom = maxZ - rz;
            const m = Math.min(dLeft, dRight, dTop, dBottom);
            if (m === dLeft) rx = minX;
            else if (m === dRight) rx = maxX;
            else if (m === dTop) rz = minZ;
            else rz = maxZ;
          }
        }
      }
      return { x: rx, z: rz };
    }

    function triggerJump() {
      if (player.flying) {
        player.vy = 5.4;
        return;
      }
      const grounded = player.y <= player.groundY + 0.04;
      if (grounded) {
        player.jumpsUsed = 1;
        player.vy = player.skating ? 7.4 : 6.4; // Extra-high ollie jump on skateboard!
        if (window.BobbySound && window.BobbySound.pop) {
          window.BobbySound.pop();
        }
      } else if (player.jumpsUsed < player.maxJumps) {
        // Double jump in mid-air with cute spin burst!
        player.jumpsUsed = player.maxJumps;
        player.vy = 6.4;
        if (naiwa) naiwa.triggerEmote("doublejump", 0.45);
        if (window.BobbySound && window.BobbySound.pop) {
          window.BobbySound.pop();
        }
      }
    }

    function toggleFlightMode() {
      player.flying = !player.flying;
      if (player.flying) {
        player.skating = false;
        player.vy = 3.2;
        show3DBubble("🪽 自由飞行已开启！按住 Space 爬升、C 降落，飞上教室屋顶/麻将亭/图书馆找隐藏金书页吧！", 4200);
      } else {
        show3DBubble("🪽 已关闭飞行模式，回归地面漫游！", 2400);
      }
      const fBtn = document.getElementById("s3d-fly-btn");
      const sBtn = document.getElementById("s3d-skate-btn");
      if (fBtn) fBtn.classList.toggle("active", player.flying);
      if (sBtn) sBtn.classList.toggle("active", player.skating);
    }

    function toggleSkateMode() {
      player.skating = !player.skating;
      if (player.skating) {
        player.flying = false;
        show3DBubble("🛹 深中校园霓虹滑板已召唤！极速穿行红砖连廊，按 Space 起飞豚跳！", 3600);
      } else {
        show3DBubble("🛹 已收起滑板！", 2000);
      }
      const fBtn = document.getElementById("s3d-fly-btn");
      const sBtn = document.getElementById("s3d-skate-btn");
      if (fBtn) fBtn.classList.toggle("active", player.flying);
      if (sBtn) sBtn.classList.toggle("active", player.skating);
    }

    function triggerFirework() {
      if (sandbox3d) {
        sandbox3d.launchFirework();
      }
    }

    const BOBBY_ACTIONS = {
      lecture: { dur: 3.4, line: "🎤 同学们看黑板！这道特征值与线性变换我讲三遍了！" },
      dance: { dur: 3.6, line: "💃 下课了！全班起立跟着奶娃跳一段《伟伟道来》摇摆舞！" },
      backflip: { dur: 1.45, line: "🤸 嘿！看奶娃原地 360° 后空翻落地！" },
      bow: { dur: 2.2, line: "🙇 感谢各位深中同学捧场！数学竞赛必拿金牌！" },
      nap: { dur: 3.4, line: "😴 让我课间眯五分钟……（惊醒！）诶！下节还是数学课！" }
    };

    function triggerBobbyAction(actKey) {
      const cfg = BOBBY_ACTIONS[actKey];
      if (!cfg || !naiwa) return;
      if (actKey === "backflip" && player.y <= player.groundY + 0.05) {
        player.vy = 6.4;
        player.jumpsUsed = 1;
      }
      naiwa.triggerEmote(actKey, cfg.dur);
      show3DBubble(cfg.line, 3400);
      if (window.BobbySound && window.BobbySound.pop) window.BobbySound.pop();
    }

    function triggerLaugh() {
      if (!naiwa) return;
      const inAir = player.y > player.groundY + 0.08;
      naiwa.triggerEmote("laugh", 3.6);
      playNaiwaLaughAudio();
      if (inAir) {
        // Mid-air 奶娃大笑: brief comic hang-time boost in the air!
        player.vy = Math.max(player.vy, 2.8);
        player.airLaughUntil = performance.now() + 1150;
        const airLines = [
          "哈哈哈哈！空中奶娃大笑！牛顿引力都管不住我啦！",
          "桀桀桀——我上天啦！在深中教室半空中笑到踢腿！"
        ];
        show3DBubble(airLines[Math.floor(Math.random() * airLines.length)], 4200);
      } else {
        const lines = [
          "哈哈哈哈！奶娃 Bobby 笑到满地打滚踢腿！这题你们全军覆没了吧！",
          "桀桀桀——笑死我了！肚子疼！这波数学题谁来谁破防！",
          "哈哈哈！深中泥岗第一奶娃讲师笑翻全场，今天不拖堂算我输！"
        ];
        show3DBubble(lines[Math.floor(Math.random() * lines.length)], 4200);
      }
    }

    function triggerInteraction() {
      if (!nearestInteractable) {
        naiwa.triggerEmote("wave", 1.5);
        show3DBubble("附近没啥可互动的，走去黑板、讲台、后门或红砖连廊按 E 试试！", 3200);
        return;
      }

      const id = nearestInteractable.id;
      if (id === "blackboard") {
        const title = classroom.boardCtrl.nextSlide();
        naiwa.triggerEmote("wave", 1.6);
        if (window.BobbySound && window.BobbySound.toggle) window.BobbySound.toggle();
        show3DBubble(`黑板已切换：「${title}」——都记笔记啊！`, 4200);
      } else if (id === "chalktoss" || id === "complex" || id === "fanpai" || id === "backdoor" || id === "mahjong" || id === "redpacket" || id === "classboard" || id === "frontdesk" || id === "library") {
        naiwa.triggerEmote("react", 1.2);
        launchGameById(id);
      } else if (id === "corridor") {
        naiwa.triggerEmote("wave", 1.8);
        show3DBubble("深中泥岗红砖连廊风挺凉快啊！走出柱廊就是凤凰木广场和麻将桌哦！", 4600);
      } else if (id === "bridge") {
        naiwa.triggerEmote("wave", 1.8);
        show3DBubble("笔架山河景观水池小桥，微风一吹，连微积分都顺眼多了！", 4600);
      } else if (id === "canteen") {
        naiwa.triggerEmote("react", 1.8);
        show3DBubble("泥岗食堂就在斯善楼连廊后面！想真逃出来干饭？去教室后门玩「逃拖堂」吧！", 4600);
      }
    }

    function updateLocationBadge() {
      if (!locationBadgeEl) return;
      if (player.surfaceTag === "podium" && player.y >= 0.95) {
        locationBadgeEl.textContent = "📍 站在讲台上！";
      } else if (player.surfaceTag === "desk" && player.y >= 0.65) {
        locationBadgeEl.textContent = "📍 踩在课桌上！";
      } else if (player.surfaceTag === "chair" && player.y >= 0.35) {
        locationBadgeEl.textContent = "📍 站在椅子上！";
      } else if (player.surfaceTag === "monument") {
        locationBadgeEl.textContent = "📍 站在深中纪念碑上！";
      } else if (player.surfaceTag === "bridge") {
        locationBadgeEl.textContent = "📍 笔架山河景观小桥";
      } else if (player.x > 9.3) {
        locationBadgeEl.textContent = "📍 深中泥岗 · 凤凰木中心庭院";
      } else if (player.x > 5.3) {
        locationBadgeEl.textContent = "📍 立心楼 · 红砖风雨连廊";
      } else if (player.z < -3.1) {
        locationBadgeEl.textContent = "📍 讲台黑板区";
      } else if (player.z > 3.6) {
        locationBadgeEl.textContent = "📍 教室后门";
      } else {
        locationBadgeEl.textContent = "📍 高二(1)班 · 课桌过道";
      }
    }

    function syncNightTheme() {
      if (!classroom) return;
      const sceneEl = document.getElementById("classroom-scene");
      const sid = sceneEl ? sceneEl.dataset.sceneId : "";
      const isNight = sid === "nigang-night" || (sceneEl && sceneEl.dataset.sceneTheme === "night");
      if (weather3d) weather3d.setWeather(weather3d.getWeather(), isNight);
      else classroom.setNightMode(isNight);
    }

    function handleResize() {
      if (!renderer || !camera || !hostEl) return;
      const w = hostEl.clientWidth || window.innerWidth;
      const h = hostEl.clientHeight || window.innerHeight;
      camera.aspect = w / Math.max(1, h);
      // Widen FOV automatically on portrait phones so desks & 4 3D flipping cards fit comfortably!
      camera.fov = camera.aspect < 0.85 ? 68 : 52;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }

    function buildHudAndControls() {
      const homeView = document.getElementById("home-view");
      if (!homeView) return;

      // 1. Full-viewport 3D Canvas Host directly inside #home-view (immune to 2D mobile 16:9 frame cropping!)
      hostEl = document.createElement("div");
      hostEl.id = "scene3d-host";
      hostEl.className = "scene3d-host";
      homeView.appendChild(hostEl);

      // 2. Floating 3D Speech Bubble anchored over 奶娃 Bobby
      bubbleEl = document.createElement("div");
      bubbleEl.id = "scene3d-bubble";
      bubbleEl.className = "scene3d-bubble";
      bubbleEl.innerHTML = `<div class="scene3d-bubble-text"></div><div class="scene3d-bubble-tail"></div>`;
      bubbleTextEl = bubbleEl.querySelector(".scene3d-bubble-text");
      hostEl.appendChild(bubbleEl);

      // 3. Proximity Interaction Prompt
      promptEl = document.createElement("button");
      promptEl.id = "scene3d-prompt";
      promptEl.type = "button";
      promptEl.className = "scene3d-prompt hidden";
      promptEl.addEventListener("click", triggerInteraction);
      hostEl.appendChild(promptEl);

      // 4. Collapsible Left-Rail Toggle + Bottom Sunlit Porcelain-White 3D Control Dock
      const railToggleBtn = document.createElement("button");
      railToggleBtn.id = "s3d-rail-toggle";
      railToggleBtn.type = "button";
      railToggleBtn.className = "s3d-rail-toggle";
      railToggleBtn.title = "展开或收起左侧投喂与情绪状态栏 (B)";
      railToggleBtn.textContent = "🎒 投喂 / 状态";
      railToggleBtn.addEventListener("click", () => {
        const open = document.body.classList.toggle("s3d-rail-open");
        railToggleBtn.textContent = open ? "✕ 收起侧栏" : "🎒 投喂 / 状态";
      });
      homeView.appendChild(railToggleBtn);

      hudEl = document.createElement("div");
      hudEl.id = "scene3d-hud";
      hudEl.className = "scene3d-hud";
      hudEl.innerHTML = `
        <div class="scene3d-hud-mini">
          <button type="button" class="scene3d-act-btn" id="s3d-hud-expand-btn" title="展开 3D 控制栏 (H)">🎮 展开控制</button>
          <button type="button" class="scene3d-act-btn scene3d-act-btn--games" id="s3d-games-mini-btn">🎮 小游戏</button>
        </div>
        <div class="scene3d-hud-full">
          <div class="scene3d-hud-row">
            <span id="scene3d-loc-badge" class="scene3d-loc-badge">📍 讲台黑板区</span>
            <div class="scene3d-cam-group" role="group" aria-label="3D 相机视角">
              <button type="button" class="scene3d-pill active" data-cam="chase">跟随</button>
              <button type="button" class="scene3d-pill" data-cam="overview">教室全景</button>
              <button type="button" class="scene3d-pill" data-cam="podium">讲台特写</button>
              <button type="button" class="scene3d-pill" data-cam="drone">校园航拍</button>
            </div>
            <div class="scene3d-action-group">
              <button type="button" class="scene3d-act-btn" id="s3d-fly-btn" title="自由飞行/喷气背包，飞上屋顶与天桥 (V)">🪽 飞行</button>
              <button type="button" class="scene3d-act-btn" id="s3d-skate-btn" title="召唤校园霓虹滑板极速滑行 (G)">🛹 滑板</button>
              <button type="button" class="scene3d-act-btn" id="s3d-fw-btn" title="在校园上空发射 3D 烟花 (X)">🎆 烟花</button>
              <button type="button" class="scene3d-act-btn" id="s3d-laugh-btn" title="奶娃爆笑，支持空中触发 (F / L)">😂 奶娃笑</button>
              <button type="button" class="scene3d-act-btn" id="s3d-jump-btn" title="跳跃 / 连按二段跳 (Space)">⬆️ 二段跳</button>
              <button type="button" class="scene3d-act-btn" id="s3d-interact-btn" title="互动 (E)">✋ 互动</button>
              <button type="button" class="scene3d-act-btn scene3d-act-btn--games" id="s3d-games-btn" title="查看全部 3D 校园小游戏入口并一键传送或开玩">🎮 小游戏</button>
              <button type="button" class="scene3d-act-btn" id="s3d-hud-collapse-btn" title="收起底部控制栏获得沉浸大视野 (H)">▾ 收起</button>
            </div>
          </div>
          <div class="scene3d-hud-row scene3d-weather-row">
            <span id="s3d-pages-badge" class="scene3d-loc-badge" title="探索教室、连廊、麻将亭顶、图书馆雨棚与屋顶收集 8 页《伟伟道来》金书页！">📖 彩蛋 0/8</span>
            <div class="scene3d-weather-group" role="group" aria-label="3D 校园天气切换">
              <button type="button" class="scene3d-w-btn active" data-weather="sunny">☀️ 晴朗</button>
              <button type="button" class="scene3d-w-btn" data-weather="sunset">🌅 夕阳</button>
              <button type="button" class="scene3d-w-btn" data-weather="night">🌙 晚自习</button>
              <button type="button" class="scene3d-w-btn" data-weather="rain">🌧️ 暴雨</button>
              <button type="button" class="scene3d-w-btn" data-weather="petals">🌸 凤凰花雨</button>
              <button type="button" class="scene3d-w-btn" data-weather="snow">❄️ 飘雪</button>
            </div>
            <div class="scene3d-weather-group" role="group" aria-label="奶娃动作库">
              <button type="button" class="scene3d-w-btn" data-emote="lecture" title="快捷键 1">🎤 讲课</button>
              <button type="button" class="scene3d-w-btn" data-emote="dance" title="快捷键 2">💃 跳舞</button>
              <button type="button" class="scene3d-w-btn" data-emote="backflip" title="快捷键 3">🤸 后空翻</button>
              <button type="button" class="scene3d-w-btn" data-emote="bow" title="快捷键 4">🙇 鞠躬</button>
              <button type="button" class="scene3d-w-btn" data-emote="nap" title="快捷键 5">😴 打盹</button>
            </div>
            <span class="scene3d-hud-hint"><kbd>V</kbd> 飞行 · <kbd>G</kbd> 滑板 · <kbd>X</kbd> 烟花 · <kbd>1-5</kbd> 动作 · <kbd>H</kbd> 收起</span>
          </div>
        </div>
      `;
      homeView.appendChild(hudEl);
      locationBadgeEl = hudEl.querySelector("#scene3d-loc-badge");

      hudEl.querySelector("#s3d-hud-collapse-btn").addEventListener("click", () => {
        document.body.classList.add("s3d-hud-collapsed");
      });
      hudEl.querySelector("#s3d-hud-expand-btn").addEventListener("click", () => {
        document.body.classList.remove("s3d-hud-collapsed");
      });

      hudEl.querySelectorAll("[data-cam]").forEach((btn) => {
        btn.addEventListener("click", () => {
          camMode = btn.dataset.cam;
          hudEl.querySelectorAll("[data-cam]").forEach((b) => b.classList.toggle("active", b === btn));
          if (camMode === "drone") {
            show3DBubble("🚁 自由航拍已开启！用 WASD 移动机位、Space/C 升降高度、鼠标拖拽或 Q/R 任意 360° 环视全校！", 4200);
          }
        });
      });
      hudEl.querySelector("#s3d-fly-btn").addEventListener("click", toggleFlightMode);
      hudEl.querySelector("#s3d-skate-btn").addEventListener("click", toggleSkateMode);
      hudEl.querySelector("#s3d-fw-btn").addEventListener("click", triggerFirework);
      hudEl.querySelector("#s3d-laugh-btn").addEventListener("click", triggerLaugh);
      hudEl.querySelector("#s3d-jump-btn").addEventListener("click", triggerJump);
      hudEl.querySelector("#s3d-interact-btn").addEventListener("click", triggerInteraction);

      hudEl.querySelectorAll("[data-emote]").forEach((btn) => {
        btn.addEventListener("click", () => triggerBobbyAction(btn.dataset.emote));
      });

      hudEl.querySelectorAll("[data-weather]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const w = btn.dataset.weather;
          hudEl.querySelectorAll("[data-weather]").forEach((b) => b.classList.toggle("active", b === btn));
          if (weather3d) weather3d.setWeather(w);
          const wLines = {
            sunny: "☀️ 深圳晴朗好天气，阳光照在泥岗红砖墙上太舒服了！",
            sunset: "🌅 泥岗校区夕阳西下，放学后的红砖连廊最美了！",
            night: "🌙 深中晚自习时间！漫天繁星配庭院暖灯，放场烟花（按 X）绝美！",
            rain: "🌧️ 深圳暴雨说下就下！快躲回立心楼风雨连廊，还好深中连廊不用打伞！",
            petals: "🌸 深中毕业季凤凰花雨！满庭院都是飘落的凤凰花瓣！",
            snow: "❄️ 深圳竟然下雪了？！活久见！今天数学作业减半！"
          };
          if (wLines[w]) show3DBubble(wLines[w], 4000);
        });
      });

      // Mini-game 3D Station Teleport & Instant Launch Popover
      gameDrawerEl = document.createElement("div");
      gameDrawerEl.id = "scene3d-games-drawer";
      gameDrawerEl.className = "scene3d-games-drawer hidden";
      gameDrawerEl.innerHTML = `
        <div class="s3d-gd-head">
          <strong>🎮 3D 深中泥岗小游戏导览（共 8 处互动点）</strong>
          <button type="button" class="s3d-gd-close" aria-label="关闭">×</button>
        </div>
        <div class="s3d-gd-grid">
          ${GAME_STATIONS.map((st) => `
            <div class="s3d-gd-card">
              <div class="s3d-gd-info">
                <span class="s3d-gd-icon">${st.icon}</span>
                <div>
                  <div class="s3d-gd-title">${st.title}</div>
                  <div class="s3d-gd-place">📍 ${st.place}</div>
                </div>
              </div>
              <div class="s3d-gd-btns">
                <button type="button" class="s3d-gd-tp" data-tp="${st.id}">传送</button>
                <button type="button" class="s3d-gd-play" data-play="${st.id}">开玩</button>
              </div>
            </div>
          `).join("")}
        </div>
      `;
      homeView.appendChild(gameDrawerEl);

      hudEl.querySelector("#s3d-games-btn").addEventListener("click", () => {
        gameDrawerEl.classList.toggle("hidden");
      });
      hudEl.querySelector("#s3d-games-mini-btn").addEventListener("click", () => {
        gameDrawerEl.classList.toggle("hidden");
      });
      gameDrawerEl.querySelector(".s3d-gd-close").addEventListener("click", () => {
        gameDrawerEl.classList.add("hidden");
      });
      gameDrawerEl.querySelectorAll("[data-tp]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const st = GAME_STATIONS.find((s) => s.id === btn.dataset.tp);
          teleportToStation(st);
        });
      });
      gameDrawerEl.querySelectorAll("[data-play]").forEach((btn) => {
        btn.addEventListener("click", () => launchGameById(btn.dataset.play));
      });

      // 5. Mobile Virtual Joystick (Left Thumb) + Mobile Action Pad (Right Thumb)
      const joyWrap = document.createElement("div");
      joyWrap.id = "scene3d-joystick";
      joyWrap.className = "scene3d-joystick";
      joyWrap.innerHTML = `<div class="scene3d-joy-base"><div class="scene3d-joy-knob"></div></div>`;
      homeView.appendChild(joyWrap);

      const mobPad = document.createElement("div");
      mobPad.id = "scene3d-mobile-pad";
      mobPad.className = "scene3d-mobile-pad";
      mobPad.innerHTML = `
        <button type="button" class="s3d-mp-btn s3d-mp-btn--games" id="s3d-mp-games" aria-label="小游戏">🎮<span>游戏</span></button>
        <button type="button" class="s3d-mp-btn s3d-mp-btn--interact" id="s3d-mp-interact" aria-label="互动">✋<span>互动</span></button>
        <button type="button" class="s3d-mp-btn s3d-mp-btn--laugh" id="s3d-mp-laugh" aria-label="奶娃笑">😂<span>奶娃笑</span></button>
        <button type="button" class="s3d-mp-btn s3d-mp-btn--jump" id="s3d-mp-jump" aria-label="跳跃">⬆️<span>二段跳</span></button>
      `;
      homeView.appendChild(mobPad);

      mobPad.querySelector("#s3d-mp-jump").addEventListener("pointerdown", (e) => { e.preventDefault(); triggerJump(); });
      mobPad.querySelector("#s3d-mp-laugh").addEventListener("pointerdown", (e) => { e.preventDefault(); triggerLaugh(); });
      mobPad.querySelector("#s3d-mp-interact").addEventListener("pointerdown", (e) => { e.preventDefault(); triggerInteraction(); });
      mobPad.querySelector("#s3d-mp-games").addEventListener("click", () => {
        gameDrawerEl.classList.toggle("hidden");
      });

      // On mobile viewports, start with bottom HUD collapsed so joystick & action pad have maximum room!
      if (window.innerWidth <= 900) {
        document.body.classList.add("s3d-hud-collapsed");
      }

      const joyBase = joyWrap.querySelector(".scene3d-joy-base");
      const joyKnob = joyWrap.querySelector(".scene3d-joy-knob");
      let joyTouchId = null;

      function updateJoyFromPoint(clientX, clientY) {
        const rect = joyBase.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxR = rect.width * 0.36;
        let dx = clientX - cx;
        let dy = clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) {
          dx = (dx / dist) * maxR;
          dy = (dy / dist) * maxR;
        }
        joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
        joy.x = dx / maxR;
        joy.y = dy / maxR;
        joy.active = true;
        player.target = null;
      }

      joyBase.addEventListener("pointerdown", (e) => {
        joyTouchId = e.pointerId;
        joyBase.setPointerCapture(e.pointerId);
        updateJoyFromPoint(e.clientX, e.clientY);
      });
      joyBase.addEventListener("pointermove", (e) => {
        if (e.pointerId !== joyTouchId) return;
        updateJoyFromPoint(e.clientX, e.clientY);
      });
      function resetJoy(e) {
        if (joyTouchId !== null && e.pointerId !== joyTouchId) return;
        joyTouchId = null;
        joy.x = 0;
        joy.y = 0;
        joy.active = false;
        joyKnob.style.transform = "translate(0px, 0px)";
      }
      joyBase.addEventListener("pointerup", resetJoy);
      joyBase.addEventListener("pointercancel", resetJoy);

      // 6. Topbar 3D/2D Toggle + Low-key AI Q&A link
      const leftBar = document.querySelector(".home-topbar-left");
      if (leftBar) {
        modeToggleBtn = document.createElement("button");
        modeToggleBtn.id = "toggle-3d-btn";
        modeToggleBtn.type = "button";
        modeToggleBtn.className = "glass-btn scene3d-mode-btn";
        modeToggleBtn.title = "在 3D 泥岗自由漫游教室 与 2D 经典黑板视图 间切换";
        modeToggleBtn.innerHTML = `<span class="s3d-dot"></span><span id="toggle-3d-label">3D 教室</span>`;
        modeToggleBtn.addEventListener("click", () => set3DMode(!active));
        leftBar.appendChild(modeToggleBtn);
      }

      const rightBar = document.querySelector(".home-topbar-actions");
      if (rightBar) {
        const aiMiniBtn = document.createElement("button");
        aiMiniBtn.id = "topbar-ai-mini-btn";
        aiMiniBtn.type = "button";
        aiMiniBtn.className = "glass-btn scene3d-ai-mini-btn";
        aiMiniBtn.title = "打开《伟伟道来》AI 答疑（可选）";
        aiMiniBtn.textContent = "💬 答疑";
        aiMiniBtn.addEventListener("click", () => {
          const entryBtn = document.getElementById("weiwei-entry-btn");
          if (entryBtn) entryBtn.click();
        });
        const settingsBtn = document.getElementById("home-open-settings-btn");
        if (settingsBtn) rightBar.insertBefore(aiMiniBtn, settingsBtn);
        else rightBar.appendChild(aiMiniBtn);
      }
    }

    function bindInputEvents() {
      window.addEventListener("keydown", (e) => {
        if (!active || isInputFocused() || isAnyModalOpen()) return;
        if (games3d && games3d.handleKeyDown(e)) return;
        const k = e.key.toLowerCase();
        if (k === "w" || e.key === "ArrowUp") { keys.w = true; player.target = null; }
        else if (k === "s" || e.key === "ArrowDown") { keys.s = true; player.target = null; }
        else if (k === "a" || e.key === "ArrowLeft") { keys.a = true; player.target = null; }
        else if (k === "d" || e.key === "ArrowRight") { keys.d = true; player.target = null; }
        else if (k === "q") { keys.q = true; }
        else if (k === "r") { keys.r = true; }
        else if (k === "c") { keys.c = true; }
        else if (k === "shift") { keys.shift = true; }
        else if (e.code === "Space") {
          e.preventDefault();
          keys.space = true;
          if (!e.repeat) triggerJump();
        } else if (k === "e") {
          if (!e.repeat) triggerInteraction();
        } else if (k === "f" || k === "l") {
          if (!e.repeat) triggerLaugh();
        } else if (k === "v") {
          if (!e.repeat) toggleFlightMode();
        } else if (k === "g") {
          if (!e.repeat) toggleSkateMode();
        } else if (k === "x") {
          if (!e.repeat) triggerFirework();
        } else if (k === "h") {
          if (!e.repeat) document.body.classList.toggle("s3d-hud-collapsed");
        } else if (k === "b") {
          if (!e.repeat) {
            const btn = document.getElementById("s3d-rail-toggle");
            if (btn) btn.click();
          }
        } else if (k === "1" && !e.repeat) {
          triggerBobbyAction("lecture");
        } else if (k === "2" && !e.repeat) {
          triggerBobbyAction("dance");
        } else if (k === "3" && !e.repeat) {
          triggerBobbyAction("backflip");
        } else if (k === "4" && !e.repeat) {
          triggerBobbyAction("bow");
        } else if (k === "5" && !e.repeat) {
          triggerBobbyAction("nap");
        }
      });

      window.addEventListener("keyup", (e) => {
        if (games3d && games3d.handleKeyUp(e)) return;
        const k = e.key.toLowerCase();
        if (k === "w" || e.key === "ArrowUp") keys.w = false;
        else if (k === "s" || e.key === "ArrowDown") keys.s = false;
        else if (k === "a" || e.key === "ArrowLeft") keys.a = false;
        else if (k === "d" || e.key === "ArrowRight") keys.d = false;
        else if (k === "q") keys.q = false;
        else if (k === "r") keys.r = false;
        else if (k === "c") keys.c = false;
        else if (e.code === "Space") keys.space = false;
        else if (k === "shift") keys.shift = false;
      });

      window.addEventListener("blur", () => {
        keys.w = keys.a = keys.s = keys.d = keys.q = keys.r = keys.c = keys.space = keys.shift = false;
      });

      // Multi-touch safe pointer tracking: 1-finger drag orbits camera (independent of joystick), 2-finger pinch zooms!
      const activePointers = new Map();
      let pinchStartDist = 0;
      let pinchStartOrbitDist = orbit.dist;

      renderer.domElement.addEventListener("pointerdown", (e) => {
        if (!active) return;
        const gName = games3d ? games3d.getActiveGame() : null;
        if (gName && gName !== "redpacket") {
          if (games3d) games3d.handlePointerMove(e);
          handleCanvasClick(e);
          return;
        }
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        renderer.domElement.setPointerCapture(e.pointerId);

        if (activePointers.size === 1) {
          orbit.dragging = true;
          orbit.moved = false;
          orbit.lastX = e.clientX;
          orbit.lastY = e.clientY;
        } else if (activePointers.size === 2) {
          orbit.dragging = false;
          orbit.moved = true;
          const pts = Array.from(activePointers.values());
          pinchStartDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          pinchStartOrbitDist = orbit.dist;
        }
      });

      renderer.domElement.addEventListener("pointermove", (e) => {
        if (active && games3d) games3d.handlePointerMove(e);
        if (!active) return;
        if (activePointers.has(e.pointerId)) {
          activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        }
        if (activePointers.size === 2) {
          const pts = Array.from(activePointers.values());
          const curDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
          if (pinchStartDist > 10) {
            const ratio = pinchStartDist / Math.max(10, curDist);
            orbit.dist = Math.max(2.2, Math.min(8.5, pinchStartOrbitDist * ratio));
          }
          return;
        }
        if (!orbit.dragging) return;
        const dx = e.clientX - orbit.lastX;
        const dy = e.clientY - orbit.lastY;
        if (Math.abs(dx) + Math.abs(dy) > 3) orbit.moved = true;
        orbit.lastX = e.clientX;
        orbit.lastY = e.clientY;
        if (camMode === "drone") {
          drone.yaw -= dx * 0.0068;
          drone.pitch = Math.max(-0.45, Math.min(1.22, drone.pitch + dy * 0.0058));
        } else {
          orbit.yaw -= dx * 0.0068;
          orbit.pitch = Math.max(0.08, Math.min(1.15, orbit.pitch + dy * 0.0058));
          orbit.manualCooldown = 1.3;
        }
      });

      function endCanvasPointer(e) {
        const wasSingle = activePointers.size === 1;
        activePointers.delete(e.pointerId);
        if (activePointers.size === 0) {
          if (orbit.dragging && wasSingle && !orbit.moved && active) {
            handleCanvasClick(e);
          }
          orbit.dragging = false;
        }
      }
      renderer.domElement.addEventListener("pointerup", endCanvasPointer);
      renderer.domElement.addEventListener("pointercancel", endCanvasPointer);

      renderer.domElement.addEventListener("wheel", (e) => {
        if (!active) return;
        e.preventDefault();
        orbit.dist = Math.max(2.6, Math.min(8.5, orbit.dist + e.deltaY * 0.004));
      }, { passive: false });

      window.addEventListener("resize", handleResize);
      window.addEventListener("orientationchange", () => setTimeout(handleResize, 120));
    }

    function handleCanvasClick(e) {
      if (!renderer || !camera || !classroom) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);

      if (games3d && games3d.handleCanvasClick(raycaster)) {
        return;
      }

      // Did user click on 奶娃 Bobby himself? Trigger laugh / poke!
      const bobbyHits = raycaster.intersectObject(naiwa.root, true);
      if (bobbyHits.length > 0) {
        triggerLaugh();
        return;
      }

      // Otherwise click walkable floor to move there!
      const floorHits = raycaster.intersectObject(classroom.floorMesh, false);
      if (floorHits.length > 0) {
        const pt = floorHits[0].point;
        const clamped = resolveCollisions(
          Math.max(-4.7, Math.min(22.2, pt.x)),
          Math.max(-11.8, Math.min(13.8, pt.z)),
          player.y
        );
        player.target = { x: clamped.x, z: clamped.z };
        if (targetRing) {
          targetRing.position.set(clamped.x, 0.03, clamped.z);
          targetRing.visible = true;
        }
      }
    }

    function hookExistingApp() {
      // Sync 3D lighting whenever scene theme changes
      if (Bobby.scene && Bobby.scene.applyScene) {
        const origApply = Bobby.scene.applyScene;
        Bobby.scene.applyScene = function (...args) {
          const res = origApply.apply(this, args);
          syncNightTheme();
          return res;
        };
      }

      // Auto-return to 3D mode whenever ANY 2D-stage mini-game exits (via button, Escape, or game end)!
      const sceneEl = document.getElementById("classroom-scene");
      const STAGE_GAME_CLASSES = ["is-escape-mode", "is-fanpai-mode", "is-complex-mode", "is-chalktoss-mode"];
      let hadStageGame = false;
      if (sceneEl && typeof MutationObserver !== "undefined") {
        const obs = new MutationObserver(() => {
          const hasAny = STAGE_GAME_CLASSES.some((cls) => sceneEl.classList.contains(cls));
          if (hasAny) {
            hadStageGame = true;
          } else if (hadStageGame && returnTo3DAfterGame) {
            hadStageGame = false;
            returnTo3DAfterGame = false;
            setTimeout(() => set3DMode(true), 80);
          }
        });
        obs.observe(sceneEl, { attributes: true, attributeFilter: ["class"] });
      }

      // Also auto-switch to 2D if user clicks a 2D-stage game from the topbar/pranks menu while in 3D!
      function wrapGameOpen(obj, fnName) {
        if (!obj || typeof obj[fnName] !== "function") return;
        const orig = obj[fnName];
        obj[fnName] = function (...args) {
          if (active) {
            returnTo3DAfterGame = true;
            set3DMode(false);
          }
          return orig.apply(this, args);
        };
      }
      wrapGameOpen(Bobby.escape, "openEscapeModal");
      wrapGameOpen(Bobby.fanpai, "openFanpai");
      wrapGameOpen(Bobby.complex, "openComplex");
      wrapGameOpen(Bobby.chalktoss, "openChalkToss");

      // Mirror speech bubbles & feeding reactions onto 3D 奶娃 Bobby!
      if (Bobby.interaction && Bobby.interaction.showSpeechBubble) {
        const origShow = Bobby.interaction.showSpeechBubble;
        Bobby.interaction.showSpeechBubble = function (text, ...rest) {
          const res = origShow.apply(this, [text, ...rest]);
          if (active && text) {
            show3DBubble(text, 5200);
            if (naiwa) naiwa.triggerEmote("react", 1.2);
          }
          return res;
        };
      }
    }

    function stepSimulation(dt) {
      const activeGameName = games3d ? games3d.getActiveGame() : null;
      const inGame3D = Boolean(activeGameName);
      const isDroneFreeCam = !inGame3D && camMode === "drone";
      const lockPlayerMove = (inGame3D && activeGameName !== "redpacket") || isDroneFreeCam;
      document.body.classList.toggle("in-3d-game", inGame3D);
      document.body.classList.toggle("in-3d-redpacket", activeGameName === "redpacket");
      if (classroom && classroom.setBadgesVisible) classroom.setBadgesVisible(!inGame3D);

      // 0. Free-roam WASD Drone Camera control when in 「校园航拍」!
      if (isDroneFreeCam) {
        let dInX = 0;
        let dInZ = 0;
        if (keys.w) dInZ -= 1;
        if (keys.s) dInZ += 1;
        if (keys.a) dInX -= 1;
        if (keys.d) dInX += 1;
        if (joy.active) { dInX += joy.x; dInZ += joy.y; }
        if (keys.q) drone.yaw += dt * 1.8;
        if (keys.r) drone.yaw -= dt * 1.8;
        const dSpd = keys.shift ? 18.0 : 11.0;
        if (Math.hypot(dInX, dInZ) > 0.05) {
          const len = Math.hypot(dInX, dInZ);
          dInX /= len;
          dInZ /= len;
          const sY = Math.sin(drone.yaw);
          const cY = Math.cos(drone.yaw);
          drone.x += (dInX * cY + dInZ * sY) * dSpd * dt;
          drone.z += (-dInX * sY + dInZ * cY) * dSpd * dt;
        }
        if (keys.space) drone.y += 8.5 * dt;
        if (keys.c) drone.y -= 8.5 * dt;
        drone.x = Math.max(-32, Math.min(38, drone.x));
        drone.z = Math.max(-28, Math.min(30, drone.z));
        drone.y = Math.max(2.2, Math.min(32, drone.y));
      }

      // 1. Determine movement input vector relative to camera yaw
      let inX = 0;
      let inZ = 0;
      let joyMag = 0;
      if (!lockPlayerMove) {
        if (keys.w) inZ -= 1;
        if (keys.s) inZ += 1;
        if (keys.a) inX -= 1;
        if (keys.d) inX += 1;
        if (joy.active) {
          inX += joy.x;
          inZ += joy.y;
          joyMag = Math.hypot(joy.x, joy.y);
        }
      } else {
        player.target = null;
        if (targetRing) targetRing.visible = false;
      }

      let moveX = 0;
      let moveZ = 0;
      let speed = 0;
      const isSprinting = keys.shift || joyMag > 0.86;

      if (Math.hypot(inX, inZ) > 0.05) {
        const len = Math.hypot(inX, inZ);
        inX /= len;
        inZ /= len;

        // Rotate input by camera horizontal facing; during redpacket use screen-aligned WASD/Arrow controls (camYaw = 0)!
        const camYaw = activeGameName === "redpacket" ? 0 : ((camMode === "chase" || camMode === "follow") ? orbit.yaw : 0);
        const sinY = Math.sin(camYaw);
        const cosY = Math.cos(camYaw);
        const worldX = inX * cosY + inZ * sinY;
        const worldZ = -inX * sinY + inZ * cosY;

        const baseSpd = player.flying ? (isSprinting ? 10.5 : 7.2) : (player.skating ? (isSprinting ? 8.8 : 6.8) : (isSprinting ? player.sprintSpeed : player.walkSpeed));
        const maxSpd = baseSpd;
        moveX = worldX * maxSpd * dt;
        moveZ = worldZ * maxSpd * dt;
        speed = maxSpd;
        if (targetRing) targetRing.visible = false;

        // Sakura School Simulator gentle behind-the-back auto-align when turning/running!
        if (!activeGameName && camMode === "chase" && !orbit.dragging && orbit.manualCooldown <= 0 && inZ <= 0.15) {
          const behindYaw = Math.atan2(-worldX, -worldZ);
          let yDiff = behindYaw - orbit.yaw;
          while (yDiff > Math.PI) yDiff -= Math.PI * 2;
          while (yDiff < -Math.PI) yDiff += Math.PI * 2;
          orbit.yaw += yDiff * Math.min(1, dt * 1.9);
        }
      } else if (player.target) {
        const dx = player.target.x - player.x;
        const dz = player.target.z - player.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.16) {
          player.target = null;
          if (targetRing) targetRing.visible = false;
        } else {
          const spd = player.walkSpeed;
          moveX = (dx / dist) * Math.min(dist, spd * dt);
          moveZ = (dz / dist) * Math.min(dist, spd * dt);
          speed = spd;
        }
      }

      if (speed > 0.05) {
        const nextPos = resolveCollisions(player.x + moveX, player.z + moveZ, player.y);
        player.x = nextPos.x;
        player.z = nextPos.z;

        const desiredYaw = Math.atan2(moveX, moveZ);
        let diff = desiredYaw - player.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        player.yaw += diff * Math.min(1, dt * 12);
      }

      // 2. 3D Platforming, Free Flight & Jump Physics
      const support = getGroundSupport(player.x, player.z, player.y);
      const prevSurface = player.surfaceTag;
      player.groundY = support.y;

      if (player.flying) {
        if (keys.space) player.vy = 5.8;
        else if (keys.c) player.vy = -5.5;
        else player.vy *= Math.pow(0.08, dt);
        player.y = Math.max(player.groundY, Math.min(22.0, player.y + player.vy * dt));
        player.jumpsUsed = 0;
        player.surfaceTag = player.y <= player.groundY + 0.04 ? support.tag : "air";
      } else if (player.y > player.groundY || player.vy > 0) {
        // Reduced floaty gravity briefly during mid-air 奶娃大笑!
        const grav = performance.now() < player.airLaughUntil ? 6.2 : 15.5;
        player.vy -= grav * dt;
        player.y += player.vy * dt;
        if (player.y <= player.groundY) {
          player.y = player.groundY;
          player.vy = 0;
          player.jumpsUsed = 0;
          player.surfaceTag = support.tag;
          if (support.tag === "podium" && prevSurface !== "podium" && !celebratedPodium) {
            celebratedPodium = true;
            show3DBubble("哈哈！直接跳上泥岗讲台了！全班同学都给我抬起头来！", 4200);
          } else if (support.tag === "desk" && prevSurface !== "desk" && !celebratedDesk) {
            celebratedDesk = true;
            show3DBubble("踩在课桌上讲《伟伟道来》，这视野果然不一样！", 3800);
          }
        }
      } else {
        player.y = player.groundY;
        player.jumpsUsed = 0;
        player.surfaceTag = support.tag;
      }

      // 2b. Proportional Inflation & Solid Classroom Ceiling Collision -> Deflation!
      if (player.isDeflating) {
        player.scale = Math.max(1.0, player.scale - dt * 0.92);
        if (player.scale <= 1.01) {
          player.scale = 1.0;
          player.targetScale = 1.0;
          player.isDeflating = false;
          show3DBubble("呼……总算泄气回到正常大小了，差点把泥岗教学楼顶棚给顶掀了！", 3800);
        }
      } else if (Math.abs(player.targetScale - player.scale) > 0.002) {
        player.scale += (player.targetScale - player.scale) * Math.min(1, dt * 6.5);
      }

      // Solid classroom / corridor ceiling collision (only when indoors below roof!)
      const ceilY = getCeilingHeight(player.x, player.z, player.y);
      const bobbyHeight = 1.44 * player.scale;
      if (ceilY < Infinity && player.y + bobbyHeight >= ceilY - 0.04) {
        // Bonk head on solid ceiling
        player.y = Math.max(player.groundY, ceilY - bobbyHeight - 0.04);
        if (player.vy > 0) player.vy = -0.8;
        if (player.scale > 1.12 && !player.isDeflating) {
          startDeflation("ceiling");
        }
      } else if (ceilY === Infinity && player.scale >= 3.35 && !player.isDeflating) {
        startDeflation("limit");
      }

      // 3. Apply position & animate 奶娃 Bobby
      naiwa.root.position.set(player.x, 0, player.z);
      naiwa.root.rotation.y = player.yaw;
      naiwa.update(dt, {
        speed,
        isSprinting,
        jumpY: player.y,
        groundY: player.groundY,
        isAirborne: player.y > player.groundY + 0.03,
        scaleFactor: player.scale,
        isDeflating: player.isDeflating
      });

      // Animate target ring pulse
      if (targetRing && targetRing.visible) {
        const s = 1 + Math.sin(performance.now() * 0.008) * 0.14;
        targetRing.scale.set(s, s, 1);
      }

      // 4. Update real-time wall clock hands, animated props, 3D weather & native 3D mini-games!
      if (classroom) {
        if (Bobby.clock && Bobby.clock.now) classroom.updateClockHands(Bobby.clock.now());
        if (classroom.updateProps) classroom.updateProps(performance.now() * 0.001);
      }
      if (weather3d) weather3d.update(dt);
      if (sandbox3d) sandbox3d.update(dt);
      const gameCamOverride = games3d ? games3d.update(dt) : null;

      // 5. Proximity interactables check
      nearestInteractable = null;
      let bestDist = Infinity;
      if (!inGame3D) {
        for (const item of classroom.interactables) {
          const d = Math.hypot(player.x - item.x, player.z - item.z);
          if (d < item.radius && d < bestDist) {
            bestDist = d;
            nearestInteractable = item;
          }
        }
      }
      const mpInteract = document.getElementById("s3d-mp-interact");
      if (mpInteract) mpInteract.classList.toggle("is-hot", Boolean(nearestInteractable && !inGame3D));
      if (promptEl) {
        if (nearestInteractable && !inGame3D) {
          promptEl.textContent = nearestInteractable.label;
          promptEl.classList.remove("hidden");
        } else {
          promptEl.classList.add("hidden");
        }
      }

      updateLocationBadge();

      if (orbit.manualCooldown > 0) orbit.manualCooldown -= dt;
      if (!lockPlayerMove) {
        if (keys.q) { orbit.yaw += dt * 1.9; orbit.manualCooldown = 0.8; }
        if (keys.r) { orbit.yaw -= dt * 1.9; orbit.manualCooldown = 0.8; }
      }

      // 6. Camera follow / presets
      const desiredPos = new THREE.Vector3();
      const desiredLook = new THREE.Vector3();

      if (gameCamOverride) {
        desiredPos.copy(gameCamOverride.camPos);
        desiredLook.copy(gameCamOverride.camLook);
      } else if (camMode === "overview") {
        desiredPos.set(-2.6, 2.95, 4.35);
        desiredLook.set(0.45, 1.35, -3.6);
      } else if (camMode === "podium") {
        desiredPos.set(player.x + 1.4, 2.05 + player.y * 0.5, player.z + 2.8);
        desiredLook.set(player.x, 1.15 + player.y * 0.6, player.z - 0.8);
      } else if (camMode === "drone") {
        // Free-roam WASD + Space/C + Mouse-drag Drone Camera!
        desiredPos.set(drone.x, drone.y, drone.z);
        const lookDist = 14.0;
        const hLen = Math.cos(drone.pitch) * lookDist;
        desiredLook.set(
          drone.x - Math.sin(drone.yaw) * hLen,
          drone.y - Math.sin(drone.pitch) * lookDist,
          drone.z - Math.cos(drone.yaw) * hLen
        );
      } else {
        // Sakura School Simulator third-person chase camera — smoothly switches to high-altitude angled bird's-eye view when flying!
        const flyBlend = player.flying ? Math.max(0, Math.min(1, (player.y - 1.2) / 3.0)) : 0;
        const effDist = orbit.dist + flyBlend * Math.max(0, 7.8 - orbit.dist);
        const effPitch = orbit.pitch + flyBlend * Math.max(0, 0.62 - orbit.pitch);
        const horiz = Math.cos(effPitch) * effDist;
        const vert = Math.sin(effPitch) * effDist + 1.18 + player.y;
        const indoorsCam = player.x < 5.0 && player.y < 4.2 && !player.flying;
        desiredPos.set(
          player.x + Math.sin(orbit.yaw) * horiz,
          indoorsCam ? Math.min(4.35, Math.max(0.95, vert)) : Math.min(34.0, Math.max(0.95, vert)),
          player.z + Math.cos(orbit.yaw) * horiz
        );
        if (indoorsCam) {
          desiredPos.x = Math.max(-4.75, Math.min(4.85, desiredPos.x));
          desiredPos.z = Math.max(-4.65, Math.min(5.25, desiredPos.z));
        }
        desiredLook.set(
          player.x - Math.sin(orbit.yaw) * (0.6 + flyBlend * 1.4),
          player.y + 1.05 - flyBlend * 0.45,
          player.z - Math.cos(orbit.yaw) * (0.6 + flyBlend * 1.4)
        );
      }

      const lerpAlpha = Math.min(1, dt * 7.5);
      camPosCurrent.lerp(desiredPos, lerpAlpha);
      camLookCurrent.lerp(desiredLook, lerpAlpha);
      camera.position.copy(camPosCurrent);
      camera.lookAt(camLookCurrent);

      // 7. Project 3D speech bubble over 奶娃 Bobby's head (clamped clear of left sidebar & bottom HUD!)
      if (bubbleEl && bubbleEl.classList.contains("visible")) {
        naiwa.getHeadWorldPosition(headProjVec);
        headProjVec.project(camera);
        if (headProjVec.z < 1) {
          const w = hostEl.clientWidth || window.innerWidth;
          const h = hostEl.clientHeight || window.innerHeight;
          const sx = (headProjVec.x * 0.5 + 0.5) * w;
          const sy = (-headProjVec.y * 0.5 + 0.5) * h;
          const railOpen = document.body.classList.contains("s3d-rail-open");
          const minX = (w > 920 && railOpen) ? 395 : 165;
          const maxX = Math.max(minX, w - 175);
          const minY = h <= 480 ? 84 : 138;
          const maxY = h <= 480 ? Math.max(minY, h - 108) : Math.max(minY, h - 175);
          bubbleEl.style.left = `${Math.max(minX, Math.min(maxX, sx))}px`;
          bubbleEl.style.top = `${Math.max(minY, Math.min(maxY, sy - 16))}px`;
          bubbleEl.style.opacity = "1";
        } else {
          bubbleEl.style.opacity = "0";
        }
      }
    }

    function animate(now) {
      if (!active) return;
      rafId = requestAnimationFrame(animate);
      if (isAnyModalOpen()) {
        lastTime = now;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      stepSimulation(dt);
      renderer.render(scene, camera);
    }

    function set3DMode(enable) {
      if (!initialized) return;
      active = Boolean(enable);
      document.body.classList.toggle("view-3d", active);
      const label = document.getElementById("toggle-3d-label");
      if (label) label.textContent = active ? "3D 教室" : "2D 经典";
      if (modeToggleBtn) modeToggleBtn.classList.toggle("is-3d-active", active);

      if (active) {
        syncNightTheme();
        handleResize();
        lastTime = performance.now();
        if (!rafId) rafId = requestAnimationFrame(animate);
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    function init() {
      if (initialized || typeof window.THREE === "undefined") return;
      buildHudAndControls();
      if (!hostEl) return;

      try {
        renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      } catch (err) {
        console.warn("WebGL unavailable, falling back to 2D classroom:", err);
        return;
      }

      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputEncoding = THREE.sRGBEncoding || undefined;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 0.94;
      hostEl.insertBefore(renderer.domElement, hostEl.firstChild);

      scene = new THREE.Scene();

      // Build realistic sunlit Sky-to-Horizon-to-Ground PMREM Environment Map for genuine PBR reflections!
      try {
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envScene = new THREE.Scene();
        const envC = document.createElement("canvas");
        envC.width = 512;
        envC.height = 256;
        const ectx = envC.getContext("2d");
        const eg = ectx.createLinearGradient(0, 0, 0, 256);
        eg.addColorStop(0.0, "#6fa8dc");
        eg.addColorStop(0.45, "#d9eaf7");
        eg.addColorStop(0.52, "#fff2d8");
        eg.addColorStop(0.65, "#9c8d7a");
        eg.addColorStop(1.0, "#5c5145");
        ectx.fillStyle = eg;
        ectx.fillRect(0, 0, 512, 256);
        // Bright sunlit window/sun hotspot in HDRI
        const sunG = ectx.createRadialGradient(140, 82, 4, 140, 82, 46);
        sunG.addColorStop(0, "rgba(255, 252, 235, 1)");
        sunG.addColorStop(1, "rgba(255, 240, 200, 0)");
        ectx.fillStyle = sunG;
        ectx.fillRect(80, 20, 120, 120);
        const envTex = new THREE.CanvasTexture(envC);
        envTex.encoding = THREE.sRGBEncoding;
        const envDome = new THREE.Mesh(
          new THREE.SphereGeometry(20, 24, 16),
          new THREE.MeshBasicMaterial({ map: envTex, side: THREE.BackSide })
        );
        envScene.add(envDome);
        scene.environment = pmrem.fromScene(envScene, 0.03).texture;
        pmrem.dispose();
      } catch (_) {}

      camera = new THREE.PerspectiveCamera(52, 16 / 9, 0.1, 160);

      classroom = Bobby.buildClassroom3D(scene);
      naiwa = Bobby.createNaiwaBobby3D();
      naiwa.root.position.set(player.x, 0, player.z);
      scene.add(naiwa.root);

      if (Bobby.createWeather3D) {
        weather3d = Bobby.createWeather3D(scene, classroom);
      }
      if (Bobby.createSandbox3D) {
        sandbox3d = Bobby.createSandbox3D({
          scene,
          naiwa,
          player,
          show3DBubble
        });
      }
      if (Bobby.createGames3D) {
        games3d = Bobby.createGames3D({
          scene,
          camera,
          renderer,
          classroom,
          naiwa,
          player,
          show3DBubble,
          hide3DBubble,
          playLaugh: triggerLaugh
        });
      }

      // Glowing floor click-to-walk indicator ring
      targetRing = new THREE.Mesh(
        new THREE.RingGeometry(0.18, 0.27, 24),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
      );
      targetRing.rotation.x = -Math.PI / 2;
      targetRing.visible = false;
      scene.add(targetRing);

      bindInputEvents();
      hookExistingApp();
      initialized = true;

      // Default to 3D Shenzhen Middle School Classroom on this branch!
      set3DMode(true);
      setTimeout(() => {
        show3DBubble("欢迎回到深中泥岗 3D 教室！用 WASD 或点击地面，带奶娃 Bobby 满教室逛逛（还能走出红砖连廊哦）！", 6000);
      }, 450);
    }

    return {
      init,
      set3DMode,
      isActive: () => active,
      triggerLaugh,
      show3DBubble,
      onFeedItem
    };
  })();
})();
