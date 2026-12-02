import { useEffect, useRef, useState } from "react";
import type { SubmittedMessage } from "../chat/types";
import type { ConversationReadingState } from "../mediums/conversation/ConversationMedium";
import {
  appendPreviewTurn,
  completePreview,
  createPreview,
  pausePreview,
  resumePreview,
  selectPreviewTopic,
} from "./preview";
import { PREVIEW_DELAY_MS } from "./previewContent";
import type { ExperiencePreview } from "./types";

// Owns a disposable browser preview. No transport or backend contract is involved.
export default function useExperience() {
  const [preview, setPreview] = useState<ExperiencePreview | null>(null);
  const readingStates = useRef(new Map<string, ConversationReadingState>());
  const responseId = preview?.response.id;
  const responseStatus = preview?.response.status;

  useEffect(() => {
    if (responseStatus !== "preparing") return;
    const timer = window.setTimeout(() => {
      setPreview((current) =>
        current && current.response.id === responseId
          ? completePreview(current)
          : current,
      );
    }, PREVIEW_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [responseId, responseStatus]);

  function submit(message: SubmittedMessage): boolean {
    if (
      preview?.response.status === "preparing" ||
      (!message.text.trim() && !message.files.length)
    )
      return false;
    setPreview((current) =>
      current ? appendPreviewTurn(current, message) : createPreview(message),
    );
    return true;
  }

  function leave() {
    setPreview(null);
    readingStates.current.clear();
  }

  return {
    preview,
    readingStates: readingStates.current,
    submit,
    leave,
    stop: () =>
      setPreview((current) => (current ? pausePreview(current) : current)),
    retry: () =>
      setPreview((current) => (current ? resumePreview(current) : current)),
    selectTopic: (mediumId: string, index: number) =>
      setPreview((current) =>
        current ? selectPreviewTopic(current, mediumId, index) : current,
      ),
  };
}
