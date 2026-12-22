# Defly.io FFA (Game-Mode 0) Server Specification & Protocol Architecture

> **Notice**: This specification is reverse-engineered directly from the client source code (`src/scripts.js` and `index.html`) of `defly-client`. All packet opcodes, byte offsets, data types, physics equations, and gameplay mechanics documented here are verified against the client implementation.

> The packet layouts below are current. For the measured constants, the other modes and the server itself see [SERVER.md](SERVER.md), which wins where the two differ.

---

## 1. High-Level Architecture

Defly.io is a 2D multiplayer shooter and territory capture game running at **60 ticks per second (60 Hz)**.

```
┌───────────────────────────────────────────────────────────────────┐
│                           DEFLY CLIENT                            │
│                                                                   │
│  ┌───────────────────────┐             ┌───────────────────────┐  │
│  │   PIXI.js Renderer    │             │   Input Loop (60Hz)   │  │
│  │ (Sprites, Walls, UI)  │             │ (WASD, Mouse, Space)  │  │
│  └───────────▲───────────┘             └───────────┬───────────┘  │
│              │ State Sync                          │ Opcode 2     │
│  ┌───────────┴─────────────────────────────────────▼───────────┐  │
│  │                WebSocket Client (ArrayBuffer)               │  │
│  └───────────────────────────────▲─────────────────────────────┘  │
└──────────────────────────────────┼────────────────────────────────┘
                                   │ WebSocket (ws://localhost:8000)
┌──────────────────────────────────▼────────────────────────────────┐
│                          DEFY FFA SERVER                          │
│                                                                   │
│  ┌─────────────────────────────────────────────────────────────┐  │
│  │                   WebSocket Server & Framer                 │  │
│  │          (Binary DataView / Big-Endian Packet Parser)       │  │
│  └───────────────┬─────────────────────────────▲───────────────┘  │
│                  │ Inputs                      │ World Updates    │
│  ┌───────────────▼─────────────────────────────┴───────────────┐  │
│  │                  60 FPS Tick Engine (16.66ms)               │  │
│  │                                                             │  │
│  │  • Player Kinematics (Acceleration, Friction, Clamping)     │  │
│  │  • Projectile Simulation & Collision Testing                │  │
│  │  • Tower Placement & Line Linking Mechanics                 │  │
│  │  • Cycle / Planar Polygon Detection (Shoelace Territory)    │  │
│  │  • XP, Levels (0..32), Skill Upgrades (0..6), Superpowers   │  │
│  │  • Leaderboard & 80% Map Dominance Victory Condition        │  │
│  └─────────────────────────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────────────────┘
```

### 1.1 Coordinate System & Units

- **Origin `(0, 0)`**: Top-left corner of the playable world.
- **X-axis**: Extends to the right, from `0` to `mapWidth` (`Oz`, e.g. `210.0` or `100.0`).
- **Y-axis**: Extends downwards, from `0` to `mapHeight` (`ez`, e.g. `120.0` or `100.0`).
- **Angles**: Measured in radians clockwise from the positive X-axis:
  - `0` rad: pointing East (right)
  - `+PI/2` rad: pointing South (down)
  - `PI` or `-PI` rad: pointing West (left)
  - `-PI/2` rad: pointing North (up)
- **Time Base**: 60 ticks/sec ($\Delta t = \frac{1}{60} \text{ s} \approx 16.666 \text{ ms}$). All velocities in tick updates (`sx`, `sy`) are scaled by $\frac{1}{60}$ per tick.

### 1.2 Binary Data Conventions

All network packets are binary WebSocket frames (`binaryType = "arraybuffer"`).

- Multi-byte numerical values (`int16`, `int32`, `float32`) use standard **Big-Endian** byte order (`DataView.prototype.get*(..., false)`).
- **String Format**:
  - Byte 0: `uint8` length $L$ (number of UTF-16 code units, max 255).
  - Bytes $1 \dots 2L$: Big-Endian 16-bit code units (`char.charCodeAt(i)`).

```typescript
function readString(
  view: DataView,
  offset: number,
): { str: string; bytesRead: number } {
  const len = view.getUint8(offset);
  let str = "";
  for (let i = 0; i < len; i++) {
    const code = view.getUint16(offset + 1 + i * 2, false);
    str += String.fromCharCode(code);
  }
  return { str, bytesRead: 1 + len * 2 };
}

function writeString(view: DataView, offset: number, str: string): number {
  const len = Math.min(str.length, 255);
  view.setUint8(offset++, len);
  for (let i = 0; i < len; i++) {
    view.setUint16(offset, str.charCodeAt(i), false);
    offset += 2;
  }
  return offset;
}
```

---

## 2. Server Discovery & Handshake Flow

### 2.1 Server List Discovery: `GET /servers/0.json`

The client requests `/servers/0.json` (where `0` denotes FFA game mode).
For local testing, the client expects:

```json
{
  "LOCAL": { "uri": "localhost:8000" }
}
```

Before joining, the client sends a 3-ping sequence:

1. Client connects WebSocket to `ws://localhost:8000`.
2. Client sends 1-byte message: `[99]`.
3. Server echoes 1-byte message: `[99]`.
4. Client measures RTT and closes socket.

### 2.2 Local Session Connection

When the user clicks "Play":

- The client sets `serverUri = "localhost:8000"` and `sessionId = "local-session"`.
- Establishes a binary WebSocket connection to `ws://localhost:8000`.
- On `socket.onopen`, the client transmits **Opcode 1 (Handshake)**.

