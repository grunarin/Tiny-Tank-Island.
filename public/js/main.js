/**
 * Main client orchestrator — WebSocket multiplayer, Lobby, HUD, Vocab Quiz,
 * Fullscreen 9:16 portrait toggle, Audio & Hit Vibration/Shake.
 */

import { GameScene } from "./scene.js";
import { InputController } from "./controls.js";
import { sound } from "./audio.js";

// Preview map config so the sunny Low-Poly Island renders right behind the title screen!
const PREVIEW_MAP_CONFIG = {
  islandRadius: 51.0,
  fortresses: {
    A: { x: 0, z: 35.5, towerZ: 42.0, captureRadius: 7.6, color: "#ff4d5a", name: "ป้อมทีมแดง" },
    B: { x: 0, z: -35.5, towerZ: -42.0, captureRadius: 7.6, color: "#2f8bff", name: "ป้อมทีมน้ำเงิน" },
  },
  obstacles: [
    { x: 0, z: 42.0, r: 4.2, kind: "fortress_A" },
    { x: 0, z: -42.0, r: 4.2, kind: "fortress_B" },
    { x: -8.5, z: -8.5, r: 2.4, kind: "ruin" },
    { x: 8.5, z: -8.5, r: 2.4, kind: "ruin" },
    { x: -8.5, z: 8.5, r: 2.4, kind: "ruin" },
    { x: 8.5, z: 8.5, r: 2.4, kind: "ruin" },
    { x: -23.0, z: 0.0, r: 3.4, kind: "rock_palm" },
    { x: 22.5, z: 0.0, r: 4.2, kind: "stone_305" },
    { x: -19.5, z: 17.5, r: 2.8, kind: "palm_cluster" },
    { x: 19.5, z: 17.5, r: 2.8, kind: "palm_cluster" },
    { x: -19.5, z: -17.5, r: 2.8, kind: "palm_cluster" },
    { x: 19.5, z: -17.5, r: 2.8, kind: "palm_cluster" },
    { x: -34.0, z: 12.0, r: 2.7, kind: "rock" },
    { x: 34.0, z: 12.0, r: 2.7, kind: "rock" },
    { x: -34.0, z: -12.0, r: 2.7, kind: "rock" },
    { x: 34.0, z: -12.0, r: 2.7, kind: "rock" },
    { x: -11.5, z: 26.5, r: 2.2, kind: "barricade" },
    { x: 11.5, z: 26.5, r: 2.2, kind: "barricade" },
    { x: -11.5, z: -26.5, r: 2.2, kind: "barricade" },
    { x: 11.5, z: -26.5, r: 2.2, kind: "barricade" },
  ],
  cratePads: [
    { x: 0, z: 0 },
    { x: -15.5, z: 0 },
    { x: 15.5, z: 0 },
    { x: -31.0, z: 0 },
    { x: 31.0, z: 0 },
    { x: 0, z: 17.5 },
    { x: 0, z: -17.5 },
    { x: -25.0, z: 16.0 },
    { x: 25.0, z: 16.0 },
    { x: -25.0, z: -16.0 },
    { x: 25.0, z: -16.0 },
  ],
};

// DOM References
const $ = (id) => document.getElementById(id);

const gameShell = $("game-shell");
const canvas = $("game-canvas");
const minimapCanvas = $("minimap-canvas");
const hitVignette = $("hit-vignette");
const toastEl = $("toast");

const btnSound = $("btn-sound");
const btnFullscreen = $("btn-fullscreen");

const screenHome = $("screen-home");
const screenLobby = $("screen-lobby");
const hudLayer = $("hud-layer");

const inputName = $("input-name");
const inputRoomCode = $("input-room-code");
const pickTeamA = $("pick-team-a");
const pickTeamB = $("pick-team-b");
const btnCreateRoom = $("btn-create-room");
const btnJoinRoom = $("btn-join-room");

