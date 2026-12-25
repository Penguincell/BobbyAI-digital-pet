(function () {
  window.Bobby = window.Bobby || {};

  function createWeather3D(scene, classroomRef) {
    const group = new THREE.Group();
    group.name = "Weather3DSystem";
    scene.add(group);

    let currentWeather = "sunny"; // sunny | sunset | rain | petals | snow
    let isNight = false;
    let time = 0;
    let lightningTimer = 5.5;
    let lightningFlash = 0;

    // =====================================================
    // 1. VOLUMETRIC WINDOW SUNBEAMS (丁达尔教室阳光束)
    // =====================================================
    const sunbeamGroup = new THREE.Group();
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xfff2cc,
      transparent: true,
      opacity: 0.085,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
    [-3.2, -0.6, 2.0, 4.2].forEach((bz) => {
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.1), beamMat);
      beam.position.set(-2.5, 1.55, bz);
      beam.rotation.y = Math.PI * 0.06;
      beam.rotation.z = -0.46;
      sunbeamGroup.add(beam);
    });
    group.add(sunbeamGroup);

    // =====================================================
    // 2. 3D RAINSTREAK PARTICLE SYSTEM (深圳暴雨)
    // =====================================================
    const RAIN_COUNT = 1100;
    const rainPositions = new Float32Array(RAIN_COUNT * 6);
    const rainSeeds = [];
    for (let i = 0; i < RAIN_COUNT; i++) {
      // Spread across outdoor courtyard (x: 5.5..24, z: -13..15) and outside left windows (x: -18..-5.6)
      const isWest = i < 240;
      const x = isWest ? (-16 + Math.random() * 10.2) : (6.0 + Math.random() * 17.5);
      const y = Math.random() * 16;
      const z = -13 + Math.random() * 28;
      const spd = 16 + Math.random() * 7;
      rainSeeds.push({ x, y, z, spd, isWest });
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xcbe4ff,
      transparent: true,
      opacity: 0.48
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    rainLines.visible = false;
    group.add(rainLines);

    // =====================================================
    // 3. 3D PHOENIX BLOSSOM PETALS & SNOWFLAKES & FIREFLIES
    // =====================================================
    const FLAKE_COUNT = 420;
    const flakePositions = new Float32Array(FLAKE_COUNT * 3);
    const flakeColors = new Float32Array(FLAKE_COUNT * 3);
    const flakeData = [];
    for (let i = 0; i < FLAKE_COUNT; i++) {
      const x = -14 + Math.random() * 38;
      const y = 0.3 + Math.random() * 13;
      const z = -13 + Math.random() * 28;
      flakeData.push({
        x, y, z,
        vy: 0.8 + Math.random() * 1.1,
        swayFreq: 0.8 + Math.random() * 1.4,
        swayAmp: 0.4 + Math.random() * 0.9,
        phase: Math.random() * Math.PI * 2
      });
      flakePositions[i * 3] = x;
      flakePositions[i * 3 + 1] = y;
      flakePositions[i * 3 + 2] = z;
      flakeColors[i * 3] = 1;
      flakeColors[i * 3 + 1] = 1;
      flakeColors[i * 3 + 2] = 1;
    }
    const flakeGeo = new THREE.BufferGeometry();
    flakeGeo.setAttribute("position", new THREE.BufferAttribute(flakePositions, 3));
    flakeGeo.setAttribute("color", new THREE.BufferAttribute(flakeColors, 3));
    const flakeMat = new THREE.PointsMaterial({
      size: 0.16,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false
    });
    const flakePoints = new THREE.Points(flakeGeo, flakeMat);
    flakePoints.visible = false;
    group.add(flakePoints);

    // Ambient rain audio via Web Audio API (gentle patter, zero external file needed)
    let rainAudioCtx = null;
    let rainGainNode = null;

    function syncRainAudio() {
      const soundOn = window.BobbyStorage ? window.BobbyStorage.getSoundEnabled() : true;
      const shouldPlay = currentWeather === "rain" && soundOn;
      if (shouldPlay) {
        try {
          if (!rainAudioCtx) {
            const AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            rainAudioCtx = new AC();
            const bufLen = rainAudioCtx.sampleRate * 2;
            const buf = rainAudioCtx.createBuffer(1, bufLen, rainAudioCtx.sampleRate);
            const ch = buf.getChannelData(0);
            let b0 = 0, b1 = 0, b2 = 0;
            for (let i = 0; i < bufLen; i++) {
              const white = Math.random() * 2 - 1;
              b0 = 0.997 * b0 + white * 0.029;
              b1 = 0.985 * b1 + white * 0.032;
              b2 = 0.950 * b2 + white * 0.048;
              ch[i] = (b0 + b1 + b2 + white * 0.04) * 0.45;
            }
            const src = rainAudioCtx.createBufferSource();
            src.buffer = buf;
            src.loop = true;
            const lp = rainAudioCtx.createBiquadFilter();
            lp.type = "lowpass";
            lp.frequency.value = 1350;
            rainGainNode = rainAudioCtx.createGain();
            rainGainNode.gain.value = 0.14;
            src.connect(lp).connect(rainGainNode).connect(rainAudioCtx.destination);
            src.start();
          } else if (rainAudioCtx.state === "suspended") {
            rainAudioCtx.resume().catch(() => {});
          }
          if (rainGainNode) rainGainNode.gain.setTargetAtTime(0.14, rainAudioCtx.currentTime, 0.2);
        } catch (_) {}
      } else if (rainGainNode && rainAudioCtx) {
        try {
          rainGainNode.gain.setTargetAtTime(0.0, rainAudioCtx.currentTime, 0.25);
        } catch (_) {}
      }
    }

    function applyFlakePalette(mode) {
      const cAttr = flakeGeo.attributes.color;
      for (let i = 0; i < FLAKE_COUNT; i++) {
        if (mode === "petals") {
          // Shenzhen Phoenix Blossom crimson-orange & soft coral petals!
          const warm = i % 3;
          if (warm === 0) cAttr.setXYZ(i, 0.95, 0.24, 0.14);
          else if (warm === 1) cAttr.setXYZ(i, 0.98, 0.42, 0.18);
          else cAttr.setXYZ(i, 1.0, 0.62, 0.56);
        } else if (mode === "snow") {
          cAttr.setXYZ(i, 0.96, 0.98, 1.0);
        } else if (mode === "fireflies") {
          cAttr.setXYZ(i, 1.0, 0.92, 0.48);
        } else {
          cAttr.setXYZ(i, 1.0, 0.96, 0.84);
        }
      }
      cAttr.needsUpdate = true;
    }

    function setWeather(mode, nightFlag) {
      if (typeof mode === "string") currentWeather = mode;
      if (typeof nightFlag === "boolean") isNight = nightFlag;

      rainLines.visible = currentWeather === "rain";
      const showSunbeams = !isNight && (currentWeather === "sunny" || currentWeather === "sunset");
      sunbeamGroup.visible = showSunbeams;
      beamMat.color.setHex(currentWeather === "sunset" ? 0xffb36b : 0xfff3cc);
      beamMat.opacity = currentWeather === "sunset" ? 0.12 : 0.08;

      if (currentWeather === "petals") {
        flakePoints.visible = true;
        flakeMat.size = 0.22;
        flakeMat.opacity = 0.95;
        applyFlakePalette("petals");
      } else if (currentWeather === "snow") {
        flakePoints.visible = true;
        flakeMat.size = 0.17;
        flakeMat.opacity = 0.92;
        applyFlakePalette("snow");
      } else if (isNight) {
        flakePoints.visible = true;
        flakeMat.size = 0.14;
        flakeMat.opacity = 0.82;
        applyFlakePalette("fireflies");
      } else {
        flakePoints.visible = true;
        flakeMat.size = 0.08;
        flakeMat.opacity = 0.42;
        applyFlakePalette("dust");
      }

      if (classroomRef && typeof classroomRef.applyWeatherLighting === "function") {
        classroomRef.applyWeatherLighting(currentWeather, isNight);
      }
      syncRainAudio();
    }

    function update(dt) {
      time += dt;

      // 1. Update Rain Streaks + Occasional Lightning
      if (rainLines.visible) {
        const pos = rainGeo.attributes.position.array;
        for (let i = 0; i < RAIN_COUNT; i++) {
          const s = rainSeeds[i];
          s.y -= s.spd * dt;
          s.x += 1.8 * dt;
          if (s.y < 0.0) {
            s.y = 14 + Math.random() * 4;
            s.x = s.isWest ? (-16 + Math.random() * 10.2) : (6.0 + Math.random() * 17.5);
          }
          const idx = i * 6;
          pos[idx] = s.x;
          pos[idx + 1] = s.y;
          pos[idx + 2] = s.z;
          pos[idx + 3] = s.x - 0.11;
          pos[idx + 4] = s.y + 0.62;
          pos[idx + 5] = s.z;
        }
        rainGeo.attributes.position.needsUpdate = true;

        lightningTimer -= dt;
        if (lightningTimer <= 0) {
          lightningTimer = 7 + Math.random() * 10;
          lightningFlash = 1.0;
        }
        if (lightningFlash > 0) {
          lightningFlash = Math.max(0, lightningFlash - dt * 4.5);
          if (classroomRef && classroomRef.setLightningBoost) {
            classroomRef.setLightningBoost(lightningFlash);
          }
        }
      }

      // 2. Update Petals / Snow / Fireflies / Sunlit Dust
      if (flakePoints.visible) {
        const pos = flakeGeo.attributes.position.array;
        const isFirefly = isNight && currentWeather !== "petals" && currentWeather !== "snow";
        const isDust = !isNight && currentWeather !== "petals" && currentWeather !== "snow";
        const speedMult = currentWeather === "petals" ? 1.05 : (currentWeather === "snow" ? 0.72 : 0.18);

        for (let i = 0; i < FLAKE_COUNT; i++) {
          const d = flakeData[i];
          if (isFirefly || isDust) {
            d.y += Math.sin(time * d.swayFreq + d.phase) * 0.25 * dt;
            if (d.y < 0.4) d.y = 0.4;
            if (d.y > 5.5) d.y = 5.5;
          } else {
            d.y -= d.vy * speedMult * dt;
            d.x += Math.sin(time * d.swayFreq + d.phase) * d.swayAmp * dt;
            d.z += Math.cos(time * d.swayFreq * 0.8 + d.phase) * d.swayAmp * 0.6 * dt;
            if (d.y < 0.05) {
              d.y = 11 + Math.random() * 3;
              d.x = -12 + Math.random() * 36;
              d.z = -12 + Math.random() * 26;
            }
          }
          pos[i * 3] = d.x;
          pos[i * 3 + 1] = d.y;
          pos[i * 3 + 2] = d.z;
        }
        flakeGeo.attributes.position.needsUpdate = true;
      }
    }

    setWeather("sunny", false);

    return {
      setWeather,
      getWeather: () => currentWeather,
      syncRainAudio,
      update
    };
  }

  window.Bobby.createWeather3D = createWeather3D;
})();
