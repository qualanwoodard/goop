import { useEffect, useRef, useState } from "react";

import { motion, reducedMotionQuery } from "../../../styles/motion";
import { PLACEHOLDER_PREFIX, PLACEHOLDER_PHRASES } from "./placeholder";

// Keep character updates local so they do not rerender the form and attachments.
export default function AnimatedPlaceholder({
  animatePlaceholder,
  hasMessage,
}: {
  animatePlaceholder: boolean;
  hasMessage: boolean;
}) {
  const [placeholder, setPlaceholder] = useState("");
  const placeholderPrefixShown = useRef(false);

  useEffect(() => {
    if (!animatePlaceholder) return;
    const motionPreference = window.matchMedia(reducedMotionQuery);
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
      let prefixLength = placeholderPrefixShown.current
        ? PLACEHOLDER_PREFIX.length
        : 0;
      setPlaceholder(PLACEHOLDER_PREFIX.slice(0, prefixLength));

      function advance() {
        if (prefixLength < PLACEHOLDER_PREFIX.length) {
          prefixLength += 1;
          setPlaceholder(PLACEHOLDER_PREFIX.slice(0, prefixLength));
          placeholderPrefixShown.current =
            prefixLength === PLACEHOLDER_PREFIX.length;
          timer = window.setTimeout(advance, motion.placeholder.intro);
          return;
        }
        const phrase = PLACEHOLDER_PHRASES[phraseIndex];
        length += erasing ? -1 : 1;
        setPlaceholder(PLACEHOLDER_PREFIX + phrase.slice(0, length));

        let delay = erasing
          ? motion.placeholder.erase
          : motion.placeholder.type;
        if (!erasing && length === phrase.length) {
          erasing = true;
          delay = motion.placeholder.hold;
        } else if (erasing && length === 0) {
          erasing = false;
          phraseIndex = (phraseIndex + 1) % PLACEHOLDER_PHRASES.length;
          delay = motion.placeholder.between;
        }
        timer = window.setTimeout(advance, delay);
      }

      timer = window.setTimeout(advance, motion.placeholder.between);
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

  return hasMessage ? null : (
    <span className="chat-composer-placeholder" aria-hidden="true">
      {placeholder}
    </span>
  );
}
