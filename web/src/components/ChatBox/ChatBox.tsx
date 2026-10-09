import {
    useRef,
    useEffect,
    useLayoutEffect,
    useState,
} from "react";
import "./ChatBox.css";
import AnimatedPlaceholder from "./AnimatedPlaceholder";


export type SubmittedMessage = { text: string; files: File[] };

type ChatBoxProps = {
    animatePlaceholder: boolean;
    placeholder?: string;
    busy?: boolean;
    onStop?: () => void;
    onSubmit?: (message: SubmittedMessage) => void;
};

export default function ChatBox({ animatePlaceholder, placeholder, busy = false, onStop, onSubmit }: ChatBoxProps) {
    const [message, setMessage] = useState("");
    const hasMessage = message.length > 0;
    const [files, setFiles] = useState<File[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const canSubmit = message.trim().length > 0 || files.length > 0;

    function sendMessage() {
        if (!canSubmit || !onSubmit || busy) return;
        onSubmit({ text: message.trim(), files });
        setMessage("");
        setFiles([]);
        textareaRef.current?.focus({ preventScroll: true });
    }

    function handleFiles(event: React.ChangeEvent<HTMLInputElement>) {
        const selectedFiles = Array.from(event.currentTarget.files ?? []);
        setFiles((current) => [...current, ...selectedFiles]);
        event.currentTarget.value = "";
    }

    function resizeTextArea(element: HTMLTextAreaElement) {
        element.style.height = "auto"
        element.style.height = `${element.scrollHeight}px`;
    }

    function handleKeyDown(event: React.KeyboardEvent<HTMLTextAreaElement>) {
        if (
            event.key == "Enter" &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing
        ) {
            event.preventDefault();
            sendMessage();
        }
    }

    function handleChange(event: React.ChangeEvent<HTMLTextAreaElement>) {
        setMessage(event.currentTarget.value);
    }

    const textareaRef = useRef<HTMLTextAreaElement>(null);

    useEffect(() => {
        const element = textareaRef.current;
        if (!element) return;
        let active = true;
        let previousWidth = -1;
        const observer = new ResizeObserver(([entry]) => {
            if (entry.contentRect.width !== previousWidth) {
                previousWidth = entry.contentRect.width;
                resizeTextArea(element);
            }
        });
        observer.observe(element);
        document.fonts.ready.then(() => {
            if (active) resizeTextArea(element);
        });
        return () => {
            active = false;
            observer.disconnect();
        };
    }, []);

    useLayoutEffect(() => {
        if (textareaRef.current) resizeTextArea(textareaRef.current);
    }, [animatePlaceholder, message]);

    useEffect(() => {
        if (!animatePlaceholder) return;
        // Show the native blinking caret without taking focus from another control.
        if (document.activeElement === document.body) {
            textareaRef.current?.focus({ preventScroll: true });
        }
    }, [animatePlaceholder]);


    return (
        <form className="chat-box" onSubmit={(event) => {
            event.preventDefault();
            sendMessage();
        }}>
            <div className="chat-box-input">
                <textarea
                    ref={textareaRef}
                    className="chat-box-input-text"
                    aria-label="Message"
                    rows={1}
                    value={message}
                    placeholder={placeholder}
                    onKeyDown={handleKeyDown}
                    onChange={handleChange}
                />
                {!placeholder && <AnimatedPlaceholder animatePlaceholder={animatePlaceholder} hasMessage={hasMessage} />}
            </div>
            {files.length > 0 && (
                <ul className="chat-box-attachments" aria-label="Attachments">
                    {files.map((file, index) => (
                        <li key={`${file.name}-${index}`}>
                            <span title={file.name}>{file.name}</span>
                            <button type="button" aria-label={`Remove ${file.name}`}
                                onClick={() => setFiles((current) => current.filter((_, position) => position !== index))}>
                                ×
                            </button>
                        </li>
                    ))}
                </ul>
            )}
            <div className="chat-box-actions">
                <button type="button" className="chat-box-action" aria-label="Add attachments" title="Add attachments"
                    onClick={() => fileInputRef.current?.click()}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                </button>
                {busy ? (
                    <button type="button" className="chat-box-action chat-box-submit" aria-label="Stop response" title="Stop response" onClick={onStop}>
                        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="1" /></svg>
                    </button>
                ) : (
                    <button type="submit" className="chat-box-action chat-box-submit" aria-label="Send message" title="Send message" disabled={!canSubmit}>
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6" /></svg>
                    </button>
                )}
            </div>
            <input ref={fileInputRef} type="file" multiple hidden onChange={handleFiles} />
        </form>
    )
}
