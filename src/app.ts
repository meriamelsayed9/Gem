import Fastify, {
    type FastifyInstance,
    type FastifyError,
} from "fastify";

import type { Config } from "./config.js";
import type { ChatModel } from "./chat/chat-model.js";
import { sendProblem } from "./problems.js";
import { internalKeyGuard } from "./internal-key.js";

import { healthRoutes } from "./routes/health.js";
import { infoRoutes } from "./routes/info.js";
import { chatRoutes } from "./routes/chat.js";

import { createChatModel } from "./chat/chat-model.factory.js";

export function buildApp(
    config: Config,
    model?: ChatModel
): FastifyInstance {
    const app = Fastify({
        logger: {
            level: config.logLevel,
            redact: ["req.headers.x-internal-key"],
        },
        requestIdHeader: "x-request-id",
    });

    const chatModel = model ?? createChatModel(config);

    app.addHook("onRequest", internalKeyGuard(config.internalApiKey));

    app.setErrorHandler((error, request, reply) => {
        const fastifyError = error as FastifyError;

        if (fastifyError.validation) {
            request.log.warn(
                { err: error },
                "Request validation failed"
            );

            return sendProblem(reply, 400);
        }

        request.log.error(
            { err: error },
            "Unexpected server error"
        );

        return sendProblem(reply, 500);
    });

    app.setNotFoundHandler((_request, reply) => {
        return sendProblem(reply, 404);
    });

    app.register(healthRoutes);
    app.register(infoRoutes);
    app.register(chatRoutes, { model: chatModel });

    return app;
}
