import type { FastifyReply } from "fastify";

const problemDefinitions = {
  400: {
    title: "Bad Request",
    code: "validation.failed",
  },
  401: {
    title: "Unauthorized",
    code: "auth.unauthorized",
  },
  404: {
    title: "Not Found",
    code: "route.not_found",
  },
  500: {
    title: "Internal Server Error",
    code: "server.unexpected_error",
  },
} as const;

type ProblemStatus = keyof typeof problemDefinitions;

export function sendProblem(
  reply: FastifyReply,
  status: ProblemStatus
) {
  const problem = problemDefinitions[status];

  return reply
    .status(status)
    .type("application/problem+json")
    .send({
      type: "about:blank",
      title: problem.title,
      status,
      code: problem.code,
    });
}
