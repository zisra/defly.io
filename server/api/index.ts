import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { maps } from "./lib/queries";
import { adminOnly } from "./middleware/admin";

export default function apiRoutes(fastify: FastifyInstance) {
  fastify.post("/login", async (request, reply) => {
    const adminUser = process.env.ADMIN_USER || "admin";
    const adminPass = process.env.ADMIN_PASS || "password";

    const auth = request.headers.authorization || "";
    const [scheme, encoded] = auth.split(" ");

    if (scheme === "Basic" && encoded) {
      const [user, pass] = Buffer.from(encoded, "base64").toString().split(":");
      if (user === adminUser && pass === adminPass) {
        return { success: true, message: "Login successful" };
      }
    }

    reply
      .header("WWW-Authenticate", 'Basic realm="admin"')
      .code(401)
      .send({ success: false, message: "Invalid credentials" });
  });

  fastify.get(
    "/api/getMaps",
    {
      preHandler: adminOnly,
    },
    async (_request: FastifyRequest, _reply: FastifyReply) => {
      const allMaps = maps.getAll.all();

      return { maps: allMaps };
    },
  );

  fastify.post(
    "/api/createMap",
    {
      preHandler: adminOnly,
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const body = request.body as {
        name: string;
        data: string;
      };

      if (!body.name || !body.data) {
        return reply.code(400).send({
          message: "No name or data provided",
        });
      }

      maps.add.run(body.name, body.data);

      return { message: "Map created successfully" };
    },
  );

  fastify.patch(
    "/api/updateMap",
    {
      preHandler: adminOnly,
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const body = request.body as {
        name: string;
        data: string;
        id: string;
      };

      if (!body.name || !body.data || !body.id) {
        return reply.code(400).send({
          message: "No name, data, or data provided",
        });
      }

      maps.update.run(body.name, body.data, Number(body.id));

      return { message: "Map updated successfully", id: body.id };
    },
  );

  fastify.get(
    "/api/getMap/:id",
    {
      preHandler: adminOnly,
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const params = request.params as {
        id: string;
      };

      if (!params.id) {
        return reply.code(400).send({
          message: "No id provided",
        });
      }

      const map = maps.get.get(Number(params.id));

      return map;
    },
  );

  fastify.delete(
    "/api/deleteMap/:id",
    {
      preHandler: adminOnly,
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      const params = request.params as {
        id: string;
      };

      if (!params.id) {
        return reply.code(400).send({
          message: "No id provided",
        });
      }

      maps.delete.run(Number(params.id));

      return { message: "Map deleted successfully", id: params.id };
    },
  );
}
