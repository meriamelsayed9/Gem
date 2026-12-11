import { timingSafeEqual } from "node:crypto";
import type { FastifyReply, FastifyRequest } from "fastify";
import { sendProblem } from "./problems.js";

export function internalKeyGuard(expectedKey: string) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    if (request.method === "GET" && request.url.split("?")[0] === "/health") {
      return;
    }

    const providedKey = request.headers["x-internal-key"];

    if (typeof providedKey !== "string") {
      sendProblem(reply, 401);
      return;
    }

    const expectedBuffer = Buffer.from(expectedKey);
    const providedBuffer = Buffer.from(providedKey);

    if (
      expectedBuffer.length !== providedBuffer.length ||
      !timingSafeEqual(expectedBuffer, providedBuffer)
    ) {
      sendProblem(reply, 401);
      return;
    }
  };
}
