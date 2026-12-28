/**
 * Lightweight analytical 2-bone IK, 2nd-order spring-damper physics,
 * and biologically inspired quadruped cat gait math.
 *
 * All functions operate on caller-owned mutable structs so the RAF loop
 * performs ZERO heap allocations per frame.
 */

export const GROUND_Y = 148;
export const HIP_TO_KNEE = 18;
export const KNEE_TO_PAW = 19;
export const SHOULDER_TO_ELBOW = 17;
export const ELBOW_TO_PAW = 18;

export interface Spring1D {
  x: number; // current value
  v: number; // current velocity
}

export function createSpring(initial = 0): Spring1D {
  return { x: initial, v: 0 };
}

/**
 * Semi-implicit Euler 2nd-order spring-damper with sub-stepping for stability
 * across 30Hz, 60Hz, and 120Hz displays. Preserves velocity on interrupted transitions.
 */
export function stepSpring(
  s: Spring1D,
  target: number,
  omega: number,
  zeta: number,
  dt: number,
): number {
  const clampedDt = dt > 0.05 ? 0.05 : dt < 0.0001 ? 0.0001 : dt;
  const steps = clampedDt > 0.022 ? 2 : 1;
  const h = clampedDt / steps;
  const omegaSq = omega * omega;
  const twoZetaOmega = 2 * zeta * omega;

  for (let i = 0; i < steps; i++) {
    const accel = omegaSq * (target - s.x) - twoZetaOmega * s.v;
    s.v += accel * h;
    s.x += s.v * h;
  }
  return s.x;
}

export interface IKResult {
  hipAngle: number; // degrees, relative to straight-down (+ = counter-clockwise / forward for right-facing? SVG CW is +)
  kneeAngle: number; // degrees, relative to upper bone
  ankleAngle: number; // degrees, counter-rotates paw so it stays flat on GROUND_Y during stance
}

export function createIKResult(): IKResult {
  return { hipAngle: 0, kneeAngle: 0, ankleAngle: 0 };
}

const RAD_TO_DEG = 180 / Math.PI;

/**
 * Analytical 2-bone IK solver for a limb hanging downward (+Y in SVG space).
 * `bendDir = 1` bends the middle joint backward (cat elbow / front-leg look),
 * `bendDir = -1` bends the middle joint forward (cat stifle knee / hind-leg look).
 * Always clamps cleanly inside reachable annulus to prevent NaN or hyperextension pop.
 */
export function solveTwoBoneIK(
  out: IKResult,
  hipX: number,
  hipY: number,
  targetX: number,
  targetY: number,
  l1: number,
  l2: number,
  bendDir: 1 | -1,
  pawTiltDeg = 0,
): void {
  const dx = targetX - hipX;
  const dy = targetY - hipY;
  const rawDist = Math.hypot(dx, dy);
  const maxReach = (l1 + l2) * 0.992;
  const minReach = Math.abs(l1 - l2) + 1.5;
  const dist = rawDist > maxReach ? maxReach : rawDist < minReach ? minReach : rawDist;

  // Angle of vector hip -> target measured clockwise from +Y (downward) in SVG coords:
  // atan2(dx, dy) gives 0 when pointing straight down, +90deg when pointing right (+X).
  // Note: SVG `rotate(+a)` around origin rotates +Y toward -X! So negate dx for SVG rotate angle.
  const baseAngle = Math.atan2(-dx, dy);

  const cosAlpha = (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist);
  const alpha = Math.acos(cosAlpha < -1 ? -1 : cosAlpha > 1 ? 1 : cosAlpha);

  const cosBeta = (l1 * l1 + l2 * l2 - dist * dist) / (2 * l1 * l2);
  const beta = Math.acos(cosBeta < -1 ? -1 : cosBeta > 1 ? 1 : cosBeta);

  const hipRad = baseAngle + bendDir * alpha;
  const kneeRad = bendDir * (beta - Math.PI);

  out.hipAngle = hipRad * RAD_TO_DEG;
  out.kneeAngle = kneeRad * RAD_TO_DEG;
  // Counter-rotate paw so its sole rests horizontal on ground during stance
  out.ankleAngle = -(out.hipAngle + out.kneeAngle) + pawTiltDeg;
}

export interface FootTarget {
  x: number;
  y: number;
  stance: number; // 1 = planted flat on ground, 0 = swinging in air
  pawTilt: number; // degrees
}

export function createFootTarget(): FootTarget {
  return { x: 0, y: GROUND_Y, stance: 1, pawTilt: 0 };
}

/** Smooth cubic ease in-out on 0..1 */
export function smoothstep(t: number): number {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return c * c * (3 - 2 * c);
}

/**
 * Evaluates a single leg's world-space paw position for either:
 * - True 4-beat lateral cat walk (duty = 0.66, offsets BL=0, FL=0.25, BR=0.5, FR=0.75)
 * - Rotary bounding cat gallop (duty = 0.38, offsets BL=0, BR=0.14, FL=0.48, FR=0.62)
 *
 * During STANCE (`u < duty`), paw Y is locked STRICTLY at `GROUND_Y` and slides backward
 * at constant linear velocity so feet never slide or sink into the floor!
 * During SWING (`u >= duty`), paw lifts on a rounded bell arc and feathers down cleanly.
 */
export function evalGaitFoot(
  out: FootTarget,
  restX: number,
  phase01: number,
  duty: number,
  strideLen: number,
  liftHeight: number,
  env: number,
): void {
  const u = ((phase01 % 1) + 1) % 1;
  const halfStride = (strideLen * env) * 0.5;

  if (u < duty) {
    // STANCE PHASE: foot planted firmly on GROUND_Y moving front -> back
    const s = u / duty;
    out.x = restX + halfStride - s * (strideLen * env);
    out.y = GROUND_Y;
    out.stance = 1;
    // Slight heel-toe push-off tilt near the very end of stance
    out.pawTilt = s > 0.78 ? -((s - 0.78) / 0.22) * 14 * env : 0;
  } else {
    // SWING PHASE: foot lifts smoothly forward back -> front
    const s = (u - duty) / (1 - duty);
    const eased = smoothstep(s);
    const arc = Math.sin(s * Math.PI);
    out.x = restX - halfStride + eased * (strideLen * env);
    out.y = GROUND_Y - Math.pow(arc, 0.85) * liftHeight * env;
    out.stance = 0;
    // Natural soft paw curl downward during lift, flat preparation right before landing
    out.pawTilt = -Math.sin(s * Math.PI) * 20 * env;
  }
}

export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
