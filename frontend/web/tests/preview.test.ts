import assert from "node:assert/strict";
import test from "node:test";
import {
  appendPreviewTurn,
  completePreview,
  createPreview,
  pausePreview,
  resumePreview,
  selectPreviewTopic,
} from "../src/features/experiences/preview.ts";
import type { ExperiencePreview } from "../src/features/experiences/types.ts";

const turn = (preview: ExperiencePreview, text: string) =>
  completePreview(appendPreviewTurn(preview, { text, files: [] }));
const facts = (preview: ExperiencePreview) => {
  const medium = preview.activeMediumIds
    .map((id) => preview.mediums[id])
    .find((medium) => medium.type === "fact-view");
  assert.ok(medium?.type === "fact-view");
  return medium;
};

test("local previews complete canned replies and keep only attachment metadata", () => {
  const file = new File(["private file contents"], "brief.txt", {
    type: "text/plain",
  });
  const pending = createPreview({ text: "  Hello  ", files: [file] });
  assert.equal(pending.response.status, "preparing");
  assert.equal(pending.messages[0].text, "Hello");
  assert.deepEqual(
    pending.messages[0].attachments.map(({ id, ...metadata }) => metadata),
    [{ name: "brief.txt", size: file.size, mediaType: "text/plain" }],
  );
  const ready = completePreview(pending);
  assert.equal(ready.response.status, "ready");
  assert.match(ready.messages[1].text, /placeholder content/);
  assert.equal(ready.mediums[ready.activeMediumIds[0]].type, "conversation");
  assert.equal(pending.messages[1].text, "");
});

test("hiding and restoring facts keeps selection; a fresh viewer resets it", () => {
  let preview = completePreview(
    createPreview({ text: "What is an orangutan?", files: [] }),
  );
  const original = facts(preview);
  preview = selectPreviewTopic(preview, original.id, 1);
  preview = turn(preview, "just chat");
  assert.deepEqual(
    preview.activeMediumIds.map((id) => preview.mediums[id].type),
    ["conversation"],
  );
  preview = turn(preview, "bring back the facts");
  assert.equal(facts(preview).id, original.id);
  assert.equal(facts(preview).selectedTopic, 1);
  preview = turn(preview, "open a fresh fact view");
  assert.notEqual(facts(preview).id, original.id);
  assert.equal(facts(preview).selectedTopic, 0);
  preview = turn(preview, "facts only");
  assert.deepEqual(
    preview.activeMediumIds.map((id) => preview.mediums[id].type),
    ["fact-view"],
  );
  assert.equal(selectPreviewTopic(preview, facts(preview).id, 99), preview);
});

test("pause prevents completion and continue resumes the same transcript turn", () => {
  const pending = createPreview({ text: "Hello", files: [] });
  const paused = pausePreview(pending);
  assert.equal(paused.response.status, "stopped");
  assert.equal(completePreview(paused), paused);
  const resumed = resumePreview(paused);
  assert.notEqual(resumed.response.id, pending.response.id);
  assert.equal(
    resumed.response.assistantMessageId,
    pending.response.assistantMessageId,
  );
  assert.equal(resumed.messages.length, 2);
  assert.equal(completePreview(resumed).messages[1].status, "complete");
});
