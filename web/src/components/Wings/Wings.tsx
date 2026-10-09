import { useId } from "react";
import "./Wings.css";
import useWingSpring from "./useWingSpring";
import { WING_PATH, WING_COLORS, WING_GLOW, WING_REST_TRANSFORM } from "../../assets/graphics/wingArtwork";

type WingsProps = {
    state: "hidden" | "entering" | "idle";
    onSettled: () => void;
};

export default function Wings({ state, onSettled }: WingsProps) {
    const { svgRef, wingRefs } = useWingSpring(state === "idle");
    const id = useId().replace(/:/g, "");
    const glowId = `${id}-wing-glow`;
    const gradientId = `${id}-wing-core`;

    return (
        <div className="wings" data-state={state} aria-hidden="true">
            <svg
                ref={svgRef}
                viewBox="0 0 600 320"
                focusable="false"
                className="glowing-wings"
                onAnimationEnd={(event) => {
                    if (event.target === event.currentTarget && event.animationName === "wings-descend") {
                        onSettled();
                    }
                }}
            >
                <defs>
                    <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                        {WING_COLORS.map(({ offset, color }) => (
                            <stop key={offset} offset={offset} stopColor={color} />
                        ))}
                    </linearGradient>
                    {/* Merge a wide halo, a tighter bloom, and the sharp core. */}
                    <filter id={glowId} x="-100%" y="-150%" width="300%" height="400%" colorInterpolationFilters="sRGB">
                        <feGaussianBlur in="SourceGraphic" stdDeviation={WING_GLOW.halo} result="halo" />
                        <feGaussianBlur in="SourceGraphic" stdDeviation={WING_GLOW.bloom} result="bloom" />
                        <feMerge>
                            <feMergeNode in="halo" />
                            <feMergeNode in="bloom" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>
                </defs>
                <g className="wing-light" fill={`url(#${gradientId})`} filter={`url(#${glowId})`}>
                    {/* Overlapping rounded lobes give the wings a puffy cloud silhouette. */}
                    {[false, true].map((mirrored, index) => (
                        <g key={String(mirrored)} transform={mirrored ? "translate(600 0) scale(-1 1)" : undefined}>
                            <g
                                ref={(element) => { wingRefs.current[index] = element; }}
                                transform={WING_REST_TRANSFORM}
                            >
                                <path d={WING_PATH} />
                            </g>
                        </g>
                    ))}
                </g>
            </svg>
        </div>
    );
}
