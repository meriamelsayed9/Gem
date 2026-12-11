import type { FastifyInstance } from "fastify";
import packageJson from "../../package.json" with { type: "json" };

export async function infoRoutes(app: FastifyInstance) {
  app.get("/internal/info", async (_request, reply) => {
    return reply.status(200).send({
      service: "ai-service",
      version: packageJson.version
    });
  });
}
