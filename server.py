"""
Cute Low-Poly 3D Tank Battle — Multiplayer Game Server (FastAPI + WebSockets)
Deployable directly to Railway from GitHub.
"""

import asyncio
import json
import math
import os
import random
import string
import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Dict, List, Optional

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

from vocab import VOCAB_BANK, generate_question, parse_custom_vocab

BASE_DIR = Path(__file__).resolve().parent
PUBLIC_DIR = BASE_DIR / "public"

app = FastAPI(title="Cute Low-Poly Tank Battle")

# Mount static assets
if PUBLIC_DIR.exists():
    app.mount("/css", StaticFiles(directory=PUBLIC_DIR / "css"), name="css")
    app.mount("/js", StaticFiles(directory=PUBLIC_DIR / "js"), name="js")

# ---------------------------------------------------------------------------
# Shared World & Map Configuration (Server physics + Client 3D match 100%)
# ---------------------------------------------------------------------------
ISLAND_RADIUS = 51.0
TANK_RADIUS = 1.75
TANK_SPEED = 11.5
TANK_REVERSE_SPEED = 7.5
TANK_TURN_SPEED = 1.35
SHELL_SPEED = 37.0
SHELL_LIFETIME = 1.85
SHOOT_COOLDOWN = 0.65
MAX_AMMO = 5
MAX_HP = 100
MAX_RESPAWNS = 3
TEAM_MAX_PLAYERS = 3
QUIZ_TIMEOUT_SEC = 10.0

MAP_CONFIG = {
    "islandRadius": ISLAND_RADIUS,
    "fortresses": {
        "A": {"x": 0.0, "z": 35.5, "towerZ": 42.0, "captureRadius": 7.6, "color": "#ff4d5a", "name": "ป้อมทีมแดง"},
        "B": {"x": 0.0, "z": -35.5, "towerZ": -42.0, "captureRadius": 7.6, "color": "#2f8bff", "name": "ป้อมทีมน้ำเงิน"},
    },
    "obstacles": [
        # Fortress towers (behind capture rings)
        {"x": 0.0, "z": 42.0, "r": 4.2, "kind": "fortress_A"},
        {"x": 0.0, "z": -42.0, "r": 4.2, "kind": "fortress_B"},
        # Central island ancient pillars (4 corners around center crate)
        {"x": -8.5, "z": -8.5, "r": 2.4, "kind": "ruin"},
        {"x": 8.5, "z": -8.5, "r": 2.4, "kind": "ruin"},
        {"x": -8.5, "z": 8.5, "r": 2.4, "kind": "ruin"},
        {"x": 8.5, "z": 8.5, "r": 2.4, "kind": "ruin"},
        # Mid-flank boulders, palm grove & iconic Hill 350 sculpted stone landmark
        {"x": -23.0, "z": 0.0, "r": 3.4, "kind": "rock_palm"},
        {"x": 22.5, "z": 0.0, "r": 4.8, "kind": "stone_350"},
        {"x": -19.5, "z": 17.5, "r": 2.8, "kind": "palm_cluster"},
        {"x": 19.5, "z": 17.5, "r": 2.8, "kind": "palm_cluster"},
        {"x": -19.5, "z": -17.5, "r": 2.8, "kind": "palm_cluster"},
        {"x": 19.5, "z": -17.5, "r": 2.8, "kind": "palm_cluster"},
        # Outer island rocks
        {"x": -34.0, "z": 12.0, "r": 2.7, "kind": "rock"},
        {"x": 34.0, "z": 12.0, "r": 2.7, "kind": "rock"},
        {"x": -34.0, "z": -12.0, "r": 2.7, "kind": "rock"},
        {"x": 34.0, "z": -12.0, "r": 2.7, "kind": "rock"},
        # Defensive barriers near bases
        {"x": -11.5, "z": 26.5, "r": 2.2, "kind": "barricade"},
        {"x": 11.5, "z": 26.5, "r": 2.2, "kind": "barricade"},
        {"x": -11.5, "z": -26.5, "r": 2.2, "kind": "barricade"},
        {"x": 11.5, "z": -26.5, "r": 2.2, "kind": "barricade"},
    ],
    "cratePads": [
        {"x": 0.0, "z": 0.0},
        {"x": -15.5, "z": 0.0},
        {"x": 13.5, "z": 0.0},
        {"x": -32.0, "z": 0.0},
        {"x": 34.0, "z": 0.0},
        {"x": 0.0, "z": 17.5},
        {"x": 0.0, "z": -17.5},
        {"x": -25.0, "z": 16.0},
        {"x": 25.0, "z": 16.0},
        {"x": -25.0, "z": -16.0},
        {"x": 25.0, "z": -16.0},
        {"x": -12.0, "z": 14.0},
        {"x": 12.0, "z": 14.0},
        {"x": -12.0, "z": -14.0},
        {"x": 12.0, "z": -14.0},
        {"x": -35.0, "z": 22.0},
        {"x": 35.0, "z": 22.0},
        {"x": -35.0, "z": -22.0},
        {"x": 35.0, "z": -22.0},
    ],
}

SPAWN_POINTS = {
    "A": [(-7.5, 29.0, math.pi), (0.0, 27.5, math.pi), (7.5, 29.0, math.pi)],
    "B": [(-7.5, -29.0, 0.0), (0.0, -27.5, 0.0), (7.5, -29.0, 0.0)],
}

BOT_NAMES = {
    "A": ["บอทสตรอว์เบอร์รี", "บอททับทิม", "บอทพริกจิ๋ว"],
    "B": ["บอทบลูเบอร์รี", "บอทโลมา", "บอทคลื่นจิ๋ว"],
}


def gen_room_code() -> str:
    alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"
    for _ in range(50):
        code = "".join(random.choice(alphabet) for _ in range(4))
        if code not in ROOMS:
            return code
    return "".join(random.choice(alphabet) for _ in range(5))


def gen_id(prefix: str = "p") -> str:
    return f"{prefix}_{''.join(random.choices(string.ascii_lowercase + string.digits, k=6))}"


def clamp(v: float, lo: float, hi: float) -> float:
    return max(lo, min(hi, v))


