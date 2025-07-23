import {
  MAP_HEIGHT,
  MAP_SHAPE,
  MAP_WIDTH,
  SAFE_MARGIN_X,
  SAFE_MARGIN_Y,
  TICK_INTERVAL_MS,
} from "./constants/game";

import { haveLine } from "./game/geometry";
import { clients, handlePlayerCollisions, stepPlayer } from "./game/player";
import { zones } from "./game/zone";
import { sendTickPacket } from "./network/packets";
import { createServer } from "./network/server";

export {
  haveLine,
  MAP_HEIGHT,
  MAP_SHAPE,
  MAP_WIDTH,
  SAFE_MARGIN_X,
  SAFE_MARGIN_Y,
  zones,
};

let serverTick = 0;

function gameLoop() {
  // const broadcastFn = (buf: ArrayBuffer) => broadcastPacket(buf, clients);

  sendTickPacket(clients, serverTick, stepPlayer, handlePlayerCollisions);

  serverTick++;
}

// Server initialization
function main() {
  // Create and start WebSocket server
  createServer(() => serverTick);

  // Start game loop
  setInterval(gameLoop, TICK_INTERVAL_MS);
}

main();
