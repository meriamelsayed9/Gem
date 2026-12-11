import "dotenv/config";
import { loadConfig } from "./config.js";
import { buildApp } from "./app.js";

const config = loadConfig(process.env);
const app = buildApp(config);

try {
  await app.listen({
    port: config.port,
    host: "0.0.0.0",
  });
} catch (error) {
  app.log.error(error, "Failed to start AI service");
  await app.close();
  process.exit(1);
}