const lobbyRoomCode = $("lobby-room-code");
const btnCopyCode = $("btn-copy-code");
const btnCopyLink = $("btn-copy-link");
const countTeamA = $("count-team-a");
const countTeamB = $("count-team-b");
const listTeamA = $("list-team-a");
const listTeamB = $("list-team-b");
const btnSwitchA = $("btn-switch-a");
const btnSwitchB = $("btn-switch-b");
const chkFillBots = $("chk-fill-bots");
const botToggleRow = $("bot-toggle-row");
const lobbyVocabStatus = $("lobby-vocab-status");
const btnOpenVocab = $("btn-open-vocab");
const vocabModal = $("vocab-modal");
const btnCloseVocab = $("btn-close-vocab");
const inputCustomVocab = $("input-custom-vocab");
const vocabParseCount = $("vocab-parse-count");
const btnVocabSample = $("btn-vocab-sample");
const btnVocabClear = $("btn-vocab-clear");
const btnVocabDefault = $("btn-vocab-default");
const btnVocabSave = $("btn-vocab-save");
const btnStartGame = $("btn-start-game");
const waitingHostMsg = $("waiting-host-msg");
const btnLeaveRoom = $("btn-leave-room");

const capAText = $("cap-a-text");
const capBText = $("cap-b-text");
const capABar = $("cap-a-bar");
const capBBar = $("cap-b-bar");
const aliveTeamA = $("alive-team-a");
const aliveTeamB = $("alive-team-b");
const hudTeamPill = $("hud-team-pill");
const hudLivesPill = $("hud-lives-pill");
const hudRoomMini = $("hud-room-mini");
const hudHpText = $("hud-hp-text");
const hudHpBar = $("hud-hp-bar");
const hudAmmoPips = $("hud-ammo-pips");
const hudAmmoText = $("hud-ammo-text");
const fireAmmoBadge = $("fire-ammo-badge");
const btnFire = $("btn-fire");
const controlsDock = $("controls-dock");
const spectatorBanner = $("spectator-banner");
const battleBanner = $("battle-banner");

const quizModal = $("quiz-modal");
const quizBadge = $("quiz-badge");
const quizTimerText = $("quiz-timer-text");
const quizTimerBar = $("quiz-timer-bar");
const quizWord = $("quiz-word");
const quizPhonetic = $("quiz-phonetic");
const btnSpeakWord = $("btn-speak-word");
const quizChoices = $("quiz-choices");
const quizFeedback = $("quiz-feedback");

const respawnOverlay = $("respawn-overlay");
const respawnTimer = $("respawn-timer");
const respawnLivesLeft = $("respawn-lives-left");

const gameoverModal = $("gameover-modal");
const winnerTitle = $("winner-title");
const winnerSub = $("winner-sub");
const scoreboardList = $("scoreboard-list");
const btnPlayAgain = $("btn-play-again");
const btnBackLobby = $("btn-back-lobby");
const gameoverWaitMsg = $("gameover-wait-msg");

// Client state
let ws = null;
let selectedTeam = "A";
let myPlayerId = null;
let currentRoomCode = "";
let isHost = false;
let inGame = false;
let myAmmo = 5;
let activeQuiz = null;
let lastServerCustomVocabRaw = "";
let quizTimerInterval = null;
let toastTimer = null;
let bannerTimer = null;
let inputTimer = null;

// Initialize 3D Scene & Controls
const gameScene = new GameScene(canvas, minimapCanvas);
gameScene.buildMap(PREVIEW_MAP_CONFIG);

const controls = new InputController(
  $("joystick-base"),
  $("joystick-knob"),
  btnFire,
  () => {
    sound.unlock();
    if (inGame && myAmmo <= 0) {
      sound.playEmptyClick();
      showBanner("💣 กระสุนหมด! ขับรถไปชนลังกระสุนเพื่อตอบคำศัพท์เติมกระสุน");
    }
  },
  () => {
    // Immediate zero-latency stop when finger/key is released!
    if (inGame) {
      sendWs({ type: "input", move: 0, steer: 0, shoot: false });
    }
  }
);

// Check URL ?room=XXXX parameter for direct friend invite link!
const urlParams = new URLSearchParams(window.location.search);
const inviteRoom = urlParams.get("room");
if (inviteRoom) {
  inputRoomCode.value = inviteRoom.toUpperCase().slice(0, 6);
}

// Restore last player name
const savedName = localStorage.getItem("tinytank_name");
if (savedName) inputName.value = savedName;

// ---------------------------------------------------------------------------
// Utility UI Helpers
// ---------------------------------------------------------------------------
function showToast(msg, duration = 2200) {
  toastEl.textContent = msg;
  toastEl.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.add("hidden"), duration);
}

function showBanner(msg, duration = 2600) {
  battleBanner.textContent = msg;
  battleBanner.classList.remove("hidden");
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => battleBanner.classList.add("hidden"), duration);
}

