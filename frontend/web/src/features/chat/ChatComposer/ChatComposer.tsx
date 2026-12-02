import { useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import type { SubmittedMessage } from "../types";
import AnimatedPlaceholder from "./AnimatedPlaceholder";
import useComposerTextarea from "./useComposerTextarea";
import "./ChatComposer.css";

type ChatComposerProps = {
  home?: boolean;
  animatePlaceholder: boolean;
  placeholder?: string;
  busy?: boolean;
  disabled?: boolean;
  onStop?: () => void;
  onSubmit: (
    message: SubmittedMessage,
  ) => boolean | void | Promise<boolean | void>;
};

export default function ChatComposer({
  // home = false, // Restore with the homepage suggestions below.
  animatePlaceholder,
  placeholder,
  busy = false,
  disabled = false,
  onStop,
  onSubmit,
}: ChatComposerProps) {
  const [message, setMessage] = useState("");
  const hasMessage = message.length > 0;
  const textareaRef = useComposerTextarea(message, animatePlaceholder);
  const [files, setFiles] = useState<File[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const canSubmit = message.trim().length > 0 || files.length > 0;
  const [sending, setSending] = useState(false);

  async function sendMessage() {
    if (!canSubmit || busy || disabled || sending) return;
    setSending(true);
    try {
      const accepted = await onSubmit({ text: message.trim(), files });
      if (accepted !== false) {
        setMessage("");
        setFiles([]);
      }
    } finally {
      setSending(false);
      textareaRef.current?.focus({ preventScroll: true });
    }
  }

  function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.currentTarget.files ?? []);
    setFiles((current) => [...current, ...selectedFiles]);
    event.currentTarget.value = "";
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (
      event.key === "Enter" &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      void sendMessage();
    }
  }

  function handleChange(event: ChangeEvent<HTMLTextAreaElement>) {
    setMessage(event.currentTarget.value);
  }

  return (
    <>
      <form
        className="chat-composer"
        onSubmit={(event) => {
          event.preventDefault();
          void sendMessage();
        }}
      >
        <div className="chat-composer-input">
          <textarea
            ref={textareaRef}
            className="chat-composer-input-text"
            aria-label="Message"
            rows={1}
            value={message}
            readOnly={sending}
            placeholder={placeholder}
            onKeyDown={handleKeyDown}
            onChange={handleChange}
          />
          {!placeholder && (
            <AnimatedPlaceholder
              animatePlaceholder={animatePlaceholder}
              hasMessage={hasMessage}
            />
          )}
        </div>
        {files.length > 0 && (
          <ul className="chat-composer-attachments" aria-label="Attachments">
            {files.map((file, index) => (
              <li key={`${file.name}-${index}`}>
                <span title={file.name}>{file.name}</span>
                <button
                  type="button"
                  disabled={sending}
                  aria-label={`Remove ${file.name}`}
                  onClick={() =>
                    setFiles((current) =>
                      current.filter((_, position) => position !== index),
                    )
                  }
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="chat-composer-actions">
          <button
            type="button"
            disabled={sending}
            className="chat-composer-action chat-composer-attach"
            aria-label="Add attachments"
            title="Add attachments"
            onClick={() => fileInputRef.current?.click()}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m9 17 6-9a3 3 0 0 0-5-3L4 14a5 5 0 0 0 8 6l7-10M8 15l5-7a1 1 0 0 1 2 1l-5 7a2 2 0 0 1-3-2l5-8" />
            </svg>
          </button>
          {busy ? (
            <button
              type="button"
              className="chat-composer-action chat-composer-submit"
              aria-label="Stop response"
              title="Stop response"
              onClick={onStop}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <rect x="7" y="7" width="10" height="10" rx="1" />
              </svg>
            </button>
          ) : (
            <button
              type="submit"
              className="chat-composer-action chat-composer-submit"
              aria-label="Send message"
              title="Send message"
              disabled={!canSubmit || disabled || sending}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 19V5m-6 6 6-6 6 6" />
              </svg>
            </button>
          )}
        </div>
        <input
          ref={fileInputRef}
          type="file"
          multiple
          hidden
          onChange={handleFiles}
        />
      </form>
      {/* Homepage suggestions are paused; keep the markup and styles for later. */}
      {/* {home && (
        <div className="home-suggestions" aria-label="Ideas to get started">
          {[
            {
              label: "Dinner plans",
              prompt: "Help me plan dinner tonight.",
              icon: "dinner",
            },
            {
              label: "Weekend ideas",
              prompt: "Help me find something fun to do this weekend.",
              icon: "weekend",
            },
            {
              label: "Think it through",
              prompt: "Help me think through a decision.",
              icon: "idea",
            },
          ].map(({ label, prompt, icon }) => (
            <button
              key={icon}
              type="button"
              onClick={() => {
                setMessage(prompt);
                textareaRef.current?.focus({ preventScroll: true });
              }}
            >
              <svg viewBox="0 0 32 32" aria-hidden="true">
                {icon === "dinner" ? (
                  <path d="M5 3v8c0 3 8 3 8 0V3M9 3v25c0 2 3 2 3 0V15M22 3c-4 3-5 9-5 14h5m0-14v25c0 2 3 2 3 0V3h-3" />
                ) : icon === "weekend" ? (
                  <>
                    <circle cx="24" cy="7" r="4" />
                    <path d="m2 28 9-18 11 18H2Zm17-9 4-5 7 14h-8M8 16l3 2 2-3" />
                  </>
                ) : (
                  <>
                    <path d="M11 24v-3c0-3-5-5-5-10a9 9 0 0 1 18 0c0 5-5 7-5 10v3h-8Zm0 0h8m-7 3h6m-5 2h4M10 11c0-3 2-5 5-5" />
                  </>
                )}
              </svg>
              <span>{label}</span>
            </button>
          ))}
        </div>
      )} */}
    </>
  );
}