def normalize_angle(a: float) -> float:
    while a > math.pi:
        a -= 2 * math.pi
    while a < -math.pi:
        a += 2 * math.pi
    return a


@dataclass
class Player:
    id: str
    name: str
    team: str  # "A" or "B"
    is_bot: bool = False
    ws: Optional[WebSocket] = None
    slot: int = 0
    # Combat state
    x: float = 0.0
    z: float = 0.0
    yaw: float = 0.0
    turret_yaw: float = 0.0
    hp: int = MAX_HP
    ammo: int = MAX_AMMO
    alive: bool = True
    respawns_left: int = MAX_RESPAWNS
    eliminated: bool = False
    respawn_at: float = 0.0
    last_shot_at: float = 0.0
    # Input
    in_move: float = 0.0
    in_steer: float = 0.0
    in_shoot: bool = False
    # Quiz state
    active_quiz: Optional[dict] = None
    quiz_shield_until: float = 0.0
    used_words: set = field(default_factory=set)
    # Stats
    kills: int = 0
    quiz_correct: int = 0
    quiz_total: int = 0
    # Bot AI helpers
    bot_target_x: float = 0.0
    bot_target_z: float = 0.0
    bot_rethink_at: float = 0.0
    bot_quiz_finish_at: float = 0.0
    bot_quiz_crate_type: str = ""

    def to_lobby_dict(self, host_id: str) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "team": self.team,
            "isBot": self.is_bot,
            "isHost": self.id == host_id,
        }

    def is_quiz_protected(self, now: Optional[float] = None) -> bool:
        t = time.monotonic() if now is None else now
        if self.active_quiz is not None:
            return True
        if t < self.quiz_shield_until:
            return True
        if self.is_bot and self.bot_quiz_finish_at > t:
            return True
        return False

    def to_state_dict(self) -> dict:
        now = time.monotonic()
        return {
            "id": self.id,
            "name": self.name,
            "team": self.team,
            "isBot": self.is_bot,
            "x": round(self.x, 2),
            "z": round(self.z, 2),
            "yaw": round(self.yaw, 3),
            "turretYaw": round(self.turret_yaw, 3),
            "hp": self.hp,
            "ammo": self.ammo,
            "alive": self.alive,
            "respawnsLeft": self.respawns_left,
            "eliminated": self.eliminated,
            "respawnIn": round(max(0.0, self.respawn_at - now), 1) if (not self.alive and not self.eliminated) else 0,
            "inQuiz": self.is_quiz_protected(now),
            "kills": self.kills,
            "quizCorrect": self.quiz_correct,
        }


@dataclass
class Projectile:
    id: str
    owner_id: str
    team: str
    x: float
    z: float
    vx: float
    vz: float
    expires_at: float

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "team": self.team,
            "x": round(self.x, 2),
            "z": round(self.z, 2),
        }


@dataclass
class Crate:
    id: str
    crate_type: str  # "health" or "ammo"
    pad_index: int
    x: float
    z: float
    active: bool = True
    respawn_at: float = 0.0

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "type": self.crate_type,
            "x": round(self.x, 2),
            "z": round(self.z, 2),
        }


