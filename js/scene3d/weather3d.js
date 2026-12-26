(function () {
  window.Bobby = window.Bobby || {};

  function createSoftDiscTexture() {
    const c = document.createElement("canvas");
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.55, "rgba(255,255,255,0.85)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  // Strictly keep outdoor precipitation out of the indoor classroom & covered corridor!
  function spawnOutdoorCoord() {
    // 78% in the grand east courtyard (x: 9.2..24.5), 22% outside west classroom windows (x: -16.5..-6.2)
    if (Math.random() < 0.22) {
      return {
        isWest: true,
        x: -16.5 + Math.random() * 9.8,
        z: -12 + Math.random() * 26
      };
    }
    return {
      isWest: false,
      x: 9.4 + Math.random() * 15.2,
      z: -13 + Math.random() * 27
    };
  }

  function isInsideBuilding(x, y, z) {
    return x > -5.7 && x < 8.8 && z > -5.6 && z < 5.8 && y < 5.2;
  }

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
      opacity: 0.08,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
    [-3.2, -0.6, 2.0, 4.2].forEach((bz) => {
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 2.0), beamMat);
      beam.position.set(-2.5, 1.55, bz);
      beam.rotation.y = Math.PI * 0.06;
      beam.rotation.z = -0.46;
      sunbeamGroup.add(beam);
    });
    group.add(sunbeamGroup);

    // =====================================================
    // 2. 3D RAINSTREAK PARTICLE SYSTEM (室外深圳暴雨，绝不穿教室顶棚)
    // =====================================================
    const RAIN_COUNT = 1800;
    const rainPositions = new Float32Array(RAIN_COUNT * 6);
    const rainSeeds = [];
    for (let i = 0; i < RAIN_COUNT; i++) {
      const pt = spawnOutdoorCoord();
      const y = Math.random() * 16;
      const spd = 17 + Math.random() * 7;
      rainSeeds.push({ x: pt.x, y, z: pt.z, spd, isWest: pt.isWest });
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute("position", new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0xdbeafe,
      transparent: true,
      opacity: 0.62
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    rainLines.visible = false;
    group.add(rainLines);

    // =====================================================
    // 3. SOFT-DISC 3D PETALS / SNOWFLAKES / NIGHT FIREFLIES (室外专属，无方块伪影)
    // =====================================================
    const FLAKE_COUNT = 480;
    const flakePositions = new Float32Array(FLAKE_COUNT * 3);
    const flakeColors = new Float32Array(FLAKE_COUNT * 3);
    const flakeData = [];
    for (let i = 0; i < FLAKE_COUNT; i++) {
      const pt = spawnOutdoorCoord();
      const y = 0.4 + Math.random() * 13;
      flakeData.push({
        x: pt.x, y, z: pt.z,
        isWest: pt.isWest,
        vy: 0.85 + Math.random() * 1.15,
        swayFreq: 0.8 + Math.random() * 1.4,
        swayAmp: 0.35 + Math.random() * 0.7,
        phase: Math.random() * Math.PI * 2
      });
      flakePositions[i * 3] = pt.x;
      flakePositions[i * 3 + 1] = y;
      flakePositions[i * 3 + 2] = pt.z;
      flakeColors[i * 3] = 1;
      flakeColors[i * 3 + 1] = 1;
      flakeColors[i * 3 + 2] = 1;
    }
    const flakeGeo = new THREE.BufferGeometry();
    flakeGeo.setAttribute("position", new THREE.BufferAttribute(flakePositions, 3));
    flakeGeo.setAttribute("color", new THREE.BufferAttribute(flakeColors, 3));
    const flakeMat = new THREE.PointsMaterial({
      size: 0.24,
      map: createSoftDiscTexture(),
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      alphaTest: 0.05,
      depthWrite: false
    });
    const flakePoints = new THREE.Points(flakeGeo, flakeMat);
    flakePoints.visible = false;
    group.add(flakePoints);

    // Ambient rain audio via Web Audio API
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
          const warm = i % 3;
          if (warm === 0) cAttr.setXYZ(i, 0.95, 0.22, 0.14);
          else if (warm === 1) cAttr.setXYZ(i, 0.98, 0.40, 0.18);
          else cAttr.setXYZ(i, 1.0, 0.58, 0.52);
        } else if (mode === "snow") {
          cAttr.setXYZ(i, 0.96, 0.98, 1.0);
        } else {
          cAttr.setXYZ(i, 1.0, 0.92, 0.48);
        }
      }
      cAttr.needsUpdate = true;
    }

    function setWeather(mode, nightFlag) {
      if (typeof mode === "string") currentWeather = mode;
      if (typeof nightFlag === "boolean") isNight = nightFlag;

      if (currentWeather === "night") {
        isNight = true;
      } else if (currentWeather === "sunny" || currentWeather === "sunset" || currentWeather === "petals" || currentWeather === "snow") {
        isNight = false;
      }

      rainLines.visible = currentWeather === "rain";
      const showSunbeams = currentWeather === "sunset" || (!isNight && currentWeather === "sunny");
      sunbeamGroup.visible = showSunbeams;
      beamMat.color.setHex(currentWeather === "sunset" ? 0xff9d4d : 0xfff3cc);
      beamMat.opacity = currentWeather === "sunset" ? 0.14 : 0.075;

      if (currentWeather === "petals") {
        flakePoints.visible = true;
        flakeMat.size = 0.28;
        flakeMat.opacity = 0.94;
        applyFlakePalette("petals");
      } else if (currentWeather === "snow") {
        flakePoints.visible = true;
        flakeMat.size = 0.22;
        flakeMat.opacity = 0.94;
        applyFlakePalette("snow");
      } else {
        // Completely hide particles in sunny / sunset / rain (zero lingering snow or firefly dots!)
        flakePoints.visible = false;
      }

      if (classroomRef && typeof classroomRef.applyWeatherLighting === "function") {
        classroomRef.applyWeatherLighting(currentWeather, isNight);
      }
      syncRainAudio();
    }

    function update(dt) {
      time += dt;

      if (rainLines.visible) {
        const pos = rainGeo.attributes.position.array;
        for (let i = 0; i < RAIN_COUNT; i++) {
          const s = rainSeeds[i];
          s.y -= s.spd * dt;
          s.x += (s.isWest ? -1.4 : 1.4) * dt;
          if (s.y < 0.0 || isInsideBuilding(s.x, s.y, s.z)) {
            const pt = spawnOutdoorCoord();
            s.x = pt.x;
            s.z = pt.z;
            s.isWest = pt.isWest;
            s.y = 14 + Math.random() * 4;
          }
          const idx = i * 6;
          pos[idx] = s.x;
          pos[idx + 1] = s.y;
          pos[idx + 2] = s.z;
          pos[idx + 3] = s.x + (s.isWest ? 0.08 : -0.08);
          pos[idx + 4] = s.y + 0.72;
          pos[idx + 5] = s.z;
        }
        rainGeo.attributes.position.needsUpdate = true;

        lightningTimer -= dt;
        if (lightningTimer <= 0) {
          lightningTimer = 6 + Math.random() * 9;
          lightningFlash = 1.0;
        }
        if (lightningFlash > 0) {
          lightningFlash = Math.max(0, lightningFlash - dt * 4.5);
          if (classroomRef && classroomRef.setLightningBoost) {
            classroomRef.setLightningBoost(lightningFlash);
          }
        }
      }

      if (flakePoints.visible) {
        const pos = flakeGeo.attributes.position.array;
        const isFirefly = isNight && currentWeather !== "petals" && currentWeather !== "snow";
        const speedMult = currentWeather === "petals" ? 1.05 : 0.75;

        for (let i = 0; i < FLAKE_COUNT; i++) {
          const d = flakeData[i];
          if (isFirefly) {
            d.y += Math.sin(time * d.swayFreq + d.phase) * 0.25 * dt;
            if (d.y < 0.6) d.y = 0.6;
            if (d.y > 5.0) d.y = 5.0;
          } else {
            d.y -= d.vy * speedMult * dt;
            d.x += Math.sin(time * d.swayFreq + d.phase) * d.swayAmp * dt;
            d.z += Math.cos(time * d.swayFreq * 0.8 + d.phase) * d.swayAmp * 0.6 * dt;
            if (d.y < 0.08 || isInsideBuilding(d.x, d.y, d.z)) {
              const pt = spawnOutdoorCoord();
              d.x = pt.x;
              d.z = pt.z;
              d.isWest = pt.isWest;
              d.y = 11 + Math.random() * 3.5;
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
