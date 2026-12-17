/**
 * 极轻拟物 Web Audio 音效（纯前端合成，无需外部音频文件，支持一键静音）
 */
window.BobbySound = (function () {
  let ctx = null;

  function getCtx() {
    if (!window.BobbyStorage.getSoundEnabled()) return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      ctx = new AC();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone({ freq = 440, endFreq = null, duration = 0.08, type = "sine", gain = 0.045, delay = 0 }) {
    const c = getCtx();
    if (!c) return;
    try {
      const now = c.currentTime + delay;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
      }
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(gain, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(now);
      osc.stop(now + duration + 0.015);
    } catch (_) {
      // 忽略自动播放策略限制
    }
  }

  return {
    poke() {
      playTone({ freq: 520, endFreq: 680, duration: 0.065, type: "triangle", gain: 0.045 });
    },
    combo() {
      playTone({ freq: 240, endFreq: 165, duration: 0.11, type: "sawtooth", gain: 0.032 });
    },
    birthday() {
      const beats = [0, .24, .34, .68, 1.02, 1.36, 2.04, 2.28, 2.38, 2.72, 3.06, 3.40];
      [392, 392, 440, 392, 523, 494, 392, 392, 440, 392, 587, 523].forEach((freq, i) => {
        playTone({ freq, endFreq: freq, duration: (beats[i + 1] ?? 4.1) - beats[i], delay: beats[i], gain: .045 });
      });
    },
    feed() {
      playTone({ freq: 523, endFreq: 587, duration: 0.08, type: "sine", gain: 0.045, delay: 0 });
      playTone({ freq: 659, endFreq: 784, duration: 0.11, type: "sine", gain: 0.045, delay: 0.07 });
    },
    toggle() {
      playTone({ freq: 640, endFreq: 820, duration: 0.05, type: "triangle", gain: 0.04 });
    },
    send() {
      playTone({ freq: 440, endFreq: 720, duration: 0.09, type: "sine", gain: 0.04 });
    },
    clock() {
      playTone({ freq: 880, endFreq: 880, duration: 0.055, type: "sine", gain: 0.035 });
    }
  };
})();
