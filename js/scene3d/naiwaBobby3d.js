(function () {
  window.Bobby = window.Bobby || {};

  function createNaiwaBobby3D() {
    const root = new THREE.Group();
    root.name = "NaiwaBobby3D";

    // Soft radial-gradient grounded contact shadow (realistic AO under feet!)
    const shCanvas = document.createElement("canvas");
    shCanvas.width = 128;
    shCanvas.height = 128;
    const shCtx = shCanvas.getContext("2d");
    const shGrad = shCtx.createRadialGradient(64, 64, 10, 64, 64, 60);
    shGrad.addColorStop(0, "rgba(15, 23, 42, 0.42)");
    shGrad.addColorStop(0.55, "rgba(15, 23, 42, 0.18)");
    shGrad.addColorStop(1, "rgba(15, 23, 42, 0)");
    shCtx.fillStyle = shGrad;
    shCtx.fillRect(0, 0, 128, 128);
    const shTex = new THREE.CanvasTexture(shCanvas);
    const shadowDisc = new THREE.Mesh(
      new THREE.PlaneGeometry(1.12, 1.12),
      new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.014;
    root.add(shadowDisc);

    // Wrapper that receives jump, bounce, squash-stretch, inflation scale, and waddle roll
    const modelWrap = new THREE.Group();
    root.add(modelWrap);

    // 3D Balloon-Deflation Steam/Fizz Puff Particles
    const puffGroup = new THREE.Group();
    root.add(puffGroup);
    const puffs = [];
    const puffGeo = new THREE.SphereGeometry(0.11, 10, 8);
    for (let i = 0; i < 16; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0 });
      const m = new THREE.Mesh(puffGeo, mat);
      m.visible = false;
      puffGroup.add(m);
      puffs.push({ mesh: m, mat, angle: (i / 16) * Math.PI * 2, phase: (i % 4) * 0.25 });
    }

    // References to skinned bones (from Blender auto-rig) if present
    const rig = {
      loaded: false,
      spine: null,
      head: null,
      legL: null,
      legR: null,
      baseRot: {}
    };

    if (THREE.GLTFLoader) {
      const loader = new THREE.GLTFLoader();
      loader.load(
        "assets/models/naiwa_bobby.glb",
        (gltf) => {
          const model = gltf.scene;
          model.scale.setScalar(1.0);
          model.traverse((obj) => {
            if (obj.isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
              obj.frustumCulled = false;
              if (obj.material) {
                if (obj.material.map) obj.material.map.encoding = THREE.sRGBEncoding;
                obj.material.envMapIntensity = 0.22;
                obj.material.roughness = Math.max(obj.material.roughness || 0.75, 0.78);
                obj.material.metalness = Math.min(obj.material.metalness || 0, 0.05);
              }
            }
            if (obj.isBone) {
              if (obj.name === "Spine") { rig.spine = obj; rig.baseRot.spine = obj.rotation.clone(); }
              else if (obj.name === "Head") { rig.head = obj; rig.baseRot.head = obj.rotation.clone(); }
              else if (obj.name === "LegL") { rig.legL = obj; rig.baseRot.legL = obj.rotation.clone(); }
              else if (obj.name === "LegR") { rig.legR = obj; rig.baseRot.legR = obj.rotation.clone(); }
            }
          });
          modelWrap.add(model);
          rig.loaded = true;
        },
        undefined,
        (err) => {
          console.error("Failed to load naiwa_bobby.glb:", err);
        }
      );
    }

    let time = 0;
    let emote = null;
    let lastScaleFactor = 1.0;

    function triggerEmote(type, duration = 2.2) {
      emote = { type, timer: 0, duration };
    }

    function update(dt, { speed = 0, isSprinting = false, jumpY = 0, groundY = 0, isAirborne = false, scaleFactor = 1.0, isDeflating = false } = {}) {
      time += dt;
      lastScaleFactor = scaleFactor;

      let bounceY = 0;
      let rollZ = 0;
      let pitchX = 0;
      let spinY = 0;
      let spinePitch = 0;
      let headPitch = 0;
      let headYaw = 0;
      let legLRot = 0;
      let legRRot = 0;
      let squashY = 1;

      if (speed > 0.08 && !isAirborne) {
        const freq = isSprinting ? 14 : 9.5;
        const amp = isSprinting ? 0.56 : 0.38;
        const phase = time * freq;
        legLRot = Math.sin(phase) * amp;
        legRRot = -Math.sin(phase) * amp;
        bounceY = Math.abs(Math.sin(phase)) * (isSprinting ? 0.085 : 0.05);
        rollZ = Math.sin(phase) * (isSprinting ? 0.085 : 0.06);
        pitchX = isSprinting ? 0.10 : 0.045;
        squashY = 1 + Math.sin(phase * 2) * 0.028;
      } else if (isAirborne) {
        legLRot = 0.34;
        legRRot = -0.26;
        pitchX = -0.06;
        squashY = 1.07;
      } else {
        const breathe = Math.sin(time * 2.4);
        bounceY = breathe * 0.01;
        squashY = 1 + breathe * 0.015;
        headYaw = Math.sin(time * 0.85) * 0.06;
      }

      if (emote) {
        emote.timer += dt;
        const p = emote.timer / emote.duration;
        if (p >= 1) {
          emote = null;
        } else if (emote.type === "laugh") {
          // 16-Frame Authentic 奶娃大笑 Choreography:
          // 0.00-0.14: anticipation squat giggle
          // 0.14-0.44: head & spine thrown WAY back laughing + belly jiggle
          // 0.44-0.64: doubled over forward clutching belly shaking
          // 0.64-0.76: second huge throw-back laugh + joyful hop
          // 0.76-0.92: ROFL flat on back kicking both legs in the air!
          // 0.92-1.00: spring cheerfully back upright!
          const shake = Math.sin(emote.timer * 28);
          if (p < 0.14) {
            const k = p / 0.14;
            squashY = 1 - 0.12 * Math.sin(k * Math.PI);
            spinePitch = 0.18 * k;
            headPitch = -0.10 * k;
          } else if (p < 0.44) {
            spinePitch = -0.32 + shake * 0.07;
            headPitch = -0.34 + shake * 0.08;
            rollZ = Math.sin(emote.timer * 8) * 0.10;
            bounceY += Math.abs(shake) * 0.055;
            squashY = 1 + shake * 0.045;
            legLRot = 0.14;
            legRRot = -0.14;
          } else if (p < 0.64) {
            spinePitch = 0.42 + shake * 0.09;
            headPitch = 0.24 + shake * 0.06;
            rollZ = Math.sin(emote.timer * 12) * 0.08;
            bounceY += Math.abs(shake) * 0.04;
            squashY = 0.92 + shake * 0.04;
          } else if (p < 0.76) {
            const hk = (p - 0.64) / 0.12;
            spinePitch = -0.36;
            headPitch = -0.36;
            bounceY += Math.sin(hk * Math.PI) * 0.22;
            legLRot = 0.35;
            legRRot = -0.35;
          } else if (p < 0.92) {
            // Iconic frames 15-16: flat on back kicking legs in the air!
            const rk = Math.min(1, (p - 0.76) / 0.05);
            pitchX = -1.46 * rk;
            bounceY += 0.38 * rk + Math.abs(shake) * 0.035;
            rollZ = Math.sin(emote.timer * 14) * 0.16;
            const kick = Math.sin(emote.timer * 24);
            legLRot = 0.45 + kick * 0.42;
            legRRot = 0.45 - kick * 0.42;
            headPitch = 0.22;
          } else {
            const up = (p - 0.92) / 0.08;
            pitchX = -1.46 * (1 - up);
            bounceY += 0.38 * (1 - up) + Math.sin(up * Math.PI) * 0.12;
          }
        } else if (emote.type === "doublejump") {
          // Cute 360-degree mid-air spin flip!
          pitchX = p * Math.PI * 2;
          squashY = 1 + Math.sin(p * Math.PI) * 0.14;
          legLRot = 0.45;
          legRRot = -0.35;
        } else if (emote.type === "wave") {
          rollZ = Math.sin(emote.timer * 10) * 0.09;
          headPitch = -0.06;
          bounceY += Math.abs(Math.sin(emote.timer * 6)) * 0.035;
        } else if (emote.type === "react") {
          const hop = Math.sin(p * Math.PI * 3);
          bounceY += Math.max(0, hop) * 0.14;
          squashY = 1 + Math.sin(p * Math.PI * 6) * 0.06;
        } else if (emote.type === "lecture") {
          // 🎤 讲课挥麦：激情点题、左右扫视全班、打拍子讲《伟伟道来》
          const beat = Math.sin(emote.timer * 7.5);
          spinePitch = 0.12 + beat * 0.11;
          headPitch = -0.06 + Math.sin(emote.timer * 15) * 0.09;
          headYaw = Math.sin(emote.timer * 2.4) * 0.36;
          rollZ = Math.sin(emote.timer * 3.8) * 0.075;
          bounceY += Math.abs(beat) * 0.045;
          squashY = 1 + beat * 0.03;
        } else if (emote.type === "dance") {
          // 💃 开心摇摆舞：节奏摇摆、交替踢腿、收尾转圈蹦跳
          const beat = emote.timer * 9.0;
          rollZ = Math.sin(beat) * 0.19;
          spinePitch = Math.sin(beat * 2) * 0.10;
          headYaw = Math.cos(beat) * 0.24;
          legLRot = Math.sin(beat) * 0.52;
          legRRot = -Math.sin(beat) * 0.52;
          bounceY += Math.abs(Math.sin(beat)) * 0.11;
          squashY = 1 + Math.sin(beat * 2) * 0.055;
          if (p > 0.72) {
            const sp = (p - 0.72) / 0.28;
            spinY = sp * Math.PI * 2;
            bounceY += Math.sin(sp * Math.PI) * 0.18;
          }
        } else if (emote.type === "backflip") {
          // 🤸 原地后空翻：蓄力下蹲 -> 腾空 360° 后空翻 -> 帅气落地缓冲
          if (p < 0.18) {
            const k = p / 0.18;
            squashY = 1 - 0.18 * Math.sin(k * Math.PI * 0.5);
            spinePitch = 0.28 * k;
          } else if (p < 0.84) {
            const fp = (p - 0.18) / 0.66;
            pitchX = -fp * Math.PI * 2;
            bounceY += Math.sin(fp * Math.PI) * 1.15;
            legLRot = 0.55;
            legRRot = 0.45;
            squashY = 1.06;
          } else {
            const lp = (p - 0.84) / 0.16;
            squashY = 1 - 0.15 * Math.sin(lp * Math.PI);
            spinePitch = 0.16 * (1 - lp);
          }
        } else if (emote.type === "bow") {
          // 🙇 鞠躬致谢：恭敬深鞠躬后弹跳起身
          let bend = 0;
          if (p < 0.30) bend = p / 0.30;
          else if (p < 0.70) bend = 1;
          else bend = (1 - p) / 0.30;
          const ease = bend * bend * (3 - 2 * bend);
          spinePitch = 0.62 * ease;
          headPitch = 0.26 * ease;
          pitchX = 0.22 * ease;
          squashY = 1 - 0.05 * ease;
        } else if (emote.type === "nap") {
          // 😴 课间打盹：慢慢垂头晃脑，最后猛然惊醒小跳一下
          if (p < 0.82) {
            const droop = Math.min(1, p / 0.45);
            spinePitch = 0.22 * droop + Math.sin(emote.timer * 2.2) * 0.04;
            headPitch = 0.38 * droop + Math.sin(emote.timer * 2.2) * 0.06;
            rollZ = Math.sin(emote.timer * 1.5) * 0.08 * droop;
            squashY = 0.96 + Math.sin(emote.timer * 2.2) * 0.025;
          } else {
            const wake = (p - 0.82) / 0.18;
            bounceY += Math.sin(wake * Math.PI) * 0.20;
            headPitch = -0.18 * Math.sin(wake * Math.PI);
            squashY = 1 + Math.sin(wake * Math.PI) * 0.09;
          }
        }
      }

      if (isDeflating) {
        // Hilarious balloon-deflation wobble, spin, and fizzing steam puffs!
        const w = Math.sin(time * 32);
        rollZ = w * 0.24;
        pitchX = Math.cos(time * 26) * 0.18;
        spinY = (time * 11) % (Math.PI * 2);
        squashY = 1 + Math.sin(time * 38) * 0.12;
        bounceY += Math.abs(w) * 0.06;
        puffs.forEach((pf) => {
          const t = (time * 2.4 + pf.phase) % 1;
          pf.mesh.visible = true;
          const rad = (0.35 + t * 0.95) * scaleFactor;
          pf.mesh.position.set(
            Math.cos(pf.angle + time * 3) * rad,
            jumpY + (0.45 + t * 0.85) * scaleFactor,
            Math.sin(pf.angle + time * 3) * rad
          );
          const s = (0.6 + t * 1.4) * Math.min(1.6, scaleFactor);
          pf.mesh.scale.setScalar(s);
          pf.mat.opacity = (1 - t) * 0.65;
        });
      } else {
        puffs.forEach((pf) => {
          if (pf.mesh.visible) pf.mesh.visible = false;
        });
      }

      modelWrap.position.y = jumpY + bounceY;
      modelWrap.rotation.z = rollZ;
      modelWrap.rotation.x = pitchX;
      modelWrap.rotation.y = spinY;
      const sxz = (1 / Math.sqrt(squashY)) * scaleFactor;
      const sy = squashY * scaleFactor;
      modelWrap.scale.set(sxz, sy, sxz);

      // Drive real Blender SkinnedMesh bones!
      if (rig.loaded) {
        if (rig.spine && rig.baseRot.spine) {
          rig.spine.rotation.x = rig.baseRot.spine.x + spinePitch;
          rig.spine.rotation.z = rig.baseRot.spine.z + rollZ * 0.45;
        }
        if (rig.head && rig.baseRot.head) {
          rig.head.rotation.x = rig.baseRot.head.x + headPitch;
          rig.head.rotation.y = rig.baseRot.head.y + headYaw;
        }
        if (rig.legL && rig.baseRot.legL) {
          rig.legL.rotation.x = rig.baseRot.legL.x + legLRot;
        }
        if (rig.legR && rig.baseRot.legR) {
          rig.legR.rotation.x = rig.baseRot.legR.x + legRRot;
        }
      }

      // Shadow sits directly on the surface beneath Bobby (floor, desk, or podium!)
      shadowDisc.position.y = groundY + 0.015;
      const heightAboveGround = Math.max(0, jumpY - groundY);
      const shadowScale = Math.max(0.48, 1 - heightAboveGround * 0.35) * scaleFactor;
      shadowDisc.scale.set(shadowScale, shadowScale, 1);
    }

    function getHeadWorldPosition(targetVec) {
      const v = targetVec || new THREE.Vector3();
      v.set(0, 1.56 * lastScaleFactor + modelWrap.position.y, 0);
      return root.localToWorld(v);
    }

    return {
      root,
      update,
      triggerEmote,
      getHeadWorldPosition
    };
  }

  window.Bobby.createNaiwaBobby3D = createNaiwaBobby3D;
})();
