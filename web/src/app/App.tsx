import "./App.css"
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import ChatBox, { type SubmittedMessage } from "../components/ChatBox/ChatBox";
import Conversation, { type ResponseState } from "../components/Conversation/Conversation";
import Wings from "../components/Wings/Wings";
import useTheme from "./useTheme";


export default function App() {
    const { theme, toggleTheme } = useTheme();
    const [submitted, setSubmitted] = useState<SubmittedMessage | null>(null);
    const [responseState, setResponseState] = useState<ResponseState>("ready");
    const [requestVersion, setRequestVersion] = useState(0);
    const composerRef = useRef<HTMLDivElement>(null);
    const presenceRef = useRef<HTMLDivElement>(null);
    const previousRects = useRef<{ composer: DOMRect; presence: DOMRect } | null>(null);
    const layoutAnimations = useRef<Animation[]>([]);
    const inConversation = submitted !== null;
    // Each completed entrance starts the next stage, independently of CSS durations.
    const [introStage, setIntroStage] = useState<"textbox" | "wings" | "ready">(() =>
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "ready" : "textbox"
    );

    useEffect(() => {
        const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
        const handleMotionPreference = () => {
            // Disabled animations do not emit animationend; complete the intro directly.
            if (motionPreference.matches) {
                setIntroStage("ready");
                layoutAnimations.current.forEach((animation) => animation.finish());
            }
        };
        handleMotionPreference();
        motionPreference.addEventListener("change", handleMotionPreference);
        return () => motionPreference.removeEventListener("change", handleMotionPreference);
    }, []);

    // Local timing makes the waiting interaction reviewable without a backend.
    // Cleaning up the timer prevents a stopped or replaced request from arriving.
    useEffect(() => {
        if (responseState !== "preparing") return;
        const timer = window.setTimeout(() => setResponseState("ready"), 1800);
        return () => window.clearTimeout(timer);
    }, [responseState, requestVersion]);

    useLayoutEffect(() => {
        const previous = previousRects.current;
        previousRects.current = null;
        if (!previous || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const animateLayout = (element: HTMLElement | null, before: DOMRect, scale: boolean) => {
            if (!element) return;
            const after = element.getBoundingClientRect();
            const deltaX = before.left - after.left;
            const deltaY = before.top - after.top;
            const start = `translate(${deltaX}px, ${deltaY}px)${scale ? ` scale(${before.width / after.width}, ${before.height / after.height})` : ""}`;
            const animation = element.animate([{ transform: start }, { transform: "none" }], {
                duration: 700,
                easing: "cubic-bezier(0.22, 1, 0.36, 1)",
            });
            layoutAnimations.current.push(animation);
        };
        animateLayout(composerRef.current, previous.composer, false);
        animateLayout(presenceRef.current, previous.presence, true);
        return () => {
            layoutAnimations.current.forEach((animation) => animation.cancel());
            layoutAnimations.current = [];
        };
    }, [inConversation]);

    function captureLayout() {
        if (composerRef.current && presenceRef.current) {
            const composer = composerRef.current.getBoundingClientRect();
            const presence = presenceRef.current.getBoundingClientRect();
            layoutAnimations.current.forEach((animation) => animation.cancel());
            layoutAnimations.current = [];
            previousRects.current = { composer, presence };
        }
    }

    function submitMessage(message: SubmittedMessage) {
        if (!inConversation) captureLayout();
        setIntroStage("ready");
        setSubmitted(message);
        setResponseState("preparing");
        setRequestVersion((version) => version + 1);
    }

    function returnHome() {
        captureLayout();
        setSubmitted(null);
        setResponseState("ready");
        // Keep the existing composer mounted and preserve any unsent draft.
        composerRef.current?.querySelector("textarea")?.focus({ preventScroll: true });
    }

    return (
        <main data-intro-stage={introStage} data-view={inConversation ? "conversation" : "home"}>
            {inConversation && (
                <button type="button" className="back-to-start" onClick={returnHome}>
                    <span aria-hidden="true">←</span> Back to start
                </button>
            )}
            <button
                type="button"
                className="theme-toggle"
                aria-label="Dark mode"
                aria-pressed={theme === "dark"}
                title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
                onClick={toggleTheme}
            >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                    {theme === "dark" ? (
                        <>
                            <circle cx="12" cy="12" r="4" />
                            <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
                        </>
                    ) : (
                        <path d="M20.9 13.2A9 9 0 0 1 10.8 3.1a9 9 0 1 0 10.1 10.1Z" />
                    )}
                </svg>
            </button>
            <div className="agent-presence" ref={presenceRef}>
                <Wings
                    state={introStage === "textbox" ? "hidden" : introStage === "wings" ? "entering" : "idle"}
                    onSettled={() => setIntroStage((stage) => stage === "wings" ? "ready" : stage)}
                />
            </div>
            {submitted && (
                <Conversation
                    key={requestVersion}
                    message={submitted}
                    state={responseState}
                    onRetry={() => {
                        setResponseState("preparing");
                        setRequestVersion((version) => version + 1);
                    }}
                    onExample={() => submitMessage({ text: "What is an orangutan?", files: [] })}
                />
            )}
            <div
                ref={composerRef}
                className="chat-box-container"
                onAnimationEnd={(event) => {
                    if (event.target === event.currentTarget && event.animationName === "textbox-arrive") {
                        setIntroStage((stage) => stage === "textbox" ? "wings" : stage);
                    }
                }}
            >
                <ChatBox
                    animatePlaceholder={introStage === "ready" && !inConversation}
                    placeholder={inConversation ? "Ask something…" : undefined}
                    busy={responseState === "preparing"}
                    onStop={() => setResponseState("stopped")}
                    onSubmit={submitMessage}
                />
            </div>
            
        </main>
    )
}
