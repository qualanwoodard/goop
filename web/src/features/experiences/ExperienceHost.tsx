import ConversationMedium, {
  type ConversationReadingState,
} from "../mediums/conversation/ConversationMedium";
import FactViewMedium from "../mediums/fact-view/FactViewMedium";
import ExperienceFrame from "./ExperienceFrame/ExperienceFrame";
import type { ConnectionState, ExperienceSnapshot } from "./types";

type ExperienceHostProps = {
  snapshot: ExperienceSnapshot;
  connection: ConnectionState;
  readingStates: Map<string, ConversationReadingState>;
  onSelectTopic: (mediumId: string, index: number) => void;
  onRetry: () => void;
};

export default function ExperienceHost({
  snapshot,
  connection,
  readingStates,
  onSelectTopic,
  onRetry,
}: ExperienceHostProps) {
  const busy = snapshot.request.status === "preparing";
  const stopped = snapshot.request.status === "stopped";
  const status =
    connection !== "connected"
      ? "Reconnecting to your experience…"
      : busy
        ? "Preparing a demo response…"
        : stopped
          ? "Response stopped · Your work is saved"
          : "Local demo · Your experience continues when you leave";
  const mediums = snapshot.activeMediumIds.map((id) => snapshot.mediums[id]);
  const hasConversation = mediums.some(
    (medium) => medium.type === "conversation",
  );
  const latestUser = snapshot.messages.find(
    (message) => message.id === snapshot.request.userMessageId,
  );

  return (
    <ExperienceFrame
      title={snapshot.title}
      status={status}
      busy={busy}
      wide={mediums.length > 1}
    >
      <div
        className="experience-workspace"
        data-experience-id={snapshot.id}
        data-revision={snapshot.revision}
        data-request-status={snapshot.request.status}
        data-request-id={snapshot.request.id}
      >
        {mediums.length === 0 ? (
          <div className="canvas-empty">
            <span className="canvas-empty-symbol" aria-hidden="true">
              ✳
            </span>
            <h2>
              {stopped ? "Take your time." : "A space to think together."}
            </h2>
            <p>
              {stopped
                ? "Your prompt is saved. Continue whenever you’re ready."
                : "Your experience is taking shape."}
            </p>
          </div>
        ) : (
          <div className="medium-workspace" data-count={mediums.length}>
            {mediums.map((medium) => {
              let readingState = readingStates.get(medium.id);
              if (medium.type === "conversation" && !readingState) {
                readingState = { scrollTop: 0, following: true };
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
                      messages={snapshot.messages}
                      readingState={readingState!}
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
                    <li key={file.id}>{file.name} · Name saved</li>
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