### 2.3 Handshake Packet: Opcode 1 (Client $\to$ Server)

Total size: Variable ($3 + 2 \times L_u + 2 \times L_t + 9$ bytes).

| Offset             | Type            | Field            | Description                    |
| ------------------ | --------------- | ---------------- | ------------------------------ |
| `0`                | `uint8`         | `opcode`         | Always `1`                     |
| `1`                | `uint8`         | `usernameLength` | Length $L_u$ of username       |
| `2`                | `uint16-BE[Lu]` | `username`       | Big-Endian UTF-16 code units   |
| `2 + 2*Lu`         | `uint8`         | `tokenLength`    | Length $L_t$ of sessionId      |
| `3 + 2*Lu`         | `uint16-BE[Lt]` | `token`          | Big-Endian UTF-16 code units   |
| `3 + 2*Lu + 2*Lt`  | `int32`         | `selectedSkin`   | Skin ID (e.g. 1 to 50+)        |
| `7 + 2*Lu + 2*Lt`  | `int32`         | `gamesPlayed`    | Total games played stat (`qz`) |
| `11 + 2*Lu + 2*Lt` | `uint8`         | `badgeId`        | Badge ID (0: None, 1..61)      |

---

## 3. Server $\to$ Client Packet Specification

### 3.1 Opcode 2: Game Initialization & Player Spawn

Sent by server immediately upon accepting Opcode 1 or upon player respawn (Opcode 4).
Minimum size: 83 bytes (plus optional upgrade caps and superpower lists, typically 148+ bytes).

| Offset    | Type                    | Field              | Variable in Client | Description / Recommended FFA Value                        |
| --------- | ----------------------- | ------------------ | ------------------ | ---------------------------------------------------------- |
| `0`       | `uint8`                 | `opcode`           | -                  | Always `2`                                                 |
| `1..4`    | `int32`                 | `playerId`         | `HV`               | Unique assigned player ID                                  |
| `5..8`    | `int32`                 | `serverTick`       | `lz`               | Current server tick counter                                |
| `9..12`   | `float32`               | `mapWidth`         | `Oz`               | Map width in units (e.g. `210.0`)                          |
| `13..16`  | `float32`               | `mapHeight`        | `ez`               | Map height in units (e.g. `120.0`)                         |
| `17..20`  | `float32`               | `playerSize`       | `kz`               | Base helicopter radius (e.g. `1.0`)                        |
| `21..24`  | `float32`               | `dotRadius`        | `Iz`               | Tower/dot radius (e.g. `2.0`)                              |
| `25..28`  | `float32`               | `bulletRadius`     | `Az`               | Projectile radius (e.g. `0.3`)                             |
| `29..32`  | `float32`               | `playerSpeed`      | `QV`               | Movement speed scaling (e.g. `0.6763066`)                  |
| `33..36`  | `float32`               | `wallThickness`    | `dV`               | Wall visual thickness (e.g. `0.1`)                         |
| `37..40`  | `float32`               | `maxSpeed`         | `fV`               | Helicopter max velocity limit (e.g. `9.0`)                 |
| `41..44`  | `float32`               | `acceleration`     | `TV`               | Helicopter acceleration rate (e.g. `48.0`)                 |
| `45..48`  | `float32`               | `friction`         | `$V`               | Helicopter deceleration/friction (e.g. `24.0`)             |
| `49..52`  | `float32`               | `unused`           | -                  | Unused float (`0.0`)                                       |
| `53..56`  | `float32`               | `lengthOfLine`     | `lengthOfLine`     | Max line connecting distance (e.g. `30.0` or `70.0`)       |
| `57..60`  | `float32`               | `maxLineBase`      | `Nz`               | Base build range (e.g. `70.0`)                             |
| `61..64`  | `float32`               | `bulletSpeedBase`  | `zV`               | Base bullet projectile speed (e.g. `40.0`)                 |
| `65..68`  | `float32`               | `spawnX`           | `l`                | Initial player spawn X coordinate                          |
| `69..72`  | `float32`               | `spawnY`           | `D`                | Initial player spawn Y coordinate                          |
| `73..76`  | `int32`                 | `teamId`           | `MV`               | FFA: Same as `playerId`                                    |
| `77..80`  | `int32`                 | `mapShape`         | `iV`               | `0`: Square/Rectangle, `1`: Hexagon, `2`: Circle           |
| `81`      | `uint8`                 | `teamModeFlag`     | `Pz`               | `0` for FFA                                                |
| `82`      | `uint8`                 | `flags`            | -                  | Bit 0: `oV`, Bit 1: `FV`, Bit 2: `SV` (set `0`)            |
| `83..89`  | `uint8[7]`              | `possibleUpgrades` | `possibleUpgrades` | Max levels for the 7 skills (e.g. `[8, 8, 8, 8, 8, 8, 8]`) |
| `90`      | `uint8`                 | `superpowerCount`  | -                  | Available superpower count (e.g. `7`)                      |
| `91..97`  | `uint8[7]`              | `superpowerIds`    | -                  | Array: `[0, 1, 2, 3, 4, 5, 6]`                             |
| `98`      | `uint8`                 | `cooldownCount`    | -                  | Cooldown definitions count (e.g. `7`)                      |
| `99..154` | `(float32, float32)[7]` | `superpowerTimers` | `Dl`, `vl`         | Pairs of duration (s) and cooldown (s) for each superpower |

