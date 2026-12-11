import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import type { ChatModel } from "../chat/chat-model.js";
import { sendProblem } from "../problems.js";

const chatRequestSchema = z.object({
    persona: z.object({
        name: z.string().min(1).max(100),
        systemPrompt: z.string().min(1).max(4000),
    }),

    lang: z.enum(["ar", "en", "fr"]),

    messages: z.array(
        z.object({
            role: z.enum(["user", "assistant"]),
            text: z.string().min(1).max(2000),
        })
    )
        .min(1)
        .max(50)
        .refine(
            (messages) => messages[messages.length - 1]?.role === "user"
        ),

    context: z.array(
        z.string().max(4000)
    )
        .max(10)
        .default([]),
});

interface ChatRouteOptions {
    model: ChatModel;
}

export const chatRoutes: FastifyPluginAsync<ChatRouteOptions> =
    async (app, options) => {
        app.post("/internal/chat/stream", async (request, reply) => {
            const startedAt = Date.now();

            const validation = chatRequestSchema.safeParse(request.body);

            if (!validation.success) {
                return sendProblem(reply, 400);
            }

            const chatRequest = validation.data;
            const controller = new AbortController();

            const response = reply.raw;

            const handleDisconnect = () => {
                if (!response.writableEnded) {
                    controller.abort();
                }
            };

            response.on("close", handleDisconnect);

            reply.hijack();

            response.writeHead(200, {
                "Content-Type": "text/event-stream; charset=utf-8",
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no",
            });

            try {
                for await (
                    const piece of options.model.stream(
                        chatRequest,
                        controller.signal
                    )
                ) {
                    if (controller.signal.aborted || response.destroyed) {
                        break;
                    }

                    response.write(
                        `event: delta\ndata: ${JSON.stringify({
                            text: piece,
                        })}\n\n`
                    );
                }

                if (!controller.signal.aborted && !response.destroyed) {
                    response.write(
                        `event: done\ndata: ${JSON.stringify({
                            model: options.model.name,
                            latencyMs: Date.now() - startedAt,
                        })}\n\n`
                    );
                }
            } catch (error) {
                request.log.error(
                    { err: error },
                    "Chat model streaming failed"
                );

                if (!controller.signal.aborted && !response.destroyed) {
                    response.write(
                        `event: error\ndata: ${JSON.stringify({
                            code: "model.failed",
                        })}\n\n`
                    );
                }
            } finally {
                response.removeListener("close", handleDisconnect);

                if (!response.destroyed) {
                    response.end();
                }
            }
        });
    };
