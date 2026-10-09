import { useEffect, useRef } from "react";
import { WING_REST_TRANSFORM } from "../../assets/graphics/wingArtwork";
import { advanceWingMotion, hoverPressure, type WingMotion } from "./wingSpring";

export default function useWingSpring(enabled: boolean) {
    const svgRef = useRef<SVGSVGElement>(null);
    const wingRefs = useRef<(SVGGElement | null)[]>([]);

    useEffect(() => {
        if (!enabled) return;
        const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
        const springs: WingMotion[] = Array.from({ length: 2 }, () => ({
            height: { position: 3, velocity: 0 },
            angle: { position: -7, velocity: 0 },
        }));
        const durationValue = svgRef.current
            ? getComputedStyle(svgRef.current).getPropertyValue("--wing-idle-duration").trim()
            : "6s";
        const duration = Math.max(0.1, (parseFloat(durationValue) || 6) / (durationValue.endsWith("ms") ? 1000 : 1));
        let phase = 0;
        let pointer: { x: number; y: number } | null = null;
        let frame = 0;
        let previousTime = 0;

        function reset() {
            pointer = null;
            cancelAnimationFrame(frame);
            frame = 0;
            springs.forEach((spring, index) => {
                spring.height.position = 3;
                spring.angle.position = -7;
                spring.height.velocity = spring.angle.velocity = 0;
                wingRefs.current[index]?.setAttribute("transform", WING_REST_TRANSFORM);
            });
            phase = 0;
        }

        function tick(time: number) {
            frame = 0;
            const dt = Math.min((time - previousTime) / 1000, 0.05);
            previousTime = time;
            phase = (phase + dt * Math.PI * 2 / duration) % (Math.PI * 2);
            // Read the current screen transform rather than caching viewport dimensions.
            const matrix = svgRef.current?.getScreenCTM();
            const point = pointer && matrix
                ? new DOMPoint(pointer.x, pointer.y).matrixTransform(matrix.inverse())
                : null;
            springs.forEach((spring, index) => {
                const x = point ? (index === 0 ? point.x : 600 - point.x) : 0;
                const pressure = point ? hoverPressure(x, point.y) : 0;
                advanceWingMotion(spring, pressure, phase, dt);
                // Both wings use left-wing coordinates inside the existing mirror group.
                wingRefs.current[index]?.setAttribute(
                    "transform",
                    `translate(0 ${spring.height.position}) rotate(${spring.angle.position} 248 184)`,
                );
            });
            frame = requestAnimationFrame(tick);
        }

        function wake() {
            if (frame || preference.matches || document.hidden) return;
            previousTime = performance.now();
            frame = requestAnimationFrame(tick);
        }

        function onPointerMove(event: PointerEvent) {
            if (event.pointerType === "touch") return;
            pointer = { x: event.clientX, y: event.clientY };
            wake();
        }

        function release() {
            pointer = null;
            wake();
        }

        function onPointerOut(event: PointerEvent) {
            if (!event.relatedTarget) release();
        }

        function onPreferenceChange() {
            if (preference.matches) reset();
            else wake();
        }

        function onVisibilityChange() {
            if (document.hidden) {
                pointer = null;
                cancelAnimationFrame(frame);
                frame = 0;
            } else wake();
        }

        // Observe hover without putting an invisible hit area over the textbox.
        window.addEventListener("pointermove", onPointerMove, { passive: true });
        window.addEventListener("pointerout", onPointerOut);
        window.addEventListener("blur", release);
        window.addEventListener("resize", wake);
        window.addEventListener("scroll", wake, true);
        document.addEventListener("visibilitychange", onVisibilityChange);
        preference.addEventListener("change", onPreferenceChange);
        wake();
        return () => {
            reset();
            window.removeEventListener("pointermove", onPointerMove);
            window.removeEventListener("pointerout", onPointerOut);
            window.removeEventListener("blur", release);
            window.removeEventListener("resize", wake);
            window.removeEventListener("scroll", wake, true);
            document.removeEventListener("visibilitychange", onVisibilityChange);
            preference.removeEventListener("change", onPreferenceChange);
        };
    }, [enabled]);

    return { svgRef, wingRefs };
}
