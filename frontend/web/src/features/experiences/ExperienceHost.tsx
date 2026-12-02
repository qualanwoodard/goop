import ConversationMedium, {
  type ConversationReadingState,
} from "../mediums/conversation/ConversationMedium";
import FactViewMedium from "../mediums/fact-view/FactViewMedium";
import ExperienceFrame from "./ExperienceFrame/ExperienceFrame";
import type { ExperiencePreview } from "./types";

type ExperienceHostProps = {
  preview: ExperiencePreview;
  readingStates: Map<string, ConversationReadingState>;
  onSelectTopic: (mediumId: string, index: number) => void;
  onRetry: () => void;
};

export default function ExperienceHost({
  preview,
  readingStates,
  onSelectTopic,
  onRetry,
}: ExperienceHostProps) {
  const busy = preview.response.status === "preparing";
  const stopped = preview.response.status === "stopped";
  const status = busy
    ? "Preparing a preview…"
    : stopped
      ? "Preview paused"
      : "Local preview · Placeholder content";
  const mediums = preview.activeMediumIds.map((id) => preview.mediums[id]);
  const hasConversation = mediums.some(
    (medium) => medium.type === "conversation",
  );
  const latestUser = preview.messages.find(
    (message) => message.id === preview.response.userMessageId,
  );
  const waitingId = `waiting:${preview.id}`;
  let waitingState = readingStates.get(waitingId);
  if (!waitingState) {
    waitingState = { messageId: null, scrollTop: 0 };
    readingStates.set(waitingId, waitingState);
  }

  return (
    <ExperienceFrame
      title={preview.title}
      reading={hasConversation || mediums.length === 0}
      status={status}
      busy={busy}
      wide={mediums.length > 1}
    >
      <div
        className="experience-workspace"
        data-experience-id={preview.id}
        data-response-status={preview.response.status}
        data-response-id={preview.response.id}
      >
        {mediums.length === 0 ? (
          <ConversationMedium
            messages={preview.messages}
            readingState={waitingState}
            responseId={preview.response.id}
          />
        ) : (
          <div className="medium-workspace" data-count={mediums.length}>
            {mediums.map((medium) => {
              let readingState = readingStates.get(medium.id);
              if (medium.type === "conversation" && !readingState) {
                readingState = { messageId: null, scrollTop: 0 };
                readingStates.set(medium.id, readingState);
              }
              return (
                <section
                  key={medium.id}
                  className="medium-panel"
                  data-medium-id={medium.id}
                  data-medium-type={medium.type}
                  aria-label={
                    medium.type === "conversation"
                      ? "Conversation viewer"
                      : "Fact viewer"
                  }
                >
                  {medium.type === "conversation" ? (
                    <ConversationMedium
                      messages={preview.messages}
                      readingState={readingState!}
                      responseId={preview.response.id}
                    />
                  ) : (
                    <FactViewMedium
                      fact={medium.fact}
                      selectedTopic={medium.selectedTopic}
                      onSelectTopic={(index) => onSelectTopic(medium.id, index)}
                    />
                  )}
                </section>
              );
            })}
          </div>
        )}
        {!hasConversation &&
          mediums.length > 0 &&
          latestUser &&
          (busy || latestUser.attachments.length > 0) && (
            <div className="latest-submission">
              {busy && <p>{latestUser.text || "Take a look at these files"}</p>}
              {latestUser.attachments.length > 0 && (
                <ul
                  className="submitted-files"
                  aria-label="Submitted attachments"
                >
                  {latestUser.attachments.map((file) => (
                    <li key={file.id}>{file.name} · Preview attachment</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        {stopped && (
          <button
            type="button"
            className="canvas-button resume-response"
            onClick={onRetry}
          >
            Continue preview <span aria-hidden="true">→</span>
          </button>
        )}
      </div>
    </ExperienceFrame>
  );
}
