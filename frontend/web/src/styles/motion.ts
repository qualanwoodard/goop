import type { CSSProperties } from "react";

// All visual timing lives here, in milliseconds. CSS and JavaScript share these values.
// Simulated response timing lives in the local preview content.
export const motion = {
  composerEntrance: 300,
  breadcrumbEntrance: 280,
  wingEntrance: 1500,
  wingIdle: 6000,
  layoutTransition: 700,
  canvasEntrance: 500,
  canvasEntranceDelay: 120,
  answerEntrance: 420,
  handoffExit: 240,
  handoffPrompt: 520,
  handoffAnswer: 560,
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
  "--layout-transition-duration": `${motion.layoutTransition}ms`,
  "--breadcrumb-entrance-duration": `${motion.breadcrumbEntrance}ms`,
  "--composer-entrance-duration": `${motion.composerEntrance}ms`,
  "--wing-entrance-duration": `${motion.wingEntrance}ms`,
  "--canvas-entrance-duration": `${motion.canvasEntrance}ms`,
  "--canvas-entrance-delay": `${motion.canvasEntranceDelay}ms`,
  "--handoff-exit-duration": `${motion.handoffExit}ms`,
  "--handoff-prompt-duration": `${motion.handoffPrompt}ms`,
  "--handoff-answer-duration": `${motion.handoffAnswer}ms`,
  "--answer-entrance-duration": `${motion.answerEntrance}ms`,
  "--status-pulse-duration": `${motion.statusPulse}ms`,
  "--surface-transition-duration": `${motion.surfaceTransition}ms`,
  "--control-transition-duration": `${motion.controlTransition}ms`,
  "--ease-arrive": motion.easing.arrive,
  "--ease-standard": motion.easing.standard,
  "--ease-gentle": motion.easing.gentle,
};

export const reducedMotionQuery = "(prefers-reduced-motion: reduce)";
