import "./App.css"
import { useEffect, useState } from "react";

import ChatBox from "../components/ChatBox/ChatBox";
import Wings from "../components/Wings/Wings";


export default function App() {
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
