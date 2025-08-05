## ✅ **Server-Side Specification for Opcode `31` - PlayerLine / Territory Minimap Update**

### 📌 **Context**

This opcode is used to update the minimap with new territory lines that a player has built. These lines are rendered per-pixel, colored based on the team or player color, and optionally flash for the player who built them.

---

## 🔢 **Opcode Definition**

```ts
const OPCODE_TERRITORY_UPDATE = 31; // playerLine / minimap territory rendering
```

---

## 🧠 **Purpose**

Send a message from the **server to all clients** containing:

* The color and ownership of a newly claimed area.
* A series of `(y, x1, x2)` rows that define horizontal pixel ranges for lines on the minimap.

Only the player who created the territory will have the flashing effect (handled client-side via `setInterval` and imageData swapping).

---

## 📤 **When to Send**

The server should send this packet **whenever a new territory region is created or updated** (e.g., when a player completes a valid territory loop or claims ground). This update should be:

* **Broadcasted to all players** (to render the territory).
* **Flashing only for the builder** (client handles flash on ID `0` lines).

---

## 📦 **Encoding Format**

You are encoding a binary packet as follows:

| Byte Offset | Type     | Name          | Description                                                   |
| ----------- | -------- | ------------- | ------------------------------------------------------------- |
| `0`         | `uint8`  | Opcode (31)   | Opcode identifier.                                            |
| `1` - `4`   | `int32`  | Team/Color ID | If `0`, special flashing logic is enabled on the client side. |
| `5`+        | Variable | Line Data     | Multiple rows of `y, x1, x2` triplets (each 3 bytes).         |

* Each line describes a **horizontal span** on the minimap: from `x1` to `x2` at row `y`.
* Flash effect on the client is triggered **only** when team/color ID is `0`.

---

### ✍️ **Example in JavaScript (Node-style pseudocode)**

```js
function createTerritoryUpdatePacket(teamId, lineSegments) {
  const packetSize = 5 + lineSegments.length * 3;
  const buffer = Buffer.alloc(packetSize);
  let offset = 0;

  buffer.writeUInt8(OPCODE_TERRITORY_UPDATE, offset++);
  buffer.writeInt32LE(teamId, offset); offset += 4;

  for (const segment of lineSegments) {
    buffer.writeUInt8(segment.y, offset++);
    buffer.writeUInt8(segment.x1, offset++);
    buffer.writeUInt8(segment.x2, offset++);
  }

  return buffer;
}
```

* `teamId`:

  * If the player has a team, use that.
  * If `0`, the minimap flash effect will trigger for the builder only.
* `lineSegments`: Array of `{ y, x1, x2 }`.

---

## 🔄 **Broadcasting Strategy**

1. **Send to all players**:

   * Use actual team ID or player color ID (non-zero).
   * Everyone renders this territory permanently.

2. **Send to builder** (again):

   * Use team ID `0`.
   * Client will overlay the territory and flash it.
   * Can delay this slightly if needed for sync.

### ✨ Flash Timing

Handled client-side. The flash interval lasts \~2.5 seconds using `setInterval`, alternating between two buffers.

---

## 🧠 **Color Handling on Client**

Client logic handles color using:

```js
generateColor(teamId)
generateColorWithTeams(teamId)
```

If `teamId === 0`, it draws the flash in a blinking fashion. Otherwise, it’s solid and permanent.

---

## ✅ **Integration Hook Example**

Inside your server code where territory is updated:

```js
function onTerritoryBuilt(player, lineSegments) {
  const teamId = player.teamId || player.colorIndex;

  // Send solid territory to all
  const normalPacket = createTerritoryUpdatePacket(teamId, lineSegments);
  broadcastToAll(normalPacket);

  // Send flashing version to builder only
  const flashPacket = createTerritoryUpdatePacket(0, lineSegments);
  sendToPlayer(player, flashPacket);
}
```

---

## 🛠️ **Server-Side Notes**

* You must ensure:

  * The `lineSegments` array is built only with valid `y`, `x1`, `x2` triples.
  * `x1 <= x2` and all values are within minimap bounds.
* Throttle excessive packets (e.g., don’t flood every frame).
* Territory creation can be triggered by path loops, building inside an area, etc.

---

## ✅ Summary

| Feature               | Description                                           |
| --------------------- | ----------------------------------------------------- |
| Opcode                | `31`                                                  |
| Data                  | `int32 teamId` + `[y, x1, x2]*`                       |
| Sent to               | All players (solid) + builder (flashing)              |
| Flash logic           | Team ID = `0` triggers blinking overlay on the client |
| When to send          | After successful territory construction               |
| Client-side rendering | Per-pixel fill into canvas `ImageData` buffer         |

Notes:

- Also send the pre-built territory/zones to the builder’s client (player id 1).
- Send it whenever a player joins or respawns
