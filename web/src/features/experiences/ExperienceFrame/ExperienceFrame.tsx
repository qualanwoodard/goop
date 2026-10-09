import type { ReactNode } from "react";
import "./ExperienceFrame.css";

type ExperienceFrameProps = {
  title: string;
  status: string;
  busy: boolean;
  children: ReactNode;
  wide?: boolean;
};

// Shared workspace chrome. Medium composition is supplied by the service snapshot.
export default function ExperienceFrame({
  title,
  status,
  busy,
  children,
  wide = false,
}: ExperienceFrameProps) {
  return (
    <section
      className="experience-frame"
      data-wide={wide}
      aria-label="Experience"
    >
      <header className="question-context">
        <span className="canvas-eyebrow">Your experience</span>
        <h1>{title}</h1>
      </header>
      <div className="canvas-content" aria-busy={busy}>
        {children}
      </div>
      <p className="canvas-status" role="status">
        {busy && <span className="status-dot" aria-hidden="true" />}
        {status}
      </p>
    </section>
  );
}