function triggerHitFeedback() {
  hitVignette.classList.add("flash");
  gameShell.classList.remove("shaking");
  void gameShell.offsetWidth;
  gameShell.classList.add("shaking");
  setTimeout(() => hitVignette.classList.remove("flash"), 180);
  setTimeout(() => gameShell.classList.remove("shaking"), 260);
}

async function copyText(text, successMsg) {
  try {
    await navigator.clipboard.writeText(text);
    sound.playClick();
    showToast(successMsg);
  } catch {
    // Fallback for HTTP / older mobile browsers
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      sound.playClick();
      showToast(successMsg);
    } catch {
      showToast(`คัดลอกเอง: ${text}`, 3500);
    }
    ta.remove();
  }
}

// ---------------------------------------------------------------------------
// Fullscreen & Sound Toggle
// ---------------------------------------------------------------------------
btnSound.addEventListener("click", () => {
  const muted = sound.toggleMute();
  btnSound.textContent = muted ? "🔇" : "🔊";
  if (!muted) sound.playClick();
});

function updateFullscreenButton() {
  const isFs = !!document.fullscreenElement || gameShell.classList.contains("pseudo-fullscreen");
  btnFullscreen.textContent = isFs ? "✕ ย่อจอ" : "⛶ เต็มจอ";
  setTimeout(() => gameScene.resize(), 80);
}

btnFullscreen.addEventListener("click", async () => {
  sound.unlock();
  sound.playClick();
  const isNativeFs = !!document.fullscreenElement;
  if (isNativeFs) {
    await document.exitFullscreen().catch(() => {});
    gameShell.classList.remove("pseudo-fullscreen");
    updateFullscreenButton();
    return;
  }
  if (gameShell.classList.contains("pseudo-fullscreen")) {
    gameShell.classList.remove("pseudo-fullscreen");
    updateFullscreenButton();
    return;
  }
  if (gameShell.requestFullscreen) {
    try {
      await gameShell.requestFullscreen();
    } catch {
      gameShell.classList.add("pseudo-fullscreen");
    }
  } else {
    gameShell.classList.add("pseudo-fullscreen");
  }
  updateFullscreenButton();
});

document.addEventListener("fullscreenchange", updateFullscreenButton);
window.addEventListener("resize", () => gameScene.resize());

// ---------------------------------------------------------------------------
// Home Screen Interactions
// ---------------------------------------------------------------------------
function selectTeam(team) {
  selectedTeam = team;
  pickTeamA.classList.toggle("selected", team === "A");
  pickTeamB.classList.toggle("selected", team === "B");
  sound.playClick();
}

pickTeamA.addEventListener("click", () => selectTeam("A"));
pickTeamB.addEventListener("click", () => selectTeam("B"));

function getPlayerName() {
  const raw = inputName.value.trim();
  const name = raw || `นักรบจิ๋ว${Math.floor(10 + Math.random() * 89)}`;
  localStorage.setItem("tinytank_name", name);
  return name;
}

function connectAndSend(firstMessage) {
  sound.unlock();
  sound.playClick();

  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(firstMessage));
    return;
  }

  const proto = window.location.protocol === "https:" ? "wss:" : "ws:";
  const wsUrl = `${proto}//${window.location.host}/ws`;
  ws = new WebSocket(wsUrl);

  ws.onopen = () => {
    ws.send(JSON.stringify(firstMessage));
  };

  ws.onmessage = (event) => {
    let msg;
    try {
      msg = JSON.parse(event.data);
    } catch {
      return;
    }
    handleServerMessage(msg);
  };

  ws.onclose = () => {
    if (inGame || !screenLobby.classList.contains("hidden")) {
      showToast("การเชื่อมต่อถูกตัด กรุณาเข้าห้องใหม่");
      resetToHome();
    }
  };

  ws.onerror = () => {
    showToast("เชื่อมต่อเซิร์ฟเวอร์ไม่สำเร็จ กรุณาลองใหม่");
  };
}

