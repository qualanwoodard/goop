import { useEffect, useState, type AnimationEvent } from "react";
import { motion, reducedMotionQuery } from "../styles/motion";

type IntroStage = "composer" | "wings" | "ready";

export default function useIntroSequence() {
  const [stage, setStage] = useState<IntroStage>(() =>
    window.matchMedia(reducedMotionQuery).matches ? "ready" : "composer",
  );

  useEffect(() => {
    const preference = window.matchMedia(reducedMotionQuery);
    const update = () => {
      // Disabled animations do not emit animationend.
      if (preference.matches) setStage("ready");
    };
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    // A zero duration is a useful tuning value and must not strand the sequence.
    if (stage === "composer" && motion.composerEntrance <= 0) setStage("wings");
    if (stage === "wings" && motion.wingEntrance <= 0) setStage("ready");
  }, [stage]);

  function onComposerEntered(event: AnimationEvent<HTMLDivElement>) {
    if (
      event.target === event.currentTarget &&
      event.animationName === "composer-arrive"
    ) {
      setStage((current) => (current === "composer" ? "wings" : current));
    }
  }

  function onWingsEntered() {
    setStage((current) => (current === "wings" ? "ready" : current));
  }

  return {
    stage,
    onComposerEntered,
    onWingsEntered,
    complete: () => setStage("ready"),
  };
}
