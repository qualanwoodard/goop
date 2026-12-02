import assert from "node:assert/strict";
import test from "node:test";
import {
  conversationExchanges,
  exchangeLabel,
} from "../src/features/mediums/conversation/exchanges.ts";
import type { ExperienceMessage } from "../src/features/experiences/types.ts";

const message = (
  id: string,
  role: ExperienceMessage["role"],
  text = id,
): ExperienceMessage => ({
  id,
  role,
  text,
  attachments: [],
  status: "complete",
});

test("history groups replies with their question, including multiple replies and unanswered prompts", () => {
  const messages = [
    message("q1", "user"),
    message("a1", "assistant"),
    message("a2", "assistant"),
    message("q2", "user"),
    message("q3", "user"),
  ];
  const exchanges = conversationExchanges(messages);
  assert.deepEqual(
    exchanges.map(({ id, responses }) => [id, responses.map(({ id }) => id)]),
    [
      ["q1", ["a1", "a2"]],
      ["q2", []],
      ["q3", []],
    ],
  );
  assert.equal(exchanges[0].prompt, messages[0]);
  assert.equal(messages.length, 5);
});

test("history retains an assistant-only opening and labels attachment-only prompts", () => {
  const attachmentPrompt = {
    ...message("q1", "user", "  "),
    attachments: [
      {
        id: "file-1",
        name: "brief.pdf",
        size: 42,
        mediaType: "application/pdf",
      },
    ],
  };
  const exchanges = conversationExchanges([
    message("a1", "assistant"),
    attachmentPrompt,
    message("a2", "assistant"),
  ]);
  assert.equal(exchanges[0].responses[0].id, "a1");
  assert.equal(exchangeLabel(exchanges[0]), "Goop response");
  assert.equal(exchangeLabel(exchanges[1]), "brief.pdf");
  assert.deepEqual(conversationExchanges([]), []);
});