Superpower Timers default values:

- `0` (Dual Fire): `duration = 10.0`, `cooldown = 30.0`
- `1` (Speed Boost): `duration = 10.0`, `cooldown = 30.0`
- `2` (Clone): `duration = 10.0`, `cooldown = 30.0`
- `3` (Shield): `duration = 10.0`, `cooldown = 30.0`
- `4` (Flashbang): `duration = 10.0`, `cooldown = 30.0`
- `5` (Teleport): `duration = 1.0`, `cooldown = 30.0`
- `6` (Grenade): `duration = 10.0`, `cooldown = 30.0`

---

### 3.2 Opcode 4: World Tick Update (60 FPS)

Transmitted to all connected players every server tick (16.66ms).
Size: $7 + 25 \times N$ bytes (where $N$ is the number of active players).

| Offset          | Type              | Field         | Description                                                |
| --------------- | ----------------- | ------------- | ---------------------------------------------------------- |
| `0`             | `uint8`           | `opcode`      | Always `4`                                                 |
| `1..4`          | `int32`           | `serverTick`  | Current tick index (`Vz`)                                  |
| `5..6`          | `int16`           | `playerCount` | Number of players in payload                               |
| **Player Data** | **25 bytes each** |               | Repeated for each player:                                  |
| `+0..+3`        | `int32`           | `id`          | Player ID                                                  |
| `+4..+7`        | `float32`         | `x`           | World X position                                           |
| `+8..+11`       | `float32`         | `y`           | World Y position                                           |
| `+12..+15`      | `float32`         | `sx`          | Velocity X component (units/second)                        |
| `+16..+19`      | `float32`         | `sy`          | Velocity Y component (units/second)                        |
| `+20..+23`      | `float32`         | `rotation`    | Visual rotation angle (radians)                            |
| `+24`           | `uint8`           | `superpower`  | Superpower state: `255` = none, `3` = active shield sprite |

> **Note**: Any player ID previously known to the client that is omitted from this list is automatically despawned and removed from the stage.

---

### 3.3 Opcode 6: Single Dot Created

Size: 27 bytes. Sent when a new tower/dot is placed.

| Offset   | Type      | Field          | Description                            |
| -------- | --------- | -------------- | -------------------------------------- |
| `0`      | `uint8`   | `opcode`       | `6`                                    |
| `1..4`   | `int32`   | `dotId`        | Unique dot ID                          |
| `5..8`   | `int32`   | `ownerId`      | Player ID who owns this tower          |
| `9..12`  | `float32` | `x`            | World X position                       |
| `13..16` | `float32` | `y`            | World Y position                       |
| `17`     | `uint8`   | `hp`           | Current HP (1..maxHP)                  |
| `18`     | `uint8`   | `maxHP`        | Maximum HP                             |
| `19..22` | `float32` | `shieldAppear` | Shield visual percent (`0.0` to `1.0`) |
| `23..26` | `int32`   | `creationTurn` | Server tick when created               |

---

### 3.4 Opcode 49: Batch Dots Created (Sync)

Size: $3 + 26 \times N$ bytes. Sent to freshly joined players to sync all existing towers.

| Offset | Type              | Field    | Description                                                                    |
| ------ | ----------------- | -------- | ------------------------------------------------------------------------------ |
| `0`    | `uint8`           | `opcode` | `49`                                                                           |
| `1..2` | `int16`           | `count`  | Number of dots in batch                                                        |
| `3..`  | `bytes[26*count]` | `dots`   | Sequential 26-byte dot records (identical to Opcode 6 without the opcode byte) |

---

### 3.5 Opcode 7: Single Wall Line Created

Size: 25 bytes. Sent when a line linking two dots is placed.

| Offset   | Type    | Field         | Description                         |
| -------- | ------- | ------------- | ----------------------------------- |
| `0`      | `uint8` | `opcode`      | `7`                                 |
| `1..4`   | `int32` | `lineId`      | Unique line ID                      |
| `5..8`   | `int32` | `ownerId`     | Player ID who owns the line         |
| `9..12`  | `int32` | `dot1Id`      | ID of first endpoint dot            |
| `13..16` | `int32` | `dot2Id`      | ID of second endpoint dot           |
| `17..20` | `int32` | `leftZoneId`  | Zone ID on left side (`0` if none)  |
| `21..24` | `int32` | `rightZoneId` | Zone ID on right side (`0` if none) |

---

### 3.6 Opcode 50: Batch Wall Lines Created (Sync)

Size: $3 + 24 \times N$ bytes. Sent to freshly joined players to sync all existing wall lines.

| Offset | Type              | Field    | Description                                                                     |
| ------ | ----------------- | -------- | ------------------------------------------------------------------------------- |
| `0`    | `uint8`           | `opcode` | `50`                                                                            |
| `1..2` | `int16`           | `count`  | Number of lines in batch                                                        |
| `3..`  | `bytes[24*count]` | `lines`  | Sequential 24-byte line records (identical to Opcode 7 without the opcode byte) |

---

### 3.7 Opcode 8 & 20: Territorial Zone Created / Updated

- `Opcode 8`: Animated zone creation (fades in smoothly).
- `Opcode 20`: Static zone creation.

Size: Variable ($15 + 5 \times L$ bytes for standard mode, or $17 + 5 \times L + 4 \times V + 16$ bytes for simplified mode).

