import { describe, it, expect } from "vitest";
import Fastify from "fastify";
import { internalKeyGuard } from "../src/internal-key.js";

describe("Internal Key Guard", () => {
  it("should allow request with correct key", async () => {
    const app = Fastify();

    app.addHook("onRequest", internalKeyGuard("secret-key"));

    app.get("/private", async () => {
      return { message: "success" };
    });

    const response = await app.inject({
      method: "GET",
      url: "/private",
      headers: {
        "x-internal-key": "secret-key"
      }
    });

    expect(response.statusCode).toBe(200);

    await app.close();
  });

  it("should reject request without key", async () => {
    const app = Fastify();

    app.addHook("onRequest", internalKeyGuard("secret-key"));

    app.get("/private", async () => {
      return { message: "success" };
    });

    const response = await app.inject({
      method: "GET",
      url: "/private"
    });

    expect(response.statusCode).toBe(401);

    await app.close();
  });

  it("should reject request with incorrect key", async () => {
    const app = Fastify();

    app.addHook("onRequest", internalKeyGuard("secret-key"));

    app.get("/private", async () => {
      return { message: "success" };
    });

    const response = await app.inject({
      method: "GET",
      url: "/private",
      headers: {
        "x-internal-key": "wrong-key"
      }
    });

    expect(response.statusCode).toBe(401);

    await app.close();
  });

  it("should allow health endpoint without key", async () => {
    const app = Fastify();

    app.addHook("onRequest", internalKeyGuard("secret-key"));

    app.get("/health", async () => {
      return { status: "ok" };
    });

    const response = await app.inject({
      method: "GET",
      url: "/health"
    });

    expect(response.statusCode).toBe(200);

    await app.close();
  });
});
