export type ChatRole = "user" | "assistant";

export type Lang = "ar" | "en" | "fr";

export interface ChatTurn {
  role: ChatRole;
  text: string;
}

export interface ChatRequest {
  persona: {
    name: string;
    systemPrompt: string;
  };
  lang: Lang;
  messages: ChatTurn[];
  context: string[];
}

export interface ChatModel {
  readonly name: string;

  stream(
    request: ChatRequest,
    signal: AbortSignal
  ): AsyncIterable<string>;
}