function sendWs(payload) {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

btnCreateRoom.addEventListener("click", () => {
  connectAndSend({
    type: "create_room",
    name: getPlayerName(),
    team: selectedTeam,
  });
});

btnJoinRoom.addEventListener("click", () => {
  const code = inputRoomCode.value.trim().toUpperCase();
  if (!code) {
    showToast("กรุณากรอกรหัสห้องของเพื่อนก่อนนะ");
    inputRoomCode.focus();
    return;
  }
  connectAndSend({
    type: "join_room",
    roomCode: code,
    name: getPlayerName(),
    team: selectedTeam,
  });
});

inputRoomCode.addEventListener("keydown", (e) => {
  if (e.key === "Enter") btnJoinRoom.click();
});

// ---------------------------------------------------------------------------
// Lobby Interactions (Copy Code, Copy Link, Team Switch, Start)
// ---------------------------------------------------------------------------
btnCopyCode.addEventListener("click", () => {
  if (!currentRoomCode) return;
  copyText(currentRoomCode, `คัดลอกรหัสห้อง ${currentRoomCode} แล้ว!`);
});

btnCopyLink.addEventListener("click", () => {
  if (!currentRoomCode) return;
  const shareUrl = `${window.location.origin}${window.location.pathname}?room=${currentRoomCode}`;
  copyText(shareUrl, "คัดลอกลิงก์ชวนเพื่อนแล้ว! ส่งให้เพื่อนได้เลย");
});

btnSwitchA.addEventListener("click", () => {
  sound.playClick();
  sendWs({ type: "switch_team", team: "A" });
});

btnSwitchB.addEventListener("click", () => {
  sound.playClick();
  sendWs({ type: "switch_team", team: "B" });
});

chkFillBots.addEventListener("change", () => {
  sendWs({ type: "toggle_bots", fillBots: chkFillBots.checked });
});

// ---------------------------------------------------------------------------
// Host Custom Vocabulary Editor
// ---------------------------------------------------------------------------
const SAMPLE_CUSTOM_VOCAB = [
  "Environment = สิ่งแวดล้อม",
  "Pollution = มลพิษ",
  "Recycle = นำกลับมาใช้ใหม่",
  "Conserve = อนุรักษ์",
  "Ecosystem = ระบบนิเวศ",
  "Climate = สภาพภูมิอากาศ",
  "Energy = พลังงาน",
  "Wildlife = สัตว์ป่า",
].join("\n");

function countValidVocabLines(text) {
  let count = 0;
  for (const rawLine of (text || "").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    for (const sep of ["\t", "=", ":", " - ", ","]) {
      const idx = line.indexOf(sep);
      if (idx > 0 && idx < line.length - sep.length) {
        const w = line.slice(0, idx).trim();
        const m = line.slice(idx + sep.length).trim();
        if (w && m) count++;
        break;
      }
    }
  }
  return count;
}

function updateVocabCountPreview() {
  const n = countValidVocabLines(inputCustomVocab.value);
  vocabParseCount.textContent = `ตรวจพบ ${n} คำ`;
  vocabParseCount.style.color = n > 0 ? "#0ca678" : "#d9480f";
}

btnOpenVocab.addEventListener("click", () => {
  sound.playClick();
  const saved = lastServerCustomVocabRaw || localStorage.getItem("tinytank_custom_vocab") || "";
  inputCustomVocab.value = saved;
  updateVocabCountPreview();
  vocabModal.classList.remove("hidden");
  inputCustomVocab.focus();
});

btnCloseVocab.addEventListener("click", () => {
  sound.playClick();
  vocabModal.classList.add("hidden");
});

inputCustomVocab.addEventListener("input", updateVocabCountPreview);

btnVocabSample.addEventListener("click", () => {
  sound.playClick();
  inputCustomVocab.value = SAMPLE_CUSTOM_VOCAB;
  updateVocabCountPreview();
});

btnVocabClear.addEventListener("click", () => {
  sound.playClick();
  inputCustomVocab.value = "";
  updateVocabCountPreview();
});

btnVocabDefault.addEventListener("click", () => {
  sound.playClick();
  sendWs({ type: "set_custom_vocab", mode: "default", rawText: "" });
  vocabModal.classList.add("hidden");
});

btnVocabSave.addEventListener("click", () => {
  sound.playClick();
  const raw = inputCustomVocab.value.trim();
  const n = countValidVocabLines(raw);
  if (n === 0) {
    showToast("⚠️ กรุณาพิมพ์คำศัพท์อย่างน้อย 1 คำ (เช่น Apple = แอปเปิล)");
    return;
  }
  localStorage.setItem("tinytank_custom_vocab", raw);
  sendWs({ type: "set_custom_vocab", mode: "custom", rawText: raw });
  vocabModal.classList.add("hidden");
});

btnStartGame.addEventListener("click", () => {
  sound.unlock();
  sound.playClick();
  sendWs({ type: "start_game" });
});

btnLeaveRoom.addEventListener("click", () => {
  sound.playClick();
  if (ws) ws.close();
  resetToHome();
});

btnPlayAgain.addEventListener("click", () => {
  sound.playClick();
  sendWs({ type: "start_game" });
});

btnBackLobby.addEventListener("click", () => {
  sound.playClick();
  sendWs({ type: "back_to_lobby" });
});

function resetToHome() {
  inGame = false;
  stopInputLoop();
  closeQuizModal();
  vocabModal.classList.add("hidden");
  gameoverModal.classList.add("hidden");
  respawnOverlay.classList.add("hidden");
  spectatorBanner.classList.add("hidden");
  controlsDock.classList.remove("hidden");
  hudLayer.classList.add("hidden");
  screenLobby.classList.add("hidden");
  screenHome.classList.remove("hidden");
  gameScene.localPlayerId = null;
}

// ---------------------------------------------------------------------------
// Server Message Handling
// ---------------------------------------------------------------------------
function handleServerMessage(msg) {
  switch (msg.type) {
    case "error":
      showToast(`⚠️ ${msg.message}`, 3000);
      break;

    case "toast":
      showToast(msg.message);
      break;

    case "joined":
      myPlayerId = msg.playerId;
      currentRoomCode = msg.roomCode;
      if (msg.mapConfig) {
        gameScene.buildMap(msg.mapConfig);
      }
      lobbyRoomCode.textContent = currentRoomCode;
      hudRoomMini.textContent = `#${currentRoomCode}`;
      // Update URL cleanly without reloading so refresh/sharing is easy
      const newUrl = `${window.location.pathname}?room=${currentRoomCode}`;
      window.history.replaceState({}, "", newUrl);
      screenHome.classList.add("hidden");
      screenLobby.classList.remove("hidden");
      showToast(`เข้าห้อง ${currentRoomCode} สำเร็จ!`);
      break;

    case "lobby_update":
      renderLobby(msg);
      if (msg.status === "lobby") {
        inGame = false;
        stopInputLoop();
        closeQuizModal();
        gameoverModal.classList.add("hidden");
        respawnOverlay.classList.add("hidden");
        hudLayer.classList.add("hidden");
        screenLobby.classList.remove("hidden");
      }
      break;

    case "match_started":
      startMatchView();
      break;

    case "state":
      if (!inGame) startMatchView();
      gameScene.syncState(msg, myPlayerId);
      updateHud(msg);
      if (Array.isArray(msg.events)) {
        for (const ev of msg.events) {
          handleGameEvent(ev);
        }
      }
      break;

    case "quiz_start":
      openQuizModal(msg);
      break;

    case "quiz_result":
      showQuizResult(msg);
      break;

    case "quiz_cancel":
      closeQuizModal();
      break;

    case "game_over":
      showGameOver(msg);
      break;
  }
}

function renderLobby(msg) {
  isHost = msg.hostId === myPlayerId;
  lobbyRoomCode.textContent = msg.roomCode;
  chkFillBots.checked = !!msg.fillBots;
  chkFillBots.disabled = !isHost;
  botToggleRow.style.opacity = isHost ? "1" : "0.75";

  btnStartGame.classList.toggle("hidden", !isHost);
  waitingHostMsg.classList.toggle("hidden", isHost);
  btnOpenVocab.classList.toggle("hidden", !isHost);

  lastServerCustomVocabRaw = msg.customVocabRaw || "";
  if (msg.vocabMode === "custom") {
    lobbyVocabStatus.textContent = `คำศัพท์ที่กำหนดเอง (${msg.vocabCount} คำ)`;
  } else {
    lobbyVocabStatus.textContent = `คำศัพท์มาตรฐาน (${msg.vocabCount || 85} คำ)`;
  }

  const teamA = msg.players.filter((p) => p.team === "A");
  const teamB = msg.players.filter((p) => p.team === "B");
  countTeamA.textContent = `${teamA.length}/3`;
  countTeamB.textContent = `${teamB.length}/3`;

  const renderSlots = (ul, members) => {
    ul.innerHTML = "";
    for (let i = 0; i < 3; i++) {
      const li = document.createElement("li");
      const p = members[i];
      if (p) {
        li.className = "slot-item" + (p.id === myPlayerId ? " me" : "");
        li.textContent = `${p.isHost ? "👑 " : "🚜 "}${p.name}`;
      } else {
        li.className = "slot-item empty";
        li.textContent = msg.fillBots ? "🤖 บอท (ว่าง)" : "รอผู้เล่น...";
      }
      ul.appendChild(li);
    }
  };
  renderSlots(listTeamA, teamA);
  renderSlots(listTeamB, teamB);
}

function startMatchView() {
  inGame = true;
  closeQuizModal();
  vocabModal.classList.add("hidden");
  gameoverModal.classList.add("hidden");
  respawnOverlay.classList.add("hidden");
  spectatorBanner.classList.add("hidden");
  controlsDock.classList.remove("hidden");
  screenHome.classList.add("hidden");
  screenLobby.classList.add("hidden");
  hudLayer.classList.remove("hidden");
  gameScene.resize();
  startInputLoop();
  showBanner("🏁 บุกชิงป้อมอีกฝ่ายให้ครบ 100%!", 3200);
}

function startInputLoop() {
  stopInputLoop();
  inputTimer = setInterval(() => {
    if (!inGame || activeQuiz) return;
    const inp = controls.readState();
    sendWs({
      type: "input",
      move: Number(inp.move.toFixed(2)),
      steer: Number(inp.steer.toFixed(2)),
      shoot: inp.shoot,
    });
  }, 50); // 20 Hz input stream
}

function stopInputLoop() {
  if (inputTimer) {
    clearInterval(inputTimer);
    inputTimer = null;
  }
}

// ---------------------------------------------------------------------------
// HUD & Event Effects
// ---------------------------------------------------------------------------
function updateHud(state) {
  const capA = Math.round(state.capture.A);
  const capB = Math.round(state.capture.B);
  capAText.textContent = state.capture.contestedA ? `${capA}% ⚔️` : `${capA}%`;
  capBText.textContent = state.capture.contestedB ? `${capB}% ⚔️` : `${capB}%`;
  capABar.style.width = `${capA}%`;
  capBBar.style.width = `${capB}%`;

  if (state.teamRemaining) {
    aliveTeamA.textContent = String(state.teamRemaining.A);
    aliveTeamB.textContent = String(state.teamRemaining.B);
  }

  const me = state.players.find((p) => p.id === myPlayerId);
  if (!me) return;

  myAmmo = me.ammo;
  const isRed = me.team === "A";
  hudTeamPill.textContent = isRed ? "🔴 ทีม A (แดง)" : "🔵 ทีม B (น้ำเงิน)";
  hudTeamPill.className = `hud-team-pill ${isRed ? "red" : "blue"}`;

  const livesLeft = me.respawnsLeft ?? 0;
  hudLivesPill.textContent = me.eliminated ? "💀 หมดสิทธิ์เกิด" : `🔄 เกิดใหม่ ${livesLeft}/3`;
  hudLivesPill.className = `hud-lives-pill${livesLeft <= 1 || me.eliminated ? " low" : ""}`;

  // Health bar
  hudHpText.textContent = `${me.hp}%`;
  hudHpBar.style.width = `${me.hp}%`;
  if (me.hp > 55) {
    hudHpBar.style.background = "linear-gradient(90deg, #38d9a9, #51cf66)";
  } else if (me.hp > 25) {
    hudHpBar.style.background = "linear-gradient(90deg, #ffd43b, #ff922b)";
  } else {
    hudHpBar.style.background = "linear-gradient(90deg, #ff6b6b, #e03131)";
  }

  // Ammo pips (max 5)
  hudAmmoText.textContent = `${me.ammo}/5`;
  fireAmmoBadge.textContent = String(me.ammo);
  btnFire.classList.toggle("empty", me.ammo <= 0);
  const pips = hudAmmoPips.querySelectorAll(".pip");
  pips.forEach((pip, i) => {
    pip.classList.toggle("filled", i < me.ammo);
  });

  // Respawn overlay vs Eliminated spectator mode
  if (me.eliminated) {
    respawnOverlay.classList.add("hidden");
    spectatorBanner.classList.remove("hidden");
    controlsDock.classList.add("hidden");
  } else if (!me.alive) {
    spectatorBanner.classList.add("hidden");
    controlsDock.classList.remove("hidden");
    respawnOverlay.classList.remove("hidden");
    respawnTimer.textContent = Math.max(1, Math.ceil(me.respawnIn));
    respawnLivesLeft.textContent =
      livesLeft > 0
        ? `เหลือสิทธิ์เกิดใหม่อีก ${livesLeft} ครั้ง`
        : "นี่คือชีวิตสุดท้ายแล้ว! (เหลือ 0 ครั้ง)";
  } else {
    respawnOverlay.classList.add("hidden");
    spectatorBanner.classList.add("hidden");
    controlsDock.classList.remove("hidden");
  }
}

function handleGameEvent(ev) {
  gameScene.handleEvent(ev);

  if (ev.kind === "shoot") {
    sound.playShoot(ev.playerId === myPlayerId);
  } else if (ev.kind === "hit") {
    const isMe = ev.targetId === myPlayerId;
    sound.playHit(isMe);
    if (isMe) {
      triggerHitFeedback();
    }
  } else if (ev.kind === "ko") {
    const isMe = ev.victimId === myPlayerId;
    sound.playExplosion(isMe);
    if (isMe) {
      controls.forceStop();
      sendWs({ type: "input", move: 0, steer: 0, shoot: false });
    }
    if (ev.eliminated) {
      showBanner(`💀 ${ev.victimName} หมดสิทธิ์เกิดใหม่แล้ว!`, 2800);
    } else if (ev.killerName) {
      showBanner(`💥 ${ev.killerName} จัดการ ${ev.victimName}!`, 2400);
    }
  } else if (ev.kind === "crate_pickup" && ev.playerId === myPlayerId) {
    sound.playCratePickup();
  } else if (ev.kind === "ammo_wave_spawn") {
    sound.playCratePickup();
    showBanner(`💣 ลังกระสุนถูกใช้หมดแล้ว! สุ่มเกิดใหม่ ${ev.count || 3} ตำแหน่งบนเกาะ!`, 3000);
  }
}

// ---------------------------------------------------------------------------
// English Vocabulary Quiz Modal
// ---------------------------------------------------------------------------
function openQuizModal(msg) {
  controls.forceStop();
  sendWs({ type: "input", move: 0, steer: 0, shoot: false });
  activeQuiz = msg;
  const isHealth = msg.crateType === "health";
  quizBadge.className = `quiz-badge ${isHealth ? "health" : "ammo"}`;
  quizBadge.textContent = isHealth
    ? "❤️ ลังพลังชีวิต • ถูก +10% HP | ผิด -2% HP"
    : "💣 ลังกระสุน • ถูก เติมเต็ม 5 ลูก!";

  quizWord.textContent = msg.word;
  quizPhonetic.textContent = msg.phonetic || "";
  quizFeedback.classList.add("hidden");
  quizChoices.innerHTML = "";

  const labels = ["A", "B", "C", "D"];
  msg.choices.forEach((choiceText, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "choice-btn";
    btn.innerHTML = `<span class="choice-tag">${labels[idx]}</span><span>${choiceText}</span>`;
    btn.addEventListener("click", () => submitQuizChoice(idx));
    quizChoices.appendChild(btn);
  });

  // Countdown bar + numeric 10-second timer
  clearInterval(quizTimerInterval);
  const startMs = performance.now();
  const totalSec = msg.timeoutSec || 10;
  const totalMs = totalSec * 1000;
  quizTimerBar.style.width = "100%";
  quizTimerText.textContent = `${Math.ceil(totalSec)} วินาที`;
  quizTimerText.classList.remove("urgent");
  quizTimerInterval = setInterval(() => {
    const remainingMs = Math.max(0, totalMs - (performance.now() - startMs));
    const ratio = remainingMs / totalMs;
    const secs = Math.ceil(remainingMs / 1000);
    quizTimerBar.style.width = `${ratio * 100}%`;
    quizTimerText.textContent = `${secs} วินาที`;
    quizTimerText.classList.toggle("urgent", secs <= 3);
    if (remainingMs <= 0) clearInterval(quizTimerInterval);
  }, 80);

  quizModal.classList.remove("hidden");
  sound.speakWord(msg.word);
}

btnSpeakWord.addEventListener("click", () => {
  if (activeQuiz && activeQuiz.word) {
    sound.speakWord(activeQuiz.word);
  }
});

function submitQuizChoice(choiceIndex) {
  if (!activeQuiz || activeQuiz.answered) return;
  activeQuiz.answered = true;
  activeQuiz.pickedIndex = choiceIndex;
  clearInterval(quizTimerInterval);

  const buttons = quizChoices.querySelectorAll(".choice-btn");
  buttons.forEach((b) => (b.disabled = true));

  sendWs({
    type: "quiz_answer",
    quizId: activeQuiz.quizId,
    choiceIndex,
  });
}

function showQuizResult(msg) {
  clearInterval(quizTimerInterval);
  const buttons = quizChoices.querySelectorAll(".choice-btn");
  buttons.forEach((btn, idx) => {
    btn.disabled = true;
    if (idx === msg.correctIndex) {
      btn.classList.add("correct");
    } else if (activeQuiz && idx === activeQuiz.pickedIndex && !msg.correct) {
      btn.classList.add("wrong");
    }
  });

  quizFeedback.classList.remove("hidden", "ok", "bad");
  if (msg.correct) {
    sound.playQuizCorrect();
    quizFeedback.classList.add("ok");
    if (msg.crateType === "health") {
      quizFeedback.textContent = `🎉 ถูกต้อง! เติมพลัง +${msg.deltaHp}% (พลังปัจจุบัน ${msg.newHp}%)`;
    } else {
      quizFeedback.textContent = `🎉 ถูกต้อง! เติมกระสุนเต็ม ${msg.newAmmo}/5 ลูกแล้ว!`;
    }
  } else {
    sound.playQuizWrong();
    quizFeedback.classList.add("bad");
    const reason = msg.timedOut ? "หมดเวลา!" : "ตอบผิด!";
    if (msg.crateType === "health") {
      quizFeedback.textContent = `😅 ${reason} คำตอบคือ "${msg.correctMeaning}" (-2% HP)`;
      triggerHitFeedback();
    } else {
      quizFeedback.textContent = `😅 ${reason} คำตอบคือ "${msg.correctMeaning}" (ไม่ได้กระสุน)`;
    }
  }

  setTimeout(() => {
    closeQuizModal();
  }, 1250);
}

function closeQuizModal() {
  clearInterval(quizTimerInterval);
  activeQuiz = null;
  quizModal.classList.add("hidden");
}

// ---------------------------------------------------------------------------
// Game Over / Victory Screen
// ---------------------------------------------------------------------------
function showGameOver(msg) {
  inGame = false;
  stopInputLoop();
  closeQuizModal();
  respawnOverlay.classList.add("hidden");
  sound.playVictory();

  const isRedWin = msg.winner === "A";
  winnerTitle.textContent = isRedWin ? "🔴 ทีม A (สีแดง) ชนะ!" : "🔵 ทีม B (สีน้ำเงิน) ชนะ!";
  winnerTitle.className = `winner-title ${isRedWin ? "red" : "blue"}`;
  if (msg.winReason === "eliminated") {
    winnerSub.textContent = `กำจัดรถถังฝ่ายตรงข้ามทั้งหมดจนหมดสิทธิ์เกิดใหม่! (${msg.duration} วินาที)`;
  } else {
    winnerSub.textContent = `ยึดป้อมศัตรูได้สำเร็จ 100% ในเวลา ${msg.duration} วินาที!`;
  }

  scoreboardList.innerHTML = "";
  for (const row of msg.scoreboard || []) {
    const li = document.createElement("li");
    li.className = "score-row";
    const badge = row.team === "A" ? "🔴" : "🔵";
    const botTag = row.isBot ? " 🤖" : "";
    li.innerHTML = `
      <span>${badge} ${row.name}${botTag}</span>
      <span>${row.kills}</span>
      <span>${row.quizCorrect}/${row.quizTotal}</span>
    `;
    scoreboardList.appendChild(li);
  }

  btnPlayAgain.parentElement.classList.toggle("hidden", !isHost);
  gameoverWaitMsg.classList.toggle("hidden", isHost);
  gameoverModal.classList.remove("hidden");
}

// ---------------------------------------------------------------------------
// 60 FPS Render Loop
// ---------------------------------------------------------------------------
let lastFrameTime = performance.now();
function animate(now) {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
  lastFrameTime = now;
  gameScene.render(dt);
}
requestAnimationFrame(animate);
