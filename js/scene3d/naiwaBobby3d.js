(function () {
  window.Bobby = window.Bobby || {};

  function createSmileShirtTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");

    // Navy blue inner T-shirt (matching 奶娃 Bobby reference!)
    ctx.fillStyle = "#1b2845";
    ctx.fillRect(0, 0, 512, 512);

    // Iconic red-white smiling face graphic on front chest (around UV center x=256)
    const cx = 256;
    const cy = 265;
    ctx.fillStyle = "#d92b3a";
    ctx.beginPath();
    ctx.arc(cx, cy, 82, 0, Math.PI * 2);
    ctx.fill();

    // Big bright white open grin
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(cx, cy + 8, 56, 0.12 * Math.PI, 0.88 * Math.PI);
    ctx.closePath();
    ctx.fill();

    // Cute crescent eyes on shirt
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.arc(cx - 28, cy - 22, 13, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 28, cy - 22, 13, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    return new THREE.CanvasTexture(c);
  }

  function createNaiwaBobby3D() {
    const root = new THREE.Group();
    root.name = "NaiwaBobby3D";

    // Materials matching user's 奶娃 Bobby sprite sheet
    const yellowSkinMat = new THREE.MeshStandardMaterial({ color: 0xf4b92c, roughness: 0.52, metalness: 0.02 });
    const yellowBellyMat = new THREE.MeshStandardMaterial({ color: 0xfbe08c, roughness: 0.58 });
    const hoodieBlackMat = new THREE.MeshStandardMaterial({ color: 0x1d2028, roughness: 0.82 });
    const shirtNavyMat = new THREE.MeshStandardMaterial({ map: createSmileShirtTexture(), roughness: 0.78 });
    const hairBlackMat = new THREE.MeshStandardMaterial({ color: 0x17171c, roughness: 0.65 });
    const brownPawMat = new THREE.MeshStandardMaterial({ color: 0x7a4824, roughness: 0.65 });
    const glassesFrameMat = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.3, metalness: 0.65 });
    const lensMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.22,
      roughness: 0.05
    });
    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 });
    const pupilMat = new THREE.MeshStandardMaterial({ color: 0x111116, roughness: 0.15 });
    const cheekMat = new THREE.MeshStandardMaterial({ color: 0xf27d6b, roughness: 0.6, transparent: true, opacity: 0.55 });
    const mouthInnerMat = new THREE.MeshStandardMaterial({ color: 0x8f1d2c, roughness: 0.7 });
    const tongueMat = new THREE.MeshStandardMaterial({ color: 0xf47286, roughness: 0.6 });
    const chalkMat = new THREE.MeshStandardMaterial({ color: 0xfefefe, roughness: 0.9 });

    // Soft ground contact shadow
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.46, 24),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.24, depthWrite: false })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.015;
    root.add(shadowDisc);

    // Rig pivot (moves up/down on jump & squash/stretch)
    const bodyRig = new THREE.Group();
    root.add(bodyRig);

    // =====================================================
    // 1. PLUMP PEAR-SHAPED BODY + NAVY SMILE SHIRT + OPEN BLACK HOODIE
    // =====================================================
    const torsoGroup = new THREE.Group();
    torsoGroup.position.y = 0.66;
    bodyRig.add(torsoGroup);

    // Plump lower belly (yellow Nailong silhouette)
    const lowerBelly = new THREE.Mesh(new THREE.SphereGeometry(0.39, 28, 24), yellowSkinMat);
    lowerBelly.scale.set(1.02, 0.92, 0.96);
    lowerBelly.position.set(0, -0.14, 0.02);
    lowerBelly.castShadow = true;
    torsoGroup.add(lowerBelly);

    // Cream belly patch on front lower tummy
    const bellyPatch = new THREE.Mesh(new THREE.SphereGeometry(0.31, 20, 18), yellowBellyMat);
    bellyPatch.scale.set(0.9, 0.85, 0.55);
    bellyPatch.position.set(0, -0.16, 0.25);
    torsoGroup.add(bellyPatch);

    // Navy inner T-shirt chest cylinder (faces +Z)
    const shirtMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.44, 24), shirtNavyMat);
    shirtMesh.position.set(0, 0.14, 0.01);
    shirtMesh.rotation.y = -Math.PI / 2; // align smile graphic to +Z
    shirtMesh.castShadow = true;
    torsoGroup.add(shirtMesh);

    // Open black zip-up hoodie (wraps back & sides, open at front!)
    const hoodieBack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.31, 0.39, 0.56, 24, 1, false, Math.PI * 0.24, Math.PI * 1.52),
      hoodieBlackMat
    );
    hoodieBack.position.set(0, 0.08, -0.01);
    hoodieBack.rotation.y = Math.PI; // opening faces +Z!
    hoodieBack.castShadow = true;
    torsoGroup.add(hoodieBack);

    // Left & right front hoodie lapels / zip edges
    [-1, 1].forEach((side) => {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.54, 0.12), hoodieBlackMat);
      lapel.position.set(side * 0.24, 0.08, 0.22);
      lapel.rotation.y = side * -0.28;
      lapel.castShadow = true;
      torsoGroup.add(lapel);
    });

    // Hoodie hood resting behind neck
    const hoodBack = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.085, 12, 20, Math.PI * 1.25), hoodieBlackMat);
    hoodBack.position.set(0, 0.35, -0.05);
    hoodBack.rotation.x = Math.PI / 2.2;
    hoodBack.rotation.z = -Math.PI * 0.12;
    torsoGroup.add(hoodBack);

    // Stubby yellow tail with brown tip
    const tailPivot = new THREE.Group();
    tailPivot.position.set(0, -0.22, -0.34);
    torsoGroup.add(tailPivot);

    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 14), yellowSkinMat);
    tailMesh.rotation.x = -Math.PI * 0.62;
    tailMesh.position.set(0, 0.04, -0.14);
    tailMesh.castShadow = true;
    tailPivot.add(tailMesh);

    const tailTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), brownPawMat);
    tailTip.position.set(0, 0.1, -0.28);
    tailPivot.add(tailTip);

    // =====================================================
    // 2. HEAD, SNOUT, EYES, GLASSES, HAIR & HINGED JAW
    // =====================================================
    const headPivot = new THREE.Group();
    headPivot.position.set(0, 0.44, 0.02);
    torsoGroup.add(headPivot);

    // Main yellow rounded head
    const headSphere = new THREE.Mesh(new THREE.SphereGeometry(0.32, 28, 24), yellowSkinMat);
    headSphere.scale.set(1.06, 0.98, 1.02);
    headSphere.position.set(0, 0.24, 0);
    headSphere.castShadow = true;
    headPivot.add(headSphere);

    // Cute rounded snout / upper muzzle
    const snoutUpper = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 16), yellowSkinMat);
    snoutUpper.scale.set(1.22, 0.68, 0.92);
    snoutUpper.position.set(0, 0.16, 0.23);
    headPivot.add(snoutUpper);

    // Hinged lower jaw (opens wide when laughing!)
    const jawPivot = new THREE.Group();
    jawPivot.position.set(0, 0.12, 0.14);
    headPivot.add(jawPivot);

    const lowerJaw = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 14), yellowSkinMat);
    lowerJaw.scale.set(1.15, 0.52, 0.95);
    lowerJaw.position.set(0, -0.04, 0.08);
    jawPivot.add(lowerJaw);

    const mouthCavity = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), mouthInnerMat);
    mouthCavity.scale.set(1.05, 0.45, 0.75);
    mouthCavity.position.set(0, -0.005, 0.1);
    jawPivot.add(mouthCavity);

    const tongue = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 10), tongueMat);
    tongue.scale.set(1.1, 0.35, 0.9);
    tongue.position.set(0, -0.02, 0.13);
    jawPivot.add(tongue);

    // Rosy cheeks
    [-1, 1].forEach((side) => {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), cheekMat);
      cheek.scale.set(1.2, 0.7, 0.5);
      cheek.position.set(side * 0.21, 0.16, 0.24);
      headPivot.add(cheek);
    });

    // Eyes & eyelids
    const eyeGroups = [];
    [-1, 1].forEach((side) => {
      const eg = new THREE.Group();
      eg.position.set(side * 0.115, 0.27, 0.275);
      headPivot.add(eg);

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 14), eyeWhiteMat);
      sclera.scale.set(1, 1.08, 0.65);
      eg.add(sclera);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.036, 14, 12), pupilMat);
      pupil.position.set(0, 0, 0.028);
      eg.add(pupil);

      const sparkle = new THREE.Mesh(new THREE.SphereGeometry(0.013, 8, 8), eyeWhiteMat);
      sparkle.position.set(side * -0.012, 0.015, 0.054);
      eg.add(sparkle);

      eyeGroups.push(eg);
    });

    // Thin round wire-frame glasses (Bobby's signature!)
    const glassesGroup = new THREE.Group();
    glassesGroup.position.set(0, 0.265, 0.315);
    headPivot.add(glassesGroup);

    [-1, 1].forEach((side) => {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.01, 10, 28), glassesFrameMat);
      rim.position.set(side * 0.115, 0, 0);
      glassesGroup.add(rim);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.084, 24), lensMat);
      lens.position.set(side * 0.115, 0, 0);
      glassesGroup.add(lens);

      // Temple arm
      const temple = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.24), glassesFrameMat);
      temple.position.set(side * 0.205, 0.01, -0.11);
      glassesGroup.add(temple);
    });

    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.012, 0.012), glassesFrameMat);
    bridge.position.set(0, 0.015, 0);
    glassesGroup.add(bridge);

    // Sculpted short black hair with bangs (matching Bobby + 奶娃!)
    const hairGroup = new THREE.Group();
    headPivot.add(hairGroup);

    const hairCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.335, 24, 20, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairBlackMat
    );
    hairCap.scale.set(1.08, 0.96, 1.06);
    hairCap.position.set(0, 0.26, -0.015);
    hairCap.castShadow = true;
    hairGroup.add(hairCap);

    // Layered bangs tufts across forehead
    const bangSpecs = [
      [-0.17, 0.44, 0.22, 0.09, 0.25],
      [-0.07, 0.45, 0.26, 0.105, 0.1],
      [0.05, 0.45, 0.26, 0.11, -0.12],
      [0.16, 0.43, 0.22, 0.095, -0.28],
      [-0.24, 0.36, 0.12, 0.08, 0.35],
      [0.24, 0.36, 0.12, 0.08, -0.35]
    ];
    bangSpecs.forEach(([bx, by, bz, br, rotZ]) => {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(br, br * 2.1, 10), hairBlackMat);
      tuft.position.set(bx, by, bz);
      tuft.rotation.x = Math.PI * 0.85;
      tuft.rotation.z = rotZ;
      hairGroup.add(tuft);
    });

    // Cute tiny cowlick on top
    const cowlick = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.14, 8), hairBlackMat);
    cowlick.position.set(0.04, 0.59, 0.02);
    cowlick.rotation.z = -0.35;
    hairGroup.add(cowlick);

    // =====================================================
    // 3. ARMS (Black Hoodie Sleeves + Brown Paws + White Chalk)
    // =====================================================
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.34, 0.24, 0.02);
    torsoGroup.add(leftArmPivot);

    const leftSleeve = new THREE.Mesh(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.095, 0.22, 8, 14) : new THREE.CylinderGeometry(0.09, 0.08, 0.32, 14), hoodieBlackMat);
    leftSleeve.position.set(-0.04, -0.15, 0);
    leftSleeve.rotation.z = 0.25;
    leftSleeve.castShadow = true;
    leftArmPivot.add(leftSleeve);

    const leftPaw = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), brownPawMat);
    leftPaw.position.set(-0.08, -0.32, 0.03);
    leftArmPivot.add(leftPaw);

    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.34, 0.24, 0.02);
    torsoGroup.add(rightArmPivot);

    const rightSleeve = new THREE.Mesh(new THREE.CapsuleGeometry ? new THREE.CapsuleGeometry(0.095, 0.22, 8, 14) : new THREE.CylinderGeometry(0.09, 0.08, 0.32, 14), hoodieBlackMat);
    rightSleeve.position.set(0.04, -0.15, 0);
    rightSleeve.rotation.z = -0.25;
    rightSleeve.castShadow = true;
    rightArmPivot.add(rightSleeve);

    const rightPaw = new THREE.Mesh(new THREE.SphereGeometry(0.082, 14, 12), brownPawMat);
    rightPaw.position.set(0.08, -0.32, 0.03);
    rightArmPivot.add(rightPaw);

    // White chalk held in right paw!
    const chalkStick = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 10), chalkMat);
    chalkStick.position.set(0.11, -0.31, 0.11);
    chalkStick.rotation.x = Math.PI * 0.38;
    rightArmPivot.add(chalkStick);

    // =====================================================
    // 4. LEGS & CUTE BROWN PAW FEET
    // =====================================================
    const leftLegPivot = new THREE.Group();
    leftLegPivot.position.set(-0.17, 0.3, 0);
    bodyRig.add(leftLegPivot);

    const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.24, 14), yellowSkinMat);
    leftLeg.position.y = -0.12;
    leftLeg.castShadow = true;
    leftLegPivot.add(leftLeg);

    const leftFoot = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), brownPawMat);
    leftFoot.scale.set(1.0, 0.62, 1.38);
    leftFoot.position.set(0, -0.24, 0.05);
    leftFoot.castShadow = true;
    leftLegPivot.add(leftFoot);

    const rightLegPivot = new THREE.Group();
    rightLegPivot.position.set(0.17, 0.3, 0);
    bodyRig.add(rightLegPivot);

    const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.24, 14), yellowSkinMat);
    rightLeg.position.y = -0.12;
    rightLeg.castShadow = true;
    rightLegPivot.add(rightLeg);

    const rightFoot = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 12), brownPawMat);
    rightFoot.scale.set(1.0, 0.62, 1.38);
    rightFoot.position.set(0, -0.24, 0.05);
    rightFoot.castShadow = true;
    rightLegPivot.add(rightFoot);

    // =====================================================
    // 5. ANIMATION STATE MACHINE
    // =====================================================
    let time = 0;
    let blinkTimer = 2.6;
    let emote = null; // { type: 'laugh' | 'wave' | 'react', timer: number, duration: number }

    function triggerEmote(type, duration = 2.2) {
      emote = { type, timer: 0, duration };
    }

    function update(dt, { speed = 0, isSprinting = false, jumpY = 0, isAirborne = false } = {}) {
      time += dt;

      // Natural blinking
      blinkTimer -= dt;
      let eyeScaleY = 1;
      if (blinkTimer <= 0) {
        if (blinkTimer > -0.13) {
          eyeScaleY = 0.12;
        } else {
          blinkTimer = 2.2 + Math.random() * 2.8;
        }
      }
      eyeGroups.forEach((eg) => {
        eg.scale.y = eyeScaleY;
      });

      // Default resets
      let jawAngle = 0;
      let headPitch = 0;
      let headYaw = 0;
      let torsoRoll = 0;
      let torsoPitch = 0;
      let bounceY = 0;
      let leftLegRot = 0;
      let rightLegRot = 0;
      let leftArmRotX = 0;
      let rightArmRotX = 0;
      let leftArmRotZ = 0;
      let rightArmRotZ = 0;
      let tailYaw = Math.sin(time * 3.2) * 0.16;

      if (speed > 0.08 && !isAirborne) {
        const freq = isSprinting ? 14 : 9.5;
        const amp = isSprinting ? 0.72 : 0.48;
        const phase = time * freq;
        leftLegRot = Math.sin(phase) * amp;
        rightLegRot = -Math.sin(phase) * amp;
        leftArmRotX = -Math.sin(phase) * amp * 0.85;
        rightArmRotX = Math.sin(phase) * amp * 0.85;
        bounceY = Math.abs(Math.sin(phase)) * (isSprinting ? 0.085 : 0.05);
        torsoRoll = Math.sin(phase) * 0.075; // cute waddle!
        torsoPitch = isSprinting ? 0.12 : 0.05;
        tailYaw = Math.sin(phase * 1.1) * 0.42;
      } else if (isAirborne) {
        leftLegRot = 0.35;
        rightLegRot = -0.25;
        leftArmRotZ = 0.55;
        rightArmRotZ = -0.55;
        torsoPitch = -0.06;
      } else {
        // Gentle idle breathing
        const breathe = Math.sin(time * 2.4);
        bounceY = breathe * 0.015;
        headYaw = Math.sin(time * 0.9) * 0.08;
        rightArmRotX = -0.18 + Math.sin(time * 2.0) * 0.06;
      }

      // Active emote overlay
      if (emote) {
        emote.timer += dt;
        const p = emote.timer / emote.duration;
        if (p >= 1) {
          emote = null;
        } else if (emote.type === "laugh") {
          // Iconic 奶娃拍肚子爆笑!
          const shake = Math.sin(emote.timer * 24);
          headPitch = -0.34 + shake * 0.08;
          jawAngle = 0.58 + Math.abs(shake) * 0.2;
          bounceY += Math.abs(shake) * 0.065;
          torsoPitch = -0.12;
          leftArmRotX = -0.85 + shake * 0.18;
          rightArmRotX = -0.85 - shake * 0.18;
          leftArmRotZ = -0.35;
          rightArmRotZ = 0.35;
          tailYaw = Math.sin(emote.timer * 18) * 0.55;
        } else if (emote.type === "wave") {
          rightArmRotX = -1.65;
          rightArmRotZ = -0.35 + Math.sin(emote.timer * 14) * 0.25;
          headPitch = -0.08;
          jawAngle = 0.16;
        } else if (emote.type === "react") {
          const hop = Math.sin(p * Math.PI * 3);
          bounceY += Math.max(0, hop) * 0.14;
          leftArmRotZ = 0.5;
          rightArmRotZ = -0.5;
          jawAngle = 0.28;
        }
      }

      // Apply transforms
      bodyRig.position.y = jumpY + bounceY;
      torsoGroup.rotation.z = torsoRoll;
      torsoGroup.rotation.x = torsoPitch;
      headPivot.rotation.x = headPitch;
      headPivot.rotation.y = headYaw;
      jawPivot.rotation.x = jawAngle;
      leftLegPivot.rotation.x = leftLegRot;
      rightLegPivot.rotation.x = rightLegRot;
      leftArmPivot.rotation.x = leftArmRotX;
      rightArmPivot.rotation.x = rightArmRotX;
      leftArmPivot.rotation.z = leftArmRotZ;
      rightArmPivot.rotation.z = rightArmRotZ;
      tailPivot.rotation.y = tailYaw;

      // Shrink contact shadow subtly when jumping
      const shadowScale = Math.max(0.55, 1 - jumpY * 0.35);
      shadowDisc.scale.set(shadowScale, shadowScale, 1);
    }

    function getHeadWorldPosition(targetVec) {
      const v = targetVec || new THREE.Vector3();
      v.set(0, 1.56 + bodyRig.position.y, 0);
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
