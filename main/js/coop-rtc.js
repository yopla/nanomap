/*
 * SSSA — Mode Coop 2 joueurs via WebRTC DataChannel
 * Signalisation : Firebase Anonymous Auth + Realtime Database (ssaRooms/$roomId uniquement).
 * Chargement paresseux des SDK Firebase v10 ESM : zéro requête réseau en mode solo.
 */
(function () {
  "use strict";

  const FIREBASE_VERSION = "10.14.1";
  const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const ROOM_CODE_LEN = 5;
  const HEARTBEAT_MS = 8000;
  const ICE_SERVERS = [
    { urls: "stun:stun.l.google.com:19302" },
    { urls: "stun:stun1.l.google.com:19302" },
    { urls: "stun:stun2.l.google.com:19302" }
  ];

  let fbPromise = null;
  let fb = null; // { app, auth, db, mods: { authMod, dbMod } }
  let currentUid = null;

  const state = {
    status: "idle", // idle | initializing | waiting | joining | connecting | connected | disconnected | error
    role: null,     // host | guest | null
    roomId: "",
    isPublic: true,
    lobbyWarning: "",
    selfName: "Joueur",
    peerName: "Partenaire",
    peerOnline: false,
    lastPongAt: 0,
    error: ""
  };

  let pc = null;
  let dc = null;
  let unsubs = [];
  let roomRef = null;
  let lobbyRef = null;
  let lobbyListUnsub = null;
  let guestUidRef = null;
  let pendingCandidates = [];
  let heartbeatTimer = null;
  let cleanupInProgress = false;
  let sessionGen = 0;
  let lobbyWatchGen = 0;
  let connectingTimer = null;
  let listeners = new Set();

  function clearConnectingTimer() {
    if (connectingTimer) {
      clearTimeout(connectingTimer);
      connectingTimer = null;
    }
  }

  function startConnectingTimer(myGen) {
    clearConnectingTimer();
    connectingTimer = setTimeout(() => {
      if (myGen !== sessionGen || state.status !== "connecting") return;
      clearRtdbListeners();
      closePeerConnection();
      setStatus("error", { error: "Délai de connexion dépassé. Réessaie sur un autre réseau." });
    }, 25000);
  }

  function cleanName(name, maxLen = 24) {
    const s = String(name == null ? "" : name).replace(/[\r\n\t]/g, " ").trim();
    return (s || "Joueur").slice(0, maxLen);
  }

  function normalizeRoomId(code) {
    return String(code == null ? "" : code)
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, "")
      .slice(0, 12);
  }

  function generateRoomCode() {
    const arr = new Uint8Array(ROOM_CODE_LEN);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < ROOM_CODE_LEN; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    let out = "";
    for (let i = 0; i < ROOM_CODE_LEN; i++) {
      out += ROOM_ALPHABET[arr[i] % ROOM_ALPHABET.length];
    }
    return out;
  }

  function emit(type, detail) {
    const snap = getSnapshot();
    listeners.forEach((fn) => {
      try {
        fn(type, detail, snap);
      } catch (err) {
        console.error("[SSSA_COOP] listener error", err);
      }
    });
  }

  function setStatus(nextStatus, extra = {}) {
    state.status = nextStatus;
    if (extra.error !== undefined) state.error = extra.error;
    emit("status", { status: nextStatus, ...extra });
  }

  function getSnapshot() {
    return {
      status: state.status,
      role: state.role,
      roomId: state.roomId,
      isPublic: state.isPublic,
      lobbyWarning: state.lobbyWarning,
      selfName: state.selfName,
      peerName: state.peerName,
      peerOnline: state.peerOnline,
      connected: isConnected(),
      error: state.error,
      uid: currentUid
    };
  }

  function isConnected() {
    return Boolean(dc && dc.readyState === "open" && state.status === "connected");
  }

  function subscribe(fn) {
    if (typeof fn !== "function") return function () {};
    listeners.add(fn);
    return function () {
      listeners.delete(fn);
    };
  }

  function formatFirebaseError(err) {
    const code = String(err?.code || err?.message || "");
    if (/PERMISSION_DENIED|permission-denied/i.test(code)) {
      return "Accès Firebase refusé (PERMISSION_DENIED). Vérifie que les règles ssaRooms sont bien publiées et que l'auth anonyme est activée.";
    }
    if (/operation-not-allowed|admin-restricted-operation/i.test(code)) {
      return "Authentification anonyme désactivée dans Firebase (Authentication → Sign-in method → Anonymous).";
    }
    if (/unauthorized-domain/i.test(code)) {
      return "Domaine non autorisé dans Firebase (Authentication → Settings → Authorized domains).";
    }
    if (/network-request-failed/i.test(code)) {
      return "Erreur réseau lors de la connexion à Firebase.";
    }
    return err?.message || "Erreur de connexion Firebase/WebRTC.";
  }

  async function ensureFirebase() {
    if (fb && currentUid) return fb;
    if (fbPromise) return fbPromise;

    const cfg = window.SSSA_FIREBASE_CONFIG;
    if (!cfg || !cfg.apiKey || !cfg.databaseURL || !cfg.projectId) {
      throw new Error("Configuration Firebase introuvable (web/js/firebase-config.js).");
    }

    fbPromise = (async () => {
      const base = `https://www.gstatic.com/firebasejs/${FIREBASE_VERSION}`;
      const [appMod, authMod, dbMod] = await Promise.all([
        import(`${base}/firebase-app.js`),
        import(`${base}/firebase-auth.js`),
        import(`${base}/firebase-database.js`)
      ]);

      const existing = appMod.getApps().find((a) => a.name === "sssa-coop");
      const app = existing || appMod.initializeApp(cfg, "sssa-coop");
      const auth = authMod.getAuth(app);
      const db = dbMod.getDatabase(app);

      if (!auth.currentUser) {
        const cred = await authMod.signInAnonymously(auth);
        currentUid = cred.user.uid;
      } else {
        currentUid = auth.currentUser.uid;
      }

      fb = { app, auth, db, mods: { appMod, authMod, dbMod } };
      return fb;
    })();

    try {
      return await fbPromise;
    } catch (err) {
      fbPromise = null;
      throw new Error(formatFirebaseError(err));
    }
  }

  function clearHeartbeat() {
    if (heartbeatTimer) {
      clearInterval(heartbeatTimer);
      heartbeatTimer = null;
    }
  }

  function startHeartbeat() {
    clearHeartbeat();
    state.lastPongAt = Date.now();
    heartbeatTimer = setInterval(() => {
      if (dc && dc.readyState === "open") {
        send("ping", { t: Date.now() });
        if (Date.now() - state.lastPongAt > HEARTBEAT_MS * 3.5) {
          state.peerOnline = false;
          emit("status", { status: state.status });
        }
      }
    }, HEARTBEAT_MS);
  }

  function clearRtdbListeners() {
    for (const u of unsubs) {
      try {
        if (typeof u === "function") u();
      } catch (_) {}
    }
    unsubs = [];
  }

  function closePeerConnection() {
    clearHeartbeat();
    pendingCandidates = [];
    clearConnectingTimer();
    if (dc) {
      try {
        dc.onopen = null;
        dc.onclose = null;
        dc.onerror = null;
        dc.onmessage = null;
        dc.close();
      } catch (_) {}
      dc = null;
    }
    if (pc) {
      try {
        pc.onicecandidate = null;
        pc.ondatachannel = null;
        pc.onconnectionstatechange = null;
        pc.oniceconnectionstatechange = null;
        pc.close();
      } catch (_) {}
      pc = null;
    }
  }

  async function flushPendingCandidates() {
    if (!pc || !pc.remoteDescription || !pendingCandidates.length) return;
    const batch = pendingCandidates.splice(0, pendingCandidates.length);
    for (const cand of batch) {
      try {
        await pc.addIceCandidate(new RTCIceCandidate(cand));
      } catch (err) {
        console.warn("[SSSA_COOP] addIceCandidate failed", err);
      }
    }
  }

  function bindDataChannel(channel) {
    dc = channel;
    dc.onopen = async () => {
      clearConnectingTimer();
      state.peerOnline = true;
      state.lastPongAt = Date.now();
      state.error = "";
      state.lobbyWarning = "";
      if (state.role === "host") {
        await removeLobbyEntry();
      }
      startHeartbeat();
      setStatus("connected");
      send("hello", { name: state.selfName, role: state.role });
      emit("connected", { role: state.role, roomId: state.roomId, peerName: state.peerName });
      // Update room status to connected (best effort)
      if (fb && roomRef) {
        try {
          const { set, child } = fb.mods.dbMod;
          await set(child(roomRef, "status"), "connected");
        } catch (_) {}
      }
    };

    dc.onclose = () => {
      clearHeartbeat();
      clearConnectingTimer();
      state.peerOnline = false;
      if (!cleanupInProgress && state.status !== "idle" && state.status !== "disconnected") {
        clearRtdbListeners();
        setStatus("disconnected", { error: "La connexion avec le partenaire a été interrompue." });
        emit("disconnected", { roomId: state.roomId });
      }
    };

    dc.onerror = (ev) => {
      console.warn("[SSSA_COOP] DataChannel error", ev);
    };

    dc.onmessage = (ev) => {
      let parsed = null;
      try {
        parsed = JSON.parse(ev.data);
      } catch (_) {
        return;
      }
      if (!parsed || typeof parsed.type !== "string") return;
      state.lastPongAt = Date.now();
      if (!state.peerOnline) {
        state.peerOnline = true;
        emit("status", getSnapshot());
      }
      if (parsed.type === "ping") {
        send("pong", { t: parsed.payload?.t || Date.now() });
        return;
      }
      if (parsed.type === "pong") {
        return;
      }
      if (parsed.type === "hello") {
        if (parsed.payload?.name) {
          state.peerName = cleanName(parsed.payload.name, 24);
          emit("peer_updated", { peerName: state.peerName });
        }
        return;
      }
      emit("message", parsed);
    };
  }

  function createPeerConnection(onLocalCandidate) {
    const conn = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    conn.onicecandidate = (e) => {
      if (e.candidate && e.candidate.candidate) {
        onLocalCandidate({
          candidate: e.candidate.candidate,
          sdpMid: e.candidate.sdpMid || "",
          sdpMLineIndex: typeof e.candidate.sdpMLineIndex === "number" ? e.candidate.sdpMLineIndex : 0
        });
      }
    };
    conn.onconnectionstatechange = () => {
      const cs = conn.connectionState;
      if (cs === "failed" || cs === "disconnected" || cs === "closed") {
        const wasOnline = state.peerOnline;
        state.peerOnline = false;
        if (!cleanupInProgress && cs === "failed" && state.status !== "disconnected" && state.status !== "idle") {
          clearConnectingTimer();
          clearRtdbListeners();
          closePeerConnection();
          setStatus("disconnected", { error: "Connexion directe échouée (pare-feu ou réseau strict)." });
          emit("disconnected", { roomId: state.roomId });
        } else if (wasOnline && !cleanupInProgress) {
          emit("status", getSnapshot());
        }
      }
    };
    return conn;
  }

  function send(type, payload = {}) {
    if (!dc || dc.readyState !== "open") return false;
    try {
      dc.send(JSON.stringify({ type, payload, ts: Date.now() }));
      return true;
    } catch (err) {
      console.warn("[SSSA_COOP] send failed", err);
      return false;
    }
  }

  async function removeLobbyEntry() {
    const refToDrop = lobbyRef;
    lobbyRef = null;
    if (fb && refToDrop) {
      const { remove, onDisconnect } = fb.mods.dbMod;
      try {
        await onDisconnect(refToDrop).cancel().catch(() => {});
        await remove(refToDrop).catch(() => {});
      } catch (_) {}
    }
  }

  function stopWatchingPublicRooms() {
    if (typeof lobbyListUnsub === "function") {
      try { lobbyListUnsub(); } catch (_) {}
    }
    lobbyListUnsub = null;
  }

  async function watchPublicRooms(onList, onError) {
    stopWatchingPublicRooms();
    const myWatchGen = ++lobbyWatchGen;
    try {
      const ctx = await ensureFirebase();
      if (myWatchGen !== lobbyWatchGen) return stopWatchingPublicRooms;
      const { ref, onValue } = ctx.mods.dbMod;
      const listRef = ref(ctx.db, "ssaLobby");
      const unsub = onValue(listRef, (snap) => {
        if (myWatchGen !== lobbyWatchGen) return;
        const now = Date.now();
        const maxAgeMs = 2 * 60 * 60 * 1000;
        const rooms = [];
        if (snap.exists()) {
          const raw = snap.val() || {};
          for (const [rawRoomId, item] of Object.entries(raw)) {
            const roomId = normalizeRoomId(rawRoomId);
            if (roomId.length < 4) continue;
            if (!item || typeof item !== "object") continue;
            if (!item.hostUid || !item.hostName) continue;
            const createdAt = typeof item.createdAt === "number" ? item.createdAt : 0;
            if (createdAt && (now - createdAt > maxAgeMs)) continue;
            rooms.push({
              roomId,
              hostUid: String(item.hostUid),
              hostName: cleanName(item.hostName, 24),
              catType: String(item.catType || "random").slice(0, 32),
              universe: item.universe ? String(item.universe).slice(0, 16) : "",
              useChars: Boolean(item.useChars),
              createdAt,
              isSelf: item.hostUid === currentUid
            });
          }
        }
        rooms.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        if (typeof onList === "function") onList(rooms);
      }, (err) => {
        if (myWatchGen !== lobbyWatchGen) return;
        const msg = /PERMISSION_DENIED|permission-denied/i.test(String(err?.code || err?.message || ""))
          ? "Liste publique indisponible pour le moment (rejoins par code)."
          : formatFirebaseError(err);
        if (typeof onError === "function") onError(msg);
      });
      if (myWatchGen !== lobbyWatchGen) {
        try { unsub(); } catch (_) {}
        return stopWatchingPublicRooms;
      }
      lobbyListUnsub = unsub;
      return stopWatchingPublicRooms;
    } catch (err) {
      if (myWatchGen === lobbyWatchGen && typeof onError === "function") onError(formatFirebaseError(err));
      return stopWatchingPublicRooms;
    }
  }

  async function leaveRoom(silent = false) {
    sessionGen++;
    cleanupInProgress = true;
    clearConnectingTimer();
    clearRtdbListeners();
    closePeerConnection();
    const prevRole = state.role;
    const prevRoomRef = roomRef;
    const prevGuestUidRef = guestUidRef;
    roomRef = null;
    guestUidRef = null;

    state.role = null;
    state.roomId = "";
    state.lobbyWarning = "";
    state.peerName = "Partenaire";
    state.peerOnline = false;
    state.error = "";
    if (!silent) {
      setStatus("idle");
    } else {
      state.status = "idle";
    }

    const myGen = sessionGen;
    await removeLobbyEntry();

    if (fb) {
      const { remove, onDisconnect } = fb.mods.dbMod;
      try {
        if (prevRole === "host" && prevRoomRef) {
          await onDisconnect(prevRoomRef).cancel().catch(() => {});
          await remove(prevRoomRef).catch(() => {});
        } else if (prevRole === "guest" && prevGuestUidRef) {
          await onDisconnect(prevGuestUidRef).cancel().catch(() => {});
          await remove(prevGuestUidRef).catch(() => {});
        }
      } catch (_) {}
    }

    if (myGen === sessionGen) cleanupInProgress = false;
  }

  async function createRoom({ hostName, config, isPublic = true }) {
    stopWatchingPublicRooms();
    await leaveRoom(true);
    const myGen = ++sessionGen;
    state.role = "host";
    state.isPublic = isPublic !== false;
    state.lobbyWarning = "";
    state.selfName = cleanName(hostName, 24);
    state.peerName = "Partenaire";
    state.error = "";
    setStatus("initializing");

    try {
      const ctx = await ensureFirebase();
      if (myGen !== sessionGen) return null;
      const { ref, get, set, push, child, remove, onValue, onChildAdded, onDisconnect, serverTimestamp } = ctx.mods.dbMod;

      // Pick an unused room code
      let code = "";
      for (let attempt = 0; attempt < 6; attempt++) {
        const candidate = generateRoomCode();
        const checkSnap = await get(ref(ctx.db, `ssaRooms/${candidate}`));
        if (myGen !== sessionGen) return null;
        if (!checkSnap.exists()) {
          code = candidate;
          break;
        }
      }
      if (!code) {
        throw new Error("Impossible de générer un code de salon libre. Réessaie.");
      }

      state.roomId = code;
      roomRef = ref(ctx.db, `ssaRooms/${code}`);

      const hostCandidatesRef = child(roomRef, "hostCandidates");
      let roomCreated = false;
      const pendingHostCandidates = [];
      pc = createPeerConnection((cand) => {
        if (myGen !== sessionGen || !roomRef || state.status === "idle") return;
        if (!roomCreated) {
          pendingHostCandidates.push(cand);
          return;
        }
        push(hostCandidatesRef, cand).catch(() => {});
      });

      const channel = pc.createDataChannel("ssa-coop", { ordered: true });
      bindDataChannel(channel);

      const offer = await pc.createOffer();
      if (myGen !== sessionGen) return null;
      await pc.setLocalDescription(offer);
      if (myGen !== sessionGen) return null;

      const configJson = JSON.stringify(config || {});
      if (configJson.length > 2048) {
        throw new Error("Configuration de partie trop volumineuse.");
      }

      await set(roomRef, {
        hostUid: currentUid,
        createdAt: serverTimestamp(),
        status: "waiting",
        hostName: state.selfName,
        config: configJson,
        offer: { type: "offer", sdp: offer.sdp }
      });
      if (myGen !== sessionGen) {
        await remove(roomRef).catch(() => {});
        return null;
      }
      roomCreated = true;
      while (pendingHostCandidates.length) {
        push(hostCandidatesRef, pendingHostCandidates.shift()).catch(() => {});
      }

      // Auto-cleanup if host closes the tab
      await onDisconnect(roomRef).remove().catch(() => {});

      // Publish to public lobby only when room is public (default)
      if (state.isPublic) {
        try {
          lobbyRef = ref(ctx.db, `ssaLobby/${code}`);
          await set(lobbyRef, {
            hostUid: currentUid,
            hostName: state.selfName,
            catType: String(config?.catType || "random").slice(0, 32),
            universe: String(config?.universe || "").slice(0, 16),
            useChars: Boolean(config?.useChars),
            createdAt: serverTimestamp()
          });
          if (myGen !== sessionGen) {
            await removeLobbyEntry();
            return null;
          }
          await onDisconnect(lobbyRef).remove().catch(() => {});
        } catch (lobbyErr) {
          lobbyRef = null;
          state.lobbyWarning = "Salon créé par code uniquement (liste publique indisponible).";
          console.warn("[SSSA_COOP] public lobby publish failed", lobbyErr);
        }
      }

      setStatus("waiting", { roomId: code });

      // Watch guest name
      const guestNameRef = child(roomRef, "guestName");
      unsubs.push(onValue(guestNameRef, (snap) => {
        if (myGen !== sessionGen) return;
        if (snap.exists() && snap.val()) {
          state.peerName = cleanName(snap.val(), 24);
          emit("peer_updated", { peerName: state.peerName });
        }
      }));

      // Watch WebRTC answer from guest
      let answerApplied = false;
      const answerRef = child(roomRef, "answer");
      unsubs.push(onValue(answerRef, async (snap) => {
        if (myGen !== sessionGen || answerApplied || !snap.exists() || !pc) return;
        const ans = snap.val();
        if (!ans || ans.type !== "answer" || typeof ans.sdp !== "string") return;
        answerApplied = true;
        await removeLobbyEntry();
        if (myGen !== sessionGen) return;
        setStatus("connecting");
        startConnectingTimer(myGen);
        try {
          await pc.setRemoteDescription(new RTCSessionDescription({ type: "answer", sdp: ans.sdp }));
          await flushPendingCandidates();
        } catch (err) {
          clearConnectingTimer();
          console.error("[SSSA_COOP] host setRemoteDescription failed", err);
          setStatus("error", { error: "Échec de la négociation réseau (réponse invalide)." });
        }
      }));

      // Watch ICE candidates from guest
      const guestCandidatesRef = child(roomRef, "guestCandidates");
      unsubs.push(onChildAdded(guestCandidatesRef, async (snap) => {
        if (myGen !== sessionGen) return;
        const val = snap.val();
        if (!val || typeof val.candidate !== "string" || !pc) return;
        if (pc.remoteDescription) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(val));
          } catch (err) {
            console.warn("[SSSA_COOP] host addIceCandidate failed", err);
          }
        } else {
          pendingCandidates.push(val);
        }
      }));

      return { roomId: code };
    } catch (err) {
      if (myGen !== sessionGen) return null;
      await leaveRoom(true);
      const msg = formatFirebaseError(err);
      setStatus("error", { error: msg });
      throw new Error(msg);
    }
  }

  async function joinRoom({ roomId, guestName }) {
    stopWatchingPublicRooms();
    const code = normalizeRoomId(roomId);
    if (code.length < 4 || code.length > 12) {
      throw new Error("Code de salon invalide (4 à 12 caractères).");
    }

    await leaveRoom(true);
    const myGen = ++sessionGen;
    state.role = "guest";
    state.roomId = code;
    state.selfName = cleanName(guestName, 24);
    state.peerName = "Partenaire";
    state.error = "";
    setStatus("joining", { roomId: code });

    try {
      const ctx = await ensureFirebase();
      if (myGen !== sessionGen) return null;
      const { ref, get, set, push, child, onChildAdded, onDisconnect } = ctx.mods.dbMod;

      roomRef = ref(ctx.db, `ssaRooms/${code}`);
      const snap = await get(roomRef);
      if (myGen !== sessionGen) return null;
      if (!snap.exists()) {
        throw new Error(`Salon « ${code} » introuvable ou expiré.`);
      }
      const room = snap.val();
      if (!room.offer || room.offer.type !== "offer" || typeof room.offer.sdp !== "string") {
        throw new Error("Ce salon n'est pas prêt.");
      }
      if (room.hostUid === currentUid) {
        throw new Error("Tu ne peux pas rejoindre ton propre salon depuis la même session.");
      }
      if (room.guestUid && room.guestUid !== currentUid) {
        throw new Error("Ce salon est déjà complet (2 joueurs connectés).");
      }

      if (room.hostName) {
        state.peerName = cleanName(room.hostName, 24);
      }

      let hostConfig = null;
      if (room.config) {
        try {
          hostConfig = JSON.parse(room.config);
        } catch (_) {}
      }

      // CRITICAL 2-step write required by ssaRooms RTDB security rules:
      // 1) Write guestUid FIRST so guestName, status, answer and guestCandidates rules authorize us.
      guestUidRef = child(roomRef, "guestUid");
      try {
        await set(guestUidRef, currentUid);
      } catch (joinErr) {
        if (/PERMISSION_DENIED|permission-denied/i.test(String(joinErr?.code || joinErr?.message || ""))) {
          throw new Error("Ce salon vient d'être rejoint par un autre joueur.");
        }
        throw joinErr;
      }
      if (myGen !== sessionGen) return null;
      await onDisconnect(guestUidRef).remove().catch(() => {});

      // 2) Now write guestName and status
      await set(child(roomRef, "guestName"), state.selfName);
      await set(child(roomRef, "status"), "connecting");
      if (myGen !== sessionGen) return null;

      setStatus("connecting", { roomId: code });
      startConnectingTimer(myGen);

      const guestCandidatesRef = child(roomRef, "guestCandidates");
      pc = createPeerConnection((cand) => {
        if (myGen !== sessionGen || !roomRef || state.status === "idle") return;
        push(guestCandidatesRef, cand).catch(() => {});
      });

      pc.ondatachannel = (ev) => {
        bindDataChannel(ev.channel);
      };

      await pc.setRemoteDescription(new RTCSessionDescription({ type: "offer", sdp: room.offer.sdp }));
      if (myGen !== sessionGen) return null;

      // Start listening for host ICE candidates before writing answer
      const hostCandidatesRef = child(roomRef, "hostCandidates");
      unsubs.push(onChildAdded(hostCandidatesRef, async (cSnap) => {
        if (myGen !== sessionGen) return;
        const val = cSnap.val();
        if (!val || typeof val.candidate !== "string" || !pc) return;
        if (pc.remoteDescription) {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(val));
          } catch (err) {
            console.warn("[SSSA_COOP] guest addIceCandidate failed", err);
          }
        } else {
          pendingCandidates.push(val);
        }
      }));

      await flushPendingCandidates();
      if (myGen !== sessionGen) return null;

      const answer = await pc.createAnswer();
      if (myGen !== sessionGen) return null;
      await pc.setLocalDescription(answer);
      if (myGen !== sessionGen) return null;
      await set(child(roomRef, "answer"), { type: "answer", sdp: answer.sdp });

      return { roomId: code, hostName: state.peerName, config: hostConfig };
    } catch (err) {
      if (myGen !== sessionGen) return null;
      await leaveRoom(true);
      const msg = formatFirebaseError(err);
      setStatus("error", { error: msg });
      throw new Error(msg);
    }
  }

  window.SSSA_COOP = {
    createRoom,
    joinRoom,
    leaveRoom,
    watchPublicRooms,
    stopWatchingPublicRooms,
    send,
    subscribe,
    getSnapshot,
    isConnected,
    normalizeRoomId,
    cleanName
  };
})();
