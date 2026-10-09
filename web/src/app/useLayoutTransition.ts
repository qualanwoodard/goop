import { useEffect, useLayoutEffect, useRef } from "react";
import { motion, reducedMotionQuery } from "../styles/motion";

// Animate the existing elements from their measured old positions to the new layout.
export default function useLayoutTransition(inConversation: boolean) {
  const composerRef = useRef<HTMLDivElement>(null);
  const presenceRef = useRef<HTMLDivElement>(null);
  const previousRects = useRef<{ composer: DOMRect; presence: DOMRect } | null>(
    null,
  );
  const animations = useRef<Animation[]>([]);

  function cancelAnimations() {
    animations.current.forEach((animation) => animation.cancel());
    animations.current = [];
  }

  useEffect(() => {
    const preference = window.matchMedia(reducedMotionQuery);
    const update = () => {
      if (preference.matches) cancelAnimations();
    };
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useLayoutEffect(() => {
    const previous = previousRects.current;
    previousRects.current = null;
    if (!previous || window.matchMedia(reducedMotionQuery).matches) return;

    function animate(
      element: HTMLElement | null,
      before: DOMRect,
      scale: boolean,
    ) {
      if (!element) return;
      const after = element.getBoundingClientRect();
      if (!after.width || !after.height) return;
      const translation = `translate(${before.left - after.left}px, ${before.top - after.top}px)`;
      const scaling = scale
        ? ` scale(${before.width / after.width}, ${before.height / after.height})`
        : "";
      animations.current.push(
        element.animate(
          [{ transform: translation + scaling }, { transform: "none" }],
          { duration: motion.layoutTransition, easing: motion.easing.arrive },
        ),
      );
    }

    animate(composerRef.current, previous.composer, false);
    animate(presenceRef.current, previous.presence, true);
    return cancelAnimations;
  }, [inConversation]);

  function captureLayout() {
    if (!composerRef.current || !presenceRef.current) return;
    const composer = composerRef.current.getBoundingClientRect();
    const presence = presenceRef.current.getBoundingClientRect();
    cancelAnimations();
    previousRects.current = { composer, presence };
  }

  return { composerRef, presenceRef, captureLayout };
}
