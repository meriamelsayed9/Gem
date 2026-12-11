import type { Config } from "../config.js";
import type { ChatModel } from "./chat-model.js";
import { FakeChatModel } from "./fake-chat-model.js";

export function createChatModel(config: Config): ChatModel {
  switch (config.chatProvider) {
    case "fake":
      return new FakeChatModel(config.fakeChatDelayMs);

    default:
      throw new Error(
        `Unsupported chat provider: ${config.chatProvider}`
      );
  }
}
