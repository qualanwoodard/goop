import type { ReactNode } from "react";
import "./ExperienceFrame.css";

type ExperienceFrameProps = {
  title: string;
  status: string;
  busy: boolean;
  children: ReactNode;
  wide?: boolean;
  reading?: boolean;
};

// Shared workspace chrome. Medium composition is supplied by local preview state.
export default function ExperienceFrame({
  title,
  status,
  busy,
  children,
  wide = false,
  reading = false,
}: ExperienceFrameProps) {
  return (
    <section
      className="experience-frame"
      data-wide={wide}
      data-reading={reading}
      aria-label="Experience"
    >
      {!reading && (
        <header className="question-context">
          <span className="canvas-eyebrow">Your experience</span>
          <h1>{title}</h1>
        </header>
      )}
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
