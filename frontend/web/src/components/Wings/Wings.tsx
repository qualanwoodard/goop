import type { CSSProperties } from "react";
import darkWingSurface from "../../assets/graphics/wing-surface-dark.svg";
import wingSurface from "../../assets/graphics/wing-surface.svg";
import useWingSpring from "./useWingSpring";
import { wingPhysics } from "./wingSpring";
import "./Wings.css";

const restingPose: CSSProperties & Record<`--${string}`, string> = {
  "--wing-rest-offset": `${(wingPhysics.idle.height / 320) * 100}%`,
  "--wing-rest-angle": `${wingPhysics.idle.angle}deg`,
};

type WingsProps = {
  theme?: "light" | "dark";
  state: "hidden" | "entering" | "idle";
  onSettled: () => void;
};

export default function Wings({
  state,
  onSettled,
  theme = "light",
}: WingsProps) {
  const { stageRef, planeRef, wingRefs } = useWingSpring(state === "idle");

  return (
    <div
      className="wings"
      style={restingPose}
      data-state={state}
      aria-hidden="true"
    >
      <div
        ref={stageRef}
        className="glowing-wings"
        onAnimationEnd={(event) => {
          if (
            event.target === event.currentTarget &&
            event.animationName === "wings-descend"
          ) {
            onSettled();
          }
        }}
      >
        <div className="wing-plane" ref={planeRef}>
          {[false, true].map((mirrored, index) => (
            <div
              key={String(mirrored)}
              className={mirrored ? "wing-side wing-mirrored" : "wing-side"}
            >
              {/* Cache the glass artwork; animate its composited image, not its SVG filters. */}
              <img
                ref={(element) => {
                  wingRefs.current[index] = element;
                }}
                className="wing-artwork"
                src={theme === "dark" ? darkWingSurface : wingSurface}
                alt=""
                draggable={false}
                width="600"
                height="320"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