| Offset         | Type             | Field         | Description                               |
| -------------- | ---------------- | ------------- | ----------------------------------------- |
| `0`            | `uint8`          | `opcode`      | `8` or `20`                               |
| `1..4`         | `int32`          | `zoneId`      | Unique territory zone ID                  |
| `5..8`         | `int32`          | `ownerId`     | Player ID who owns territory              |
| `9..12`        | `float32`        | `areaScore`   | Polygon surface area                      |
| `13..14`       | `int16`          | `lineCount`   | Number of perimeter lines $L$             |
| **Perimeter**  | **5 bytes each** |               | Repeated $L$ times:                       |
| `+0..+3`       | `int32`          | `lineId`      | Perimeter line ID                         |
| `+4`           | `uint8`          | `sideFlag`    | `0` = leftZoneId, `1` = rightZoneId       |
| **Simplified** | _(Optional)_     |               | Appended if `byteLength > 15 + 5*L`:      |
| `15 + 5*L`     | `int16`          | `vertexCount` | Number of vertices $V$                    |
| `17 + 5*L`     | `int32[V]`       | `dotIds`      | IDs of dots forming the polygon perimeter |
| `+0..+15`      | `float32[4]`     | `bounds`      | Bounding box: `minX, maxX, minY, maxY`    |

---

### 3.8 Opcode 51: Bulk Territorial Zones Sync

Synchronizes all active territory polygons upon player join.
Format:

- `int16 standardCount` followed by $N_1$ standard zone payloads.
- `int16 staticCount` followed by $N_2$ static zone payloads.
- `int16 simplifiedCount` followed by $N_3$ simplified zone payloads.

---

### 3.9 Opcode 9: Dot Destroyed

Size: 9 bytes (or 21 bytes with explosion coordinate details).

| Offset                | Type      | Field      | Description                                   |
| --------------------- | --------- | ---------- | --------------------------------------------- |
| `0`                   | `uint8`   | `opcode`   | `9`                                           |
| `1..4`                | `int32`   | `dotId`    | Destroyed dot ID                              |
| `5..8`                | `int32`   | `bulletId` | Bullet that dealt the final hit (`0` if none) |
| _(optional)_ `9..12`  | `int32`   | `ownerId`  | Dot owner ID                                  |
| _(optional)_ `13..16` | `float32` | `x`        | Explosion X position                          |
| _(optional)_ `17..20` | `float32` | `y`        | Explosion Y position                          |

---

### 3.10 Opcode 10: Player Death Event

Size: 10 bytes (or 14 / 18 bytes with score and secondary killer details).

| Offset   | Type      | Field         | Description                                                                                                                                                                                               |
| -------- | --------- | ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `0`      | `uint8`   | `opcode`      | `10`                                                                                                                                                                                                      |
| `1..4`   | `int32`   | `victimId`    | Player ID who died                                                                                                                                                                                        |
| `5`      | `uint8`   | `deathCause`  | Cause of death: <br>`0`: Connection lost<br>`1`: Shot by bullet (`killerId`)<br>`2`: Crashed into wall (`secondaryKillerId` gets kill)<br>`3`: Player vs player collision<br>`5`: Exploded by grenade/EMP |
| `6..9`   | `int32`   | `killerId`    | Player ID credited with the kill                                                                                                                                                                          |
| `10..13` | `float32` | `score`       | Score points delta (default `50.0`)                                                                                                                                                                       |
| `14..17` | `int32`   | `secondaryId` | Wall owner ID for deathCause 2                                                                                                                                                                            |

---

### 3.11 Opcode 52: Player Territory Wipe

Size: 5 bytes. Removes all dots, lines, and zones owned by `playerId`. Sent immediately when a player dies in FFA mode.

| Offset | Type    | Field      | Description                            |
| ------ | ------- | ---------- | -------------------------------------- |
| `0`    | `uint8` | `opcode`   | `52`                                   |
| `1..4` | `int32` | `playerId` | Player whose network objects are wiped |

---

### 3.12 Opcode 11: Leaderboard & Player Stats

Sent periodically (e.g. every 1 second / 60 ticks).
Size: $22 + 8 \times N$ bytes (where $N \le 10$).

| Offset      | Type             | Field          | Description                                                                                                |
| ----------- | ---------------- | -------------- | ---------------------------------------------------------------------------------------------------------- |
| `0`         | `uint8`          | `opcode`       | `11`                                                                                                       |
| `1..2`      | `int16`          | `playerCount`  | Total players online in game room                                                                          |
| `3..4`      | `int16`          | `myRank`       | 0-indexed rank of recipient player (`0` = 1st)                                                             |
| `5..8`      | `int32`          | `myPoints`     | Score points of recipient player                                                                           |
| `9..12`     | `float32`        | `myMapControl` | Territory area controlled by recipient player (client calculates $\% = \frac{\text{area} \times 100}{tD}$) |
| `13..20`    | `bytes[8]`       | `reserved`     | Reserved / padding                                                                                         |
| `21`        | `uint8`          | `entryCount`   | Number of top players in leaderboard array ($N \le 10$)                                                    |
| **Entries** | **8 bytes each** |                | Array of top entries:                                                                                      |
| `+0..+3`    | `int32`          | `id`           | Player ID                                                                                                  |
| `+4..+7`    | `int32`          | `points`       | Player score points                                                                                        |

---

### 3.13 Opcode 12: Active Building Dot (`ownPlayer`)

