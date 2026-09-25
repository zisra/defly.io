import { fastifyCors } from "@fastify/cors";
import fastifyStatic from "@fastify/static";
import Fastify from "fastify";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";
import apiRoutes from "./api";
import { PORT, TICK_RATE } from "./constants/game";
import { GameWorld } from "./game/world";

async function bootstrap() {
  const fastify = Fastify({
    logger: false,
  });

  // 1. CORS Setup
  await fastify.register(fastifyCors, {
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

  // 2. Health check route (used by Railway / cloud orchestrators)
  fastify.get("/health", async (_request, reply) => {
    reply.send({ status: "ok", message: "Defly FFA Server Running!" });
  });

  // 3. Serve /servers/0.json dynamically using the current host or env var
  fastify.get("/servers/0.json", async (request, reply) => {
    const host =
      process.env.PUBLIC_SERVER_URL ||
      process.env.RAILWAY_PUBLIC_DOMAIN ||
      request.headers.host ||
      `localhost:${PORT}`;

    reply.send({
      LOCAL: { uri: host },
    });
  });

  // 4. Register API database & admin routes
  await fastify.register(apiRoutes);

  // 5. Serve production built frontend from dist/ if present
  const __dirname = fileURLToPath(new URL(".", import.meta.url));
  const distPath = join(__dirname, "..", "dist");

  if (existsSync(distPath)) {
    console.log(`[✓] Serving static frontend from ${distPath}`);
    await fastify.register(fastifyStatic, {
      root: distPath,
      prefix: "/",
      wildcard: true,
    });
  } else {
    console.warn(`[!] Warning: Frontend dist directory not found at ${distPath}. Run 'npm run build' first.`);
    fastify.get("/", async (_request, reply) => {
      reply.send({
        status: "ok",
        message: "Defly FFA Server Running! (dist not built)",
      });
    });
  }

  // 5. Start Fastify HTTP server
  fastify.listen(
    {
      port: PORT,
      host: "0.0.0.0",
    },
    (err, address) => {
      if (err) {
        console.error("Fastify start error:", err);
        process.exit(1);
      }

      console.log(`[✓] HTTP Server listening on ${address}`);

      // 6. Attach WebSocket Server
      const wss = new WebSocketServer({ server: fastify.server });
      const world = new GameWorld();

      wss.on("connection", (ws) => {
        ws.on("message", (data: Buffer) => {
          try {
            world.handleMessage(ws, data);
          } catch (e) {
            console.error("Error processing packet:", e);
          }
        });

        ws.on("close", () => {
          world.handleDisconnect(ws);
        });

        ws.on("error", (err) => {
          console.error("WebSocket client error:", err);
        });
      });

      // 7. Start 60 FPS tick simulation loop
      const tickIntervalMs = 1000 / TICK_RATE;
      setInterval(() => {
        try {
          world.tick();
        } catch (e) {
          console.error("Error in world tick:", e);
        }
      }, tickIntervalMs);

      console.log(
        `[✓] Defly FFA WebSocket Game Server running on ws://localhost:${PORT}`,
      );
      console.log(
        `[✓] 60 FPS simulation loop active (${tickIntervalMs.toFixed(2)}ms/tick)`,
      );
    },
  );
}

bootstrap().catch((err) => {
  console.error("Bootstrap error:", err);
  process.exit(1);
});
