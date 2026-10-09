import type { CSSProperties } from "react";

// All visual timing lives here, in milliseconds. CSS and JavaScript share these values.
// The simulated response delay belongs to features/chat/demo/demoResponse.ts.
export const motion = {
  composerEntrance: 300,
  wingEntrance: 1500,
  wingIdle: 6000,
  layoutTransition: 700,
  canvasEntrance: 500,
  canvasEntranceDelay: 120,
  answerEntrance: 420,
  statusPulse: 1200,
  surfaceTransition: 200,
  controlTransition: 160,
  placeholder: { intro: 70, type: 30, erase: 18, hold: 1200, between: 180 },
  easing: {
    arrive: "cubic-bezier(0.22, 1, 0.36, 1)",
    standard: "ease",
    gentle: "ease-in-out",
  },
};

// Apply once to the app shell; stylesheets inherit these variables.
export const motionStyles: CSSProperties & Record<`--${string}`, string> = {
  "--composer-entrance-duration": `${motion.composerEntrance}ms`,
  "--wing-entrance-duration": `${motion.wingEntrance}ms`,
  "--canvas-entrance-duration": `${motion.canvasEntrance}ms`,
  "--canvas-entrance-delay": `${motion.canvasEntranceDelay}ms`,
  "--answer-entrance-duration": `${motion.answerEntrance}ms`,
  "--status-pulse-duration": `${motion.statusPulse}ms`,
  "--surface-transition-duration": `${motion.surfaceTransition}ms`,
  "--control-transition-duration": `${motion.controlTransition}ms`,
  "--ease-arrive": motion.easing.arrive,
  "--ease-standard": motion.easing.standard,
  "--ease-gentle": motion.easing.gentle,
};

export const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
