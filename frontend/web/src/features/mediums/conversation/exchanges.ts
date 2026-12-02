import type { ExperienceMessage } from "../../experiences/types";

export type ConversationExchange = {
  id: string;
  prompt?: ExperienceMessage;
  responses: ExperienceMessage[];
};

// Keep unanswered prompts and consecutive assistant messages visible as well.
export function conversationExchanges(messages: ExperienceMessage[]) {
  const exchanges: ConversationExchange[] = [];
  for (const message of messages) {
    if (message.role === "user") {
      exchanges.push({ id: message.id, prompt: message, responses: [] });
    } else {
      let exchange = exchanges.at(-1);
      if (!exchange) {
        exchange = { id: message.id, responses: [] };
        exchanges.push(exchange);
      }
      exchange.responses.push(message);
    }
  }
  return exchanges;
}

export function exchangeLabel(exchange: ConversationExchange) {
  return (
    exchange.prompt?.text.trim() ||
    exchange.prompt?.attachments.map((file) => file.name).join(", ") ||
    "Goop response"
  );
}
