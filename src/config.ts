import { z } from "zod";

const configSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(8081),

  INTERNAL_API_KEY: z
    .string()
    .min(32, "must be at least 32 characters"),

  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .default("info"),

  CHAT_PROVIDER: z
    .enum(["fake"])
    .default("fake"),

  FAKE_CHAT_DELAY_MS: z
    .coerce.number()
    .int()
    .min(0)
    .default(60),
});

export interface Config {
  port: number;
  internalApiKey: string;
  logLevel: "fatal" | "error" | "warn" | "info" | "debug" | "trace";
  chatProvider: "fake";
  fakeChatDelayMs: number;
}

export function loadConfig(env: NodeJS.ProcessEnv): Config {
  const result = configSchema.safeParse(env);

  if (!result.success) {
    const errors = result.error.issues.map((issue) => {
      const variable = issue.path.join(".");
      return `${variable}: ${issue.message}`;
    });

    throw new Error(
      `Invalid environment configuration:\n${errors.join("\n")}`
    );
  }

  return {
    port: result.data.PORT,
    internalApiKey: result.data.INTERNAL_API_KEY,
    logLevel: result.data.LOG_LEVEL,
    chatProvider: result.data.CHAT_PROVIDER,
    fakeChatDelayMs: result.data.FAKE_CHAT_DELAY_MS,
  };
}
