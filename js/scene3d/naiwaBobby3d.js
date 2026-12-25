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

    // Wrapper that receives jump & bounce offsets
    const modelWrap = new THREE.Group();
    root.add(modelWrap);

    // References to Blender 5.3.0 exported rig pivots
    const rig = {
      loaded: false,
      bodyRig: null,
      torso: null,
      head: null,
      jaw: null,
      armL: null,
      armR: null,
      legL: null,
      legR: null,
      eyes: []
    };

    if (THREE.GLTFLoader) {
      const loader = new THREE.GLTFLoader();
      loader.load(
        "assets/models/naiwa_bobby.glb",
        (gltf) => {
          const model = gltf.scene;
          // Scale nicely to classroom proportion (~1.42m tall adorable 奶娃!)
          model.scale.setScalar(0.88);
          model.traverse((obj) => {
            if (obj.isMesh) {
              obj.castShadow = true;
              obj.receiveShadow = true;
              if (obj.material && obj.material.map) {
                obj.material.map.encoding = THREE.sRGBEncoding;
              }
            }
            const n = obj.name || "";
            if (n === "BodyRig") rig.bodyRig = obj;
            else if (n === "TorsoPivot") rig.torso = obj;
            else if (n === "HeadPivot") rig.head = obj;
            else if (n === "JawPivot") rig.jaw = obj;
            else if (n === "ArmLPivot") rig.armL = obj;
            else if (n === "ArmRPivot") rig.armR = obj;
            else if (n === "LegLPivot") rig.legL = obj;
            else if (n === "LegRPivot") rig.legR = obj;
            else if (n.startsWith("EyeWhite") || n.startsWith("EyeIris") || n.startsWith("EyePupil") || n.startsWith("EyeSpec")) {
              rig.eyes.push(obj);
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
    let blinkTimer = 2.6;
    let emote = null;

    function triggerEmote(type, duration = 2.2) {
      emote = { type, timer: 0, duration };
    }

    function update(dt, { speed = 0, isSprinting = false, jumpY = 0, isAirborne = false } = {}) {
      time += dt;

      // Natural blinking on Blender eyes
      blinkTimer -= dt;
      let eyeScaleY = 1;
      if (blinkTimer <= 0) {
        if (blinkTimer > -0.12) eyeScaleY = 0.12;
        else blinkTimer = 2.3 + Math.random() * 2.8;
      }

      let bounceY = 0;
      let torsoRoll = 0;
      let torsoPitch = 0;
      let headPitch = 0;
      let headYaw = 0;
      let jawPitch = 0;
      let leftLegRot = 0;
      let rightLegRot = 0;
      let leftArmRotX = 0;
      let rightArmRotX = 0;
      let leftArmRotZ = 0;
      let rightArmRotZ = 0;
      let squashY = 1;

      if (speed > 0.08 && !isAirborne) {
        const freq = isSprinting ? 14 : 9.5;
        const amp = isSprinting ? 0.58 : 0.38;
        const phase = time * freq;
        leftLegRot = Math.sin(phase) * amp;
        rightLegRot = -Math.sin(phase) * amp;
        leftArmRotX = -Math.sin(phase) * amp * 0.5;
        rightArmRotX = Math.sin(phase) * amp * 0.5;
        bounceY = Math.abs(Math.sin(phase)) * (isSprinting ? 0.08 : 0.048);
        torsoRoll = Math.sin(phase) * 0.075;
        torsoPitch = isSprinting ? 0.10 : 0.045;
      } else if (isAirborne) {
        leftLegRot = 0.32;
        rightLegRot = -0.22;
        leftArmRotZ = 0.35;
        rightArmRotZ = -0.35;
        torsoPitch = -0.05;
      } else {
        const breathe = Math.sin(time * 2.4);
        bounceY = breathe * 0.012;
        squashY = 1 + breathe * 0.014;
        headYaw = Math.sin(time * 0.85) * 0.06;
      }

      if (emote) {
        emote.timer += dt;
        const p = emote.timer / emote.duration;
        if (p >= 1) {
          emote = null;
        } else if (emote.type === "laugh") {
          const shake = Math.sin(emote.timer * 24);
          headPitch = -0.24 + shake * 0.07;
          jawPitch = 0.35 + Math.abs(shake) * 0.22;
          bounceY += Math.abs(shake) * 0.055;
          torsoPitch = -0.10 + shake * 0.04;
          leftArmRotX = -0.25 + shake * 0.16;
          rightArmRotX = -0.25 - shake * 0.16;
          eyeScaleY = 0.22; // happy laughing squint!
        } else if (emote.type === "wave") {
          leftArmRotX = -0.85;
          leftArmRotZ = 0.28 + Math.sin(emote.timer * 14) * 0.22;
          headPitch = -0.06;
        } else if (emote.type === "react") {
          const hop = Math.sin(p * Math.PI * 3);
          bounceY += Math.max(0, hop) * 0.12;
          leftArmRotZ = 0.28;
          rightArmRotZ = -0.28;
          jawPitch = 0.20;
        }
      }

      modelWrap.position.y = jumpY + bounceY;
      modelWrap.scale.set(1 / Math.sqrt(squashY), squashY, 1 / Math.sqrt(squashY));

      if (rig.loaded) {
        if (rig.torso) {
          rig.torso.rotation.z = torsoRoll;
          rig.torso.rotation.x = torsoPitch;
        }
        if (rig.head) {
          rig.head.rotation.x = headPitch;
          rig.head.rotation.y = headYaw;
        }
        if (rig.jaw) {
          rig.jaw.rotation.x = jawPitch;
        }
        if (rig.legL) rig.legL.rotation.x = leftLegRot;
        if (rig.legR) rig.legR.rotation.x = rightLegRot;
        if (rig.armL) {
          rig.armL.rotation.x = leftArmRotX;
          rig.armL.rotation.z = leftArmRotZ;
        }
        if (rig.armR) {
          rig.armR.rotation.x = rightArmRotX;
          rig.armR.rotation.z = rightArmRotZ;
        }
        rig.eyes.forEach((e) => {
          e.scale.y = eyeScaleY;
        });
      }

      const shadowScale = Math.max(0.55, 1 - jumpY * 0.35);
      shadowDisc.scale.set(shadowScale, shadowScale, 1);
    }

    function getHeadWorldPosition(targetVec) {
      const v = targetVec || new THREE.Vector3();
      v.set(0, 1.54 + modelWrap.position.y, 0);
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
