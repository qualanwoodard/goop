import { useId } from "react";
import "./Wings.css";
import useWingSpring from "./useWingSpring";
import { WING_PATH, WING_COLORS, GLASS_MATERIAL, WING_EDGE_COLORS, WING_REST_TRANSFORM } from "../../assets/graphics/wingArtwork";

type WingsProps = {
    state: "hidden" | "entering" | "idle";
    onSettled: () => void;
};

export default function Wings({ state, onSettled }: WingsProps) {
    const { svgRef, wingRefs } = useWingSpring(state === "idle");
    const id = useId().replace(/:/g, "");
    const glassId = `${id}-wing-glass`;
    const gradientId = `${id}-wing-core`;
    const edgeId = `${id}-wing-edge`;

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
                    <linearGradient id={edgeId} x1="0" y1="0" x2="0.6" y2="1">
                        {WING_EDGE_COLORS.map(({ offset, color, opacity }) => (
                            <stop key={offset} offset={offset} stopColor={color} stopOpacity={opacity} />
                        ))}
                    </linearGradient>
                    {/* Use the silhouette as a height map for the curved glass rim. */}
                    <filter id={glassId} x="-30%" y="-30%" width="160%" height="170%" colorInterpolationFilters="sRGB">
                        <feGaussianBlur in="SourceAlpha" stdDeviation={GLASS_MATERIAL.edgeBlur} result="surface" />
                        <feOffset in="surface" dy="5" result="shadow-offset" />
                        <feComposite in="shadow-offset" in2="SourceAlpha" operator="out" result="shadow-mask" />
                        <feFlood floodColor={GLASS_MATERIAL.shadow} floodOpacity="0.2" result="shadow-color" />
                        <feComposite in="shadow-color" in2="shadow-mask" operator="in" result="shadow" />
                        <feComponentTransfer in="SourceGraphic" result="body">
                            <feFuncA type="linear" slope={GLASS_MATERIAL.opacity} />
                        </feComponentTransfer>
                        <feOffset in="surface" dy="-3" result="raised-surface" />
                        <feComposite in="SourceAlpha" in2="raised-surface" operator="out" result="inner-edge" />
                        <feFlood floodColor={GLASS_MATERIAL.shadow} floodOpacity="0.34" result="edge-color" />
                        <feComposite in="edge-color" in2="inner-edge" operator="in" result="edge-shade" />
                        <feSpecularLighting in="surface" surfaceScale={GLASS_MATERIAL.depth}
                            specularConstant={GLASS_MATERIAL.shine} specularExponent={GLASS_MATERIAL.sharpness}
                            lightingColor="#ffffff" result="reflection">
                            <fePointLight x="90" y="30" z="150" />
                        </feSpecularLighting>
                        <feComposite in="reflection" in2="SourceAlpha" operator="in" result="clipped-reflection" />
                        <feMerge>
                            <feMergeNode in="shadow" />
                            <feMergeNode in="body" />
                            <feMergeNode in="edge-shade" />
                            <feMergeNode in="clipped-reflection" />
                        </feMerge>
                    </filter>
                </defs>
                <g className="wing-light">
                    {/* Overlapping rounded lobes give the wings a puffy cloud silhouette. */}
                    {[false, true].map((mirrored, index) => (
                        <g key={String(mirrored)} transform={mirrored ? "translate(600 0) scale(-1 1)" : undefined}>
                            <g
                                ref={(element) => { wingRefs.current[index] = element; }}
                                transform={WING_REST_TRANSFORM}
                            >
                                <path d={WING_PATH} fill={`url(#${gradientId})`} filter={`url(#${glassId})`} />
                                <path d={WING_PATH} fill="none" stroke={`url(#${edgeId})`}
                                    strokeWidth="0.9" strokeLinejoin="round" />
                            </g>
                        </g>
                    ))}
                </g>
            </svg>
        </div>
    );
}