Size: 5 bytes. Sets or clears the active anchor tower for wall line preview.

| Offset | Type    | Field    | Description                              |
| ------ | ------- | -------- | ---------------------------------------- |
| `0`    | `uint8` | `opcode` | `12`                                     |
| `1..4` | `int32` | `dotId`  | Active anchor dot ID (`0` to disconnect) |

---

### 3.14 Opcode 13: Bullet Spawn / Update

Size: 37 bytes. Sent to broadcast a fired projectile.

| Offset   | Type      | Field         | Description                               |
| -------- | --------- | ------------- | ----------------------------------------- |
| `0`      | `uint8`   | `opcode`      | `13`                                      |
| `1..4`   | `int32`   | `initialTurn` | Server tick when projectile was fired     |
| `5..8`   | `int32`   | `bulletId`    | Unique bullet ID                          |
| `9..12`  | `int32`   | `ownerId`     | Player ID who shot it                     |
| `13..16` | `int32`   | `creatorId`   | Creator player ID (used for scoring `HV`) |
| `17..20` | `float32` | `x`           | Spawn X coordinate                        |
| `21..24` | `float32` | `y`           | Spawn Y coordinate                        |
| `25..28` | `float32` | `sx`          | Velocity X (units/sec)                    |
| `29..32` | `float32` | `sy`          | Velocity Y (units/sec)                    |
| `33..36` | `int32`   | `lifetime`    | Remaining lifetime in ticks               |

---

### 3.15 Opcode 14: Bullet Removed

Size: 5 bytes. Despawns projectile.

| Offset | Type    | Field      | Description              |
| ------ | ------- | ---------- | ------------------------ |
| `0`    | `uint8` | `opcode`   | `14`                     |
| `1..4` | `int32` | `bulletId` | Projectile ID to despawn |

---

### 3.16 Opcode 15 & 32: Zone Removed

Size: 5 bytes.

- `Opcode 15`: Animated fade-out removal.
- `Opcode 32`: Instant removal.

| Offset | Type    | Field    | Description       |
| ------ | ------- | -------- | ----------------- |
| `0`    | `uint8` | `opcode` | `15` or `32`      |
| `1..4` | `int32` | `zoneId` | Zone ID to delete |

---

### 3.17 Opcode 21: Player Level, XP & Upgrades Sync

Size: 14 bytes. Sent whenever a player earns XP, gains a level, or upgrades a skill.

| Offset | Type      | Field                | Description                                  |
| ------ | --------- | -------------------- | -------------------------------------------- |
| `0`    | `uint8`   | `opcode`             | `21`                                         |
| `1`    | `uint8`   | `level`              | Current level (`0` to `32`)                  |
| `2..5` | `float32` | `xpProgress`         | Progress towards next level (`0.0` to `1.0`) |
| `6`    | `uint8`   | `upgradePoints`      | Unspent upgrade points available to spend    |
| `7`    | `uint8`   | `skill0_Speed`       | Player speed level (0..8)                    |
| `8`    | `uint8`   | `skill1_BulletSpeed` | Bullet speed level (0..8)                    |
| `9`    | `uint8`   | `skill2_BulletRange` | Bullet range level (0..8)                    |
| `10`   | `uint8`   | `skill3_ReloadSpeed` | Reload speed level (0..8)                    |
| `11`   | `uint8`   | `skill4_BuildRange`  | Build range level (0..8)                     |
| `12`   | `uint8`   | `skill5_TowerShield` | Tower shield level (0..8)                    |
| `13`   | `uint8`   | `skill6_TowerHP`     | Tower health level (0..8)                    |

---

### 3.18 Opcode 22: Dot Damaged

Size: 9 bytes. Notifies client that a projectile struck a tower, decrementing HP by 1.

| Offset | Type    | Field      | Description                       |
| ------ | ------- | ---------- | --------------------------------- |
| `0`    | `uint8` | `opcode`   | `22`                              |
| `1..4` | `int32` | `dotId`    | Struck tower ID                   |
| `5..8` | `int32` | `bulletId` | Bullet ID that hit it (despawned) |

---

### 3.19 Opcode 30: Dot Repaired / Restored

Size: 5 bytes (or 10 bytes with shield data). Restores tower to full HP.

| Offset              | Type      | Field          | Description           |
| ------------------- | --------- | -------------- | --------------------- |
| `0`                 | `uint8`   | `opcode`       | `30`                  |
| `1..4`              | `int32`   | `dotId`        | Dot ID                |
| _(optional)_ `5`    | `uint8`   | `maxHP`        | Max HP                |
| _(optional)_ `6..9` | `float32` | `shieldAppear` | Shield visual percent |

---

### 3.20 Opcode 23: Open Superpower Selector UI

Size: 1 byte (`[23]`). Sent when a player reaches level 20 to open the superpower selection modal.

---

### 3.21 Opcode 24: Superpower Charge & Status Update

Size: 6 bytes. Synchronizes superpower fuel bar.

| Offset | Type      | Field      | Description                                              |
| ------ | --------- | ---------- | -------------------------------------------------------- |
| `0`    | `uint8`   | `opcode`   | `24`                                                     |
| `1..4` | `float32` | `charge`   | Fuel/charge percentage (`0.0` to `1.0`)                  |
| `5`    | `uint8`   | `isActive` | `1` if superpower is currently active, `0` if recharging |

---

### 3.22 Opcode 29: Player Metadata Sync (Join / Appearance)