class Room:
    def __init__(self, code: str):
        self.code = code
        self.status = "lobby"  # "lobby" | "playing" | "ended"
        self.host_id: str = ""
        self.fill_bots: bool = True
        self.custom_vocab: List[dict] = []
        self.custom_vocab_raw: str = ""
        self.players: Dict[str, Player] = {}
        self.projectiles: List[Projectile] = []
        self.crates: List[Crate] = []
        self.ammo_wave_respawn_at: float = 0.0
        self.last_ammo_positions: List[tuple] = []
        self.capture_A: float = 0.0  # Blue capturing Red's fortress A (0..100)
        self.capture_B: float = 0.0  # Red capturing Blue's fortress B (0..100)
        self.contested_A: bool = False
        self.contested_B: bool = False
        self.winner: Optional[str] = None
        self.win_reason: str = "capture"
        self.match_started_at: float = 0.0
        self.pending_events: List[dict] = []
        self.loop_task: Optional[asyncio.Task] = None
        self.created_at: float = time.monotonic()

    def human_players(self) -> List[Player]:
        return [p for p in self.players.values() if not p.is_bot]

    def team_humans(self, team: str) -> List[Player]:
        return [p for p in self.players.values() if not p.is_bot and p.team == team]

    def team_all(self, team: str) -> List[Player]:
        return [p for p in self.players.values() if p.team == team]

    def add_human(self, name: str, preferred_team: str, ws: WebSocket) -> Optional[Player]:
        # Check capacity
        team = preferred_team if preferred_team in ("A", "B") else "A"
        if len(self.team_humans(team)) >= TEAM_MAX_PLAYERS:
            other = "B" if team == "A" else "A"
            if len(self.team_humans(other)) >= TEAM_MAX_PLAYERS:
                return None
            team = other

        clean_name = (name or "ผู้เล่น").strip()[:16] or "ผู้เล่น"
        pid = gen_id("p")
        player = Player(id=pid, name=clean_name, team=team, is_bot=False, ws=ws)
        self.players[pid] = player
        if not self.host_id or self.host_id not in self.players:
            self.host_id = pid

        # If joining mid-game, replace a bot on that team if present, or spawn directly
        if self.status == "playing":
            team_bots = [p for p in self.players.values() if p.is_bot and p.team == team]
            if team_bots:
                del self.players[team_bots[0].id]
            self._assign_slots_and_spawn_one(player)
        return player

    def remove_player(self, pid: str):
        if pid in self.players:
            del self.players[pid]
        humans = self.human_players()
        if not humans:
            self.stop_loop()
            ROOMS.pop(self.code, None)
            return
        if self.host_id == pid:
            self.host_id = humans[0].id

    def switch_team(self, pid: str, target_team: str) -> bool:
        if self.status != "lobby" or target_team not in ("A", "B"):
            return False
        p = self.players.get(pid)
        if not p or p.team == target_team:
            return False
        if len(self.team_humans(target_team)) >= TEAM_MAX_PLAYERS:
            return False
        p.team = target_team
        return True

    def _assign_slots_and_spawn_one(self, player: Player):
        teammates = [p for p in self.players.values() if p.team == player.team and p.id != player.id]
        used_slots = {t.slot for t in teammates}
        slot = 0
        for s in range(TEAM_MAX_PLAYERS):
            if s not in used_slots:
                slot = s
                break
        player.slot = slot
        sx, sz, syaw = SPAWN_POINTS[player.team][slot % len(SPAWN_POINTS[player.team])]
        player.x = sx
        player.z = sz
        player.yaw = syaw
        player.turret_yaw = syaw
        player.hp = MAX_HP
        player.ammo = MAX_AMMO
        player.alive = True
        player.respawns_left = MAX_RESPAWNS
        player.eliminated = False
        player.respawn_at = 0.0
        player.active_quiz = None
        player.quiz_shield_until = 0.0
        player.in_move = 0.0
        player.in_steer = 0.0
        player.in_shoot = False

    def start_match(self):
        # Remove old bots first
        for pid in [k for k, v in self.players.items() if v.is_bot]:
            del self.players[pid]

        # Optionally fill empty team slots with cute AI bots so it's 3v3
        if self.fill_bots:
            for team in ("A", "B"):
                existing = len(self.team_humans(team))
                needed = max(0, TEAM_MAX_PLAYERS - existing)
                for i in range(needed):
                    bid = gen_id("bot")
                    bname = BOT_NAMES[team][i % len(BOT_NAMES[team])]
                    bot = Player(id=bid, name=bname, team=team, is_bot=True)
                    self.players[bid] = bot

        # Reset stats & spawn all players cleanly
        for team in ("A", "B"):
            members = self.team_all(team)
            for idx, p in enumerate(members):
                p.slot = idx % TEAM_MAX_PLAYERS
                sx, sz, syaw = SPAWN_POINTS[team][p.slot]
                p.x = sx
                p.z = sz
                p.yaw = syaw
                p.turret_yaw = syaw
                p.hp = MAX_HP
                p.ammo = MAX_AMMO
                p.alive = True
                p.respawns_left = MAX_RESPAWNS
                p.eliminated = False
                p.respawn_at = 0.0
                p.last_shot_at = 0.0
                p.active_quiz = None
                p.quiz_shield_until = 0.0
                p.used_words.clear()
                p.kills = 0
                p.quiz_correct = 0
                p.quiz_total = 0
                p.in_move = 0.0
                p.in_steer = 0.0
                p.in_shoot = False
                p.bot_rethink_at = 0.0
                p.bot_quiz_finish_at = 0.0

        self.projectiles.clear()
        self.pending_events.clear()
        self.capture_A = 0.0
        self.capture_B = 0.0
        self.contested_A = False
        self.contested_B = False
        self.winner = None
        self.win_reason = "capture"
        self.status = "playing"
        self.match_started_at = time.monotonic()

        # Spawn 3 Health crates & initial wave of 3 randomly positioned Ammo crates
        self.crates.clear()
        self.ammo_wave_respawn_at = 0.0
        self.last_ammo_positions = []
        for _ in range(3):
            hx, hz = self._pick_random_crate_pos(min_spacing=12.0)
            self.crates.append(
                Crate(id=gen_id("c"), crate_type="health", pad_index=-1, x=hx, z=hz, active=True)
            )
        self._spawn_ammo_wave(announce=False)

        self.start_loop()

    def _is_valid_crate_pos(self, x: float, z: float, extra_avoid: List[tuple], min_spacing: float) -> bool:
        # Keep comfortably inside grassy island & outside fortress capture zones
        if math.hypot(x, z) > ISLAND_RADIUS - 7.0:
            return False
        for fort in MAP_CONFIG["fortresses"].values():
            if math.hypot(x - fort["x"], z - fort["z"]) < fort["captureRadius"] + 3.5:
                return False
        for obs in MAP_CONFIG["obstacles"]:
            if math.hypot(x - obs["x"], z - obs["z"]) < obs["r"] + 3.2:
                return False
        for c in self.crates:
            if c.active and math.hypot(x - c.x, z - c.z) < min_spacing:
                return False
        for ax, az in extra_avoid:
            if math.hypot(x - ax, z - az) < min_spacing:
                return False
        return True

    def _pick_random_crate_pos(self, extra_avoid: Optional[List[tuple]] = None, min_spacing: float = 13.0) -> tuple:
        avoid = list(extra_avoid or [])
        for _ in range(120):
            angle = random.uniform(0.0, math.tau)
            radius = math.sqrt(random.uniform(0.0, 1.0)) * (ISLAND_RADIUS - 8.5)
            x = round(math.cos(angle) * radius, 2)
            z = round(math.sin(angle) * radius, 2)
            if self._is_valid_crate_pos(x, z, avoid, min_spacing):
                return (x, z)
        # Fallback to randomized valid cratePad
        pads = list(MAP_CONFIG["cratePads"])
        random.shuffle(pads)
        for pad in pads:
            if self._is_valid_crate_pos(pad["x"], pad["z"], avoid, 5.0):
                return (pad["x"], pad["z"])
        return (0.0, 0.0)

    def _spawn_ammo_wave(self, announce: bool = True):
        """Spawn 3 Ammo crates at 3 brand-new randomized positions on the island."""
        # Remove inactive old ammo crate entries so the list stays clean
        self.crates = [c for c in self.crates if c.crate_type != "ammo"]
        chosen_positions: List[tuple] = []
        # Avoid previous wave spots when possible so positions visibly randomize each wave
        avoid = list(self.last_ammo_positions)
        for _ in range(3):
            ax, az = self._pick_random_crate_pos(extra_avoid=avoid + chosen_positions, min_spacing=14.0)
            chosen_positions.append((ax, az))
            self.crates.append(
                Crate(id=gen_id("c"), crate_type="ammo", pad_index=-1, x=ax, z=az, active=True)
            )
            if announce:
                self.pending_events.append({"kind": "crate_spawn", "type": "ammo", "x": ax, "z": az})
        self.last_ammo_positions = chosen_positions
        if announce:
            self.pending_events.append({"kind": "ammo_wave_spawn", "count": len(chosen_positions)})

    def return_to_lobby(self):
        self.stop_loop()
        for pid in [k for k, v in self.players.items() if v.is_bot]:
            del self.players[pid]
        for p in self.players.values():
            p.active_quiz = None
        self.projectiles.clear()
        self.crates.clear()
        self.status = "lobby"
        self.winner = None

    def start_loop(self):
        self.stop_loop()
        self.loop_task = asyncio.create_task(self._game_loop())

    def stop_loop(self):
        if self.loop_task and not self.loop_task.done():
            self.loop_task.cancel()
        self.loop_task = None

    def lobby_payload(self) -> dict:
        use_custom = len(self.custom_vocab) > 0
        return {
            "type": "lobby_update",
            "roomCode": self.code,
            "status": self.status,
            "hostId": self.host_id,
            "fillBots": self.fill_bots,
            "vocabMode": "custom" if use_custom else "default",
            "vocabCount": len(self.custom_vocab) if use_custom else len(VOCAB_BANK),
            "customVocabRaw": self.custom_vocab_raw,
            "players": [p.to_lobby_dict(self.host_id) for p in self.players.values() if not p.is_bot],
        }

    async def broadcast(self, payload: dict):
        data = json.dumps(payload, ensure_ascii=False)
        dead: List[str] = []
        for p in list(self.players.values()):
            if p.is_bot or not p.ws:
                continue
            try:
                await p.ws.send_text(data)
            except Exception:
                dead.append(p.id)
        for pid in dead:
            self.remove_player(pid)

    async def send_to(self, player: Player, payload: dict):
        if player.is_bot or not player.ws:
            return
        try:
            await player.ws.send_text(json.dumps(payload, ensure_ascii=False))
        except Exception:
            pass

    async def _game_loop(self):
        tick_rate = 20.0
        dt_target = 1.0 / tick_rate
        last = time.monotonic()
        try:
            while self.status == "playing":
                now = time.monotonic()
                dt = min(0.1, now - last)
                last = now

                await self._step(dt, now)

                # Broadcast snapshot to all humans
                snapshot = {
                    "type": "state",
                    "t": round(now - self.match_started_at, 2),
                    "players": [p.to_state_dict() for p in self.players.values()],
                    "projectiles": [pr.to_dict() for pr in self.projectiles],
                    "crates": [c.to_dict() for c in self.crates if c.active],
                    "capture": {
                        "A": round(self.capture_A, 1),
                        "B": round(self.capture_B, 1),
                        "contestedA": self.contested_A,
                        "contestedB": self.contested_B,
                    },
                    "teamRemaining": {
                        "A": sum(1 for p in self.players.values() if p.team == "A" and not p.eliminated),
                        "B": sum(1 for p in self.players.values() if p.team == "B" and not p.eliminated),
                    },
                    "events": self.pending_events,
                }
                await self.broadcast(snapshot)
                self.pending_events = []

                if self.winner:
                    self.status = "ended"
                    board = sorted(
                        [
                            {
                                "id": p.id,
                                "name": p.name,
                                "team": p.team,
                                "isBot": p.is_bot,
                                "kills": p.kills,
                                "quizCorrect": p.quiz_correct,
                                "quizTotal": p.quiz_total,
                            }
                            for p in self.players.values()
                        ],
                        key=lambda x: (x["kills"] * 2 + x["quizCorrect"]),
                        reverse=True,
                    )
                    await self.broadcast(
                        {
                            "type": "game_over",
                            "winner": self.winner,
                            "winReason": self.win_reason,
                            "duration": round(now - self.match_started_at, 1),
                            "scoreboard": board,
                        }
                    )
                    break

                elapsed = time.monotonic() - now
                await asyncio.sleep(max(0.005, dt_target - elapsed))
        except asyncio.CancelledError:
            return

    async def _step(self, dt: float, now: float):
        # 1. Respawn players (only if not eliminated) & handle quiz timeouts
        for p in self.players.values():
            if not p.alive and not p.eliminated and now >= p.respawn_at:
                sx, sz, syaw = SPAWN_POINTS[p.team][p.slot % len(SPAWN_POINTS[p.team])]
                p.x = sx
                p.z = sz
                p.yaw = syaw
                p.turret_yaw = syaw
                p.hp = MAX_HP
                p.ammo = MAX_AMMO
                p.alive = True
                p.active_quiz = None
                p.in_move = 0.0
                p.in_steer = 0.0
                self.pending_events.append({"kind": "respawn", "playerId": p.id, "x": sx, "z": sz, "team": p.team})

            if p.active_quiz and now >= p.active_quiz["expiresAt"]:
                await self.handle_quiz_answer(p, p.active_quiz["id"], -1, timed_out=True)

        # 2. Respawn crates:
        #    - Health crates respawn individually at fresh random island positions after 7.5s
        #    - Ammo crates respawn all 3 together at 3 NEW random positions every time all 3 are used up!
        for c in self.crates:
            if c.crate_type == "health" and not c.active and now >= c.respawn_at:
                hx, hz = self._pick_random_crate_pos(min_spacing=12.0)
                c.x = hx
                c.z = hz
                c.active = True
                self.pending_events.append({"kind": "crate_spawn", "type": "health", "x": c.x, "z": c.z})

        active_ammo_count = sum(1 for c in self.crates if c.crate_type == "ammo" and c.active)
        if active_ammo_count == 0:
            if self.ammo_wave_respawn_at <= 0.0:
                self.ammo_wave_respawn_at = now + 1.2
            elif now >= self.ammo_wave_respawn_at:
                self.ammo_wave_respawn_at = 0.0
                self._spawn_ammo_wave(announce=True)

        # 3. Update Bot AI inputs
        for p in self.players.values():
            if p.is_bot and p.alive:
                self._update_bot(p, now)

        # 4. Move tanks & resolve collisions
        all_players = list(self.players.values())
        for p in all_players:
            if not p.alive:
                continue
            in_quiz = p.active_quiz is not None or (p.is_bot and p.bot_quiz_finish_at > now)
            if in_quiz:
                p.in_move = 0.0
                p.in_steer = 0.0
                p.in_shoot = False
                continue

            # Steer: -1 = left (yaw +=), +1 = right (yaw -=). Snap small values to 0 for instant stop!
            steer = clamp(p.in_steer, -1.0, 1.0)
            move = clamp(p.in_move, -1.0, 1.0)
            if abs(steer) < 0.05:
                steer = 0.0
            if abs(move) < 0.05:
                move = 0.0

            if steer != 0.0:
                p.yaw = normalize_angle(p.yaw - steer * TANK_TURN_SPEED * dt)
            p.turret_yaw = p.yaw

            if move != 0.0:
                speed = TANK_SPEED if move > 0 else TANK_REVERSE_SPEED
                fx = math.sin(p.yaw)
                fz = math.cos(p.yaw)
                p.x += fx * move * speed * dt
                p.z += fz * move * speed * dt

            # Island shoreline boundary
            dist_center = math.hypot(p.x, p.z)
            max_r = ISLAND_RADIUS - TANK_RADIUS - 0.8
            if dist_center > max_r and dist_center > 0.001:
                scale = max_r / dist_center
                p.x *= scale
                p.z *= scale

            # Static obstacle collisions
            for obs in MAP_CONFIG["obstacles"]:
                dx = p.x - obs["x"]
                dz = p.z - obs["z"]
                d = math.hypot(dx, dz)
                min_d = TANK_RADIUS + obs["r"]
                if d < min_d:
                    if d < 0.001:
                        dx, dz, d = 1.0, 0.0, 1.0
                    push = min_d - d
                    p.x += (dx / d) * push
                    p.z += (dz / d) * push

        # Soft tank-vs-tank push-apart
        for i in range(len(all_players)):
            a = all_players[i]
            if not a.alive:
                continue
            for j in range(i + 1, len(all_players)):
                b = all_players[j]
                if not b.alive:
                    continue
                dx = b.x - a.x
                dz = b.z - a.z
                d = math.hypot(dx, dz)
                min_d = TANK_RADIUS * 2.0
                if d < min_d:
                    if d < 0.001:
                        dx, dz, d = 1.0, 0.0, 1.0
                    push = (min_d - d) * 0.5
                    nx, nz = dx / d, dz / d
                    a.x -= nx * push
                    a.z -= nz * push
                    b.x += nx * push
                    b.z += nz * push

        # 5. Shooting
        for p in all_players:
            if not p.alive or not p.in_shoot:
                continue
            if p.active_quiz is not None or (p.is_bot and p.bot_quiz_finish_at > now):
                continue
            if p.ammo <= 0:
                p.in_shoot = False
                continue
            if now - p.last_shot_at < SHOOT_COOLDOWN:
                continue

            p.last_shot_at = now
            p.ammo = max(0, p.ammo - 1)
            p.in_shoot = False
            fx = math.sin(p.turret_yaw)
            fz = math.cos(p.turret_yaw)
            sx = p.x + fx * 2.5
            sz = p.z + fz * 2.5
            proj = Projectile(
                id=gen_id("s"),
                owner_id=p.id,
                team=p.team,
                x=sx,
                z=sz,
                vx=fx * SHELL_SPEED,
                vz=fz * SHELL_SPEED,
                expires_at=now + SHELL_LIFETIME,
            )
            self.projectiles.append(proj)
            self.pending_events.append(
                {
                    "kind": "shoot",
                    "playerId": p.id,
                    "team": p.team,
                    "x": round(sx, 2),
                    "z": round(sz, 2),
                    "yaw": round(p.turret_yaw, 3),
                }
            )

        # 6. Crate collisions -> trigger Vocabulary Quiz!
        for p in all_players:
            if not p.alive:
                continue
            if p.active_quiz is not None or (p.is_bot and p.bot_quiz_finish_at > now):
                continue
            for c in self.crates:
                if not c.active:
                    continue
                if math.hypot(p.x - c.x, p.z - c.z) < (TANK_RADIUS + 1.55):
                    # Don't waste crate if bot doesn't need it, or let humans always pick up to answer & learn!
                    if p.is_bot:
                        if c.crate_type == "health" and p.hp >= 90:
                            continue
                        if c.crate_type == "ammo" and p.ammo > 0:
                            continue
                    c.active = False
                    if c.crate_type == "health":
                        c.respawn_at = now + 7.5
                    else:
                        c.respawn_at = 0.0
                    self.pending_events.append(
                        {"kind": "crate_pickup", "playerId": p.id, "crateType": c.crate_type, "x": c.x, "z": c.z}
                    )
                    if p.is_bot:
                        p.bot_quiz_finish_at = now + 2.0
                        p.bot_quiz_crate_type = c.crate_type
                    else:
                        await self._start_quiz(p, c.crate_type, now)
                    break

        # 7. Update Projectiles & Hit Detection
        surviving: List[Projectile] = []
        for pr in self.projectiles:
            if now >= pr.expires_at:
                continue
            pr.x += pr.vx * dt
            pr.z += pr.vz * dt

            # Off-island splash
            if math.hypot(pr.x, pr.z) > ISLAND_RADIUS + 4.0:
                continue

            # Hit obstacle
            hit_obs = False
            for obs in MAP_CONFIG["obstacles"]:
                if math.hypot(pr.x - obs["x"], pr.z - obs["z"]) < (obs["r"] + 0.45):
                    hit_obs = True
                    self.pending_events.append({"kind": "boom", "x": round(pr.x, 2), "z": round(pr.z, 2), "small": True})
                    break
            if hit_obs:
                continue

            # Hit enemy tank (immune while answering a vocabulary quiz!)
            hit_tank = False
            for target in all_players:
                if not target.alive or target.team == pr.team:
                    continue
                if math.hypot(pr.x - target.x, pr.z - target.z) < (TANK_RADIUS + 0.65):
                    hit_tank = True
                    if target.is_quiz_protected(now):
                        self.pending_events.append(
                            {
                                "kind": "shield_block",
                                "targetId": target.id,
                                "x": round(target.x, 2),
                                "z": round(target.z, 2),
                            }
                        )
                        break
                    dmg = random.randint(5, 10)  # 5% - 10% damage per shot!
                    target.hp = max(0, target.hp - dmg)
                    self.pending_events.append(
                        {
                            "kind": "hit",
                            "targetId": target.id,
                            "shooterId": pr.owner_id,
                            "damage": dmg,
                            "hp": target.hp,
                            "x": round(target.x, 2),
                            "z": round(target.z, 2),
                        }
                    )
                    if target.hp <= 0:
                        await self._handle_tank_ko(target, pr.owner_id, now)
                    break

            if not hit_tank:
                surviving.append(pr)
        self.projectiles = surviving

        # 8. Fortress Capture Progress
        fort_A = MAP_CONFIG["fortresses"]["A"]
        fort_B = MAP_CONFIG["fortresses"]["B"]

        # Fortress A (Red's home, captured by Blue B)
        b_in_a = sum(
            1
            for p in all_players
            if p.alive and p.team == "B" and math.hypot(p.x - fort_A["x"], p.z - fort_A["z"]) <= fort_A["captureRadius"]
        )
        a_in_a = sum(
            1
            for p in all_players
            if p.alive and p.team == "A" and math.hypot(p.x - fort_A["x"], p.z - fort_A["z"]) <= fort_A["captureRadius"]
        )
        self.contested_A = b_in_a > 0 and a_in_a > 0
        if b_in_a > 0 and a_in_a == 0:
            self.capture_A = min(100.0, self.capture_A + (8.5 + 3.8 * (b_in_a - 1)) * dt)
        elif b_in_a == 0 and self.capture_A > 0:
            self.capture_A = max(0.0, self.capture_A - 3.0 * dt)

        # Fortress B (Blue's home, captured by Red A)
        a_in_b = sum(
            1
            for p in all_players
            if p.alive and p.team == "A" and math.hypot(p.x - fort_B["x"], p.z - fort_B["z"]) <= fort_B["captureRadius"]
        )
        b_in_b = sum(
            1
            for p in all_players
            if p.alive and p.team == "B" and math.hypot(p.x - fort_B["x"], p.z - fort_B["z"]) <= fort_B["captureRadius"]
        )
        self.contested_B = a_in_b > 0 and b_in_b > 0
        if a_in_b > 0 and b_in_b == 0:
            self.capture_B = min(100.0, self.capture_B + (8.5 + 3.8 * (a_in_b - 1)) * dt)
        elif a_in_b == 0 and self.capture_B > 0:
            self.capture_B = max(0.0, self.capture_B - 3.0 * dt)

        if self.capture_B >= 100.0:
            self.winner = "A"
            self.win_reason = "capture"
        elif self.capture_A >= 100.0:
            self.winner = "B"
            self.win_reason = "capture"
        else:
            # Check total team elimination (all enemy tanks out of 3 respawns)
            a_remaining = sum(1 for p in all_players if p.team == "A" and not p.eliminated)
            b_remaining = sum(1 for p in all_players if p.team == "B" and not p.eliminated)
            if b_remaining == 0 and a_remaining > 0:
                self.winner = "A"
                self.win_reason = "eliminated"
            elif a_remaining == 0 and b_remaining > 0:
                self.winner = "B"
                self.win_reason = "eliminated"
            elif a_remaining == 0 and b_remaining == 0:
                self.winner = "A" if self.capture_B >= self.capture_A else "B"
                self.win_reason = "eliminated"

    async def _handle_tank_ko(self, victim: Player, killer_id: Optional[str], now: float):
        victim.alive = False
        victim.hp = 0
        victim.in_move = 0.0
        victim.in_steer = 0.0
        victim.in_shoot = False

        if victim.respawns_left > 0:
            victim.respawns_left -= 1
            victim.eliminated = False
            victim.respawn_at = now + 4.5
        else:
            victim.eliminated = True
            victim.respawn_at = 0.0

        if victim.active_quiz:
            victim.active_quiz = None
            await self.send_to(victim, {"type": "quiz_cancel"})
        killer = self.players.get(killer_id) if killer_id else None
        if killer and killer.team != victim.team:
            killer.kills += 1
        self.pending_events.append(
            {
                "kind": "ko",
                "victimId": victim.id,
                "victimName": victim.name,
                "victimTeam": victim.team,
                "eliminated": victim.eliminated,
                "respawnsLeft": victim.respawns_left,
                "killerId": killer.id if killer else None,
                "killerName": killer.name if killer else "",
                "x": round(victim.x, 2),
                "z": round(victim.z, 2),
            }
        )

    async def _start_quiz(self, player: Player, crate_type: str, now: float):
        active_custom = self.custom_vocab if self.custom_vocab else None
        q = generate_question(player.used_words, custom_vocab=active_custom)
        player.used_words.add(q["word"])
        max_history = len(active_custom) if active_custom else 60
        if len(player.used_words) >= max_history:
            player.used_words.clear()
        qid = gen_id("q")
        player.active_quiz = {
            "id": qid,
            "crateType": crate_type,
            "word": q["word"],
            "phonetic": q["phonetic"],
            "choices": q["choices"],
            "correctIndex": q["correct_index"],
            "correctMeaning": q["correct_meaning"],
            "expiresAt": now + QUIZ_TIMEOUT_SEC,
        }
        await self.send_to(
            player,
            {
                "type": "quiz_start",
                "quizId": qid,
                "crateType": crate_type,
                "word": q["word"],
                "phonetic": q["phonetic"],
                "choices": q["choices"],
                "timeoutSec": QUIZ_TIMEOUT_SEC,
            },
        )

    async def handle_quiz_answer(self, player: Player, quiz_id: str, choice_index: int, timed_out: bool = False):
        q = player.active_quiz
        if not q or q["id"] != quiz_id:
            return
        player.active_quiz = None
        # Keep shield active during the 1.25s result feedback display until modal closes
        player.quiz_shield_until = time.monotonic() + 1.25
        player.quiz_total += 1
        correct = (not timed_out) and (choice_index == q["correctIndex"])
        crate_type = q["crateType"]
        delta_hp = 0
        delta_ammo = 0

        if correct:
            player.quiz_correct += 1
            if crate_type == "health":
                old_hp = player.hp
                player.hp = min(MAX_HP, player.hp + 10)
                delta_hp = player.hp - old_hp
            else:
                old_ammo = player.ammo
                player.ammo = min(MAX_AMMO, player.ammo + 5)
                delta_ammo = player.ammo - old_ammo
        else:
            if crate_type == "health":
                old_hp = player.hp
                player.hp = max(0, player.hp - 2)
                delta_hp = player.hp - old_hp  # -2
            else:
                delta_ammo = 0

        await self.send_to(
            player,
            {
                "type": "quiz_result",
                "quizId": quiz_id,
                "crateType": crate_type,
                "correct": correct,
                "timedOut": timed_out,
                "correctIndex": q["correctIndex"],
                "correctMeaning": q["correctMeaning"],
                "deltaHp": delta_hp,
                "deltaAmmo": delta_ammo,
                "newHp": player.hp,
                "newAmmo": player.ammo,
            },
        )

        self.pending_events.append(
            {
                "kind": "quiz_feedback",
                "playerId": player.id,
                "correct": correct,
                "crateType": crate_type,
                "deltaHp": delta_hp,
                "deltaAmmo": delta_ammo,
                "x": round(player.x, 2),
                "z": round(player.z, 2),
            }
        )

        if player.hp <= 0 and player.alive:
            await self._handle_tank_ko(player, None, time.monotonic())

    def _update_bot(self, bot: Player, now: float):
        # Finish simulated bot quiz
        if bot.bot_quiz_finish_at > 0:
            if now < bot.bot_quiz_finish_at:
                bot.in_move = 0.0
                bot.in_steer = 0.0
                bot.in_shoot = False
                return
            else:
                bot.bot_quiz_finish_at = 0.0
                bot.quiz_total += 1
                if random.random() < 0.72:
                    bot.quiz_correct += 1
                    if bot.bot_quiz_crate_type == "health":
                        bot.hp = min(MAX_HP, bot.hp + 10)
                    else:
                        bot.ammo = MAX_AMMO
                else:
                    if bot.bot_quiz_crate_type == "health":
                        bot.hp = max(1, bot.hp - 2)

        enemy_team = "B" if bot.team == "A" else "A"
        enemy_fort = MAP_CONFIG["fortresses"][enemy_team]

        # Find nearest enemy tank (skip enemies currently protected while answering quiz!)
        nearest_enemy = None
        nearest_enemy_dist = 999.0
        for other in self.players.values():
            if other.alive and other.team == enemy_team and not other.is_quiz_protected(now):
                d = math.hypot(other.x - bot.x, other.z - bot.z)
                if d < nearest_enemy_dist:
                    nearest_enemy_dist = d
                    nearest_enemy = other

        # Decide navigation goal periodically
        if now >= bot.bot_rethink_at:
            bot.bot_rethink_at = now + random.uniform(1.0, 2.0)
            goal_found = False

            # Seek crate if low on ammo or HP
            desired_crate = None
            if bot.ammo <= 1:
                desired_crate = "ammo"
            elif bot.hp <= 55:
                desired_crate = "health"

            if desired_crate:
                best_c = None
                best_cd = 999.0
                for c in self.crates:
                    if c.active and c.crate_type == desired_crate:
                        cd = math.hypot(c.x - bot.x, c.z - bot.z)
                        if cd < best_cd:
                            best_cd = cd
                            best_c = c
                if best_c:
                    bot.bot_target_x = best_c.x
                    bot.bot_target_z = best_c.z
                    goal_found = True

            if not goal_found:
                # Attack enemy fortress with a bit of lane flanking spread
                lane_offset = (bot.slot - 1) * 14.0
                dist_to_fort = math.hypot(enemy_fort["x"] - bot.x, enemy_fort["z"] - bot.z)
                if dist_to_fort > 20.0:
                    bot.bot_target_x = clamp(enemy_fort["x"] + lane_offset, -34.0, 34.0)
                    bot.bot_target_z = enemy_fort["z"] * 0.55
                else:
                    bot.bot_target_x = enemy_fort["x"] + random.uniform(-3.0, 3.0)
                    bot.bot_target_z = enemy_fort["z"] + random.uniform(-3.0, 3.0)

        # If in combat range with ammo, aim at enemy tank; else drive toward goal
        aim_x, aim_z = bot.bot_target_x, bot.bot_target_z
        fighting = nearest_enemy is not None and nearest_enemy_dist < 24.0 and bot.ammo > 0
        if fighting:
            aim_x, aim_z = nearest_enemy.x, nearest_enemy.z

        # Simple obstacle avoidance vector
        dx = aim_x - bot.x
        dz = aim_z - bot.z
        dist_goal = math.hypot(dx, dz)

        avoid_x, avoid_z = 0.0, 0.0
        for obs in MAP_CONFIG["obstacles"]:
            ox = bot.x - obs["x"]
            oz = bot.z - obs["z"]
            od = math.hypot(ox, oz)
            safe = obs["r"] + TANK_RADIUS + 3.2
            if od < safe and od > 0.01:
                strength = (safe - od) / safe
                avoid_x += (ox / od) * strength * 14.0
                avoid_z += (oz / od) * strength * 14.0

        steer_tx = dx + avoid_x
        steer_tz = dz + avoid_z
        desired_yaw = math.atan2(steer_tx, steer_tz)
        diff = normalize_angle(desired_yaw - bot.yaw)

        # Negative steer turns left (yaw +=), positive steer turns right (yaw -=)
        bot.in_steer = clamp(-diff * 2.2, -1.0, 1.0)

        if fighting:
            # Keep comfortable skirmish distance
            if nearest_enemy_dist > 13.0:
                bot.in_move = 0.75 if abs(diff) < 1.0 else 0.25
            elif nearest_enemy_dist < 7.0:
                bot.in_move = -0.5
            else:
                bot.in_move = 0.2
            # Fire when lined up!
            enemy_yaw = math.atan2(nearest_enemy.x - bot.x, nearest_enemy.z - bot.z)
            aim_err = abs(normalize_angle(enemy_yaw - bot.yaw))
            bot.in_shoot = aim_err < 0.22 and random.random() < 0.35
        else:
            bot.in_shoot = False
            if dist_goal < 2.2:
                bot.in_move = 0.0
            else:
                bot.in_move = 0.9 if abs(diff) < 0.9 else 0.35


