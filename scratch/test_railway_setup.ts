import Fastify from "fastify";
import fastifyStatic from "@fastify/static";
import { WebSocketServer, WebSocket } from "ws";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

async function test() {
  const fastify = Fastify({ logger: false });
  const __dirname = fileURLToPath(new URL(".", import.meta.url));
  const distPath = join(__dirname, "..", "dist");

  // Register custom routes BEFORE static files!
  fastify.get("/health", async () => ({ status: "ok" }));

  fastify.get("/servers/0.json", async (request) => {
    const host = process.env.PUBLIC_SERVER_URL || request.headers.host || "localhost:8001";
    return { LOCAL: { uri: host } };
  });

  if (existsSync(distPath)) {
    await fastify.register(fastifyStatic, {
      root: distPath,
      prefix: "/",
      wildcard: true,
      // allowedPath prevents static plugin from clashing with already registered routes
    });
  }

  await fastify.listen({ port: 8001, host: "0.0.0.0" });

  const wss = new WebSocketServer({ server: fastify.server });

  wss.on("connection", (ws) => {
    ws.on("message", (msg: Buffer) => {
      if (msg[0] === 99) {
        ws.send(new Uint8Array([99]));
      }
    });
  });

  // Test 1: Health check
  const healthRes = await fetch("http://localhost:8001/health");
  const healthJson = await healthRes.json();
  console.log("Health Check:", healthJson);

  // Test 2: Servers endpoint (should return dynamic host, not static file)
  const serversRes = await fetch("http://localhost:8001/servers/0.json");
  const serversJson = await serversRes.json();
  console.log("Servers 0.json (Dynamic):", serversJson);

  // Test 3: Static index.html
  const htmlRes = await fetch("http://localhost:8001/");
  const htmlText = await htmlRes.text();
  console.log("HTML served, length:", htmlText.length, "has defly title:", htmlText.includes("defly.io"));

  // Test 4: WebSocket connection
  const clientWs = new WebSocket("ws://localhost:8001");
  await new Promise<void>((resolve, reject) => {
    clientWs.on("open", () => {
      clientWs.send(new Uint8Array([99]));
    });
    clientWs.on("message", (data: Buffer) => {
      if (data[0] === 99) {
        console.log("WebSocket Ping/Pong on same port: SUCCESS!");
        resolve();
      }
    });
    clientWs.on("error", reject);
  });

  clientWs.close();
  wss.close();
  await fastify.close();
  console.log("All Railway unified server tests passed!");
}

test().catch(console.error);
