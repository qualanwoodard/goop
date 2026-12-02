import type { SubmittedMessage } from "../chat/types";
import { conversationPreview, factPreview } from "./previewContent.ts";
import type { ExperiencePreview, MediumInstance } from "./types";

const id = () => crypto.randomUUID();

export function createPreview(message: SubmittedMessage): ExperiencePreview {
  return appendPreviewTurn(
    {
      id: id(),
      title: message.text.trim().slice(0, 100) || "Take a look at these files",
      messages: [],
      mediums: {},
      activeMediumIds: [],
      response: {
        id: "",
        userMessageId: "",
        assistantMessageId: "",
        status: "ready",
      },
    },
    message,
  );
}

export function appendPreviewTurn(
  preview: ExperiencePreview,
  message: SubmittedMessage,
): ExperiencePreview {
  const userId = id();
  const assistantId = id();
  return {
    ...preview,
    messages: [
      ...preview.messages,
      {
        id: userId,
        role: "user",
        text: message.text.trim(),
        attachments: message.files.map((file) => ({
          id: id(),
          name: file.name,
          size: file.size,
          mediaType: file.type,
        })),
        status: "complete",
      },
      {
        id: assistantId,
        role: "assistant",
        text: "",
        attachments: [],
        status: "pending",
      },
    ],
    response: {
      id: id(),
      userMessageId: userId,
      assistantMessageId: assistantId,
      status: "preparing",
    },
  };
}

export function completePreview(preview: ExperiencePreview): ExperiencePreview {
  if (preview.response.status !== "preparing") return preview;
  const prompt =
    preview.messages
      .find((message) => message.id === preview.response.userMessageId)
      ?.text.toLowerCase()
      .trim()
      .replace(/[.!?]+$/, "") ?? "";
  const mediums = { ...preview.mediums };
  let active = [...preview.activeMediumIds];
  let reply = conversationPreview;

  function addMedium(type: MediumInstance["type"], fresh = false) {
    const existing = Object.values(mediums)
      .filter((medium) => medium.type === type)
      .at(-1);
    if (existing && !fresh) return existing.id;
    const mediumId = id();
    mediums[mediumId] =
      type === "conversation"
        ? { id: mediumId, type }
        : { id: mediumId, type, fact: factPreview, selectedTopic: 0 };
    return mediumId;
  }
  function show(mediumId: string) {
    if (!active.includes(mediumId)) {
      active =
        mediums[mediumId].type === "conversation"
          ? [mediumId, ...active]
          : [...active, mediumId];
    }
  }

  if (prompt === "just chat") {
    active = [addMedium("conversation")];
  } else if (prompt === "facts only" || prompt === "bring back the facts") {
    const mediumId = addMedium("fact-view");
    show(mediumId);
    if (prompt === "facts only") active = [mediumId];
    reply =
      "The sample fact viewer is visible again. This is local placeholder content for exploring the workspace layout.";
  } else if (prompt === "open a fresh fact view") {
    active = active.filter(
      (mediumId) => mediums[mediumId].type !== "fact-view",
    );
    show(addMedium("fact-view", true));
    reply =
      "A fresh sample viewer is ready. Explore the topic controls to preview their interaction.";
  } else if (/orang[ -]?utan|organgutan/.test(prompt)) {
    show(addMedium("fact-view"));
    reply =
      "Explore the sample orangutan facts in the viewer. This is bundled placeholder content, not a generated answer.";
  } else {
    show(addMedium("conversation"));
  }

  return {
    ...preview,
    messages: preview.messages.map((message) =>
      message.id === preview.response.assistantMessageId
        ? { ...message, text: reply, status: "complete" }
        : message,
    ),
    mediums,
    activeMediumIds: active,
    response: { ...preview.response, status: "ready" },
  };
}

export function pausePreview(preview: ExperiencePreview): ExperiencePreview {
  if (preview.response.status !== "preparing") return preview;
  return {
    ...preview,
    response: { ...preview.response, status: "stopped" },
    messages: preview.messages.map((message) =>
      message.id === preview.response.assistantMessageId
        ? { ...message, status: "stopped" }
        : message,
    ),
  };
}

export function resumePreview(preview: ExperiencePreview): ExperiencePreview {
  if (preview.response.status !== "stopped") return preview;
  return {
    ...preview,
    response: { ...preview.response, id: id(), status: "preparing" },
    messages: preview.messages.map((message) =>
      message.id === preview.response.assistantMessageId
        ? { ...message, status: "pending" }
        : message,
    ),
  };
}

export function selectPreviewTopic(
  preview: ExperiencePreview,
  mediumId: string,
  index: number,
): ExperiencePreview {
  const medium = preview.mediums[mediumId];
  if (
    medium?.type !== "fact-view" ||
    !Number.isInteger(index) ||
    index < 0 ||
    index >= medium.fact.details.length
  )
    return preview;
  return {
    ...preview,
    mediums: {
      ...preview.mediums,
      [mediumId]: { ...medium, selectedTopic: index },
    },
  };
}