Sent when a player joins or updates their skin/badge.

| Offset     | Type           | Field            | Description                  |
| ---------- | -------------- | ---------------- | ---------------------------- |
| `0`        | `uint8`        | `opcode`         | `29`                         |
| `1..4`     | `int32`        | `playerId`       | Player ID                    |
| `5`        | `uint8`        | `usernameLength` | Username length $L$          |
| `6`        | `uint16-BE[L]` | `username`       | Big-Endian UTF-16 code units |
| `6 + 2*L`  | `int32`        | `skinId`         | Skin ID (e.g. `1`)           |
| `10 + 2*L` | `int32`        | `teamId`         | In FFA: same as `playerId`   |
| `14 + 2*L` | `uint8`        | `badgeId`        | Badge ID (`0` if none)       |

---

### 3.23 Opcode 31: Minimap Territory Scanlines Update

Draws territorial bitmap lines directly to the minimap canvas (96x96 pixels).

| Offset        | Type             | Field      | Description                                    |
| ------------- | ---------------- | ---------- | ---------------------------------------------- |
| `0`           | `uint8`          | `opcode`   | `31`                                           |
| `1..4`        | `int32`          | `playerId` | Territory owner ID (`0` to clear/flash canvas) |
| **Scanlines** | **3 bytes each** |            | Array of triplets:                             |
| `+0`          | `uint8`          | `y`        | Minimap canvas Y row (0..95)                   |
| `+1`          | `uint8`          | `x1`       | Span start X pixel (0..95)                     |
| `+2`          | `uint8`          | `x2`       | Span end X pixel (0..95)                       |

---

### 3.24 Opcode 34: Game Over Stats

Size: 18 bytes. Sent to the deceased player to display final round stats.

| Offset   | Type      | Field           | Description                 |
| -------- | --------- | --------------- | --------------------------- |
| `0`      | `uint8`   | `opcode`        | `34`                        |
| `1`      | `uint8`   | `flags`         | Unused/padding              |
| `2..5`   | `float32` | `mapControlled` | Max territory area achieved |
| `6..9`   | `float32` | `finalScore`    | Final score points          |
| `10..13` | `float32` | `coinsEarned`   | Coins earned                |
| `14..17` | `float32` | `extra`         | Extra statistic             |

---

### 3.25 Opcode 40: Game Won Celebration

Size: 5 bytes. Sent when a player eliminates all opponents after reaching 80% map control.

| Offset | Type    | Field          | Description                                    |
| ------ | ------- | -------------- | ---------------------------------------------- |
| `0`    | `uint8` | `opcode`       | `40`                                           |
| `1..4` | `int32` | `restartTicks` | Ticks until server restarts (e.g. `600` = 10s) |

---

### 3.26 Opcode 54: 80% Map Control Dominance Notice

Size: 5 bytes. Broadcast when a player reaches $\ge 80\%$ territory.

| Offset | Type    | Field      | Description                                          |
| ------ | ------- | ---------- | ---------------------------------------------------- |
| `0`    | `uint8` | `opcode`   | `54`                                                 |
| `1..4` | `int32` | `playerId` | Player ID who reached 80% (`0` if dropped below 80%) |

---

### 3.27 Opcode 41: Chat & Notification Message

Size: $5 + 2 \times L$ bytes.

| Offset | Type           | Field      | Description                                                                                                            |
| ------ | -------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------- |
| `0`    | `uint8`        | `opcode`   | `41`                                                                                                                   |
| `1..4` | `int32`        | `senderId` | `-2`: Modal popup alert<br>`-1`: System announcement (orange)<br>`0`: Server notification<br>`>0`: Player chat message |
| `5`    | `uint8`        | `length`   | Number of characters $L$                                                                                               |
| `6`    | `uint16-BE[L]` | `text`     | Big-Endian UTF-16 code units                                                                                           |

---

### 3.28 Opcode 98: Inactivity Disconnect

Size: 1 byte (`[98]`). Server disconnects client due to lack of input.

---

### 3.29 Opcode 99: Latency Pong Response

Size: 1 byte (`[99]`). Response to client's ping.

---

## 4. Client $\to$ Server Packet Specification

### 4.1 Opcode 2: Player Input (Sent at 60 FPS)

Size: 16 bytes payload (allocated inside a 20-byte ArrayBuffer).

| Offset   | Type      | Field           | Description                                                                                      |
| -------- | --------- | --------------- | ------------------------------------------------------------------------------------------------ |
| `0`      | `uint8`   | `opcode`        | `2`                                                                                              |
| `1`      | `uint8`   | `flags`         | Bitmask: <br>Bit 0 (`1`): `shooting`<br>Bit 1 (`2`): `moving`<br>Bit 2 (`4`): `superpowerActive` |
| `2..5`   | `float32` | `moveDirection` | Direction in radians (`-PI` to `+PI`)                                                            |
| `6..9`   | `float32` | `aimDirection`  | Aim direction in radians (`-PI` to `+PI`)                                                        |
| `10..11` | `int16`   | `ping`          | Client smoothed latency in milliseconds                                                          |
| `12..15` | `float32` | `aimDistance`   | Distance from player to mouse cursor                                                             |

---

### 4.2 Opcode 4: Respawn Request

Size: 5 bytes. Sent when clicking "Respawn" button.

| Offset | Type    | Field          | Description |
| ------ | ------- | -------------- | ----------- |
| `0`    | `uint8` | `opcode`       | `4`         |
| `1..4` | `int32` | `selectedSkin` | Skin ID     |

