import { 
    useRef, 
    useEffect,
    useLayoutEffect,
    useState,
} from "react";
import "./ChatBox.css";


const PLACEHOLDER_ANIM_DURATION = 20;
const PLACEHOLDER_TEXT = "What do you want to do?"

type ChatBoxProps = {
    animatePlaceholder: boolean;
    onSubmit?: (message: { text: string; files: File[] }) => void;
};

export default function ChatBox({ animatePlaceholder, onSubmit }: ChatBoxProps) {
    const [message, setMessage] = useState("");
    const [files, setFiles] = useState<File[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const canSubmit = message.trim().length > 0 || files.length > 0;

    function sendMessage() {
        if (!canSubmit || !onSubmit) return;
        onSubmit({ text: message.trim(), files });
        setMessage("");
        setFiles([]);
        textareaRef.current?.focus();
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
        resizeTextArea(event.currentTarget)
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

    const [placeholder, setPlaceholder] = useState("");

    useLayoutEffect(() => {
        if (textareaRef.current) resizeTextArea(textareaRef.current);
    }, [placeholder, message]);

    useEffect(() => {
        if (placeholder !== PLACEHOLDER_TEXT) return;
        // Show the native blinking caret without taking focus from another control.
        if (document.activeElement === document.body) {
            textareaRef.current?.focus({ preventScroll: true });
        }
    }, [placeholder]);
    
    useEffect(() => {
        if (!animatePlaceholder) return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setPlaceholder(PLACEHOLDER_TEXT);
            return;
        }
        const text = PLACEHOLDER_TEXT;
        let index = 0;

        const timer = window.setInterval(() => {
            index += 1;
            setPlaceholder(text.slice(0, index));

            if (index >= text.length) {
                window.clearInterval(timer);
            }
        }, PLACEHOLDER_ANIM_DURATION);

        return () => window.clearInterval(timer);
    }, [animatePlaceholder]);

    return (
        <form className="chat-box" onSubmit={(event) => {
            event.preventDefault();
            sendMessage();
        }}>
            <textarea 
                ref={textareaRef}
                className="chat-box-input-text"
                aria-label="Message"
                rows={1}
                placeholder={placeholder}
                value={message}
                onKeyDown={handleKeyDown}
                onChange={handleChange}
            />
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
                <button type="submit" className="chat-box-action chat-box-submit" aria-label="Send message" title="Send message" disabled={!canSubmit}>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5m-6 6 6-6 6 6" /></svg>
                </button>
            </div>
            <input ref={fileInputRef} type="file" multiple hidden onChange={handleFiles} />
        </form>
    )
}
