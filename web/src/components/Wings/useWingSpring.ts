import { useEffect, useLayoutEffect, useRef } from "react";
import { advanceWingMotion, hoverPressure, type WingMotion } from "./wingSpring";

export default function useWingSpring(enabled: boolean) {
    const stageRef = useRef<HTMLDivElement>(null);
    const planeRef = useRef<HTMLDivElement>(null);
    const wingRefs = useRef<(HTMLImageElement | null)[]>([]);

    useLayoutEffect(() => {
        const stage = stageRef.current;
        const plane = planeRef.current;
        if (!stage || !plane) return;
        // Match SVG's centered, proportional viewBox even on short viewports.
        const sizePlane = (width: number, height: number) => {
            const scale = Math.min(width / 600, height / 320);
            plane.style.width = `${600 * scale}px`;
            plane.style.height = `${320 * scale}px`;
        };
        sizePlane(stage.clientWidth, stage.clientHeight);
        const observer = new ResizeObserver(([entry]) => {
            sizePlane(entry.contentRect.width, entry.contentRect.height);
        });
        observer.observe(stage);
        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        if (!enabled) return;
        const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
        const springs: WingMotion[] = Array.from({ length: 2 }, () => ({
            height: { position: 3, velocity: 0 },
            angle: { position: -7, velocity: 0 },
        }));
        const durationValue = stageRef.current
            ? getComputedStyle(stageRef.current).getPropertyValue("--wing-idle-duration").trim()
            : "6s";
        const duration = Math.max(0.1, (parseFloat(durationValue) || 6) / (durationValue.endsWith("ms") ? 1000 : 1));
        let phase = 0;
        let pointer: { x: number; y: number } | null = null;
        let frame = 0;
        let previousTime = 0;
        let bounds: DOMRect | null = null;

        function reset() {
            pointer = null;
            cancelAnimationFrame(frame);
            frame = 0;
            springs.forEach((spring, index) => {
                spring.height.position = 3;
                spring.angle.position = -7;
                spring.height.velocity = spring.angle.velocity = 0;
                wingRefs.current[index]?.style.removeProperty("transform");
            });
            phase = 0;
        }

        function tick(time: number) {
            frame = 0;
            const dt = Math.min((time - previousTime) / 1000, 0.05);
            previousTime = time;
            phase = (phase + dt * Math.PI * 2 / duration) % (Math.PI * 2);
            const point = pointer && bounds && bounds.width > 0
                ? { x: (pointer.x - bounds.left) * 600 / bounds.width,
                    y: (pointer.y - bounds.top) * 320 / bounds.height }
                : null;
            springs.forEach((spring, index) => {
                const x = point ? (index === 0 ? point.x : 600 - point.x) : 0;
                const pressure = point ? hoverPressure(x, point.y) : 0;
                advanceWingMotion(spring, pressure, phase, dt);
                // Percent translation keeps spring distances in the original SVG coordinates.
                const wing = wingRefs.current[index];
                if (wing) wing.style.transform =
                    `translateY(${spring.height.position / 320 * 100}%) rotate(${spring.angle.position}deg)`;
            });
            frame = requestAnimationFrame(tick);
        }

        function wake() {
            if (frame || preference.matches || document.hidden) return;
            previousTime = performance.now();
            frame = requestAnimationFrame(tick);
        }

        function updateBounds() {
            bounds = planeRef.current?.getBoundingClientRect() ?? null;
        }

        function onPointerMove(event: PointerEvent) {
            if (event.pointerType === "touch") return;
            updateBounds();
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

        const observer = new ResizeObserver(updateBounds);
        if (planeRef.current) observer.observe(planeRef.current);
        updateBounds();

        // Observe hover without putting an invisible hit area over the textbox.
        window.addEventListener("pointermove", onPointerMove, { passive: true });
        window.addEventListener("pointerout", onPointerOut);
        window.addEventListener("blur", release);
        window.addEventListener("resize", updateBounds);
        window.addEventListener("scroll", updateBounds, true);
        document.addEventListener("visibilitychange", onVisibilityChange);
        preference.addEventListener("change", onPreferenceChange);
        wake();
        return () => {
            reset();
            observer.disconnect();
            window.removeEventListener("pointermove", onPointerMove);
            window.removeEventListener("pointerout", onPointerOut);
            window.removeEventListener("blur", release);
            window.removeEventListener("resize", updateBounds);
            window.removeEventListener("scroll", updateBounds, true);
            document.removeEventListener("visibilitychange", onVisibilityChange);
            preference.removeEventListener("change", onPreferenceChange);
        };
    }, [enabled]);

    return { stageRef, planeRef, wingRefs };
}
