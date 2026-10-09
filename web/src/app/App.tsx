import "./App.css"
import { useEffect, useState } from "react";

import ChatBox from "../components/ChatBox/ChatBox";
import Wings from "../components/Wings/Wings";
import useTheme from "./useTheme";


export default function App() {
    const { theme, toggleTheme } = useTheme();
    // Each completed entrance starts the next stage, independently of CSS durations.
    const [introStage, setIntroStage] = useState<"textbox" | "wings" | "ready">(() =>
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "ready" : "textbox"
    );

    useEffect(() => {
        const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
        const handleMotionPreference = () => {
            // Disabled animations do not emit animationend; complete the intro directly.
            if (motionPreference.matches) setIntroStage("ready");
        };
        handleMotionPreference();
        motionPreference.addEventListener("change", handleMotionPreference);
        return () => motionPreference.removeEventListener("change", handleMotionPreference);
    }, []);

    return (
        <main data-intro-stage={introStage}>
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
            <Wings
                state={introStage === "textbox" ? "hidden" : introStage === "wings" ? "entering" : "idle"}
                onSettled={() => setIntroStage((stage) => stage === "wings" ? "ready" : stage)}
            />
            <div
                className="chat-box-container"
                onAnimationEnd={(event) => {
                    if (event.target === event.currentTarget && event.animationName === "textbox-arrive") {
                        setIntroStage((stage) => stage === "textbox" ? "wings" : stage);
                    }
                }}
            >
                <ChatBox animatePlaceholder={introStage === "ready"} />
            </div>
            
        </main>
    )
}
