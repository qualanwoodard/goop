export type Spring = { position: number; velocity: number };

// Tune wing feel here. Distances are in SVG units; angles are in degrees.
export const wingPhysics = {
  pressure: {
    centerX: 180,
    centerY: 155,
    radius: 100,
    top: 65,
    depth: 130,
    maximum: 38,
    minimumWeight: 0.4,
    depthWeight: 0.6,
  },
  spring: {
    stiffness: 85,
    releaseDamping: 7,
    heldDamping: 10,
    substepSeconds: 1 / 120,
  },
  idle: { height: 3, angle: -7, heightTravel: 8, angleTravel: 17 },
  pressureToQuietIdle: 20,
  pressureToAngle: 0.55,
  maxFrameSeconds: 0.05,
};

// Distances are SVG units, so pressure feels the same at every screen size.
export function hoverPressure(x: number, y: number): number {
  const { pressure } = wingPhysics;
  const distance = Math.hypot(
    (x - pressure.centerX) / pressure.radius,
    (y - pressure.centerY) / pressure.radius,
  );
  const proximity = Math.max(0, 1 - distance);
  const depth = Math.max(0, Math.min(1, (y - pressure.top) / pressure.depth));
  return (
    pressure.maximum *
    proximity *
    (pressure.minimumWeight + pressure.depthWeight * depth)
  );
}

export function advanceSpring(
  spring: Spring,
  target: number,
  seconds: number,
  damping = target === 0
    ? wingPhysics.spring.releaseDamping
    : wingPhysics.spring.heldDamping,
) {
  // Less damping on release gives a larger rebound. Spring force already scales
  // with displacement, so deeper presses naturally produce proportionally more bounce.
  // Small substeps keep the spring stable even when frames are slow.
  const steps = Math.max(
    1,
    Math.ceil(seconds / wingPhysics.spring.substepSeconds),
  );
  const dt = seconds / steps;
  for (let step = 0; step < steps; step++) {
    const acceleration =
      wingPhysics.spring.stiffness * (target - spring.position) -
      damping * spring.velocity;
    spring.velocity += acceleration * dt;
    spring.position += spring.velocity * dt;
  }
}

export type WingMotion = { height: Spring; angle: Spring };

export function advanceWingMotion(
  motion: WingMotion,
  pressure: number,
  phase: number,
  seconds: number,
) {
  const rhythm = (1 - Math.cos(phase)) / 2;
  // Holding a wing quiets its idle flap. The same springs track the moving idle
  // targets on release, preserving position and velocity through the handoff.
  const { idle, spring } = wingPhysics;
  const idleWeight =
    1 - Math.min(1, pressure / wingPhysics.pressureToQuietIdle);
  const heightTarget =
    (idle.height - idle.heightTravel * rhythm) * idleWeight + pressure;
  const angleTarget =
    (idle.angle + idle.angleTravel * rhythm) * idleWeight -
    pressure * wingPhysics.pressureToAngle;
  const damping = pressure === 0 ? spring.releaseDamping : spring.heldDamping;
  advanceSpring(motion.height, heightTarget, seconds, damping);
  advanceSpring(motion.angle, angleTarget, seconds, damping);
}
