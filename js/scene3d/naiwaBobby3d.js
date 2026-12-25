(function () {
  window.Bobby = window.Bobby || {};

  function createNaiwaBobby3D() {
    const root = new THREE.Group();
    root.name = "NaiwaBobby3D";

    // Soft grounded contact shadow
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.46, 28),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.24, depthWrite: false })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.015;
    root.add(shadowDisc);

    // Wrapper that receives jump, bounce, squash-stretch, and waddle roll
    const modelWrap = new THREE.Group();
    root.add(modelWrap);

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

    function triggerEmote(type, duration = 2.2) {
      emote = { type, timer: 0, duration };
    }

    function update(dt, { speed = 0, isSprinting = false, jumpY = 0, isAirborne = false } = {}) {
      time += dt;

      let bounceY = 0;
      let rollZ = 0;
      let pitchX = 0;
      let headPitch = 0;
      let headYaw = 0;
      let legLRot = 0;
      let legRRot = 0;
      let squashY = 1;

      if (speed > 0.08 && !isAirborne) {
        const freq = isSprinting ? 14 : 9.5;
        const amp = isSprinting ? 0.52 : 0.34;
        const phase = time * freq;
        legLRot = Math.sin(phase) * amp;
        legRRot = -Math.sin(phase) * amp;
        bounceY = Math.abs(Math.sin(phase)) * (isSprinting ? 0.085 : 0.05);
        rollZ = Math.sin(phase) * (isSprinting ? 0.09 : 0.065);
        pitchX = isSprinting ? 0.11 : 0.05;
        squashY = 1 + Math.sin(phase * 2) * 0.03;
      } else if (isAirborne) {
        legLRot = 0.28;
        legRRot = -0.22;
        pitchX = -0.06;
        squashY = 1.07;
      } else {
        const breathe = Math.sin(time * 2.4);
        bounceY = breathe * 0.01;
        squashY = 1 + breathe * 0.016;
        headYaw = Math.sin(time * 0.85) * 0.06;
      }

      if (emote) {
        emote.timer += dt;
        const p = emote.timer / emote.duration;
        if (p >= 1) {
          emote = null;
        } else if (emote.type === "laugh") {
          const shake = Math.sin(emote.timer * 24);
          pitchX = -0.14 + shake * 0.06;
          headPitch = -0.18 + shake * 0.07;
          bounceY += Math.abs(shake) * 0.06;
          squashY = 1 + shake * 0.055;
        } else if (emote.type === "wave") {
          rollZ = Math.sin(emote.timer * 10) * 0.09;
          headPitch = -0.06;
          bounceY += Math.abs(Math.sin(emote.timer * 6)) * 0.035;
        } else if (emote.type === "react") {
          const hop = Math.sin(p * Math.PI * 3);
          bounceY += Math.max(0, hop) * 0.14;
          squashY = 1 + Math.sin(p * Math.PI * 6) * 0.06;
        }
      }

      modelWrap.position.y = jumpY + bounceY;
      modelWrap.rotation.z = rollZ;
      modelWrap.rotation.x = pitchX;
      modelWrap.scale.set(1 / Math.sqrt(squashY), squashY, 1 / Math.sqrt(squashY));

      // Drive real Blender SkinnedMesh bones if auto-rigged!
      if (rig.loaded) {
        if (rig.spine && rig.baseRot.spine) {
          rig.spine.rotation.x = rig.baseRot.spine.x + pitchX * 0.6;
          rig.spine.rotation.z = rig.baseRot.spine.z + rollZ * 0.5;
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

      const shadowScale = Math.max(0.55, 1 - jumpY * 0.35);
      shadowDisc.scale.set(shadowScale, shadowScale, 1);
    }

    function getHeadWorldPosition(targetVec) {
      const v = targetVec || new THREE.Vector3();
      v.set(0, 1.56 + modelWrap.position.y, 0);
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
