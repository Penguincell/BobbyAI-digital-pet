Bobby.bookshelf = (function () {
  const Config = window.BobbyConfig;
  const Sound = window.BobbySound;
  const { dom, runtime } = Bobby;

  function showBookPreview(book) {
    if (!book || !dom.bookPreviewStage) return;
    if (dom.bookPreviewImg) {
      dom.bookPreviewImg.src = book.image;
      dom.bookPreviewImg.alt = book.title;
    }
    if (dom.bookPreviewTitle) dom.bookPreviewTitle.textContent = book.title;
    if (dom.bookPreviewTag) {
      dom.bookPreviewTag.textContent = book.id === 0 ? "语录图鉴" : book.id >= 8 ? "恶搞加编" : "亲编正册";
    }
    if (dom.bookPreviewTopics) dom.bookPreviewTopics.textContent = book.topics || "";

    dom.bookPreviewStage.classList.add("book-preview-stage--show");

    // 同时让 Bobby 说出这本《伟伟道来》的名字与内容（避免重复触发同一本）
    if (!runtime.isFeeding && runtime.lastPreviewBookId !== book.id) {
      runtime.lastPreviewBookId = book.id;
      Sound.poke();
      Bobby.interaction.showSpeechBubble(book.bobbyLine || `${book.title}：${book.topics || ""}`, {
        isHappy: book.id <= 7
      });
      Bobby.interaction.triggerBobbyAnim("bobby-nod");
      runtime.hasShownIdleSinceLastFeed = false;
      Bobby.state.scheduleIdleStateLine();
    }
  }

  function hideBookPreview() {
    if (dom.bookPreviewStage) {
      dom.bookPreviewStage.classList.remove("book-preview-stage--show");
    }
    runtime.lastPreviewBookId = null;
  }

  function renderBooksShowcase() {
    dom.weiweiBooksShelf.innerHTML = "";
    const total = Config.BOOKS_SHOWCASE.length;
    const mid = (total - 1) / 2;
    Config.BOOKS_SHOWCASE.forEach((book, idx) => {
      const card = document.createElement("div");
      card.className = "book-cover-card";
      card.title = `${book.title}（${book.topics || ""} · 点击进入答疑）`;
      if (book.id === 0) card.title = "翻开第 0 册 · 语录图鉴";
      const offset = idx - mid;
      // 扇形：中间一本立正，两侧依次向外倾并微微下沉，连成一道弧
      card.style.setProperty("--tilt", `${(offset * 2.2).toFixed(2)}deg`);
      card.style.setProperty("--dy", `${(Math.abs(offset) * 1.6).toFixed(1)}px`);
      // 中间的书压在最上面，两侧的书依次被压在下层
      card.style.setProperty("--zi", String(20 - Math.round(Math.abs(offset))));
      card.style.transitionDelay = `${0.18 + idx * 0.035}s`;
      card.innerHTML = `<img src="${book.image}" alt="${book.title}" loading="lazy" />`;
      card.addEventListener("mouseenter", () => showBookPreview(book));
      card.addEventListener("click", () => {
        hideBookPreview();
        if (book.id === 0) Bobby.collection.open();
        else Bobby.chat.openChatView();
      });
      dom.weiweiBooksShelf.appendChild(card);
    });
    if (dom.weiweiDock) {
      dom.weiweiDock.addEventListener("mouseleave", hideBookPreview);
    }
  }

  function bindEvents() {
    dom.weiweiEntryBtn.addEventListener("click", () => {
      Bobby.pranks.setPrankDrawerOpen(false);
      Bobby.chat.openChatView();
    });
  }

  return { showBookPreview, hideBookPreview, bindEvents, renderBooksShowcase };
})();
