Bobby.mobile = (function () {
  const { dom } = Bobby;
  const sheet = document.getElementById("mobile-sheet");
  const content = document.getElementById("sheet-content");
  const narrow = matchMedia("(max-width: 920px)");

  function layout() {
    if (sheet.open) sheet.close();
    dom.chatView.style.removeProperty("--chat-height");
    if (narrow.matches) {
      document.querySelector(".scene-frame").after(dom.speechBubble);
    } else {
      document.querySelector(".bobby-stage-anchor").prepend(dom.speechBubble);
    }
  }

  function addGame(id, label) {
    const button = document.createElement("button");
    button.textContent = label;
    if (id === "w2048") button.className = "mobile-2048";
    button.onclick = () => {
      sheet.close();
      dom.homeView.scrollTop = 0;
      document.getElementById("open-" + id + "-btn").click();
    };
    content.append(button);
  }

  function openGames() {
    Bobby.closeClassroomGame();
    document.getElementById("sheet-title").textContent = "小游戏";
    content.replaceChildren();
    content.className = "mobile-game-list";
    for (const id of ["chalktoss", "mahjong", "redpacket"]) {
      const entry = document.getElementById("open-" + id + "-btn");
      addGame(id, entry.textContent.trim().replace(/\s+/g, " "));
    }
    // 窄屏教室场景里右后门不在可视范围，保留一个入口直达「逃拖堂」
    const escapeButton = document.createElement("button");
    escapeButton.textContent = "🚪 逃拖堂";
    escapeButton.onclick = () => {
      sheet.close();
      dom.homeView.scrollTop = 0;
      Bobby.escape.openEscapeModal();
    };
    content.append(escapeButton);
    addGame("w2048", "🧩 《伟伟道来》2048");
    sheet.showModal();
    sheet.scrollTop = 0;
  }

  function openSheet(books) {
    Bobby.closeClassroomGame();
    document.getElementById("sheet-title").textContent = books ? "伟伟道来 · 书架" : "课堂整活";
    content.replaceChildren();
    content.className = books ? "mobile-books" : "mobile-pranks";
    if (books) addGame("w2048", "🧩 《伟伟道来》2048");
    const items = books ? BobbyConfig.BOOKS_SHOWCASE : BobbyConfig.INTERACT_EVENTS;
    items.forEach(item => {
      const button = document.createElement("button");
      if (books) {
        button.innerHTML = '<img alt="" src="' + item.image + '"><strong>第 ' + item.id + ' 册</strong>' + item.topics;
      } else {
        button.innerHTML = '<strong>' + item.icon + ' ' + item.title + '</strong>' + item.desc;
      }
      button.onclick = () => {
        sheet.close();
        dom.homeView.scrollTop = 0;
        if (books && item.id === 0) return Bobby.collection.open();
        if (books) {
          Bobby.bookshelf.showBookPreview(item);
          Bobby.bookshelf.hideBookPreview();
        } else {
          Bobby.pranks.handlePrankClick(item);
        }
      };
      content.append(button);
    });
    sheet.showModal();
    sheet.scrollTop = 0;
  }

  function bindEvents() {
    layout();
    // 手机软键盘弹出时，聊天区跟随实际可见高度。
    window.visualViewport?.addEventListener("resize", () => {
      if (narrow.matches && visualViewport.scale === 1) {
        dom.chatView.style.setProperty("--chat-height", visualViewport.height + "px");
      } else {
        dom.chatView.style.removeProperty("--chat-height");
      }
    });
    narrow.addEventListener("change", layout);
    document.getElementById("mobile-games").onclick = openGames;
    document.getElementById("mobile-books").onclick = () => openSheet(true);
    document.getElementById("mobile-pranks").onclick = () => openSheet(false);
    document.getElementById("mobile-board").onclick = Bobby.classboard.openClassboardModal;
    document.getElementById("mobile-chat").onclick = Bobby.chat.openChatView;
  }

  return { bindEvents };
})();
