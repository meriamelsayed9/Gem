import { FakeChatModel } from "../src/chat/fake-chat-model.js";
import {
    describe,
    it,
    expect,
    beforeAll,
    afterAll,
} from "vitest";

import type { FastifyInstance } from "fastify";
import { buildApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";

describe("Chat Stream Route", () => {
    let app: FastifyInstance;
    let baseUrl: string;

    const apiKey = "test-internal-api-key-1234567890";

    const validBody = {
        persona: {
            name: "Ramesses II",
            systemPrompt: "You are Ramesses II.",
        },
        lang: "en",
        messages: [
            {
                role: "user",
                text: "Who are you?",
            },
        ],
        context: [],
    };

    function extractStreamedText(responseText: string): string {
        return responseText
            .split(/\r?\n/)
            .filter((line) => line.startsWith("data: "))
            .map((line) => JSON.parse(line.slice(6)) as { text?: string })
            .map((event) => event.text ?? "")
            .join("");
    }

    beforeAll(async () => {
        const config = loadConfig({
            INTERNAL_API_KEY: apiKey,
            FAKE_CHAT_DELAY_MS: "0",
        });

        app = buildApp(config);

        baseUrl = await app.listen({
            host: "127.0.0.1",
            port: 0,
        });
    });

    afterAll(async () => {
        if (app) {
            await app.close();
        }
    });

    it("should return a streamed response", async () => {
        const response = await fetch(
            `${baseUrl}/internal/chat/stream`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-Internal-Key": apiKey,
                },
                body: JSON.stringify(validBody),
            }
        );

        const responseText = await response.text();
        const streamedText = extractStreamedText(responseText);

        expect(response.status).toBe(200);
        expect(response.headers.get("content-type"))
            .toContain("text/event-stream");

        expect(responseText).toContain("event: delta");
        expect(responseText).toContain("event: done");
        expect(responseText).toContain('"model":"fake"');

        expect(streamedText).toBe(
            "I am Ramesses II, Pharaoh of Egypt. A fine question; I will answer it once my mind is complete."
        );
    });

    it("should reject invalid request body", async () => {
        const response = await fetch(
            `${baseUrl}/internal/chat/stream`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-Internal-Key": apiKey,
                },
                body: JSON.stringify({
                    ...validBody,
                    lang: "de",
                }),
            }
        );

        expect(response.status).toBe(400);
        expect(response.headers.get("content-type"))
            .toContain("application/problem+json");
    });

    it("should reject request without internal key", async () => {
        const response = await fetch(
            `${baseUrl}/internal/chat/stream`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify(validBody),
            }
        );

        expect(response.status).toBe(401);
    });

    it("should stream the Arabic reply", async () => {
        const response = await fetch(
            `${baseUrl}/internal/chat/stream`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-Internal-Key": apiKey,
                },
                body: JSON.stringify({
                    ...validBody,
                    lang: "ar",
                }),
            }
        );

        const responseText = await response.text();
        const streamedText = extractStreamedText(responseText);

        expect(response.status).toBe(200);

        expect(streamedText).toBe(
            "أنا رمسيس الثاني، فرعون مصر. سؤالك جميل، وسأجيبك قريبًا حين يكتمل عقلي."
        );

        expect(responseText).toContain("event: done");
    });

    it("should stream the French reply", async () => {
        const response = await fetch(
            `${baseUrl}/internal/chat/stream`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-Internal-Key": apiKey,
                },
                body: JSON.stringify({
                    ...validBody,
                    lang: "fr",
                }),
            }
        );

        const responseText = await response.text();
        const streamedText = extractStreamedText(responseText);

        expect(response.status).toBe(200);

        expect(streamedText).toBe(
            "Je suis Ramsès II, pharaon d'Égypte. Belle question ; j'y répondrai quand mon esprit sera complet."
        );

        expect(responseText).toContain("event: done");
    });

    it("should reject empty messages", async () => {
        const response = await fetch(
            `${baseUrl}/internal/chat/stream`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-Internal-Key": apiKey,
                },
                body: JSON.stringify({
                    ...validBody,
                    messages: [],
                }),
            }
        );

        expect(response.status).toBe(400);
    });

    it("should reject when the last message is assistant", async () => {
        const response = await fetch(
            `${baseUrl}/internal/chat/stream`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-Internal-Key": apiKey,
                },
                body: JSON.stringify({
                    ...validBody,
                    messages: [
                        {
                            role: "assistant",
                            text: "Previous response",
                        },
                    ],
                }),
            }
        );

        expect(response.status).toBe(400);
    });

    it("should reject messages longer than 2000 characters", async () => {
        const response = await fetch(
            `${baseUrl}/internal/chat/stream`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-Internal-Key": apiKey,
                },
                body: JSON.stringify({
                    ...validBody,
                    messages: [
                        {
                            role: "user",
                            text: "a".repeat(2001),
                        },
                    ],
                }),
            }
        );

        expect(response.status).toBe(400);
    });



    it("should send an error event when the model fails", async () => {
        const failingModel = {
            name: "failing",
            async *stream() {
                yield "First ";
                throw new Error("Model failure");
            },
        };

        const testApp = buildApp(
            loadConfig({
                INTERNAL_API_KEY: apiKey,
                FAKE_CHAT_DELAY_MS: "0",
            }),
            failingModel
        );

        try {
            const testUrl = await testApp.listen({
                host: "127.0.0.1",
                port: 0,
            });

            const response = await fetch(
                `${testUrl}/internal/chat/stream`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "X-Internal-Key": apiKey,
                    },
                    body: JSON.stringify(validBody),
                }
            );

            const responseText = await response.text();

            expect(response.status).toBe(200);
            expect(responseText).toContain(
                'event: delta\ndata: {"text":"First "}'
            );
            expect(responseText).toContain(
                'event: error\ndata: {"code":"model.failed"}'
            );
            expect(responseText).not.toContain("Model failure");
        } finally {
            await testApp.close();
        }
    });

    it("should stop streaming when the signal is aborted", async () => {
        const model = new FakeChatModel(1000);
        const controller = new AbortController();

        const request = {
            ...validBody,
            lang: "en" as const,
        };

        const iterator = model.stream(request, controller.signal);

        const first = await iterator.next();

        expect(first.value).toBe("I ");

        controller.abort();

        await expect(iterator.next()).rejects.toThrow();
    });

});
