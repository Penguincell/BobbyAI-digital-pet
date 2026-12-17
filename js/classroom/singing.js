Bobby.singing = (function () {
  const Storage = window.BobbyStorage;
  const { dom, runtime } = Bobby;

  // ---------- 🎤 Bobby 《长江之歌》真实音频播放、同步歌词与演唱会特效 ----------
  const YANGTZE_LYRICS = [
    { t: 0.0,  line: "♪ 你从雪山走来……", bubble: "♪ 你从雪山走来……（深中泥岗歌神正式开麦！）" },
    { t: 4.5,  line: "♪ 春潮是你的风采 ♪", bubble: "♪ 春潮是你的风采——（这音准，比某些人求导稳多了！）" },
    { t: 9.5,  line: "♪ 你向东海奔去，惊涛是你的气概 ♪", bubble: "♪ 你向东海奔去，惊涛是你的气概 ♪" },
    { t: 18.5, line: "♪ 你用甘甜的乳汁，哺育各族儿女 ♪", bubble: "♪ 你用甘甜的乳汁，哺育各族儿女 ♪" },
    { t: 28.5, line: "♪ 你用健美的臂膀，挽起高山大海——！！", bubble: "♪ 你用健美的臂膀，挽起高山大海——！！（准备听高音！）" },
    { t: 36.2, line: "🔥【全班沸腾欢呼：哇——！！】👏", bubble: "🔥 挽起高山和大海——！！（台下全班沸腾欢呼：哇——！！）" },
    { t: 40.5, line: "♪ 我们赞美长江，你是无穷的源泉 ♪", bubble: "♪ 我们赞美长江，你是无穷的源泉 ♪" },
    { t: 47.5, line: "♪ 我们依恋长江，你有母亲的情怀 ♪", bubble: "♪ 我们依恋长江，你有母亲的情怀 ♪" }
  ];

  const yangtzePlayer = {
    audio: null,
    fxInterval: null,
    climaxTriggered: false,
    lastLyricIdx: -1
  };

  function isSingingNow() {
    return Boolean(yangtzePlayer.audio && !yangtzePlayer.audio.paused && !yangtzePlayer.audio.ended);
  }

  function formatMmSs(sec) {
    const s = Math.max(0, Math.floor(sec || 0));
    return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  }

  function updateSongLyric(idx) {
    if (idx < 0 || idx >= YANGTZE_LYRICS.length || idx === yangtzePlayer.lastLyricIdx) return;
    yangtzePlayer.lastLyricIdx = idx;
    const item = YANGTZE_LYRICS[idx];
    if (dom.songLyricBanner) {
      dom.songLyricBanner.classList.remove("hidden");
      dom.songLyricBanner.style.animation = "none";
      void dom.songLyricBanner.offsetWidth;
      dom.songLyricBanner.style.animation = "";
      dom.songLyricBanner.textContent = item.line;
    }
    Bobby.interaction.showSpeechBubble(item.bubble, { isHappy: true });
  }

  function stopYangtzeSong({ silent = false } = {}) {
    clearInterval(yangtzePlayer.fxInterval);
    yangtzePlayer.fxInterval = null;
    yangtzePlayer.lastLyricIdx = -1;
    if (yangtzePlayer.audio) {
      yangtzePlayer.audio.pause();
      try {
        yangtzePlayer.audio.currentTime = 0;
      } catch (_) {}
    }
    if (Bobby.blackboard && typeof Bobby.blackboard.hideYangtzeBoard === "function") {
      Bobby.blackboard.hideYangtzeBoard();
    }
    if (dom.songPlayerBar) {
      dom.songPlayerBar.classList.add("hidden");
    }
    if (dom.songLyricBanner) {
      dom.songLyricBanner.classList.add("hidden");
    }
    Bobby.pranks.clearBobbyTransform();
    if (!silent && runtime.currentView === "home") {
      Bobby.interaction.showSpeechBubble("好嘞好嘞，先唱到这儿！听完歌赶紧把导数和线代写利索了！");
      runtime.hasShownIdleSinceLastFeed = false;
      Bobby.state.scheduleIdleStateLine();
    }
  }

  function playYangtzeSong(act) {
    stopYangtzeSong({ silent: true });
    if (Bobby.blackboard && typeof Bobby.blackboard.stopBoardMedia === "function") {
      Bobby.blackboard.stopBoardMedia();
    }
    clearTimeout(runtime.idleTimer);
    if (!yangtzePlayer.audio) {
      const audio = document.getElementById("yangtze-video") || new Audio("assets/audio/bobby-yangtze-song.mp3");
      audio.preload = "auto";
      audio.addEventListener("timeupdate", () => {
        if (audio.paused || audio.ended) return;
        const cur = audio.currentTime;
        if (dom.songPlayerTime) {
          const dur = Number.isFinite(audio.duration) ? audio.duration : 56;
          dom.songPlayerTime.textContent = `${formatMmSs(cur)} / ${formatMmSs(dur)}`;
        }
        // 按时间轴同步更新歌词条 + Bobby 气泡
        let activeIdx = 0;
        for (let i = YANGTZE_LYRICS.length - 1; i >= 0; i--) {
          if (cur >= YANGTZE_LYRICS[i].t) {
            activeIdx = i;
            break;
          }
        }
        updateSongLyric(activeIdx);

        // 36 秒左右高音封神 + 全班欢呼“哇——”粒子爆发！
        if (!yangtzePlayer.climaxTriggered && cur >= 36.0) {
          yangtzePlayer.climaxTriggered = true;
          ["🔥 高音封神!", "👏 哇——!!", "🎵 🌊", "✨ 全班沸腾"].forEach((sym, i) => {
            setTimeout(() => {
              Bobby.interaction.spawnBobbyFx(sym, {
                xPct: 16 + Math.random() * 68,
                yPct: 8 + Math.random() * 24,
                variant: "gold"
              });
            }, i * 180);
          });
        }
      });
      audio.addEventListener("ended", () => {
        stopYangtzeSong({ silent: true });
        Bobby.interaction.showSpeechBubble("怎么样？这曲《长江之歌》够味儿吧！鼓完掌赶紧回去把《伟伟道来》刷两页！", { isHappy: true });
        Bobby.collection.record("song", dom.speechText.textContent);
        Bobby.interaction.triggerBobbyAnim("bobby-nod");
        runtime.hasShownIdleSinceLastFeed = false;
        Bobby.state.scheduleIdleStateLine();
      });
      yangtzePlayer.audio = audio;
    }

    yangtzePlayer.climaxTriggered = false;
    yangtzePlayer.lastLyricIdx = -1;
    const outcome = act && typeof act.run === "function" ? act.run() : null;
    if (outcome?.delta) {
      const { appliedDelta } = Storage.updateState(outcome.delta);
      Bobby.state.renderStatusBars(appliedDelta);
    }
    updateSongLyric(0);
    Bobby.pranks.applyBobbyTransform({
      fxClass: "bobby-fx-singing",
      portraitSrc: "assets/figure/bobby-sing-cutout.webp",
      halo: true,
      burst: ["🎵", "🌊", "♪", "♫"],
      durationMs: 65000
    });

    if (Bobby.blackboard && typeof Bobby.blackboard.showYangtzeBoard === "function") {
      Bobby.blackboard.showYangtzeBoard();
    }
    if (dom.songPlayerBar) {
      dom.songPlayerBar.classList.remove("hidden");
    }
    if (dom.songPlayerTime) {
      dom.songPlayerTime.textContent = "00:00 / 00:56";
    }

    yangtzePlayer.audio.muted = !Storage.getSoundEnabled();
    yangtzePlayer.audio.currentTime = 0;
    yangtzePlayer.audio.play().catch(() => {
      Bobby.interaction.showSpeechBubble("嚯，浏览器拦截了音频自动播放，再点一下「唱首长江之歌」试试！", { isWarning: true });
      stopYangtzeSong({ silent: true });
    });

    const notes = ["♪", "♫", "🎵", "🌊", "✨"];
    yangtzePlayer.fxInterval = setInterval(() => {
      if (!yangtzePlayer.audio || yangtzePlayer.audio.paused) return;
      Bobby.interaction.spawnBobbyFx(notes[Math.floor(Math.random() * notes.length)], {
        xPct: 20 + Math.random() * 60,
        yPct: 12 + Math.random() * 24,
        variant: "gold"
      });
    }, 1150);
  }

  function bindEvents() {
    if (dom.songStopBtn) {
      dom.songStopBtn.addEventListener("click", () => stopYangtzeSong({ silent: false }));
    }
  }

  return { bindEvents, isSingingNow, playYangtzeSong, stopYangtzeSong };
})();
