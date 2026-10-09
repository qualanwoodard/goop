import { useLayoutEffect, useRef, useState } from "react";
import type { ExperienceMessage } from "../../experiences/types";
import "./ConversationMedium.css";

export type ConversationReadingState = {
  scrollTop: number;
  following: boolean;
};
type ConversationMediumProps = {
  messages: ExperienceMessage[];
  readingState: ConversationReadingState;
};

export default function ConversationMedium({
  messages,
  readingState,
}: ConversationMediumProps) {
  const transcriptRef = useRef<HTMLDivElement>(null);
  const firstLayout = useRef(true);
  const [following, setFollowing] = useState(readingState.following);

  useLayoutEffect(() => {
    const transcript = transcriptRef.current;
    if (!transcript) return;
    if (readingState.following) transcript.scrollTop = transcript.scrollHeight;
    else if (firstLayout.current) transcript.scrollTop = readingState.scrollTop;
    firstLayout.current = false;
  }, [messages, readingState]);

  function rememberPosition() {
    const transcript = transcriptRef.current;
    if (!transcript) return;
    readingState.scrollTop = transcript.scrollTop;
    readingState.following =
      transcript.scrollHeight - transcript.scrollTop - transcript.clientHeight <
      40;
    setFollowing(readingState.following);
  }

  function jumpToLatest() {
    const transcript = transcriptRef.current;
    if (!transcript) return;
    transcript.scrollTop = transcript.scrollHeight;
    rememberPosition();
  }

  return (
    <div className="conversation-medium">
      <div
        className="conversation-transcript"
        ref={transcriptRef}
        onScroll={rememberPosition}
        role="log"
        aria-label="Conversation"
        aria-live="off"
        tabIndex={0}
      >
        {messages.map((message) => (
          <article
            key={message.id}
            className="conversation-message"
            data-role={message.role}
            data-message-id={message.id}
          >
            <span className="message-author">
              {message.role === "user" ? "You" : "Goop · Demo"}
            </span>
            {message.text && <p>{message.text}</p>}
            {message.attachments.length > 0 && (
              <ul
                className="message-attachments"
                aria-label="Submitted attachments"
              >
                {message.attachments.map((file) => (
                  <li key={file.id}>
                    {file.name} <span>· Name saved</span>
                  </li>
                ))}
              </ul>
            )}
            {message.status === "pending" && (
              <p className="message-progress">Preparing a reply…</p>
            )}
            {message.status === "stopped" && (
              <p className="message-progress">Response stopped</p>
            )}
          </article>
        ))}
      </div>
      {!following && (
        <button className="jump-to-latest" type="button" onClick={jumpToLatest}>
          Jump to latest ↓
        </button>
      )}
    </div>
  );
}
