Bobby.mobile = (function () {
  const { dom } = Bobby;
  const sheet = document.getElementById("mobile-sheet");
  const content = document.getElementById("sheet-content");
  const narrow = matchMedia("(max-width: 920px)");

  function layout() {
    if (sheet.open) sheet.close();
    dom.chatView.style.removeProperty("--chat-height");
    const lesson = document.getElementById("lesson-start");
    if (narrow.matches) {
      document.getElementById("mobile-pranks").after(lesson);
      document.querySelector(".scene-frame").after(dom.speechBubble);
    } else {
      document.querySelector(".feed-sidebar .panel-header").append(lesson);
      document.querySelector(".bobby-stage-anchor").prepend(dom.speechBubble);
    }
  }

  function openSheet(books) {
    document.getElementById("sheet-title").textContent = books ? "伟伟道来 · 书架" : "课堂整活";
    content.replaceChildren();
    content.className = books ? "mobile-books" : "mobile-pranks";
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
    document.getElementById("mobile-books").onclick = () => openSheet(true);
    document.getElementById("mobile-pranks").onclick = () => openSheet(false);
    document.getElementById("mobile-board").onclick = Bobby.classboard.openClassboardModal;
    document.getElementById("mobile-chat").onclick = Bobby.chat.openChatView;
  }

  return { bindEvents };
})();
