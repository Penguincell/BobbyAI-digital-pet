(function () {
  window.Bobby = window.Bobby || {};

  // =========================================================
  // 3D HIGH-FREEDOM CAMPUS SANDBOX MODULE
  // - ⚽ Real-physics kickable 3D Campus Soccer Ball
  // - 🎆 Interactive 3D Campus Fireworks Show (X key / button)
  // - 📖 8 Hidden Golden 《伟伟道来》 Pages across rooftops, bridge, pavilion & podium
  // - 🛹 3D Neon Hover/Skateboard under Bobby's feet (G key / button)
  // - 🪽 Jetpack Thruster Particles when Free-Flying (V key / button)
  // - 👑 Unlockable 3D Golden Crown upon collecting all 8 pages!
  // =========================================================

  function createSoccerTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#f8fafc";
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = "#1e293b";
    for (let y = 16; y < 128; y += 36) {
      for (let x = 16; x < 256; x += 42) {
        const off = ((Math.floor(y / 36)) % 2) * 21;
        ctx.beginPath();
        ctx.arc((x + off) % 256, y, 11, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  }

  function createSandbox3D(ctx) {
    const { scene, naiwa, player, show3DBubble } = ctx;
    const group = new THREE.Group();
    group.name = "Sandbox3DLayer";
    scene.add(group);

    // =====================================================
    // 1. ⚽ KICKABLE 3D CAMPUS SOCCER BALL
    // =====================================================
    const ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 20, 16),
      new THREE.MeshStandardMaterial({ map: createSoccerTexture(), roughness: 0.42, metalness: 0.05 })
    );
    ballMesh.castShadow = true;
    ballMesh.receiveShadow = true;
    const ballState = {
      x: 14.2, y: 0.24, z: 3.1,
      vx: 0, vy: 0, vz: 0,
      goalCooldown: 0
    };
    ballMesh.position.set(ballState.x, ballState.y, ballState.z);
    group.add(ballMesh);

    const ballShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.24, 18),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.28, depthWrite: false })
    );
    ballShadow.rotation.x = -Math.PI / 2;
    ballShadow.position.set(ballState.x, 0.02, ballState.z);
    group.add(ballShadow);

    // =====================================================
    // 2. 🛹 3D NEON CAMPUS SKATEBOARD + 👑 GOLDEN CROWN (attached to naiwa.root!)
    // =====================================================
    const boardGroup = new THREE.Group();
    boardGroup.visible = false;
    const deck = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.045, 0.86),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.4 })
    );
    deck.position.y = 0.085;
    deck.castShadow = true;
    boardGroup.add(deck);
    const neonTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.39, 0.022, 0.88),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    neonTrim.position.y = 0.085;
    boardGroup.add(neonTrim);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45, roughness: 0.3 });
    [[-0.16, -0.26], [0.16, -0.26], [-0.16, 0.26], [0.16, 0.26]].forEach(([wx, wz]) => {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.045, 12), wheelMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.05, wz);
      boardGroup.add(w);
    });
    if (naiwa && naiwa.root) naiwa.root.add(boardGroup);

    // Golden Crown unlocked when all 8 Golden Math Pages are found!
    const crownGroup = new THREE.Group();
    crownGroup.visible = false;
    const crownMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.45, metalness: 0.85, roughness: 0.18 });
    const crownBand = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.18, 0.09, 16, 1, true), crownMat);
    crownGroup.add(crownBand);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.14, 6), crownMat);
      spike.position.set(Math.cos(a) * 0.18, 0.10, Math.sin(a) * 0.18);
      crownGroup.add(spike);
    }
    if (naiwa && naiwa.root) naiwa.root.add(crownGroup);

    // =====================================================
    // 3. 🎆 3D CAMPUS FIREWORKS + JETPACK/SKATE PARTICLES
    // =====================================================
    const rockets = [];
    const sparks = [];
    const sparkGeo = new THREE.SphereGeometry(0.075, 6, 6);
    const FW_COLORS = [0xf43f5e, 0xfacc15, 0x38bdf8, 0x34d399, 0xa855f7, 0xfb923c];

    const fwLight = new THREE.PointLight(0xfacc15, 0, 28);
    group.add(fwLight);
    let fwLightIntensity = 0;

    function playFireworkPop(isBurst) {
      const enabled = window.BobbyStorage ? window.BobbyStorage.getSoundEnabled() : true;
      if (!enabled) return;
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        const ac = new AC();
        const dur = isBurst ? 0.45 : 0.22;
        const buf = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
        const d = buf.getChannelData(0);
        for (let i = 0; i < d.length; i++) {
          const env = Math.pow(1 - i / d.length, isBurst ? 1.8 : 0.7);
          d[i] = (Math.random() * 2 - 1) * env * (isBurst ? 0.45 : 0.18);
        }
        const src = ac.createBufferSource();
        src.buffer = buf;
        const f = ac.createBiquadFilter();
        f.type = isBurst ? "lowpass" : "bandpass";
        f.frequency.value = isBurst ? 520 : 1800;
        const g = ac.createGain();
        g.gain.value = isBurst ? 0.55 : 0.22;
        src.connect(f).connect(g).connect(ac.destination);
        src.start();
        setTimeout(() => { try { ac.close(); } catch (_) {} }, 600);
      } catch (_) {}
    }

    function spawnSparks(pos, count, colorHex, speedScale = 5.5, lifeBase = 1.2) {
      for (let i = 0; i < count; i++) {
        const m = new THREE.Mesh(
          sparkGeo,
          new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1.0 })
        );
        m.position.copy(pos);
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        const spd = speedScale * (0.45 + Math.random() * 0.75);
        group.add(m);
        sparks.push({
          mesh: m,
          vx: Math.sin(phi) * Math.cos(theta) * spd,
          vy: Math.cos(phi) * spd + 1.2,
          vz: Math.sin(phi) * Math.sin(theta) * spd,
          life: lifeBase * (0.7 + Math.random() * 0.5),
          maxLife: lifeBase
        });
      }
    }

    function launchFirework(x, z, targetH) {
      const startX = typeof x === "number" ? x : player.x;
      const startZ = typeof z === "number" ? z : player.z;
      const indoors = startX < 5.2 && startZ > -5.3 && startZ < 5.8 && player.y < 4.5;
      const explodeY = typeof targetH === "number" ? targetH : (indoors ? 3.55 : (8.5 + Math.random() * 4.0));
      const colorHex = FW_COLORS[Math.floor(Math.random() * FW_COLORS.length)];
      const rMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.11, 8, 8),
        new THREE.MeshBasicMaterial({ color: colorHex })
      );
      rMesh.position.set(startX, player.y + 1.2, startZ);
      group.add(rMesh);
      rockets.push({ mesh: rMesh, vy: indoors ? 4.8 : 9.8, explodeY, colorHex });
      playFireworkPop(false);
    }

    // =====================================================
    // 4. 📖 8 HIDDEN GOLDEN 《伟伟道来》 PAGES (Campus Exploration Hunt!)
    // =====================================================
    const PAGE_LOCS = [
      { id: 1, x: 1.9,  y: 1.55, z: -3.65, hint: "讲台《伟伟道来》第 1 页：特征值秒杀秘籍！" },
      { id: 2, x: -0.8, y: 1.45, z: 5.15,  hint: "后排储物柜第 2 页：藏在光荣榜下的泰勒展开！" },
      { id: 3, x: 6.2,  y: 1.05, z: 0.8,   hint: "立心楼连廊第 3 页：风吹不走的微积分笔记！" },
      { id: 4, x: 11.4, y: 3.65, z: 0.0,   hint: "麻将亭木顶第 4 页：飞上凉亭才能拿到的期望值真经！" },
      { id: 5, x: 16.2, y: 2.85, z: -1.6,  hint: "凤凰木石碑顶第 5 页：深圳小斯坦福镇校之宝！" },
      { id: 6, x: 16.2, y: 0.95, z: 6.8,   hint: "笔架山河小桥第 6 页：听着流水悟出的级数收敛！" },
      { id: 7, x: 16.2, y: 5.05, z: -12.0, hint: "深中图书馆雨棚第 7 页：学霸飞天专属藏书！" },
      { id: 8, x: 0.0,  y: 7.75, z: 0.3,   hint: "教学楼人字屋顶第 8 页：天上天下，唯我独尊！！" }
    ];

    const pageMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.65,
      metalness: 0.72,
      roughness: 0.22
    });
    const pageRingMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.75, side: THREE.DoubleSide });

    const pages = PAGE_LOCS.map((loc) => {
      const pg = new THREE.Group();
      pg.position.set(loc.x, loc.y, loc.z);
      const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.03), pageMat);
      pg.add(sheet);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.38, 22), pageRingMat);
      pg.add(ring);
      group.add(pg);
      return { loc, group: pg, collected: false };
    });

    let collectedCount = 0;
    let trailTimer = 0;

    function updateCounterUI() {
      const el = document.getElementById("s3d-pages-badge");
      if (el) el.textContent = `📖 彩蛋 ${collectedCount}/${pages.length}`;
    }

    function update(dt) {
      const now = performance.now() * 0.001;

      // 1. Update Skateboard & Crown attachments
      boardGroup.visible = Boolean(player.skating);
      if (boardGroup.visible) {
        boardGroup.position.y = player.y;
      }
      crownGroup.visible = collectedCount >= pages.length;
      if (crownGroup.visible) {
        crownGroup.position.y = player.y + 1.54 * player.scale;
        crownGroup.rotation.y = now * 1.4;
      }

      // Jetpack / Skateboard trail particles
      trailTimer -= dt;
      if ((player.flying || player.skating) && trailTimer <= 0) {
        trailTimer = 0.055;
        const pCol = player.flying ? 0x38bdf8 : 0xfbbf24;
        const m = new THREE.Mesh(
          sparkGeo,
          new THREE.MeshBasicMaterial({ color: pCol, transparent: true, opacity: 0.85 })
        );
        m.scale.setScalar(player.flying ? 1.1 : 0.65);
        m.position.set(
          player.x + (Math.random() - 0.5) * 0.28,
          player.y + (player.flying ? 0.15 : 0.06),
          player.z + (Math.random() - 0.5) * 0.28
        );
        group.add(m);
        sparks.push({
          mesh: m,
          vx: (Math.random() - 0.5) * 0.7,
          vy: player.flying ? -1.8 : 0.45,
          vz: (Math.random() - 0.5) * 0.7,
          life: 0.38,
          maxLife: 0.38
        });
      }

      // 2. Update ⚽ 3D Campus Soccer Ball Physics!
      if (ballState.goalCooldown > 0) ballState.goalCooldown -= dt;
      const bdx = ballState.x - player.x;
      const bdz = ballState.z - player.z;
      const bDist = Math.hypot(bdx, bdz);
      if (bDist < 0.68 && Math.abs(ballState.y - (player.y + 0.3)) < 0.85 && bDist > 0.001) {
        const kickPower = player.skating ? 9.5 : 6.8;
        ballState.vx = (bdx / bDist) * kickPower;
        ballState.vz = (bdz / bDist) * kickPower;
        ballState.vy = 2.8 + Math.random() * 1.6;
        if (window.BobbySound && window.BobbySound.pop) window.BobbySound.pop();
      }
      ballState.vy -= 14.0 * dt;
      ballState.x += ballState.vx * dt;
      ballState.y += ballState.vy * dt;
      ballState.z += ballState.vz * dt;
      if (ballState.y < 0.24) {
        ballState.y = 0.24;
        if (Math.abs(ballState.vy) > 0.8) ballState.vy = -ballState.vy * 0.55;
        else ballState.vy = 0;
        ballState.vx *= Math.pow(0.28, dt);
        ballState.vz *= Math.pow(0.28, dt);
      }
      // Bounce cleanly inside the courtyard & corridor bounds
      if (ballState.x < 6.0) { ballState.x = 6.0; ballState.vx = Math.abs(ballState.vx) * 0.72; }
      if (ballState.x > 22.0) { ballState.x = 22.0; ballState.vx = -Math.abs(ballState.vx) * 0.72; }
      if (ballState.z < -11.8) { ballState.z = -11.8; ballState.vz = Math.abs(ballState.vz) * 0.72; }
      if (ballState.z > 13.8) {
        ballState.z = 13.8;
        ballState.vz = -Math.abs(ballState.vz) * 0.72;
        if (ballState.goalCooldown <= 0 && ballState.x > 13.5 && ballState.x < 19.5) {
          ballState.goalCooldown = 4.0;
          launchFirework(ballState.x, ballState.z - 1.5, 9.0);
          show3DBubble("⚽ GOOOAL！！泥岗食堂门前一记世界波！！全校放烟花庆祝！", 4200);
        }
      }
      ballMesh.position.set(ballState.x, ballState.y, ballState.z);
      ballMesh.rotation.z -= ballState.vx * dt * 2.6;
      ballMesh.rotation.x += ballState.vz * dt * 2.6;
      ballShadow.position.set(ballState.x, 0.025, ballState.z);

      // 3. Update 8 Hidden Golden Pages
      for (const p of pages) {
        if (p.collected) continue;
        p.group.rotation.y = now * 2.2 + p.loc.id;
        p.group.position.y = p.loc.y + Math.sin(now * 3.0 + p.loc.id) * 0.14;
        const d3 = Math.hypot(player.x - p.loc.x, (player.y + 0.7) - p.loc.y, player.z - p.loc.z);
        if (d3 < 1.15) {
          p.collected = true;
          p.group.visible = false;
          collectedCount += 1;
          updateCounterUI();
          spawnSparks(new THREE.Vector3(p.loc.x, p.loc.y, p.loc.z), 20, 0xfacc15, 4.2, 0.9);
          if (window.BobbySound && window.BobbySound.feed) window.BobbySound.feed();
          if (collectedCount >= pages.length) {
            show3DBubble("👑 集齐全部 8 页《伟伟道来》金书页！解锁奶娃黄金皇冠 + 全校盛大烟花秀！", 6000);
            for (let k = 0; k < 5; k++) {
              setTimeout(() => launchFirework(12 + k * 2.2, -2 + (k % 3) * 3.5, 9.5 + (k % 2) * 2.5), k * 360);
            }
          } else {
            show3DBubble(`📖 找到彩蛋 (${collectedCount}/${pages.length})：${p.loc.hint}`, 4200);
          }
        }
      }

      // 4. Update Fireworks Rockets & Sparks
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.mesh.position.y += r.vy * dt;
        if (r.mesh.position.y >= r.explodeY) {
          spawnSparks(r.mesh.position, 36, r.colorHex, 6.2, 1.35);
          fwLight.position.copy(r.mesh.position);
          fwLight.color.setHex(r.colorHex);
          fwLightIntensity = 3.2;
          playFireworkPop(true);
          group.remove(r.mesh);
          rockets.splice(i, 1);
        }
      }
      if (fwLightIntensity > 0) {
        fwLightIntensity = Math.max(0, fwLightIntensity - dt * 4.2);
        fwLight.intensity = fwLightIntensity;
      }

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life -= dt;
        s.vy -= 5.4 * dt;
        s.mesh.position.x += s.vx * dt;
        s.mesh.position.y += s.vy * dt;
        s.mesh.position.z += s.vz * dt;
        s.mesh.material.opacity = Math.max(0, s.life / s.maxLife);
        if (s.life <= 0) {
          group.remove(s.mesh);
          sparks.splice(i, 1);
        }
      }
    }

    return {
      launchFirework,
      getCollectedCount: () => collectedCount,
      getTotalPages: () => pages.length,
      update
    };
  }

  window.Bobby.createSandbox3D = createSandbox3D;
})();
