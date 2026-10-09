import { useEffect, useRef, useState } from "react";

const PLACEHOLDER_PREFIX = "Let’s ";
const PLACEHOLDER_PHRASES = [
    "create a website that...",
    "order takeout from...",
    "schedule a doctor’s appointment for...",
];
const PLACEHOLDER_TIMING = { intro: 70, type: 30, erase: 18, hold: 1200, between: 180 };

// Keep character updates local so they do not rerender the form and attachments.
export default function AnimatedPlaceholder({ animatePlaceholder, hasMessage }: {
    animatePlaceholder: boolean;
    hasMessage: boolean;
}) {
    const [placeholder, setPlaceholder] = useState("");
    const placeholderPrefixShown = useRef(false);

    useEffect(() => {
        if (!animatePlaceholder) return;
        const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
        let timer: number | undefined;

        function updateAnimation() {
            window.clearTimeout(timer);
            if (motionPreference.matches || hasMessage || document.hidden) {
                if (motionPreference.matches) placeholderPrefixShown.current = true;
                setPlaceholder(PLACEHOLDER_PREFIX + PLACEHOLDER_PHRASES[0]);
                return;
            }
            let phraseIndex = 0;
            let length = 0;
            let erasing = false;
            let prefixLength = placeholderPrefixShown.current ? PLACEHOLDER_PREFIX.length : 0;
            setPlaceholder(PLACEHOLDER_PREFIX.slice(0, prefixLength));

            function advance() {
                if (prefixLength < PLACEHOLDER_PREFIX.length) {
                    prefixLength += 1;
                    setPlaceholder(PLACEHOLDER_PREFIX.slice(0, prefixLength));
                    placeholderPrefixShown.current = prefixLength === PLACEHOLDER_PREFIX.length;
                    timer = window.setTimeout(advance, PLACEHOLDER_TIMING.intro);
                    return;
                }
                const phrase = PLACEHOLDER_PHRASES[phraseIndex];
                length += erasing ? -1 : 1;
                setPlaceholder(PLACEHOLDER_PREFIX + phrase.slice(0, length));

                let delay = erasing ? PLACEHOLDER_TIMING.erase : PLACEHOLDER_TIMING.type;
                if (!erasing && length === phrase.length) {
                    erasing = true;
                    delay = PLACEHOLDER_TIMING.hold;
                } else if (erasing && length === 0) {
                    erasing = false;
                    phraseIndex = (phraseIndex + 1) % PLACEHOLDER_PHRASES.length;
                    delay = PLACEHOLDER_TIMING.between;
                }
                timer = window.setTimeout(advance, delay);
            }

            timer = window.setTimeout(advance, PLACEHOLDER_TIMING.between);
        }

        updateAnimation();
        motionPreference.addEventListener("change", updateAnimation);
        document.addEventListener("visibilitychange", updateAnimation);
        return () => {
            window.clearTimeout(timer);
            motionPreference.removeEventListener("change", updateAnimation);
            document.removeEventListener("visibilitychange", updateAnimation);
        };
    }, [animatePlaceholder, hasMessage]);

    return hasMessage ? null : <span className="chat-box-placeholder" aria-hidden="true">{placeholder}</span>;
}
