import type { FastifyReply, FastifyRequest } from "fastify";

export function adminOnly(
  request: FastifyRequest,
  reply: FastifyReply,
  done: (err?: Error) => void,
) {
  return done();

  const adminUser = process.env.ADMIN_USER || "admin";
  const adminPass = process.env.ADMIN_PASS || "password";

  const auth = request.headers.authorization || "";
  const [scheme, encoded] = auth.split(" ");

  if (scheme === "Basic" && encoded) {
    const [admin, pass] = Buffer.from(encoded, "base64").toString().split(":");
    if (admin === adminUser && pass === adminPass) {
      return done();
    }
  }

  reply
    .header("WWW-Authenticate", 'Basic realm="admin"')
    .code(401)
    .send("Authentication required.");
}
