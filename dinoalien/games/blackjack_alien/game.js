// Blackjack Alien — Croupier Perceptron (games/blackjack_alien/game.js)
(function () {
  window.DinoAlienGames = window.DinoAlienGames || {
    _map: {},
    register(id, def) { this._map[id] = def; },
    get(id) { return this._map[id]; }
  };

  function getLayout(s) {
    const safeTop = Math.max(108, Number(s && s.safeTop) || 108);
    const W = Math.max(280, Number(s && s.W) || 600);
    const H = Math.max(380, Number(s && s.H) || 600);
    const topY = Math.min(safeTop + 40, Math.max(116, H - 260));
    const botY = H - 16;
    const playH = Math.max(220, botY - topY);
    const pad = Math.min(28, Math.max(14, W * 0.04));
    const boxW = Math.min(540, W - pad * 2);
    const boxX = (W - boxW) * 0.5;
    const nnH = Math.min(118, playH * 0.28);
    const nnY = topY + 6;
    const btnH = Math.min(56, Math.max(44, playH * 0.14));
    const btnY = botY - btnH - 6;
    const tableY = nnY + nnH + 10;
    const tableH = Math.max(110, btnY - tableY - 10);
    const gap = 14;
    const btnW = (boxW - gap) * 0.5;
    return {
      W, H, safeTop, topY, botY, hudY: safeTop + 20,
      boxX, boxW, nnY, nnH, tableY, tableH,
      hitBtn: { x: boxX, y: btnY, w: btnW, h: btnH },
      standBtn: { x: boxX + btnW + gap, y: btnY, w: btnW, h: btnH }
    };
  }

  function sigmoid(x) {
    return 1 / (1 + Math.exp(-Math.max(-15, Math.min(15, x))));
  }

  function encodeInputs(myVal, oppVal) {
    const inp = new Array(38).fill(0);
    const a = Math.max(2, Math.min(20, myVal)) - 2;
    const b = Math.max(2, Math.min(20, oppVal)) - 2;
    inp[a] = 1;
    inp[19 + b] = 1;
    return inp;
  }

  function forwardNN(s, inp) {
    const hid = new Array(6);
    hid[5] = 1;
    for (let j = 0; j < 5; j++) {
      let sum = 0;
      for (let i = 0; i < 38; i++) sum += inp[i] * s.W1[j][i];
      hid[j] = sigmoid(sum);
    }
    let outSum = 0;
    for (let j = 0; j < 6; j++) outSum += hid[j] * s.W2[j];
    return { hid, out: sigmoid(outSum) };
  }

  function trainNNStep(s, inp, target) {
    const lr = 0.25;
    const fw = forwardNN(s, inp);
    const errOut = (target - fw.out) * fw.out * (1 - fw.out);
    const errHid = new Array(5);
    for (let j = 0; j < 5; j++) {
      errHid[j] = errOut * s.W2[j] * fw.hid[j] * (1 - fw.hid[j]);
    }
    for (let j = 0; j < 6; j++) s.W2[j] += lr * errOut * fw.hid[j];
    for (let j = 0; j < 5; j++) {
      for (let i = 0; i < 38; i++) {
        if (inp[i] !== 0) s.W1[j][i] += lr * errHid[j] * inp[i];
      }
    }
  }

  function drawCard() {
    const ranks = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"];
    const suits = ["♠", "♥", "♦", "♣"];
    const r = ranks[Math.floor(Math.random() * ranks.length)];
    const su = suits[Math.floor(Math.random() * suits.length)];
    const v = r === "A" ? 11 : (r === "J" || r === "Q" || r === "K" ? 10 : Number(r));
    return { r, s: su, v };
  }

  function handValue(hand) {
    let sum = 0;
    let aces = 0;
    for (let i = 0; i < hand.length; i++) {
      sum += hand[i].v;
      if (hand[i].r === "A") aces += 1;
    }
    while (sum > 21 && aces > 0) {
      sum -= 10;
      aces -= 1;
    }
    return sum;
  }

  function pretrainPerceptron(s, count) {
    for (let g = 0; g < count; g++) {
      const h = [drawCard(), drawCard()];
      const opp = [drawCard(), drawCard()];
      const oppUp = opp[0].v;
      const states = [];
      while (handValue(h) < 21) {
        const v = handValue(h);
        const inp = encodeInputs(v, oppUp);
        const fw = forwardNN(s, inp);
        const hit = fw.out > 0.5 || v < 15;
        states.push({ inp, hit });
        if (!hit) break;
        h.push(drawCard());
      }
      const hv = handValue(h);
      while (handValue(opp) < 17) opp.push(drawCard());
      const ov = handValue(opp);
      const win = hv <= 21 && (ov > 21 || hv > ov);
      for (const st of states) {
        const tgt = st.hit ? (win ? 0.92 : 0.14) : (win ? 0.14 : 0.86);
        trainNNStep(s, st.inp, tgt);
      }
      s.trainCount += 1;
    }
  }

  function updateNNPreview(s) {
    const dv = Math.min(20, handValue(s.dealerHand));
    const pv = Math.min(20, handValue(s.playerHand));
    const inp = encodeInputs(dv, pv);
    const fw = forwardNN(s, inp);
    s.lastInputs = inp;
    s.lastHidden = fw.hid;
    s.targetOut = fw.out;
  }

  function startRound(s) {
    s.playerHand = [drawCard(), drawCard()];
    s.dealerHand = [drawCard(), drawCard()];
    s.dealerStates = [];
    s.phase = "player";
    s.roundMsg = "";
    s.roundCol = "#fde047";
    s.phaseTimer = 0;
    updateNNPreview(s);
  }

  function finishRound(s, api) {
    s.phase = "resolved";
    s.phaseTimer = 1.25;

    const pv = handValue(s.playerHand);
    const dv = handValue(s.dealerHand);
    let dealerWon = false;

    if (pv > 21) {
      s.dealerWins += 1;
      dealerWon = true;
      s.roundMsg = `Dépassement (${pv}) ! Croupier gagne`;
      s.roundCol = "#fb7185";
      if (api && api.audio && api.audio.playLoseItem) api.audio.playLoseItem();
    } else if (dv > 21 || pv > dv) {
      s.playerWins += 1;
      s.score += 120;
      if (api && api.addScore) api.addScore(120);
      s.roundMsg = dv > 21 ? `Croupier dépasse (${dv}) ! +1 Manche` : `Gagné (${pv} vs ${dv}) ! +1 Manche`;
      s.roundCol = "#4ade80";
      if (api && api.audio && api.audio.playCoin) api.audio.playCoin();
    } else if (pv < dv) {
      s.dealerWins += 1;
      dealerWon = true;
      s.roundMsg = `Perdu (${pv} vs ${dv}) !`;
      s.roundCol = "#fb7185";
      if (api && api.audio && api.audio.playLoseItem) api.audio.playLoseItem();
    } else {
      s.roundMsg = `Égalité (${pv} partout) ! Manche rejouée`;
      s.roundCol = "#fde047";
      if (api && api.audio && api.audio.playTick) api.audio.playTick();
    }

    for (const st of s.dealerStates) {
      const tgt = st.hit ? (dealerWon ? 0.92 : 0.14) : (dealerWon ? 0.14 : 0.86);
      trainNNStep(s, st.inp, tgt);
    }
    s.trainCount += 1;

    if (api && api.setProgress) {
      api.setProgress(Math.min(1, s.playerWins / s.targetWins));
    }

    if (s.playerWins >= s.targetWins && !s.done) {
      s.done = true;
      if (api && api.saveDino) api.saveDino(2);
      if (api && api.addScore) api.addScore(160);
      if (api && api.audio && api.audio.playWin) api.audio.playWin();
      if (api && api.win) {
        api.win("Croupier-Perceptron battu !", {
          dinosSaved: 2,
          perfect: s.dealerWins === 0,
          stars: s.dealerWins === 0 ? 10 : 8
        });
      }
    } else if (s.dealerWins >= s.targetWins && !s.done) {
      s.done = true;
      if (api && api.audio && api.audio.playFail) api.audio.playFail();
      if (api && api.fail) {
        api.fail("Le Croupier-Perceptron a gagné 3 manches !", {
          playerWins: s.playerWins,
          dealerWins: s.dealerWins
        });
      }
    }
  }

  function doHit(s, api) {
    if (s.phase !== "player" || s.done) return;
    s.playerHand.push(drawCard());
    if (api && api.audio && api.audio.playTick) api.audio.playTick();
    updateNNPreview(s);
    const pv = handValue(s.playerHand);
    if (pv > 21) {
      finishRound(s, api);
    } else if (pv === 21) {
      s.phase = "dealer";
      s.phaseTimer = 0.4;
      updateNNPreview(s);
    }
  }

  function doStand(s, api) {
    if (s.phase !== "player" || s.done) return;
    if (api && api.audio && api.audio.playTick) api.audio.playTick();
    s.phase = "dealer";
    s.phaseTimer = 0.38;
    updateNNPreview(s);
  }

  window.DinoAlienGames.register("blackjack_alien", {
    init(env) {
      const p = (env && env.params) || {};
      const W = Math.max(280, Number(env && env.W) || 600);
      const H = Math.max(380, Number(env && env.H) || 600);
      const safeTop = Math.max(108, Number(env && env.safeTop) || 108);
      const targetWins = Math.max(2, Math.floor(Number(p.targetWins) || 3));

      const s = {
        W, H, safeTop,
        targetWins,
        playerWins: 0,
        dealerWins: 0,
        score: 0,
        time: 0,
        trainCount: 0,
        W1: Array.from({ length: 6 }, () => Array.from({ length: 38 }, () => (Math.random() - 0.5) * 1.1)),
        W2: Array.from({ length: 6 }, () => (Math.random() - 0.5) * 1.1),
        lastInputs: new Array(38).fill(0),
        lastHidden: new Array(6).fill(0.5),
        targetOut: 0.5,
        displayOut: 0.5,
        playerHand: [],
        dealerHand: [],
        dealerStates: [],
        phase: "player",
        phaseTimer: 0,
        roundMsg: "",
        roundCol: "#fde047",
        done: false
      };

      pretrainPerceptron(s, 48);
      startRound(s);
      return s;
    },

    resize(s, W, H) {
      if (!s) return;
      s.W = Math.max(280, Number(W) || 600);
      s.H = Math.max(380, Number(H) || 600);
    },

    update(dt, s, input, api) {
      dt = Math.min(0.05, Math.max(0, Number(dt) || 0));
      if (!s || s.done) return;

      s.time += dt;
      // Animation fluide de la jauge d'activation neuronale
      const targetGauge = s.phase === "player"
        ? Math.max(0.05, Math.min(0.95, s.targetOut + Math.sin(s.time * 4.2) * 0.035))
        : s.targetOut;
      s.displayOut += (targetGauge - s.displayOut) * Math.min(1, dt * 8);

      const L = getLayout(s);
      if (api && api.setProgress) {
        api.setProgress(Math.min(1, s.playerWins / s.targetWins));
      }

      if (s.phase === "player") {
        if (input && input.justDown) {
          const x = input.x, y = input.y;
          const hb = L.hitBtn;
          const sb = L.standBtn;
          if (x >= hb.x && x <= hb.x + hb.w && y >= hb.y && y <= hb.y + hb.h) {
            doHit(s, api);
          } else if (x >= sb.x && x <= sb.x + sb.w && y >= sb.y && y <= sb.y + sb.h) {
            doStand(s, api);
          }
        } else if (input && input.justKeys) {
          if (input.justKeys.action || input.justKeys.left || input.justKeys.up) {
            doHit(s, api);
          } else if (input.justKeys.right || input.justKeys.down) {
            doStand(s, api);
          }
        }
      } else if (s.phase === "dealer") {
        s.phaseTimer -= dt;
        if (s.phaseTimer <= 0) {
          const dv = handValue(s.dealerHand);
          const pv = handValue(s.playerHand);
          const inp = encodeInputs(Math.min(20, dv), Math.min(20, pv));
          const fw = forwardNN(s, inp);
          s.lastInputs = inp;
          s.lastHidden = fw.hid;
          s.targetOut = fw.out;
          const wantHit = dv < 17 || (dv < pv && fw.out > 0.45 && dv < 20);
          s.dealerStates.push({ inp, hit: wantHit });
          if (wantHit && dv < 21 && s.dealerHand.length < 6) {
            s.dealerHand.push(drawCard());
            if (api && api.audio && api.audio.playTick) api.audio.playTick();
            updateNNPreview(s);
            s.phaseTimer = 0.42;
          } else {
            finishRound(s, api);
          }
        }
      } else if (s.phase === "resolved") {
        s.phaseTimer -= dt;
        const skip = Boolean(
          (input && input.justDown) ||
          (input && input.justKeys && input.justKeys.action)
        );
        if (s.phaseTimer <= 0 || skip) {
          startRound(s);
        }
      }
    },

    draw(ctx, s) {
      const L = getLayout(s);
      ctx.fillStyle = "#050a14";
      ctx.fillRect(0, 0, L.W, L.H);

      // Panneau Perceptron (croupier neuronal)
      ctx.fillStyle = "#0b1426";
      ctx.strokeStyle = "#234a6d";
      ctx.lineWidth = 2;
      ctx.fillRect(L.boxX, L.nnY, L.boxW, L.nnH);
      ctx.strokeRect(L.boxX, L.nnY, L.boxW, L.nnH);

      ctx.fillStyle = "#7dd3fc";
      ctx.font = "800 12px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      const pct = Math.round(s.displayOut * 100);
      ctx.fillText(`🧠 Croupier-Perceptron (${s.trainCount} parties)`, L.boxX + 12, L.nnY + 16);

      // Jauge visuelle de confiance/activation neuronale
      const gX = L.boxX + 12;
      const gY = L.nnY + 30;
      const gW = L.boxW - 24;
      const gH = 14;
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(gX, gY, gW, gH);
      ctx.fillStyle = s.displayOut > 0.5 ? "#4ade80" : "#fb7185";
      ctx.fillRect(gX, gY, gW * Math.max(0.02, Math.min(1, s.displayOut)), gH);
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(gX, gY, gW, gH);
      ctx.fillStyle = "#f8fafc";
      ctx.font = "700 11px system-ui, sans-serif";
      ctx.textAlign = "right";
      ctx.fillText(`Activation ${pct}% (${s.displayOut > 0.5 ? "TIRER" : "RESTER"})`, L.boxX + L.boxW - 12, L.nnY + 16);

      // Mini-réseau synaptique animé
      const inX = L.boxX + 28;
      const hidX = L.boxX + L.boxW * 0.5;
      const outX = L.boxX + L.boxW - 34;
      const netTop = L.nnY + 54;
      const netH = Math.max(40, L.nnH - 62);
      for (let j = 0; j < 5; j++) {
        const hy = netTop + ((j + 0.5) / 5) * netH;
        for (let i = 0; i < 38; i += 4) {
          const iy = netTop + (i / 38) * netH;
          const active = s.lastInputs[i] > 0;
          ctx.strokeStyle = active ? "#fde047" : "rgba(100,116,139,0.22)";
          ctx.lineWidth = active ? 1.8 : 0.8;
          ctx.beginPath(); ctx.moveTo(inX, iy); ctx.lineTo(hidX, hy); ctx.stroke();
        }
        ctx.strokeStyle = s.W2[j] > 0 ? "rgba(74,222,128,0.75)" : "rgba(251,113,133,0.75)";
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.moveTo(hidX, hy); ctx.lineTo(outX, netTop + netH * 0.5); ctx.stroke();

        ctx.fillStyle = `rgba(56, 214, 255, ${0.25 + s.lastHidden[j] * 0.75})`;
        ctx.beginPath(); ctx.arc(hidX, hy, 5.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = s.displayOut > 0.5 ? "#4ade80" : "#fb7185";
      ctx.beginPath(); ctx.arc(outX, netTop + netH * 0.5, 11, 0, Math.PI * 2); ctx.fill();

      // Tapis de jeu
      ctx.fillStyle = "#082921";
      ctx.strokeStyle = "#16a34a";
      ctx.lineWidth = 2;
      ctx.fillRect(L.boxX, L.tableY, L.boxW, L.tableH);
      ctx.strokeRect(L.boxX, L.tableY, L.boxW, L.tableH);

      const drawCards = (hand, y, hideSecond) => {
        const cw = Math.min(46, Math.max(34, (L.boxW - 40) / 6));
        const ch = cw * 1.35;
        hand.forEach((c, idx) => {
          const cx = L.boxX + 16 + idx * (cw + 8);
          const hid = hideSecond && idx === 1;
          ctx.fillStyle = hid ? "#1e293b" : "#f8fafc";
          ctx.strokeStyle = hid ? "#38d6ff" : "#94a3b8";
          ctx.lineWidth = 1.8;
          ctx.fillRect(cx, y, cw, ch);
          ctx.strokeRect(cx, y, cw, ch);
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          if (hid) {
            ctx.fillStyle = "#38d6ff";
            ctx.font = "800 18px system-ui, sans-serif";
            ctx.fillText("?", cx + cw * 0.5, y + ch * 0.5);
          } else {
            ctx.fillStyle = (c.s === "♥" || c.s === "♦") ? "#dc2626" : "#0f172a";
            ctx.font = "800 14px system-ui, sans-serif";
            ctx.fillText(c.r + c.s, cx + cw * 0.5, y + ch * 0.5);
          }
        });
      };

      const dShow = s.phase === "player"
        ? `🤖 Croupier (${s.dealerHand[0] ? s.dealerHand[0].v : 0} + ?)`
        : `🤖 Croupier (${handValue(s.dealerHand)})`;
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textAlign = "left";
      ctx.fillText(dShow, L.boxX + 16, L.tableY + 18);
      drawCards(s.dealerHand, L.tableY + 30, s.phase === "player");

      const pRowY = L.tableY + L.tableH * 0.53;
      ctx.fillStyle = "#38d6ff";
      ctx.fillText(`👽 Toi (${handValue(s.playerHand)})`, L.boxX + 16, pRowY);
      drawCards(s.playerHand, pRowY + 12, false);

      if (s.roundMsg) {
        ctx.fillStyle = "rgba(5, 10, 20, 0.88)";
        ctx.fillRect(L.boxX + 14, L.tableY + L.tableH * 0.36, L.boxW - 28, 38);
        ctx.strokeStyle = s.roundCol;
        ctx.strokeRect(L.boxX + 14, L.tableY + L.tableH * 0.36, L.boxW - 28, 38);
        ctx.fillStyle = s.roundCol;
        ctx.font = "800 14px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(s.roundMsg, L.W * 0.5, L.tableY + L.tableH * 0.36 + 19);
      }

      // Boutons clairs « Tirer » et « Rester »
      const btns = [
        { b: L.hitBtn, label: "🃏 TIRER", fill: "#0284c7", stroke: "#bae6fd" },
        { b: L.standBtn, label: "✋ RESTER", fill: "#15803d", stroke: "#bbf7d0" }
      ];
      const active = s.phase === "player";
      for (const item of btns) {
        ctx.fillStyle = active ? item.fill : "#1e293b";
        ctx.strokeStyle = active ? item.stroke : "#334155";
        ctx.lineWidth = 2.5;
        ctx.fillRect(item.b.x, item.b.y, item.b.w, item.b.h);
        ctx.strokeRect(item.b.x, item.b.y, item.b.w, item.b.h);
        ctx.fillStyle = active ? "#ffffff" : "#64748b";
        ctx.font = "900 16px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(item.label, item.b.x + item.b.w * 0.5, item.b.y + item.b.h * 0.5);
      }

      // HUD
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.textAlign = "left";
      ctx.fillStyle = "#4ade80";
      ctx.fillText(`👽 Manches ${s.playerWins}/${s.targetWins}`, 18, L.hudY);
      ctx.textAlign = "right";
      ctx.fillStyle = "#fb7185";
      ctx.fillText(`🧠 IA ${s.dealerWins}/${s.targetWins}`, L.W - 18, L.hudY);
    }
  });
})();