ROOMS: Dict[str, Room] = {}


@app.get("/")
async def index():
    return FileResponse(PUBLIC_DIR / "index.html")


@app.get("/health")
async def health():
    return {"status": "ok", "rooms": len(ROOMS)}


@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    await ws.accept()
    room: Optional[Room] = None
    player: Optional[Player] = None

    try:
        while True:
            raw = await ws.receive_text()
            try:
                msg = json.loads(raw)
            except json.JSONDecodeError:
                continue

            mtype = msg.get("type")

            if mtype == "create_room":
                if room and player:
                    room.remove_player(player.id)
                code = gen_room_code()
                room = Room(code)
                ROOMS[code] = room
                player = room.add_human(msg.get("name", "ผู้เล่น"), msg.get("team", "A"), ws)
                await ws.send_text(
                    json.dumps(
                        {
                            "type": "joined",
                            "playerId": player.id,
                            "roomCode": room.code,
                            "team": player.team,
                            "mapConfig": MAP_CONFIG,
                        },
                        ensure_ascii=False,
                    )
                )
                await room.broadcast(room.lobby_payload())

            elif mtype == "join_room":
                code = str(msg.get("roomCode", "")).strip().upper()
                target_room = ROOMS.get(code)
                if not target_room:
                    await ws.send_text(
                        json.dumps({"type": "error", "message": f"ไม่พบห้องรหัส '{code}' กรุณาตรวจสอบรหัสอีกครั้ง"}, ensure_ascii=False)
                    )
                    continue
                if room and player:
                    room.remove_player(player.id)
                added = target_room.add_human(msg.get("name", "ผู้เล่น"), msg.get("team", "A"), ws)
                if not added:
                    await ws.send_text(
                        json.dumps({"type": "error", "message": "ห้องนี้เต็มแล้ว (ครบ 6 คนแล้ว)"}, ensure_ascii=False)
                    )
                    continue
                room = target_room
                player = added
                await ws.send_text(
                    json.dumps(
                        {
                            "type": "joined",
                            "playerId": player.id,
                            "roomCode": room.code,
                            "team": player.team,
                            "mapConfig": MAP_CONFIG,
                        },
                        ensure_ascii=False,
                    )
                )
                await room.broadcast(room.lobby_payload())
                if room.status == "playing":
                    await room.send_to(player, {"type": "match_started"})

            elif mtype == "switch_team" and room and player:
                target_team = msg.get("team")
                if room.switch_team(player.id, target_team):
                    await room.broadcast(room.lobby_payload())
                else:
                    await room.send_to(player, {"type": "toast", "message": "ทีมนี้เต็มแล้ว (สูงสุด 3 คน)"})

            elif mtype == "toggle_bots" and room and player:
                if player.id == room.host_id and room.status == "lobby":
                    room.fill_bots = bool(msg.get("fillBots", True))
                    await room.broadcast(room.lobby_payload())

            elif mtype == "set_custom_vocab" and room and player:
                if player.id == room.host_id and room.status in ("lobby", "ended"):
                    mode = msg.get("mode", "custom")
                    raw_text = str(msg.get("rawText", ""))[:12000]
                    if mode == "default" or not raw_text.strip():
                        room.custom_vocab = []
                        room.custom_vocab_raw = ""
                        await room.broadcast(room.lobby_payload())
                        await room.send_to(
                            player,
                            {"type": "toast", "message": f"📚 ใช้คลังคำศัพท์มาตรฐาน ({len(VOCAB_BANK)} คำ)"},
                        )
                    else:
                        parsed = parse_custom_vocab(raw_text)
                        if not parsed:
                            await room.send_to(
                                player,
                                {
                                    "type": "toast",
                                    "message": "⚠️ ไม่พบคำศัพท์รูปแบบที่ถูกต้อง (ใช้รูปแบบ คำศัพท์ = คำแปล)",
                                },
                            )
                        else:
                            room.custom_vocab = parsed
                            room.custom_vocab_raw = raw_text
                            await room.broadcast(room.lobby_payload())
                            await room.send_to(
                                player,
                                {"type": "toast", "message": f"✅ บันทึกคำศัพท์ของห้องแล้ว ({len(parsed)} คำ)!"},
                            )

            elif mtype == "start_game" and room and player:
                if player.id == room.host_id and room.status in ("lobby", "ended"):
                    room.start_match()
                    await room.broadcast({"type": "match_started"})

            elif mtype == "back_to_lobby" and room and player:
                if player.id == room.host_id:
                    room.return_to_lobby()
                    await room.broadcast(room.lobby_payload())

            elif mtype == "input" and room and player and room.status == "playing":
                player.in_move = clamp(float(msg.get("move", 0.0)), -1.0, 1.0)
                player.in_steer = clamp(float(msg.get("steer", 0.0)), -1.0, 1.0)
                if msg.get("shoot"):
                    player.in_shoot = True

            elif mtype == "quiz_answer" and room and player and room.status == "playing":
                qid = str(msg.get("quizId", ""))
                choice_idx = int(msg.get("choiceIndex", -1))
                await room.handle_quiz_answer(player, qid, choice_idx)

            elif mtype == "ping":
                await ws.send_text(json.dumps({"type": "pong"}))

    except WebSocketDisconnect:
        pass
    except Exception:
        pass
    finally:
        if room and player:
            was_code = room.code
            room.remove_player(player.id)
            if was_code in ROOMS:
                await room.broadcast(room.lobby_payload())


if __name__ == "__main__":
    import uvicorn

    port = int(os.environ.get("PORT", "8000"))
    uvicorn.run("server:app", host="0.0.0.0", port=port, reload=False)
