import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { motion, reducedMotionQuery } from "../../../styles/motion";

type View = {
  id: string | undefined;
  latestId: string | undefined;
  content: ReactNode;
  scrollTop: number;
};

// Freeze the visible exchange, not a newly completed service response, during exit.
export default function usePromptHandoff(
  view: View,
  sheetRef: RefObject<HTMLElement | null>,
) {
  const previous = useRef<View | null>(null);
  const [reduced, setReduced] = useState(
    () => window.matchMedia(reducedMotionQuery).matches,
  );
  const [transition, setTransition] = useState<{
    id: string | undefined;
    phase: "leaving" | "prompt";
    outgoing: View;
  } | null>(null);
  const travel = useRef(0);
  const newTurn =
    !!previous.current &&
    previous.current.latestId !== view.latestId &&
    previous.current.id !== view.id;
  const phase = reduced
    ? "idle"
    : newTurn
      ? "leaving"
      : transition && transition.id === view.id
        ? transition.phase
        : "idle";

  useEffect(() => {
    const query = window.matchMedia(reducedMotionQuery);
    const update = () => setReduced(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useLayoutEffect(() => {
    if (newTurn && !reduced && previous.current) {
      const sheet = sheetRef.current;
      const composer = sheet
        ?.closest(".app-shell")
        ?.querySelector(".chat-composer");
      const prompt = sheet?.querySelector(".conversation-prompt");
      travel.current =
        composer && prompt
          ? Math.max(
              0,
              composer.getBoundingClientRect().top -
                prompt.getBoundingClientRect().top,
            )
          : 120;
      setTransition({
        id: view.id,
        phase: "leaving",
        outgoing: { ...previous.current, scrollTop: view.scrollTop },
      });
    } else if (reduced || (transition && transition.id !== view.id)) {
      setTransition(null);
    }
    previous.current = view;
  });

  useEffect(() => {
    if (!transition || reduced) return;
    const timer = window.setTimeout(
      () => {
        setTransition((current) =>
          current === transition
            ? current.phase === "leaving"
              ? { ...current, phase: "prompt" }
              : null
            : current,
        );
      },
      transition.phase === "leaving"
        ? motion.handoffExit
        : motion.handoffPrompt,
    );
    return () => window.clearTimeout(timer);
  }, [transition, reduced]);

  return { phase, outgoing: transition?.outgoing, travel: travel.current };
}
