import assert from "node:assert/strict";
import test from "node:test";
import { advanceSpring, advanceWingMotion, hoverPressure } from "../src/components/Wings/wingSpring.ts";

test("hover pressure is local, bounded, and strongest near the wing", () => {
    assert.ok(hoverPressure(180, 155) > 20);
    assert.equal(hoverPressure(420, 155), 0);
    assert.equal(hoverPressure(180, 400), 0);
    for (let x = 0; x <= 600; x += 10) {
        for (let y = 0; y <= 320; y += 10) {
            assert.ok(hoverPressure(x, y) >= 0 && hoverPressure(x, y) <= 38);
        }
    }
});

test("release gently overshoots then returns to rest at different frame rates", () => {
    for (const fps of [20, 30, 60, 120, 144]) {
        const spring = { position: 0, velocity: 0 };
        for (let frame = 0; frame < fps * 3; frame++) advanceSpring(spring, 25, 1 / fps);
        assert.ok(Math.abs(spring.position - 25) < 0.01);
        let overshot = false;
        for (let frame = 0; frame < fps * 4; frame++) {
            advanceSpring(spring, 0, 1 / fps);
            if (spring.position < 0) overshot = true;
            assert.ok(Number.isFinite(spring.position));
            assert.ok(Math.abs(spring.position) < 26);
        }
        assert.ok(overshot);
        assert.ok(Math.abs(spring.position) < 0.001);
        assert.ok(Math.abs(spring.velocity) < 0.001);
    }
});

test("changing pressure mid-bounce remains stable and settles at the new target", () => {
    const spring = { position: 0, velocity: 0 };
    for (let frame = 0; frame < 120; frame++) {
        advanceSpring(spring, frame % 12 < 6 ? 0 : 38, 1 / 30);
        assert.ok(Number.isFinite(spring.position));
        assert.ok(Math.abs(spring.position) < 60);
    }
    for (let frame = 0; frame < 240; frame++) advanceSpring(spring, 10, 1 / 60);
    assert.ok(Math.abs(spring.position - 10) < 0.001);
});

test("release rebound scales with the depth of the press", () => {
    function rebound(depth: number) {
        const spring = { position: depth, velocity: 0 };
        let peak = 0;
        for (let frame = 0; frame < 240; frame++) {
            advanceSpring(spring, 0, 1 / 120);
            peak = Math.max(peak, -spring.position);
        }
        return peak;
    }
    const light = rebound(8);
    const deep = rebound(32);
    assert.ok(light > 8 * 0.2 && light < 8 * 0.35);
    assert.ok(Math.abs(deep / light - 4) < 0.001);
});

test("held wings smoothly rejoin the idle rhythm regardless of release phase", () => {
    for (const fps of [30, 60, 144]) {
        for (const offset of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
            const makeMotion = () => ({
                height: { position: 3, velocity: 0 },
                angle: { position: -7, velocity: 0 },
            });
            const held = makeMotion();
            const idle = makeMotion();
            for (let frame = 0; frame < fps * 6; frame++) {
                const phase = offset + frame / fps * Math.PI * 2 / 6;
                const before = { height: held.height.position, angle: held.angle.position };
                advanceWingMotion(held, frame < fps * 2 ? 32 : 0, phase, 1 / fps);
                advanceWingMotion(idle, 0, phase, 1 / fps);
                if (frame === fps * 2) {
                    assert.ok(Math.abs(held.height.position - before.height) < 4);
                    assert.ok(Math.abs(held.angle.position - before.angle) < 4);
                }
            }
            for (const axis of ["height", "angle"] as const) {
                assert.ok(Math.abs(held[axis].position - idle[axis].position) < 0.002);
                assert.ok(Math.abs(held[axis].velocity - idle[axis].velocity) < 0.002);
            }
        }
    }
});
