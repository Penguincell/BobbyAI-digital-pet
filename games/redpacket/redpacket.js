Bobby.redpacket = (function () {
  const Storage = window.BobbyStorage;
  const Sound = window.BobbySound;
  const { dom } = Bobby;

  // =========================================================
  // 🧧 「小Bobby远端养殖场」抢红包拼手速（真毫秒反应 vs Bobby 随机手速）
  // =========================================================
  const rpState = {
    phase: "idle", // "idle" | "waiting" | "dropped" | "done"
    dropTimer: null,
    bobbyTimer: null,
    dropTimestamp: 0,
    bobbyReactionMs: 360
  };

  function clearRpTimers() {
    clearTimeout(rpState.dropTimer);
    clearTimeout(rpState.bobbyTimer);
    rpState.dropTimer = null;
    rpState.bobbyTimer = null;
  }

  function renderRpStats() {
    if (!dom.rpStatsFoot) return;
    const s = Storage.getRedPacketStats();
    const best = s.bestMs != null ? `${s.bestMs} ms` : "--";
    const average = s.timedRounds ? `${Math.round(s.totalMs / s.timedRounds)} ms` : "--";
    dom.rpStatsFoot.textContent = `你赢 ${s.wins} 次 · Bobby 赢 ${s.losses} 次\n最快手速 ${best} · 平均手速 ${average}`;
  }

  function openRedPacketModal() {
    Bobby.closeClassroomGame();
    if (!dom.redpacketBackdrop) return;
    Sound.toggle();
    clearRpTimers();
    rpState.phase = "idle";
    renderRpStats();
    if (dom.rpChatArea) {
      dom.rpChatArea.innerHTML = `
        <div class="rp-status-hint">
          点下方「开始蹲红包」，等群里弹出红包的瞬间火速点击！<br />
          Bobby 反应速度随机在 <strong>260ms ~ 520ms</strong> 之间，眨眼就被他自个儿秒了！
        </div>
      `;
    }
    if (dom.rpBobbyLine) {
      dom.rpBobbyLine.textContent = "Bobby：“200 大红包我马上发啊，手慢无——看看今天手气最佳是不是还是我自个儿！”";
    }
    if (dom.rpStartBtn) {
      dom.rpStartBtn.disabled = false;
      dom.rpStartBtn.textContent = "🧧 开始蹲红包";
    }
    dom.redpacketBackdrop.classList.remove("hidden");
  }

  function closeRedPacketModal() {
    clearRpTimers();
    rpState.phase = "idle";
    if (dom.redpacketBackdrop) {
      dom.redpacketBackdrop.classList.add("hidden");
    }
  }

  function finishRedPacket({ playerWon, playerMs, falseStart = false }) {
    clearRpTimers();
    rpState.phase = "done";
    const stats = Storage.getRedPacketStats();

    if (falseStart) {
      Sound.combo();
      if (dom.rpChatArea) {
        dom.rpChatArea.innerHTML = `
          <div class="rp-result-card">
            <div class="rp-result-badge rp-result-badge--lose">⚠️ 抢跑违例！红包还没发呢</div>
            <div class="rp-status-hint">心急吃不了热煎饼，等红包真正弹出来再点！</div>
          </div>
        `;
      }
      if (dom.rpBobbyLine) {
        dom.rpBobbyLine.textContent = "Bobby：“还没发呢你瞎点嘛呀？抢跑直接被筛选了，重来！”";
      }
      if (dom.rpStartBtn) {
        dom.rpStartBtn.disabled = false;
        dom.rpStartBtn.textContent = "🧧 再蹲一次";
      }
      return;
    }

    const bobbyMs = rpState.bobbyReactionMs;
    if (playerMs != null) {
      stats.totalMs += playerMs;
      stats.timedRounds += 1;
    }
    if (playerWon) {
      stats.wins += 1;
      if (stats.bestMs == null || playerMs < stats.bestMs) {
        stats.bestMs = playerMs;
      }
      Storage.saveRedPacketStats(stats);
      Sound.feed();
      const myAmt = (142 + Math.random() * 52).toFixed(2);
      const bobbyAmt = (200 - Number(myAmt)).toFixed(2);
      if (dom.rpChatArea) {
        dom.rpChatArea.innerHTML = `
          <div class="rp-result-card">
            <div class="rp-result-badge rp-result-badge--win">🎉 你抢到手气最佳！¥${myAmt}</div>
            <div class="rp-speed-grid">
              <div class="rp-speed-box">
                <div class="rp-speed-label">你的手速（胜）</div>
                <div class="rp-speed-val">${playerMs} ms</div>
              </div>
              <div class="rp-speed-box">
                <div class="rp-speed-label">Bobby 手速（¥${bobbyAmt}）</div>
                <div class="rp-speed-val">${bobbyMs} ms</div>
              </div>
            </div>
          </div>
        `;
      }
      const line = `不儿！我 ${bobbyMs}ms 自己发自己抢，居然被你 ${playerMs}ms 抢走 ¥${myAmt} 手气最佳？！你装外挂了吧！今晚加一套卷子！`;
      if (dom.rpBobbyLine) dom.rpBobbyLine.textContent = `Bobby：“${line}”`;
      Bobby.collection.record("packet", line);
      const { appliedDelta } = Storage.updateState({ mood: -1 });
      Bobby.state.renderStatusBars(appliedDelta);
      Bobby.interaction.showSpeechBubble(line, { isWarning: true });
      Bobby.interaction.triggerBobbyAnim("bobby-shake");
    } else {
      stats.losses += 1;
      Storage.saveRedPacketStats(stats);
      Sound.combo();
      const playerLabel = playerMs != null ? `${playerMs} ms` : "慢了一拍";
      if (dom.rpChatArea) {
        dom.rpChatArea.innerHTML = `
          <div class="rp-result-card">
            <div class="rp-result-badge rp-result-badge--lose">💨 手慢无！Bobby 秒抢 ¥200.00（手气最佳）</div>
            <div class="rp-speed-grid">
              <div class="rp-speed-box">
                <div class="rp-speed-label">你的手速</div>
                <div class="rp-speed-val">${playerLabel}</div>
              </div>
              <div class="rp-speed-box">
                <div class="rp-speed-label">Bobby 手速（胜）</div>
                <div class="rp-speed-val">${bobbyMs} ms</div>
              </div>
            </div>
          </div>
        `;
      }
      const line = `哈哈哈哈手慢无！我 ${bobbyMs}ms 自己发自己秒，手气最佳依然是我自个儿！菜就多练，抢红包也得讲反应速度~`;
      if (dom.rpBobbyLine) dom.rpBobbyLine.textContent = `Bobby：“${line}”`;
      const { appliedDelta } = Storage.updateState({ mood: 1 });
      Bobby.state.renderStatusBars(appliedDelta);
      Bobby.interaction.showSpeechBubble(line, { isHappy: true });
      Bobby.interaction.triggerBobbyAnim("bobby-bounce");
    }

    renderRpStats();
    if (dom.rpStartBtn) {
      dom.rpStartBtn.disabled = false;
      dom.rpStartBtn.textContent = "🧧 再拼一局";
    }
  }

  function startRedPacketRound() {
    clearRpTimers();
    rpState.phase = "waiting";
    // Bobby 反应时间随机在 260ms ~ 520ms 之间（既够快像真秒抢，又完全有机会拼赢！）
    rpState.bobbyReactionMs = 260 + Math.floor(Math.random() * 261);

    if (dom.rpStartBtn) {
      dom.rpStartBtn.disabled = true;
      dom.rpStartBtn.textContent = "盯紧屏幕，随时发包…";
    }
    if (dom.rpBobbyLine) {
      dom.rpBobbyLine.textContent = "Bobby：“手指头放好啊，我随时点发送，可别眨眼！”";
    }
    if (dom.rpChatArea) {
      dom.rpChatArea.innerHTML = "";
      const pad = document.createElement("button");
      pad.type = "button";
      pad.className = "rp-waiting-pad";
      pad.innerHTML = `<span>👀 正在死盯「小Bobby远端养殖场」…</span><span style="font-size:11.5px;color:#888">红包还没出，千万别提前乱点！</span>`;
      pad.addEventListener("click", () => {
        if (rpState.phase === "waiting") {
          finishRedPacket({ playerWon: false, playerMs: null, falseStart: true });
        }
      });
      dom.rpChatArea.appendChild(pad);
    }

    const suspenseDelay = 1300 + Math.floor(Math.random() * 2400);
    rpState.dropTimer = setTimeout(() => {
      if (rpState.phase !== "waiting") return;
      rpState.phase = "dropped";
      rpState.dropTimestamp = performance.now();
      Sound.clock();

      if (dom.rpChatArea) {
        dom.rpChatArea.innerHTML = "";
        const pkt = document.createElement("button");
        pkt.type = "button";
        pkt.className = "rp-packet-btn";
        pkt.innerHTML = `
          <div class="rp-packet-top">
            <span class="rp-packet-coin">開</span>
            <div>
              <div class="rp-packet-title">恭喜发财，大吉大利</div>
              <div class="rp-packet-sub">¥200.00 · 拼手气红包（快点！）</div>
            </div>
          </div>
          <div class="rp-packet-foot">
            <span>微信红包</span>
            <span>Bobby 发出</span>
          </div>
        `;
        pkt.addEventListener("click", () => {
          if (rpState.phase !== "dropped") return;
          const playerMs = Math.max(1, Math.round(performance.now() - rpState.dropTimestamp));
          finishRedPacket({
            playerWon: playerMs < rpState.bobbyReactionMs,
            playerMs
          });
        });
        dom.rpChatArea.appendChild(pkt);
      }

      // Bobby 自己的随机反应计时器到期 -> Bobby 先抢走！
      rpState.bobbyTimer = setTimeout(() => {
        if (rpState.phase === "dropped") {
          finishRedPacket({ playerWon: false, playerMs: null });
        }
      }, rpState.bobbyReactionMs);
    }, suspenseDelay);
  }

  function bindEvents() {
    dom.openRedpacketBtn = document.getElementById("open-redpacket-btn");
    dom.redpacketBackdrop = document.getElementById("redpacket-modal-backdrop");
    dom.rpCloseBtn = document.getElementById("rp-close-btn");
    dom.rpChatArea = document.getElementById("rp-chat-area");
    dom.rpBobbyLine = document.getElementById("rp-bobby-line");
    dom.rpStartBtn = document.getElementById("rp-start-btn");
    dom.rpStatsFoot = document.getElementById("rp-stats-foot");

    if (dom.openRedpacketBtn) {
      dom.openRedpacketBtn.addEventListener("click", openRedPacketModal);
    }
    if (dom.rpCloseBtn) {
      dom.rpCloseBtn.addEventListener("click", closeRedPacketModal);
    }
    if (dom.redpacketBackdrop) {
      dom.redpacketBackdrop.addEventListener("click", (e) => {
        if (e.target === dom.redpacketBackdrop) closeRedPacketModal();
      });
    }
    if (dom.rpStartBtn) {
      dom.rpStartBtn.addEventListener("click", startRedPacketRound);
    }
  }

  return { bindEvents, openRedPacketModal };
})();
