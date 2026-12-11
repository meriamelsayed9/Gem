import { describe, it, expect } from "vitest";
import Fastify from "fastify";
import { sendProblem } from "../src/problems.js";

describe("Error Responses", () => {
  it("should return 400 Bad Request", async () => {
    const app = Fastify();

    app.get("/test", async (_request, reply) => {
      return sendProblem(reply, 400);
    });

    const response = await app.inject({
      method: "GET",
      url: "/test"
    });

    expect(response.statusCode).toBe(400);
    expect(response.headers["content-type"]).toContain(
      "application/problem+json"
    );

    expect(response.json()).toEqual({
      type: "about:blank",
      title: "Bad Request",
      status: 400,
      code: "validation.failed"
    });

    await app.close();
  });

  it("should return 401 Unauthorized", async () => {
    const app = Fastify();

    app.get("/test", async (_request, reply) => {
      return sendProblem(reply, 401);
    });

    const response = await app.inject({
      method: "GET",
      url: "/test"
    });

    expect(response.statusCode).toBe(401);
    expect(response.json().code).toBe("auth.unauthorized");

    await app.close();
  });

  it("should return 404 Not Found", async () => {
    const app = Fastify();

    app.get("/test", async (_request, reply) => {
      return sendProblem(reply, 404);
    });

    const response = await app.inject({
      method: "GET",
      url: "/test"
    });

    expect(response.statusCode).toBe(404);
    expect(response.json().code).toBe("route.not_found");

    await app.close();
  });

  it("should return 500 Internal Server Error", async () => {
    const app = Fastify();

    app.get("/test", async (_request, reply) => {
      return sendProblem(reply, 500);
    });

    const response = await app.inject({
      method: "GET",
      url: "/test"
    });

    expect(response.statusCode).toBe(500);
    expect(response.json().code).toBe("server.unexpected_error");

    await app.close();
  });
});
