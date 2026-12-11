import { setTimeout as sleep } from "node:timers/promises";
import type { ChatModel, ChatRequest, Lang } from "./chat-model.js";

export const fakeReplies: Readonly<Record<Lang, string>> = {
  ar: "أنا رمسيس الثاني، فرعون مصر. سؤالك جميل، وسأجيبك قريبًا حين يكتمل عقلي.",
  en: "I am Ramesses II, Pharaoh of Egypt. A fine question; I will answer it once my mind is complete.",
  fr: "Je suis Ramsès II, pharaon d'Égypte. Belle question ; j'y répondrai quand mon esprit sera complet.",
};

export class FakeChatModel implements ChatModel {
  readonly name = "fake";

  constructor(private readonly delayMs: number) {}

  async *stream(request: ChatRequest, signal: AbortSignal): AsyncIterable<string> {
    const words = fakeReplies[request.lang].split(/(?<= )/);

    for (const [index, word] of words.entries()) {
      if (index > 0) {
        await sleep(this.delayMs, undefined, { signal });
      }
      signal.throwIfAborted();
      yield word;
    }
  }
}
