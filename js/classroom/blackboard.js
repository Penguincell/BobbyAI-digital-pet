Bobby.blackboard = (function () {
  const Config = window.BobbyConfig;
  const Sound = window.BobbySound;
  const Storage = window.BobbyStorage;
  const { dom, runtime } = Bobby;
  let babyLaughAudio = null;
  let wallpaperPhotoIdx = 0;

  function getRickrollVideo() {
    return document.getElementById("rickroll-video");
  }

  function stopBoardMedia() {
    const video = getRickrollVideo();
    if (video) {
      video.pause();
      try {
        video.currentTime = 0;
      } catch (_) {}
    }
    if (babyLaughAudio) {
      babyLaughAudio.pause();
      babyLaughAudio.currentTime = 0;
    }
  }

  function playBabyLaughAudio() {
    if (!Storage.getSoundEnabled()) return;
    if (Bobby.singing && typeof Bobby.singing.stopYangtzeSong === "function" && Bobby.singing.isSingingNow()) {
      Bobby.singing.stopYangtzeSong({ silent: true });
    }
    if (!babyLaughAudio) {
      babyLaughAudio = new Audio("assets/audio/baby-laugh.mp3");
      babyLaughAudio.preload = "auto";
    }
    babyLaughAudio.currentTime = 0;
    babyLaughAudio.volume = 0.85;
    babyLaughAudio.play().catch(() => {});
  }

  function hideBirthdayBoard() {
    clearTimeout(runtime.birthdayBoardTimer);
    runtime.birthdayBoardTimer = null;
    stopBoardMedia();
    if (dom.birthdayBoardOverlay) {
      dom.birthdayBoardOverlay.classList.remove("is-active", "is-wallpaper", "is-laughing", "is-classin", "is-classout-menu", "is-rickroll", "is-yangtze");
      dom.birthdayBoardOverlay.tabIndex = -1;
    }
    if (dom.classroomScene) {
      dom.classroomScene.classList.remove("is-birthday-board");
    }
  }

  function showBoard(wallpaper = false) {
    const board = dom.birthdayBoardOverlay;
    if (!board) return;
    if (Bobby.singing && typeof Bobby.singing.isSingingNow === "function" && Bobby.singing.isSingingNow()) {
      Bobby.singing.stopYangtzeSong({ silent: true });
    }
    stopBoardMedia();
    board.classList.remove("is-laughing", "is-classin", "is-classout-menu", "is-rickroll", "is-yangtze");
    board.tabIndex = 0;
    board.classList.toggle("is-wallpaper", wallpaper);
    if (wallpaper) {
      const photos = Config.WALLPAPER_PHOTOS || [];
      const photo = photos[wallpaperPhotoIdx % photos.length];
      wallpaperPhotoIdx = (wallpaperPhotoIdx + 1) % Math.max(photos.length, 1);
      const wallpaperEl = board.querySelector(".ls-wallpaper");
      if (photo && wallpaperEl) {
        // 自定义属性里的相对 URL 会按样式表所在目录解析，这里直接写入绝对地址
        const photoUrl = new URL(photo, document.baseURI).href;
        wallpaperEl.style.setProperty("--wallpaper-photo", `url("${photoUrl}")`);
      }
    }
    board.title = wallpaper ? "点一下照片试试" : "点击恢复数学板书";
    board.setAttribute("aria-label", board.title);
    clearTimeout(runtime.birthdayBoardTimer);
    board.classList.add("is-active");
    if (dom.classroomScene) {
      dom.classroomScene.classList.add("is-birthday-board");
    }
    runtime.birthdayBoardTimer = setTimeout(hideBirthdayBoard, wallpaper ? 12000 : 15000);
  }

  function showYangtzeBoard() {
    const board = dom.birthdayBoardOverlay;
    if (!board) return;
    stopBoardMedia();
    clearTimeout(runtime.birthdayBoardTimer);
    runtime.birthdayBoardTimer = null;
    board.classList.remove("is-wallpaper", "is-laughing", "is-classin", "is-classout-menu", "is-rickroll", "is-yangtze");
    board.tabIndex = 0;
    board.classList.add("is-yangtze", "is-active");
    board.title = "点击停止播放《长江之歌》视频，恢复数学板书";
    board.setAttribute("aria-label", board.title);
    if (dom.classroomScene) {
      dom.classroomScene.classList.add("is-birthday-board");
    }
  }

  function hideYangtzeBoard() {
    if (dom.birthdayBoardOverlay && dom.birthdayBoardOverlay.classList.contains("is-yangtze")) {
      hideBirthdayBoard();
    }
  }

  // 偷装 ClassOut 第一步：黑板变成“选图标”界面（两个图标都用 assets/Classin.png）
  function showClassOutChooser() {
    const board = dom.birthdayBoardOverlay;
    if (!board) return;
    if (Bobby.singing && typeof Bobby.singing.isSingingNow === "function" && Bobby.singing.isSingingNow()) {
      Bobby.singing.stopYangtzeSong({ silent: true });
    }
    stopBoardMedia();
    clearTimeout(runtime.birthdayBoardTimer);
    runtime.birthdayBoardTimer = null;
    board.classList.remove("is-wallpaper", "is-laughing", "is-classin", "is-rickroll", "is-yangtze");
    board.classList.add("is-classout-menu", "is-active");
    board.tabIndex = -1;
    board.title = "偷装 ClassOut：点击图标启动";
    board.setAttribute("aria-label", board.title);
    if (dom.classroomScene) {
      dom.classroomScene.classList.add("is-birthday-board");
    }
  }

  // 偷装 ClassOut 第二步：显示掷出的结果（正确 ClassIn 启动界面 / RickRoll 视频）
  // 结果页不设自动关闭计时器，等玩家再点一次黑板退出小游戏
  function showClassInResult(isRickrolled) {
    const board = dom.birthdayBoardOverlay;
    if (!board) return;
    stopBoardMedia();
    clearTimeout(runtime.birthdayBoardTimer);
    runtime.birthdayBoardTimer = null;
    board.classList.remove("is-wallpaper", "is-laughing", "is-classin", "is-classout-menu", "is-rickroll", "is-yangtze");
    board.tabIndex = 0;

    if (isRickrolled) {
      if (Bobby.singing && typeof Bobby.singing.stopYangtzeSong === "function" && Bobby.singing.isSingingNow()) {
        Bobby.singing.stopYangtzeSong({ silent: true });
      }
      board.classList.add("is-rickroll", "is-active");
      board.title = "点击关闭 ClassOut 恶作剧视频，恢复数学板书";
      board.setAttribute("aria-label", board.title);
      if (dom.classroomScene) {
        dom.classroomScene.classList.add("is-birthday-board");
      }
      const video = getRickrollVideo();
      if (video) {
        video.muted = !Storage.getSoundEnabled();
        video.volume = 0.82;
        video.currentTime = 0;
        video.onended = () => {
          if (board.classList.contains("is-rickroll") && board.classList.contains("is-active")) {
            board.title = "视频播放完毕，点击黑板退出";
            board.setAttribute("aria-label", board.title);
          }
        };
        video.play().catch(() => {
          // 若浏览器限制带声自动播放，自动退回到静音播放确保画面可见
          video.muted = true;
          video.play().catch(() => {});
        });
      }
    } else {
      board.classList.add("is-classin", "is-active");
      board.title = "ClassIn 已启动，点击恢复数学板书";
      board.setAttribute("aria-label", board.title);
      if (dom.classroomScene) {
        dom.classroomScene.classList.add("is-birthday-board");
      }
    }
  }

  const CHALKBOARDS = [
    {
      name: "微积分 · 牛顿-莱布尼茨",
      svg: `
        <svg class="chalkboard-svg" viewBox="0 0 420 240" aria-hidden="true">
          <path class="chalk-stroke" style="stroke-width:1.8;animation-delay:0s" d="M 28 118 L 195 118 M 44 134 L 44 24" />
          <path class="chalk-stroke" style="stroke-width:1.6;animation-delay:0.15s" d="M 190 114 L 197 118 L 190 122 M 40 30 L 44 22 L 48 30" />
          <path class="chalk-fill-fade" style="fill:rgba(246,245,238,0.16);animation-delay:0.9s" d="M 76 118 L 76 62 C 102 42, 130 88, 158 46 L 158 118 Z" />
          <path class="chalk-stroke chalk-stroke--yellow" style="stroke-width:2.3;animation-delay:0.35s" d="M 48 92 C 74 44, 118 96, 174 34" />
          <path class="chalk-stroke" style="stroke-width:1.3;stroke-dasharray:4 4;animation:chalkFadeIn 0.6s 0.8s forwards;opacity:0" d="M 76 62 L 76 118 M 158 46 L 158 118" />
          <text class="chalk-text chalk-text--yellow" x="148" y="28" font-size="13" style="animation-delay:0.75s">y = f(x)</text>
          <text class="chalk-text" x="72" y="133" font-size="12" style="animation-delay:0.85s">a</text>
          <text class="chalk-text" x="154" y="133" font-size="12" style="animation-delay:0.95s">b</text>
          <text class="chalk-text" x="220" y="58" font-size="19" style="animation-delay:1.05s">∫ f(x) dx = F(b) − F(a)</text>
          <text class="chalk-text chalk-text--mono" x="225" y="38" font-size="10" style="animation-delay:1.1s">b</text>
          <text class="chalk-text chalk-text--mono" x="222" y="72" font-size="10" style="animation-delay:1.1s">a</text>
          <text class="chalk-text chalk-text--yellow" x="222" y="108" font-size="15" style="animation-delay:1.35s">lim (sin x / x) = 1</text>
          <text class="chalk-text chalk-text--mono" x="222" y="122" font-size="10" style="animation-delay:1.4s">x→0</text>
          <path class="chalk-stroke chalk-stroke--coral" style="stroke-width:1.6;animation-delay:1.55s" d="M 32 162 L 386 162" />
          <text class="chalk-text chalk-text--coral" x="34" y="192" font-size="14" style="animation-delay:1.65s">★ 积分别漏 dx！洛必达之前先看 0/0 型</text>
          <text class="chalk-text" x="34" y="218" font-size="12.5" style="animation-delay:1.85s">—— 《伟伟道来》微积分速通笔记</text>
        </svg>
      `
    },
    {
      name: "泰勒展开 · 精度压制",
      svg: `
        <svg class="chalkboard-svg" viewBox="0 0 420 240" aria-hidden="true">
          <text class="chalk-text chalk-text--yellow" x="26" y="34" font-size="16" style="animation-delay:0.1s">Taylor 展开（x → 0 杀器）</text>
          <path class="chalk-stroke chalk-stroke--yellow" style="stroke-width:1.4;animation-delay:0.25s" d="M 26 42 L 222 42" />
          <text class="chalk-text" x="28" y="74" font-size="16" style="animation-delay:0.45s">eˣ = 1 + x + x²/2! + x³/3! + o(x³)</text>
          <text class="chalk-text" x="28" y="106" font-size="16" style="animation-delay:0.75s">sin x = x − x³/6 + o(x³)</text>
          <text class="chalk-text" x="28" y="138" font-size="16" style="animation-delay:1.05s">cos x = 1 − x²/2 + x⁴/24 + o(x⁴)</text>
          <path class="chalk-stroke chalk-stroke--cyan" style="stroke-width:2;animation-delay:1.25s" d="M 288 156 Q 332 148 390 48" />
          <path class="chalk-stroke chalk-stroke--coral" style="stroke-width:1.7;stroke-dasharray:6 4;animation:chalkFadeIn 0.7s 1.45s forwards;opacity:0" d="M 288 156 L 386 92" />
          <text class="chalk-text chalk-text--cyan" x="346" y="42" font-size="12" style="animation-delay:1.4s">eˣ</text>
          <text class="chalk-text chalk-text--coral" x="340" y="114" font-size="11.5" style="animation-delay:1.55s">1+x</text>
          <text class="chalk-text chalk-text--coral" x="28" y="186" font-size="14.5" style="animation-delay:1.65s">“这题还洛两次？你就被筛选了！”</text>
          <text class="chalk-text" x="28" y="214" font-size="12.5" style="animation-delay:1.85s">精度不够就展开到抵消不掉的那一阶 →</text>
        </svg>
      `
    },
    {
      name: "线性代数 · 特征值与面积",
      svg: `
        <svg class="chalkboard-svg" viewBox="0 0 420 240" aria-hidden="true">
          <path class="chalk-stroke" style="stroke-width:1.6;animation-delay:0s" d="M 34 148 L 194 148 M 52 162 L 52 34" />
          <path class="chalk-fill-fade" style="fill:rgba(162,232,214,0.16);animation-delay:0.55s" d="M 52 148 L 104 148 L 104 96 L 52 96 Z" />
          <path class="chalk-stroke chalk-stroke--cyan" style="stroke-width:1.6;animation-delay:0.35s" d="M 52 148 L 104 148 L 104 96 L 52 96 Z" />
          <path class="chalk-fill-fade" style="fill:rgba(255,230,148,0.18);animation-delay:0.95s" d="M 52 148 L 142 124 L 176 56 L 86 80 Z" />
          <path class="chalk-stroke chalk-stroke--yellow" style="stroke-width:2.2;animation-delay:0.75s" d="M 52 148 L 142 124 L 176 56 L 86 80 Z" />
          <text class="chalk-text chalk-text--yellow" x="214" y="54" font-size="18" style="animation-delay:0.95s">A v = λ v</text>
          <text class="chalk-text" x="214" y="90" font-size="16" style="animation-delay:1.2s">|λE − A| = 0</text>
          <text class="chalk-text chalk-text--cyan" x="214" y="126" font-size="14" style="animation-delay:1.4s">R(A)=1 ⇒ A = UVᵀ</text>
          <text class="chalk-text" x="34" y="192" font-size="14" style="animation-delay:1.6s">几何直觉：det(A) = 面积/体积缩放倍数</text>
          <text class="chalk-text chalk-text--coral" x="34" y="218" font-size="13" style="animation-delay:1.8s">“这题降阶公式得全文背诵！”</text>
        </svg>
      `
    },
    {
      name: "概率统计 · 马尔科夫链 & 考前必读",
      svg: `
        <svg class="chalkboard-svg" viewBox="0 0 420 240" aria-hidden="true">
          <text class="chalk-text chalk-text--yellow" x="26" y="34" font-size="15.5" style="animation-delay:0.1s">Markov Chain（麻将必输模型）</text>
          <circle class="chalk-stroke chalk-stroke--cyan" cx="76" cy="96" r="24" style="stroke-width:2;animation-delay:0.3s" />
          <text class="chalk-text" x="62" y="101" font-size="13" style="animation-delay:0.45s">手顺</text>
          <circle class="chalk-stroke chalk-stroke--yellow" cx="206" cy="96" r="24" style="stroke-width:2;animation-delay:0.55s" />
          <text class="chalk-text chalk-text--yellow" x="187" y="101" font-size="12.5" style="animation-delay:0.7s">输200</text>
          <circle class="chalk-stroke chalk-stroke--coral" cx="340" cy="96" r="24" style="stroke-width:2;animation-delay:0.8s" />
          <text class="chalk-text chalk-text--coral" x="321" y="101" font-size="12.5" style="animation-delay:0.95s">输500</text>
          <path class="chalk-stroke" style="stroke-width:1.7;animation-delay:0.95s" d="M 102 84 Q 140 60 180 84" />
          <path class="chalk-stroke chalk-stroke--coral" style="stroke-width:1.7;animation-delay:1.15s" d="M 232 84 Q 272 60 314 84" />
          <text class="chalk-text chalk-text--mono" x="128" y="64" font-size="11" style="animation-delay:1.05s">p=0.8</text>
          <text class="chalk-text chalk-text--mono chalk-text--coral" x="256" y="64" font-size="11" style="animation-delay:1.25s">p=0.9</text>
          <text class="chalk-text" x="28" y="156" font-size="14.5" style="animation-delay:1.4s">P(Xₙ₊₁ = j | Xₙ = i)  —— 久赌必输！</text>
          <text class="chalk-text chalk-text--coral" x="28" y="192" font-size="15.5" style="animation-delay:1.65s">【考前必读】错复数题我剁了你！</text>
          <text class="chalk-text" x="28" y="218" font-size="12.5" style="animation-delay:1.85s">教育的本质就是重复 · 深圳中学数学组</text>
        </svg>
      `
    }
  ];

  function renderChalkboard(idx, { animateWipe = false } = {}) {
    if (!dom.chalkboardLive || !dom.chalkboardSvgHost) return;
    const total = CHALKBOARDS.length;
    const nextIdx = ((idx % total) + total) % total;
    runtime.chalkboardIdx = nextIdx;
    const board = CHALKBOARDS[nextIdx];

    const mountSvg = () => {
      dom.chalkboardSvgHost.innerHTML = board.svg;
      if (dom.chalkboardBadge) {
        dom.chalkboardBadge.textContent = `${board.name} · 换一板 ↻`;
      }
      // 换板书时让 Bobby 做个写板书小动作 + 飘一点粉笔星光
      if (runtime.currentView === "home" && !runtime.isFeeding) {
        Bobby.interaction.triggerBobbyAnim("bobby-write");
        Bobby.interaction.spawnBobbyFx("✏️", { xPct: 14, yPct: 48, variant: "gold" });
      }
    };

    if (animateWipe) {
      dom.chalkboardLive.classList.remove("is-wiping");
      void dom.chalkboardLive.offsetWidth;
      dom.chalkboardLive.classList.add("is-wiping");
      setTimeout(() => {
        mountSvg();
      }, 240);
      setTimeout(() => {
        dom.chalkboardLive.classList.remove("is-wiping");
      }, 660);
    } else {
      mountSvg();
    }
  }

  function startChalkboardAutoCycle() {
    clearInterval(runtime.chalkboardTimer);
    runtime.chalkboardTimer = setInterval(() => {
      if (runtime.currentView !== "home") return;
      renderChalkboard(runtime.chalkboardIdx + 1, { animateWipe: true });
    }, 14000);
  }

  function bindEvents() {
    if (dom.chalkboardLive) {
      const nextBoard = () => {
        Sound.poke();
        renderChalkboard(runtime.chalkboardIdx + 1, { animateWipe: true });
        startChalkboardAutoCycle();
      };
      dom.chalkboardLive.addEventListener("click", nextBoard);
      dom.chalkboardLive.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          nextBoard();
        }
      });
    }
    if (dom.birthdayBoardOverlay) {
      const board = dom.birthdayBoardOverlay;
      board.addEventListener("click", (event) => {
        if (board.classList.contains("is-classout-menu")) {
          const choice = event.target.closest(".classout-choice");
          if (!choice || !board.contains(choice)) return;
          if (Bobby.pranks && typeof Bobby.pranks.resolveClassOutChoice === "function") {
            Bobby.pranks.resolveClassOutChoice(choice.dataset.classoutChoice);
          }
          return;
        }
        if (board.classList.contains("is-yangtze")) {
          if (Bobby.singing && typeof Bobby.singing.stopYangtzeSong === "function") {
            Bobby.singing.stopYangtzeSong({ silent: false });
          } else {
            hideBirthdayBoard();
          }
          return;
        }
        if (board.classList.contains("is-wallpaper") && !board.classList.contains("is-laughing")) {
          board.classList.add("is-laughing");
          board.title = "点击恢复数学板书";
          board.setAttribute("aria-label", "奶娃 Bobby 捧腹大笑，点击恢复数学板书");
          playBabyLaughAudio();
          clearTimeout(runtime.birthdayBoardTimer);
          runtime.birthdayBoardTimer = setTimeout(hideBirthdayBoard, 4800);
          return;
        }
        Sound.poke();
        hideBirthdayBoard();
      });
      board.addEventListener("keydown", event => {
        if (event.target !== board) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          board.click();
        }
      });
    }
  }

  return { bindEvents, showBoard, showClassOutChooser, showClassInResult, showYangtzeBoard, hideYangtzeBoard, stopBoardMedia, renderChalkboard, startChalkboardAutoCycle };
})();
