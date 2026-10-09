import { useState } from "react";
import type { SubmittedMessage } from "../ChatBox/ChatBox";
import "./Conversation.css";

export type ResponseState = "preparing" | "ready" | "stopped";

const source = "https://www.worldwildlife.org/resources/facts/where-do-orangutans-live-and-8-other-orangutan-facts/";
const details = [
    { label: "Habitat", title: "A life in the treetops", text: "Wild orangutans live in the rainforests of Borneo and Sumatra, spending most of their lives in trees.", marker: "Borneo + Sumatra" },
    { label: "Food", title: "Fruit comes first", text: "Fruit makes up about 60% of their diet. Figs, mangoes, and other forest fruits are on the menu.", marker: "60% fruit" },
    { label: "Daily life", title: "Bedtime in the canopy", text: "Orangutans build nests for sleeping among the trees. The forest canopy is both their home and their bedroom.", marker: "A home above the ground" },
];

function OrangutanPreview() {
    const [selected, setSelected] = useState(0);
    const detail = details[selected];
    return (
        <div className="answer-layout">
            <figure className="answer-photo">
                <img src="/examples/orangutan.jpg" alt="An adult orangutan with reddish hair and broad cheeks at Singapore Zoo" width="960" height="960" />
                <figcaption>
                    <span>Up close with an orangutan</span>
                    <span className="photo-attribution">
                        <a href="https://commons.wikimedia.org/wiki/File:Portrait_of_an_Orangutan_2012.JPG" target="_blank" rel="noreferrer">Bjørn C. Tørrissen ↗</a>
                        <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noreferrer">CC BY-SA 3.0 · Cropped</a>
                    </span>
                </figcaption>
            </figure>
            <div className="answer-details">
                <div className="answer-introduction">
                    <span className="canvas-eyebrow">Meet the forest dwellers</span>
                    <h2>Orangutans</h2>
                    <p>Great apes with reddish hair, long arms, and a life among the trees.</p>
                </div>
                <div className="detail-selector" aria-label="Explore orangutans">
                    {details.map((item, index) => (
                        <button type="button" key={item.label} aria-pressed={selected === index} onClick={() => setSelected(index)}>{item.label}</button>
                    ))}
                </div>
                <article className="detail-card" aria-live="polite" aria-atomic="true">
                    <span className="detail-marker">{detail.marker}</span>
                    <h3>{detail.title}</h3>
                    <p>{detail.text}</p>
                    <a href={source} target="_blank" rel="noreferrer">Explore the source · WWF ↗</a>
                </article>
            </div>
        </div>
    );
}

export default function Conversation({ message, state, onRetry, onExample }: {
    message: SubmittedMessage;
    state: ResponseState;
    onRetry: () => void;
    onExample: () => void;
}) {
    // This fixture only answers the original example. Other requests never get a
    // fabricated agent response, including follow-ups we don't handle yet.
    const isExample = /orang[ -]?utan|organgutan/i.test(message.text);
    return (
        <section className="conversation-view" aria-label="Conversation canvas">
            <header className="question-context">
                <span className="canvas-eyebrow">Your question</span>
                <h1>{message.text || "Take a look at these files"}</h1>
                {message.files.length > 0 && (
                    <ul className="submitted-files" aria-label="Submitted attachments">
                        {message.files.map((file, index) => <li key={`${file.name}-${index}`}>{file.name}</li>)}
                    </ul>
                )}
            </header>
            <div className="canvas-content" aria-busy={state === "preparing"}>
                {state === "preparing" ? (
                    <div className="answer-layout answer-skeleton" aria-hidden="true">
                        <div className="skeleton-visual"><svg viewBox="0 0 48 48"><rect x="8" y="10" width="32" height="28" rx="5" /><circle cx="18" cy="20" r="3" /><path d="m11 34 10-10 7 7 5-5 6 8" /></svg></div>
                        <div className="skeleton-details">
                            <div className="skeleton-introduction"><span /><span /><span /></div>
                            <div className="skeleton-card" />
                        </div>
                    </div>
                ) : state === "stopped" ? (
                    <div className="canvas-empty">
                        <span className="canvas-empty-symbol" aria-hidden="true">Ⅱ</span>
                        <h2>Take your time.</h2>
                        <p>Your question is still here. Continue whenever you’re ready.</p>
                        <button type="button" className="canvas-button" onClick={onRetry}>Continue preview <span aria-hidden="true">→</span></button>
                    </div>
                ) : isExample ? <OrangutanPreview /> : (
                    <div className="canvas-empty">
                        <span className="canvas-empty-symbol" aria-hidden="true">✳</span>
                        <h2>A space for your answer.</h2>
                        <p>The send transition is ready to try. Explore the orangutan example to see how an answer could take shape.</p>
                        <button type="button" className="canvas-button" onClick={onExample}>Explore orangutans <span aria-hidden="true">→</span></button>
                    </div>
                )}
            </div>
            <p className="canvas-status" role="status">
                {state === "preparing" && <span className="status-dot" aria-hidden="true" />}
                {state === "preparing" ? "Preparing the example…" : state === "stopped" ? "Preview paused" : isExample ? "Example answer · Design preview" : "Design preview · Agent responses aren’t connected yet"}
            </p>
        </section>
    );
}
