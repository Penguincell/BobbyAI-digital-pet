window.BobbyOffline = (function () {
  function pickRandom(list) {
    if (!Array.isArray(list) || list.length === 0) return "";
    return list[Math.floor(Math.random() * list.length)];
  }
  // ---------- 离线对话规则匹配 ----------
  function matchOfflineDialogue(userText, state) {
    const bank = window.BobbyDialogue.DIALOGUE_BANK || [];
    const text = (userText || "").trim();

    let bestRule = null;
    let bestScore = -1;

    for (const rule of bank) {
      let hits = 0;
      for (const regex of rule.patterns || []) {
        if (regex.test(text)) hits += 1;
      }
      if (hits > 0) {
        const score = (rule.priority || 1) + hits * 2;
        if (score > bestScore) {
          bestScore = score;
          bestRule = rule;
        }
      }
    }

    if (bestRule) {
      let candidates = bestRule.replies || [];
      if (bestRule.repliesByState) {
        if (state.patience <= 3 && bestRule.repliesByState.lowPatience) {
          candidates = bestRule.repliesByState.lowPatience;
        } else if (state.energy <= 3 && bestRule.repliesByState.lowEnergy) {
          candidates = bestRule.repliesByState.lowEnergy;
        } else if (state.mood >= 8 && bestRule.repliesByState.highMood) {
          candidates = bestRule.repliesByState.highMood;
        }
      }
      return {
        reply: pickRandom(candidates),
        stateDelta: bestRule.stateDelta || null,
        matchedId: bestRule.id
      };
    }

    // 未命中任何规则 -> 走分场景兜底
    const fb = window.BobbyDialogue.FALLBACK;
    if (fb.mathQuestionRegex.test(text)) {
      return {
        reply: pickRandom(fb.mathReplies),
        stateDelta: null,
        matchedId: "fallback_math"
      };
    }

    let chatCandidates = fb.chatReplies.default;
    if (state.patience <= 3 && fb.chatReplies.lowPatience) {
      chatCandidates = fb.chatReplies.lowPatience;
    } else if (state.energy <= 3 && fb.chatReplies.lowEnergy) {
      chatCandidates = fb.chatReplies.lowEnergy;
    }

    return {
      reply: pickRandom(chatCandidates),
      stateDelta: null,
      matchedId: "fallback_chat"
    };
  }

  // 模拟流式输出（离线模式）
  function streamOfflineReply({ userText, state, onChunk, signal }) {
    return new Promise((resolve, reject) => {
      const matched = matchOfflineDialogue(userText, state);
      const fullText = matched.reply || "嚯，我这会儿走神儿了，你再说一遍？";
      const thinkDelay = 550 + Math.floor(Math.random() * 650);

      let index = 0;
      let chunkTimer = null;

      const onAbort = () => {
        clearTimeout(delayTimer);
        clearInterval(chunkTimer);
        reject(new DOMException("Aborted", "AbortError"));
      };

      if (signal) {
        if (signal.aborted) return onAbort();
        signal.addEventListener("abort", onAbort, { once: true });
      }

      const delayTimer = setTimeout(() => {
        chunkTimer = setInterval(() => {
          const step = 2 + Math.floor(Math.random() * 3);
          const slice = fullText.slice(index, index + step);
          index += step;
          if (slice && onChunk) onChunk(slice);

          if (index >= fullText.length) {
            clearInterval(chunkTimer);
            if (signal) signal.removeEventListener("abort", onAbort);
            resolve({
              fullText,
              stateDelta: matched.stateDelta,
              usage: null
            });
          }
        }, 28);
      }, thinkDelay);
    });
  }

  return { streamOfflineReply };
})();
