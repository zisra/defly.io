import { fastifyCors } from "@fastify/cors";
import Fastify from "fastify";
import { WebSocketServer } from "ws";
import apiRoutes from "../api";
import { ALLOW_SUPERPOWER, PORT, TICK_RATE } from "../constants/game";
import { Opcode, type PlayerPlus } from "../constants/types";
import {
  buildDotRemovePacket,
  buildLineRemovePacket,
  removePlayerGeometry,
} from "../game/geometry";
import { clients, getNextPlayerId, respawnPlayer } from "../game/player";
import {
  buildPolygonFromLines,
  buildZoneRemovePacket,
  generateTerritorySpans,
  sendAllZones,
  zones,
} from "../game/zone";
import { randomSpawn } from "../utils/randomSpawn";
import { handleBuildTowerPacket } from "./handlers";
import {
  broadcastPacket,
  buildPlayerInfoPacket,
  buildStaticTerritoryUpdatePacket,
  createGameInitPacket,
  handleInputPacket,
  handleSuperpowerSelect,
  handleSuperpowerUse,
  parseLoginPacket,
  sendAllDots,
  sendAllLines,
  sendKoth,
  superpowerSelectionPacket,
} from "./packets";

export function createServer(getServerTick: () => number): WebSocketServer {
  const fastify = Fastify();

  fastify.get("/", async (_request, reply) => {
    reply.send({ message: "Server running!" });
  });

  fastify.register(fastifyCors, {
    origin: "*",
    credentials: true,
    methods: ["GET", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Origin",
      "X-Requested-With",
      "Accept",
      "Content-Type",
      "Authorization",
    ],
    exposedHeaders: [
      "Access-Control-Allow-Origin",
      "Access-Control-Allow-Methods",
      "Access-Control-Allow-Headers",
    ],
  });

  fastify.register(apiRoutes);

  fastify.listen(
    {
      port: 8000,
      host: "0.0.0.0",
    },
    (err) => {
      if (err) {
        fastify.log.error(err);
      }

      const server = fastify.server;

      const wss = new WebSocketServer({ server });
      console.log(`Server listening on ws://localhost:${PORT}`);

      wss.on("connection", (ws) => {
        console.log("[+] Client connected");

        ws.on("message", (data: Buffer) => {
          const ab = data.buffer.slice(
            data.byteOffset,
            data.byteOffset + data.byteLength,
          );
          const dv = new DataView(ab);
          const op = dv.getUint8(0);

          switch (op) {
            case Opcode.Login: {
              const login = parseLoginPacket(ab);
              if (!login) break;

              const id = getNextPlayerId();
              const pos = randomSpawn();

              const pl: PlayerPlus = {
                playerId: id,
                ...login,
                ...pos,
                sx: 0,
                sy: 0,
                lastInputTurn: 0,
                badge: login.badge,
                dead: false,
                superpower: undefined,
                superpowerActive: false,
                superpowerCooldown: 0,
                superpowerDuration: 0,
              };
              clients.set(ws, pl);

              /* a) tell everybody about the newcomer */
              broadcastPacket(buildPlayerInfoPacket(pl), clients);

              /* b) tell the newcomer about everybody already connected */
              for (const [, other] of clients)
                if (other.playerId !== pl.playerId)
                  ws.send(buildPlayerInfoPacket(other));

              /* c) normal game-init packet */
              ws.send(createGameInitPacket(id, pos.x, pos.y));
              sendKoth(ws);
              sendAllDots(ws);
              sendAllLines(ws);
              sendAllZones(ws);
              for (const zone of zones) {
                if (!zone) continue;
                const poly = buildPolygonFromLines(
                  zone.lines.map((li) => li.lineId),
                );
                const spans = generateTerritorySpans(poly);
                ws.send(buildStaticTerritoryUpdatePacket(zone.owner, spans));
              }

              if (ALLOW_SUPERPOWER) {
                ws.send(superpowerSelectionPacket());
              }
              break;
            }

            case Opcode.Input: // 2
              handleInputPacket(ws, ab, clients, getServerTick(), TICK_RATE);
              break;

            case Opcode.BuildTower: // 16
              handleBuildTowerPacket(ws, ab, clients, getServerTick());
              break;

            case Opcode.SuperpowerSelect: // 6
              handleSuperpowerSelect(ws, ab, clients);
              break;

            case Opcode.SuperpowerUse: // 7
              handleSuperpowerUse(ws, ab, clients);
              break;

            case Opcode.Ping: // 99
              ws.send(Uint8Array.of(Opcode.Ping));
              break;

            case 4: {
              // client → server
              const pl = clients.get(ws);
              if (pl?.dead)
                respawnPlayer(
                  pl,
                  ws,
                  createGameInitPacket,
                  sendAllDots,
                  sendAllLines,
                );
              break;
            }

            default:
              console.log("[?] Unknown opcode:", op);
          }
        });

        ws.on("close", () => {
          const p = clients.get(ws);
          if (p) {
            console.log(`[-] ${p.username} disconnected`);

            const { dotIds, lineIds, zoneIds } = removePlayerGeometry(
              p.playerId,
            );

            /* inform clients so the sprites vanish */
            if (dotIds.length > 0)
              broadcastPacket(buildDotRemovePacket(dotIds), clients);
            if (lineIds.length > 0)
              broadcastPacket(buildLineRemovePacket(lineIds), clients);
            if (zoneIds.length > 0)
              broadcastPacket(buildZoneRemovePacket(zoneIds), clients);

            // Clear minimap for all remaining clients by sending territory removal for all zones
            for (const zone of zones) {
              const poly = buildPolygonFromLines(
                zone.lines.map((li) => li.lineId),
              );
              const spans = generateTerritorySpans(poly);

              // Send territory removal to all remaining clients
              for (const [clientWs] of clients.entries()) {
                if (clientWs !== ws) {
                  // Don't send to the disconnecting client
                  clientWs.send(buildStaticTerritoryUpdatePacket(0, spans));
                }
              }
            }
          }
          clients.delete(ws);
        });
      });

      return wss;
    },
  );
}
