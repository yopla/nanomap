// Couche réseau Firebase RTDB + WebRTC DataChannel pour Combat de Traits H2 :
// - Auto-hôte via Firebase avec priorité à l'hôte FireMoji et reprise si heartbeat expiré (> 12 s)
// - Réservation des 4 côtés du SOL (seats/0..3) via transactions
// - Topologie WebRTC en étoile (Hôte <-> jusqu'à 3 clients) avec signalisation SDP/ICE via RTDB
// - Bascule propre en mode local/solo si Firebase est indisponible ou si les règles ne sont pas encore publiées
(function (root) {
  const HOST_STALE_MS = 12000;
  const HOST_HEARTBEAT_MS = 4000;
  const RTC_CONFIG = {
    iceServers: [
      { urls: "stun:stun.l.google.com:19302" },
      { urls: "stun:stun1.l.google.com:19302" }
    ]
  };

  function safeRoomId(raw) {
    const s = String(raw || "hybride_sol").trim().toLowerCase().replace(/[^a-z0-9_-]/g, "_");
    return (s || "hybride_sol").slice(0, 48);
  }

  function serverTimestamp() {
    if (typeof window !== "undefined" && window.firebase && window.firebase.database && window.firebase.database.ServerValue) {
      return window.firebase.database.ServerValue.TIMESTAMP;
    }
    return Date.now();
  }

  function createRtcClient(opts) {
    const o = opts || {};
    const roomId = safeRoomId(o.roomId || "hybride_sol");
    const getFiremojiApi = typeof o.getFiremojiApi === "function" ? o.getFiremojiApi : () => null;
    const onRoomStateChange = typeof o.onRoomStateChange === "function" ? o.onRoomStateChange : () => {};
    const onPeerMessage = typeof o.onPeerMessage === "function" ? o.onPeerMessage : () => {};
    const onPeerOpen = typeof o.onPeerOpen === "function" ? o.onPeerOpen : () => {};
    const onConnectionChange = typeof o.onConnectionChange === "function" ? o.onConnectionChange : () => {};

    let joined = false;
    let offlineFallback = false;
    let statusMessage = "";
    let db = null;
    let roomRef = null;
    let hostRef = null;
    let configRef = null;
    let seatsRef = null;
    let signalsInRef = null;

    let localUid = "";
    let localName = "Joueur";
    let localEmoji = "🦖";
    let isFiremojiHost = false;

    let hostData = null; // { uid, name, isFiremojiHost, heartbeatAt }
    let isLocalHost = false;
    let hostHeartbeatTimer = null;
    let hostTakeoverTimer = null;
    let roomConfig = { mode: "points", durationSec: 60, initialHp: 100, phase: "lobby", round: 0 };
    let seats = [null, null, null, null];
    let localSeat = -1;

    // WebRTC : peerUid -> { pc, dc, state, iceSeen, pendingIce }
    const peers = new Map();
    const attachedListeners = [];

    function emitRoomState() {
      onRoomStateChange({
        joined,
        offlineFallback,
        statusMessage,
        roomId,
        localUid,
        localName,
        localEmoji,
        isFiremojiHost,
        isLocalHost,
        localSeat,
        host: hostData ? Object.assign({}, hostData) : null,
        config: Object.assign({}, roomConfig),
        seats: seats.map((s) => (s ? Object.assign({}, s) : null)),
        peerStates: getPeerStatesMap()
      });
    }

    function getPeerStatesMap() {
      const out = {};
      peers.forEach((p, uid) => {
        out[uid] = p.state || "new";
      });
      return out;
    }

    function emitConnChange() {
      onConnectionChange(getPeerStatesMap(), isLocalHost, offlineFallback);
      emitRoomState();
    }

    function attachOn(ref, event, handler, cancelHandler) {
      if (!ref || typeof ref.on !== "function") return;
      ref.on(event, handler, cancelHandler);
      attachedListeners.push({ ref, event, handler });
    }

    function detachAllListeners() {
      for (let i = 0; i < attachedListeners.length; i++) {
        const l = attachedListeners[i];
        try { l.ref.off(l.event, l.handler); } catch (_) {}
      }
      attachedListeners.length = 0;
    }

    function handleFirebaseError(err) {
      const msg = String((err && (err.code || err.message)) || err || "");
      if (offlineFallback) return;
      if (/PERMISSION_DENIED/i.test(msg)) {
        statusMessage = "Règles Firebase rtcBattle non publiées — mode local/solo actif";
      } else {
        statusMessage = "Réseau indisponible — mode local/solo actif";
      }
      offlineFallback = true;
      isLocalHost = true;
      if (localSeat < 0) localSeat = 0;
      seats[localSeat] = { uid: localUid || "local", name: localName, emoji: localEmoji, ready: true, joinedAt: Date.now() };
      stopHostHeartbeat();
      closeAllPeers();
      emitConnChange();
    }

    function startHostHeartbeat() {
      stopHostHeartbeat();
      if (!hostRef || !isLocalHost || offlineFallback) return;
      const beat = () => {
        if (!joined || !isLocalHost || !hostRef || offlineFallback) return;
        hostRef.set({
          uid: localUid,
          name: localName,
          isFiremojiHost: Boolean(isFiremojiHost),
          heartbeatAt: serverTimestamp()
        }).catch(handleFirebaseError);
      };
      try { hostRef.onDisconnect().remove(); } catch (_) {}
      hostHeartbeatTimer = setInterval(beat, HOST_HEARTBEAT_MS);
    }

    function stopHostHeartbeat() {
      if (hostHeartbeatTimer) {
        clearInterval(hostHeartbeatTimer);
        hostHeartbeatTimer = null;
      }
    }

    function tryClaimHost(forceIfFiremoji) {
      if (!hostRef || !localUid || offlineFallback) return Promise.resolve(false);
      return hostRef.transaction((cur) => {
        const nowApprox = Date.now();
        if (!cur || typeof cur !== "object") {
          return {
            uid: localUid,
            name: localName,
            isFiremojiHost: Boolean(isFiremojiHost),
            heartbeatAt: serverTimestamp()
          };
        }
        const curUid = String(cur.uid || "");
        const curHb = Number(cur.heartbeatAt || 0);
        const curIsAdmin = Boolean(cur.isFiremojiHost);
        const stale = !curHb || (nowApprox - curHb) >= HOST_STALE_MS;
        const canTake = curUid === localUid || stale || (forceIfFiremoji && isFiremojiHost && !curIsAdmin);
        if (!canTake) return;
        return {
          uid: localUid,
          name: localName,
          isFiremojiHost: Boolean(isFiremojiHost),
          heartbeatAt: serverTimestamp()
        };
      }).then((res) => {
        const won = Boolean(res && res.committed && res.snapshot && res.snapshot.val() && res.snapshot.val().uid === localUid);
        if (won && !isLocalHost) {
          isLocalHost = true;
          startHostHeartbeat();
          syncHostPeers();
          emitConnChange();
        }
        return won;
      }).catch((err) => {
        handleFirebaseError(err);
        return false;
      });
    }

    function closePeer(uid) {
      const entry = peers.get(uid);
      if (!entry) return;
      try { if (entry.dc) entry.dc.close(); } catch (_) {}
      try { if (entry.pc) entry.pc.close(); } catch (_) {}
      peers.delete(uid);
    }

    function closeAllPeers() {
      peers.forEach((entry) => {
        try { if (entry.dc) entry.dc.close(); } catch (_) {}
        try { if (entry.pc) entry.pc.close(); } catch (_) {}
      });
      peers.clear();
    }

    function bindDataChannel(uid, entry, dc) {
      entry.dc = dc;
      entry.state = dc.readyState === "open" ? "open" : "connecting";
      dc.onopen = () => {
        entry.state = "open";
        emitConnChange();
        try { onPeerOpen(uid); } catch (_) {}
      };
      dc.onclose = () => {
        entry.state = "closed";
        emitConnChange();
      };
      dc.onerror = () => {
        entry.state = "error";
        emitConnChange();
      };
      dc.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(String(ev.data || ""));
          onPeerMessage(uid, parsed);
        } catch (_) {}
      };
    }

    function ensurePeerConnection(targetUid, initiator) {
      if (typeof RTCPeerConnection === "undefined" || !targetUid || targetUid === localUid) return null;
      const existing = peers.get(targetUid);
      if (existing && existing.pc && existing.pc.connectionState !== "failed" && existing.pc.connectionState !== "closed") {
        return existing;
      }
      if (existing) closePeer(targetUid);

      const pc = new RTCPeerConnection(RTC_CONFIG);
      const entry = { pc, dc: null, state: "connecting", iceSeen: new Set(), pendingIce: [] };
      peers.set(targetUid, entry);

      pc.onicecandidate = (ev) => {
        if (!ev.candidate || !roomRef || offlineFallback) return;
        const outIce = roomRef.child("signals").child(targetUid).child(localUid).child("ice");
        outIce.push({
          candidate: ev.candidate.candidate,
          sdpMid: ev.candidate.sdpMid !== undefined ? ev.candidate.sdpMid : null,
          sdpMLineIndex: ev.candidate.sdpMLineIndex !== undefined ? ev.candidate.sdpMLineIndex : null
        }).catch(() => {});
      };

      pc.onconnectionstatechange = () => {
        const st = pc.connectionState;
        if (st === "connected" && entry.dc && entry.dc.readyState === "open") {
          entry.state = "open";
        } else if (st === "failed" || st === "disconnected" || st === "closed") {
          entry.state = st;
        }
        emitConnChange();
      };

      if (initiator) {
        const dc = pc.createDataChannel("h2-trait-battle", { ordered: true });
        bindDataChannel(targetUid, entry, dc);
        const outSigRef = (roomRef && !offlineFallback) ? roomRef.child("signals").child(targetUid).child(localUid) : null;
        const inSigRef = (roomRef && !offlineFallback) ? roomRef.child("signals").child(localUid).child(targetUid) : null;
        const clearPromises = [];
        if (outSigRef) {
          try { outSigRef.onDisconnect().remove(); } catch (_) {}
          clearPromises.push(outSigRef.remove().catch(() => {}));
        }
        if (inSigRef) {
          clearPromises.push(inSigRef.remove().catch(() => {}));
        }
        Promise.all(clearPromises).then(() => {
          if (!joined || peers.get(targetUid) !== entry || pc.signalingState === "closed") return null;
          return pc.createOffer();
        }).then((offer) => {
          if (!offer || !joined || peers.get(targetUid) !== entry) return null;
          return pc.setLocalDescription(offer).then(() => offer);
        }).then((offer) => {
          if (!offer || !roomRef || !joined || peers.get(targetUid) !== entry) return;
          roomRef.child("signals").child(targetUid).child(localUid).child("offer").set({
            type: offer.type,
            sdp: offer.sdp
          }).catch(() => {});
        }).catch(() => {});
      } else {
        pc.ondatachannel = (ev) => {
          if (ev.channel) bindDataChannel(targetUid, entry, ev.channel);
        };
      }

      emitConnChange();
      return entry;
    }

    function flushPendingIce(entry) {
      if (!entry || !entry.pc || !entry.pc.remoteDescription || typeof RTCIceCandidate === "undefined") return;
      while (entry.pendingIce.length > 0) {
        const cand = entry.pendingIce.shift();
        entry.pc.addIceCandidate(new RTCIceCandidate(cand)).catch(() => {});
      }
    }

    function handleIncomingSignal(senderUid, payload) {
      if (!payload || !senderUid || senderUid === localUid || offlineFallback) return;
      if (payload.offer && !isLocalHost) {
        const curHostUid = hostData && hostData.uid ? String(hostData.uid) : "";
        if (curHostUid && senderUid !== curHostUid) return;
        const entry = ensurePeerConnection(senderUid, false);
        if (!entry) return;
        const pc = entry.pc;
        if (pc.signalingState === "stable" && !pc.remoteDescription) {
          pc.setRemoteDescription(new RTCSessionDescription({ type: payload.offer.type, sdp: payload.offer.sdp }))
            .then(() => {
              flushPendingIce(entry);
              return pc.createAnswer();
            })
            .then((answer) => pc.setLocalDescription(answer).then(() => answer))
            .then((answer) => {
              if (!roomRef || !joined) return;
              roomRef.child("signals").child(senderUid).child(localUid).child("answer").set({
                type: answer.type,
                sdp: answer.sdp
              }).catch(() => {});
            })
            .catch(() => {});
        }
      }
      if (payload.answer && isLocalHost) {
        const entry = peers.get(senderUid);
        if (entry && entry.pc && entry.pc.signalingState === "have-local-offer") {
          entry.pc.setRemoteDescription(new RTCSessionDescription({ type: payload.answer.type, sdp: payload.answer.sdp }))
            .then(() => flushPendingIce(entry))
            .catch(() => {});
        }
      }
      if (payload.ice && typeof payload.ice === "object") {
        const entry = peers.get(senderUid);
        if (entry && entry.pc) {
          Object.keys(payload.ice).forEach((k) => {
            if (entry.iceSeen.has(k)) return;
            entry.iceSeen.add(k);
            const c = payload.ice[k];
            if (!c || !c.candidate) return;
            const iceObj = {
              candidate: c.candidate,
              sdpMid: c.sdpMid !== undefined ? c.sdpMid : null,
              sdpMLineIndex: c.sdpMLineIndex !== undefined ? c.sdpMLineIndex : null
            };
            if (entry.pc.remoteDescription && typeof RTCIceCandidate !== "undefined") {
              entry.pc.addIceCandidate(new RTCIceCandidate(iceObj)).catch(() => {});
            } else {
              entry.pendingIce.push(iceObj);
            }
          });
        }
      }
    }

    function syncHostPeers() {
      if (!isLocalHost || offlineFallback || !joined) return;
      const activeUids = new Set();
      for (let i = 0; i < 4; i++) {
        const s = seats[i];
        if (s && s.uid && s.uid !== localUid) {
          activeUids.add(s.uid);
          ensurePeerConnection(s.uid, true);
        }
      }
      peers.forEach((_p, uid) => {
        if (!activeUids.has(uid)) closePeer(uid);
      });
    }

    function claimSeat(seatIdx) {
      const idx = seatIdx | 0;
      if (idx < 0 || idx > 3) return Promise.resolve(false);
      if (offlineFallback || !seatsRef) {
        for (let i = 0; i < 4; i++) {
          if (seats[i] && seats[i].uid === (localUid || "local")) seats[i] = null;
        }
        seats[idx] = { uid: localUid || "local", name: localName, emoji: localEmoji, ready: true, joinedAt: Date.now() };
        localSeat = idx;
        emitRoomState();
        return Promise.resolve(true);
      }
      const targetRef = seatsRef.child(String(idx));
      return targetRef.transaction((cur) => {
        if (cur && typeof cur === "object" && cur.uid && cur.uid !== localUid) {
          return;
        }
        return {
          uid: localUid,
          name: localName,
          emoji: localEmoji,
          ready: true,
          joinedAt: serverTimestamp()
        };
      }).then((res) => {
        if (!res || !res.committed) return false;
        // Libère l'ancien siège éventuel
        if (localSeat >= 0 && localSeat !== idx) {
          const prevRef = seatsRef.child(String(localSeat));
          prevRef.transaction((cur) => {
            if (cur && cur.uid === localUid) return null;
            return;
          }).catch(() => {});
        }
        localSeat = idx;
        try { targetRef.onDisconnect().remove(); } catch (_) {}
        emitRoomState();
        return true;
      }).catch((err) => {
        handleFirebaseError(err);
        return false;
      });
    }

    function releaseLocalSeat() {
      if (offlineFallback || !seatsRef) {
        if (localSeat >= 0 && seats[localSeat]) {
          seats[localSeat] = null;
        }
        for (let i = 0; i < 4; i++) {
          if (seats[i] && seats[i].uid === (localUid || "local")) seats[i] = null;
        }
        localSeat = -1;
        emitRoomState();
        return Promise.resolve(true);
      }
      if (localSeat < 0) return Promise.resolve(true);
      const prevIdx = localSeat;
      localSeat = -1;
      const targetRef = seatsRef.child(String(prevIdx));
      try { targetRef.onDisconnect().cancel(); } catch (_) {}
      return targetRef.transaction((cur) => {
        if (cur && cur.uid === localUid) return null;
        return;
      }).then(() => {
        if (isLocalHost) syncHostPeers();
        emitRoomState();
        return true;
      }).catch((err) => {
        handleFirebaseError(err);
        return false;
      });
    }

    function updateRoomConfig(partial) {
      const next = Object.assign({}, roomConfig, partial || {});
      roomConfig = next;
      if (offlineFallback || !configRef || !isLocalHost) {
        emitRoomState();
        return Promise.resolve(true);
      }
      return configRef.set({
        mode: next.mode === "hp" ? "hp" : "points",
        durationSec: Math.max(15, Math.min(300, Number(next.durationSec) || 60)),
        initialHp: Math.max(20, Math.min(500, Number(next.initialHp) || 100)),
        phase: (next.phase === "countdown" || next.phase === "playing" || next.phase === "ended") ? next.phase : "lobby",
        round: Math.max(0, Math.min(10000, Number(next.round) | 0)),
        updatedAt: serverTimestamp()
      }).catch(handleFirebaseError);
    }

    function sendToHost(msg) {
      if (isLocalHost || offlineFallback) return false;
      const hostUid = hostData && hostData.uid ? hostData.uid : "";
      const entry = hostUid ? peers.get(hostUid) : null;
      if (!entry || !entry.dc || entry.dc.readyState !== "open") return false;
      try {
        entry.dc.send(JSON.stringify(msg));
        return true;
      } catch (_) {
        return false;
      }
    }

    function sendToPeer(uid, msg) {
      if (!uid || offlineFallback) return false;
      const entry = peers.get(uid);
      if (!entry || !entry.dc || entry.dc.readyState !== "open") return false;
      try {
        entry.dc.send(JSON.stringify(msg));
        return true;
      } catch (_) {
        return false;
      }
    }

    function broadcastToPeers(msg) {
      if (!isLocalHost || offlineFallback) return 0;
      let raw = "";
      try { raw = JSON.stringify(msg); } catch (_) { return 0; }
      let count = 0;
      peers.forEach((entry) => {
        if (entry.dc && entry.dc.readyState === "open") {
          try {
            entry.dc.send(raw);
            count++;
          } catch (_) {}
        }
      });
      return count;
    }

    function autoPickFirstFreeSeat() {
      const tryNext = (idx) => {
        if (!joined || offlineFallback) return Promise.resolve(false);
        if (idx >= 4) {
          localSeat = -1;
          emitRoomState();
          return Promise.resolve(false);
        }
        return claimSeat(idx).then((ok) => (ok ? true : tryNext(idx + 1)));
      };
      return tryNext(0);
    }

    function join() {
      if (joined) return Promise.resolve(true);
      joined = true;
      offlineFallback = false;
      statusMessage = "Connexion Firebase…";

      const fm = getFiremojiApi();
      const prof = fm && typeof fm.getLocalPlayerProfile === "function" ? fm.getLocalPlayerProfile() : null;
      localName = String((prof && prof.name) || "").trim().slice(0, 24) || "Joueur";
      localEmoji = String((prof && prof.emoji) || "🦖").slice(0, 8);
      isFiremojiHost = Boolean(fm && typeof fm.isFirebaseHost === "function" && fm.isFirebaseHost());

      if (fm && typeof fm.ensureFirebaseConnected === "function") {
        try { fm.ensureFirebaseConnected(); } catch (_) {}
      }

      const tryDb = fm && typeof fm.getFirebaseDatabase === "function" ? fm.getFirebaseDatabase() : null;
      const tryUid = fm && typeof fm.getFirebaseUid === "function" ? String(fm.getFirebaseUid() || "") : "";
      if (!tryDb || !tryUid) {
        statusMessage = "Mode local/solo (Firebase non connecté)";
        localUid = "local_" + Math.floor(Math.random() * 99999);
        offlineFallback = true;
        isLocalHost = true;
        localSeat = 0;
        seats = [{ uid: localUid, name: localName, emoji: localEmoji, ready: true, joinedAt: Date.now() }, null, null, null];
        emitRoomState();
        return Promise.resolve(true);
      }

      db = tryDb;
      localUid = tryUid;
      roomRef = db.ref("rtcBattle/rooms/" + roomId);
      hostRef = roomRef.child("host");
      configRef = roomRef.child("config");
      seatsRef = roomRef.child("seats");
      signalsInRef = roomRef.child("signals").child(localUid);
      statusMessage = "Connecté à la table " + roomId;

      attachOn(hostRef, "value", (snap) => {
        const val = snap ? snap.val() : null;
        const prevHostUid = hostData ? hostData.uid : "";
        hostData = (val && typeof val === "object" && val.uid) ? val : null;
        const nowIsHost = Boolean(hostData && hostData.uid === localUid);
        if (nowIsHost !== isLocalHost) {
          isLocalHost = nowIsHost;
          if (isLocalHost) {
            closeAllPeers();
            startHostHeartbeat();
            syncHostPeers();
          } else {
            stopHostHeartbeat();
            closeAllPeers();
          }
        } else if (!nowIsHost && hostData && hostData.uid !== prevHostUid) {
          closeAllPeers();
        }
        if (!hostData || (!isLocalHost && isFiremojiHost && !hostData.isFiremojiHost)) {
          tryClaimHost(true);
        }
        emitRoomState();
      }, handleFirebaseError);

      attachOn(configRef, "value", (snap) => {
        const val = snap ? snap.val() : null;
        if (val && typeof val === "object") {
          roomConfig = {
            mode: val.mode === "hp" ? "hp" : "points",
            durationSec: Number(val.durationSec) || 60,
            initialHp: Number(val.initialHp) || 100,
            phase: val.phase || "lobby",
            round: Number(val.round) | 0
          };
          emitRoomState();
        }
      }, handleFirebaseError);

      attachOn(seatsRef, "value", (snap) => {
        const val = snap ? snap.val() : null;
        const nextSeats = [null, null, null, null];
        let foundLocal = -1;
        if (val && typeof val === "object") {
          for (let i = 0; i < 4; i++) {
            const s = val[String(i)] || val[i];
            if (s && typeof s === "object" && s.uid) {
              nextSeats[i] = s;
              if (s.uid === localUid) foundLocal = i;
            }
          }
        }
        seats = nextSeats;
        if (foundLocal >= 0) localSeat = foundLocal;
        if (isLocalHost) syncHostPeers();
        emitRoomState();
      }, handleFirebaseError);

      attachOn(signalsInRef, "child_added", (snap) => {
        if (!snap) return;
        handleIncomingSignal(snap.key, snap.val());
      }, handleFirebaseError);

      attachOn(signalsInRef, "child_changed", (snap) => {
        if (!snap) return;
        handleIncomingSignal(snap.key, snap.val());
      }, handleFirebaseError);

      // Watchdog reprise d'hôte si l'hôte actuel cesse son heartbeat
      if (hostTakeoverTimer) clearInterval(hostTakeoverTimer);
      hostTakeoverTimer = setInterval(() => {
        if (!joined || offlineFallback || isLocalHost) return;
        const hb = hostData ? Number(hostData.heartbeatAt || 0) : 0;
        if (!hostData || !hb || (Date.now() - hb) >= HOST_STALE_MS) {
          tryClaimHost(false);
        }
      }, 4500);

      emitRoomState();
      return tryClaimHost(true).then(() => {
        if (!offlineFallback) return autoPickFirstFreeSeat();
        return true;
      });
    }

    function leave() {
      if (!joined) return;
      joined = false;
      stopHostHeartbeat();
      if (hostTakeoverTimer) {
        clearInterval(hostTakeoverTimer);
        hostTakeoverTimer = null;
      }
      detachAllListeners();
      closeAllPeers();
      if (!offlineFallback && roomRef && localUid) {
        if (localSeat >= 0) {
          try {
            const sRef = seatsRef.child(String(localSeat));
            sRef.transaction((cur) => (cur && cur.uid === localUid ? null : undefined)).catch(() => {});
          } catch (_) {}
        }
        if (isLocalHost && hostRef) {
          const hasOtherHumans = seats.some((s) => s && s.uid && s.uid !== localUid);
          if (!hasOtherHumans && configRef) {
            try {
              configRef.set({
                mode: roomConfig.mode === "hp" ? "hp" : "points",
                durationSec: Math.max(15, Math.min(300, Number(roomConfig.durationSec) || 60)),
                initialHp: Math.max(20, Math.min(500, Number(roomConfig.initialHp) || 100)),
                phase: "lobby",
                round: Math.max(0, Math.min(10000, Number(roomConfig.round) | 0)),
                updatedAt: serverTimestamp()
              }).catch(() => {});
            } catch (_) {}
          }
          try {
            hostRef.transaction((cur) => (cur && cur.uid === localUid ? null : undefined)).catch(() => {});
          } catch (_) {}
        }
        if (signalsInRef) {
          try { signalsInRef.remove().catch(() => {}); } catch (_) {}
        }
      }
      db = null;
      roomRef = null;
      hostRef = null;
      configRef = null;
      seatsRef = null;
      signalsInRef = null;
      hostData = null;
      isLocalHost = false;
      localSeat = -1;
      offlineFallback = false;
      seats = [null, null, null, null];
      emitRoomState();
    }

    return {
      join,
      leave,
      claimSeat,
      releaseLocalSeat,
      updateRoomConfig,
      sendToHost,
      sendToPeer,
      broadcastToPeers,
      isHost: () => isLocalHost,
      isOffline: () => offlineFallback,
      getLocalSeat: () => localSeat,
      getLocalUid: () => localUid,
      getPeerStates: getPeerStatesMap
    };
  }

  const api = { createRtcClient, RTC_CONFIG, HOST_STALE_MS };
  if (root) root.H2TraitBattleRtc = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