---

### 4.3 Opcode 5: Upgrade Skill Request

Size: 2 bytes. Sent when clicking the "+" button on a skill bar.

| Offset | Type    | Field        | Description                                                                                                                                                                                                                                                                                                                                                              |
| ------ | ------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `0`    | `uint8` | `opcode`     | `5`                                                                                                                                                                                                                                                                                                                                                                      |
| `1`    | `uint8` | `skillIndex` | Index of skill to upgrade (`0` to `6`):<br>**0: Player speed** (`skill-bar-0`, key 1)<br>**1: Bullet speed** (`skill-bar-1`, key 2)<br>**2: Bullet range** (`skill-bar-2`, key 3)<br>**3: Reload speed** (`skill-bar-3`, key 4)<br>**4: Build range** (`skill-bar-4`, key 5)<br>**5: Tower shield** (`skill-bar-5`, key 6)<br>**6: Tower health** (`skill-bar-6`, key 7) |

---

### 4.4 Opcode 6: Select Superpower

Size: 2 bytes. Sent when reaching level 20 to select one of 7 superpowers.

| Offset | Type    | Field          | Description                                                                                                        |
| ------ | ------- | -------------- | ------------------------------------------------------------------------------------------------------------------ |
| `0`    | `uint8` | `opcode`       | `6`                                                                                                                |
| `1`    | `uint8` | `superpowerId` | `0`: Dual Fire<br>`1`: Speed Boost<br>`2`: Clone<br>`3`: Shield<br>`4`: Flashbang<br>`5`: Teleport<br>`6`: Grenade |

---

### 4.5 Opcode 7: Activate Superpower

Size: 9 bytes. Sent when pressing superpower key (`E` or `Shift`).

| Offset | Type      | Field          | Description                   |
| ------ | --------- | -------------- | ----------------------------- |
| `0`    | `uint8`   | `opcode`       | `7`                           |
| `1..4` | `float32` | `aimDirection` | Aim direction in radians      |
| `5..8` | `float32` | `aimDistance`  | Distance to target coordinate |

---

### 4.6 Opcode 10: Send Chat Message

Size: $2 + 2 \times L$ bytes.

| Offset | Type           | Field    | Description                   |
| ------ | -------------- | -------- | ----------------------------- |
| `0`    | `uint8`        | `opcode` | `10`                          |
| `1`    | `uint8`        | `length` | Character count $L$ (max 255) |
| `2`    | `uint16-BE[L]` | `text`   | UTF-16 BE string              |

---

### 4.7 Opcode 16: Build / Place Dot

Size: 1 byte (`[16]`). Sent when pressing `Space` or `Right Click`.

- If no active anchor tower exists (`ownPlayer == null`), places a new tower.
- If an active anchor tower exists and line distance $\le lengthOfLine$, places tower and links wall line.

---

### 4.8 Opcode 99: Latency Ping

Size: 1 byte (`[99]`). Sent periodically by client to calculate RTT latency. Server must echo `[99]`.

---

## 5. Game Mechanics & Simulation Rules (FFA Mode)

### 5.1 Player Kinematics

Movement physics in `src/scripts.js` (`DP(z, V)`):

1. **Speed Multiplier**:
   $$D = \left(1 + \frac{\text{upgrades}[0] \times 0.3}{8}\right) \times (\text{SpeedBoostActive} ? 1.5 : 1.0)$$
   Max speed level (+8) grants $+30\%$ speed.
2. **Acceleration & Friction**:
   - If moving:
     $$v_x \gets v_x + \cos(\text{moveDir}) \times \frac{TV \times D}{60}$$
     $$v_y \gets v_y + \sin(\text{moveDir}) \times \frac{TV \times D}{60}$$
   - If not moving (deceleration/braking towards 0):
     $$v = \sqrt{v_x^2 + v_y^2}$$
     $$\text{brakeAngle} = \text{atan2}(v_y, v_x) + \pi$$
     $$v_x \gets v_x + \cos(\text{brakeAngle}) \times \min\left(v, \frac{\$V \times D}{60}\right)$$
     $$v_y \gets v_y + \sin(\text{brakeAngle}) \times \min\left(v, \frac{\$V \times D}{60}\right)$$
3. **Speed Clamp**:
   $$\text{maxSpeed} = fV \times D$$
   If $\sqrt{v_x^2 + v_y^2} > \text{maxSpeed}$, velocity vector is normalized to $\text{maxSpeed}$.
4. **Position Step & Boundary Clamping**:
   $$x \gets x + \frac{v_x}{60}, \quad y \gets y + \frac{v_y}{60}$$
   Clamped within $[0, \text{mapWidth}]$ and $[0, \text{mapHeight}]$.

---

### 5.2 Building Mechanics

1. **Tower Placement Position**:
   Towers are placed ahead of the helicopter according to Skill 4 (Build Range):
   $$\text{offset} = \min\left(\text{aimDistance}, \frac{\text{upgrades}[4]}{2}\right)$$
   $$x_{\text{dot}} = x + \text{offset} \times \cos(\text{aimDir}), \quad y_{\text{dot}} = y + \text{offset} \times \sin(\text{aimDir})$$
2. **Tower Overlap & Proximity Constraints**:
   - Must be at least $\text{dotRadius} \times 2$ away from all existing towers.
   - Must not be placed directly on top of existing lines.
