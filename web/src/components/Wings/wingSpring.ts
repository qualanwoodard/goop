export type Spring = { position: number; velocity: number };

// Distances are SVG units, so pressure feels the same at every screen size.
export function hoverPressure(x: number, y: number): number {
    const distance = Math.hypot((x - 180) / 100, (y - 155) / 100);
    const proximity = Math.max(0, 1 - distance);
    const depth = Math.max(0, Math.min(1, (y - 65) / 130));
    return 38 * proximity * (0.4 + 0.6 * depth);
}

export function advanceSpring(spring: Spring, target: number, seconds: number, damping = target === 0 ? 7 : 10) {
    // Less damping on release gives a larger rebound. Spring force already scales
    // with displacement, so deeper presses naturally produce proportionally more bounce.
    // Small substeps keep the spring stable even when frames are slow.
    const steps = Math.max(1, Math.ceil(seconds / (1 / 120)));
    const dt = seconds / steps;
    for (let step = 0; step < steps; step++) {
        const acceleration = 85 * (target - spring.position) - damping * spring.velocity;
        spring.velocity += acceleration * dt;
        spring.position += spring.velocity * dt;
    }
}

export type WingMotion = { height: Spring; angle: Spring };

export function advanceWingMotion(motion: WingMotion, pressure: number, phase: number, seconds: number) {
    const rhythm = (1 - Math.cos(phase)) / 2;
    // Holding a wing quiets its idle flap. The same springs track the moving idle
    // targets on release, preserving position and velocity through the handoff.
    const idleWeight = 1 - Math.min(1, pressure / 20);
    const heightTarget = (3 - 8 * rhythm) * idleWeight + pressure;
    const angleTarget = (-7 + 17 * rhythm) * idleWeight - pressure * 0.55;
    const damping = pressure === 0 ? 7 : 10;
    advanceSpring(motion.height, heightTarget, seconds, damping);
    advanceSpring(motion.angle, angleTarget, seconds, damping);
}
