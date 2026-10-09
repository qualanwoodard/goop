import { useRef, useState, type ChangeEvent, type KeyboardEvent } from "react";
import type { SubmittedMessage } from "../types";
import AnimatedPlaceholder from "./AnimatedPlaceholder";
import useComposerTextarea from "./useComposerTextarea";
import "./ChatComposer.css";

type ChatComposerProps = {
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
          className="chat-composer-action"
          aria-label="Add attachments"
          title="Add attachments"
          onClick={() => fileInputRef.current?.click()}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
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
  );
}