3. **Connecting Walls**:
   - If an active anchor tower $D_1$ exists:
     - Distance $\text{dist}(D_1, D_2)$ must be $\le \text{lengthOfLine}$.
     - Line segment $(D_1, D_2)$ must NOT intersect any existing enemy wall line.
   - On placement:
     - Send Opcode 6 (Dot created)
     - Send Opcode 7 (Line created)
     - Update anchor: `ownPlayer = D_2` (Opcode 12)

---

### 5.3 Cycle & Territory Detection (Planar Polygon Tracing)

1. Treat the player's network of dots and lines as an undirected planar graph.
2. When a new edge $(u, v)$ is added:
   - Perform a Depth-First Search (DFS) or face-tracing to detect if a cycle is completed.
   - If a closed simple cycle $C = (p_0, p_1, \dots, p_{k-1}, p_0)$ is formed ($k \ge 3$):
     - Compute polygon area using the **Shoelace Formula**:
       $$\text{Area} = \frac{1}{2} \left| \sum_{i=0}^{k-1} (x_i y_{i+1} - x_{i+1} y_i) \right|$$
     - Award Score: $\Delta \text{Score} = \lceil \text{Area} / 4 \rceil$ points.
     - Broadcast Opcode 8 with the polygon line IDs and side flags.
     - Rasterize polygon to 96x96 minimap scanlines and broadcast Opcode 31.

---

### 5.4 Combat & Collisions

1. **Shooting Projectiles**:
   - When player has `flags & 1` (`shooting`):
     - Check reload timer: $\Delta t \ge \text{reloadTicks} \times (1 - \frac{\text{upgrades}[3] \times 0.4}{8})$.
     - Spawn bullet at $(x, y)$ with velocity:
       $$s_x = \cos(\text{aimDir}) \times \text{bulletSpeed}, \quad s_y = \sin(\text{aimDir}) \times \text{bulletSpeed}$$
     - Lifetime: $TV \times (1 + \frac{\text{upgrades}[2] \times 0.5}{8})$ ticks.
     - Broadcast Opcode 13.
2. **Bullet Collisions**:
   - **Bullet vs Tower**: Distance $\le \text{dotRadius} + \text{bulletRadius}$.
     - Decrement tower HP by 1 (Opcode 22).
     - Despawn bullet (Opcode 14).
     - If $\text{HP} \le 0$: Destroy tower (Opcode 9), destroy all connected lines (Opcode 7 / Opcode 15), award killer $+10$ points.
   - **Bullet vs Wall Line**: Check segment-segment intersection between bullet trajectory and wall line. If intersected, bullet is deflected/destroyed (Opcode 14).
   - **Bullet vs Player**: Distance $\le \text{playerSize} + \text{bulletRadius}$.
     - If player has active Shield superpower (`superpower == 3`): shield breaks.
     - Otherwise: Player dies (`deathCause = 1`), killer receives $+500$ points, victim territory wiped (Opcode 52).
3. **Player vs Enemy Wall**:
   - Check if helicopter circle intersects any enemy line segment.
   - If collision occurs: Player dies (`deathCause = 2`), wall owner credited with kill, victim territory wiped (Opcode 52).
4. **Player vs Player Collision**:
   - Distance between two helicopters $\le 2 \times \text{playerSize}$.
   - Both players explode (`deathCause = 3`).

---

### 5.5 XP, Leveling & Skills

- **Max Level**: 32.
- **Points to Level**:
  $$\text{XP}_{\text{required}}(L) = 50 + L \times 60$$
- **XP Sources**:
  - Territory claimed: $+1$ XP per unit area
  - Enemy tower destroyed: $+10$ XP
  - Enemy player killed: $+500$ XP
- Each level grants $+1$ upgrade point (`upgradePointsToSpend`).
- **Skills (7 Total, Max 8 per skill)**:
  1. `0: Player Speed`: Increases $fV$ and $TV$ by up to $+30\%$.
  2. `1: Bullet Speed`: Increases projectile velocity $zV$ by up to $+40\%$.
  3. `2: Bullet Range`: Increases projectile lifetime $TV$ by up to $+50\%$.
  4. `3: Reload Speed`: Reduces firing cooldown by up to $+40\%$.
  5. `4: Build Range`: Increases max dot placement offset $\frac{\text{upgrades}[4]}{2}$.
  6. `5: Tower Shield`: Adds regenerating shield hitpoint to towers.
  7. `6: Tower Health`: Increases tower base HP from 1 up to 5.

---

### 5.6 80% Map Dominance & Victory Condition

- Total map area:
  $$ tD = \begin{cases}
  \text{mapWidth} \times \text{mapHeight} & (\text{Square}, iV=0) \\
  \frac{3\sqrt{3}}{2} \left(\frac{\text{mapWidth}}{2}\right)^2 & (\text{Hexagon}, iV=1) \\
  \pi \times \frac{\text{mapWidth}}{2} \times \frac{\text{mapHeight}}{2} & (\text{Circle}, iV=2)
  \end{cases}$$
  $$
- Map Control $\% = \frac{\text{playerTerritoryArea} \times 100}{tD}$.
- If player control reaches $\ge 80\%$:
  - Broadcast Opcode 54 with `playerId`.
  - The dominant player gains minimap radar visibility of all enemy helicopters.
  - If the dominant player eliminates all other players:
    - Broadcast Opcode 40 (Game won celebration).
    - Server restarts room after 10 seconds.
