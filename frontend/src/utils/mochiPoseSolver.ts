import type { MochiMode, PlayActivity } from '../context/MochiContext';

export interface MochiPose {
  rootY: number;
  rootRot: number;
  shadowScale: number;
  torsoX: number;
  torsoY: number;
  torsoRot: number;
  torsoSX: number;
  torsoSY: number;
  headX: number;
  headY: number;
  headRot: number;
  earLRot: number;
  earRRot: number;
  tail1: number;
  tail2: number;
  legBLRot: number;
  legBLY: number;
  legBRRot: number;
  legBRY: number;
  legFLRot: number;
  legFLY: number;
  legFRRot: number;
  legFRY: number;
  pupilX: number;
  pupilY: number;
}

export type EyeState = 'open' | 'closed' | 'happy';

export interface MochiPoseOutput {
  eyeMode: EyeState;
  yawning: boolean;
}

export function createNeutralPose(): MochiPose {
  return {
    rootY: 0,
    rootRot: 0,
    shadowScale: 1,
    torsoX: 0,
    torsoY: 0,
    torsoRot: 0,
    torsoSX: 1,
    torsoSY: 1,
    headX: 0,
    headY: 0,
    headRot: 0,
    earLRot: 0,
    earRRot: 0,
    tail1: 0,
    tail2: 0,
    legBLRot: 0,
    legBLY: 0,
    legBRRot: 0,
    legBRY: 0,
    legFLRot: 0,
    legFLY: 0,
    legFRRot: 0,
    legFRY: 0,
    pupilX: 0,
    pupilY: 0,
  };
}

/** Frame-rate-independent exponential damping factor. */
function dampAlpha(speed: number, dt: number): number {
  return 1 - Math.exp(-speed * dt);
}

function damp(current: number, target: number, speed: number, dt: number): number {
  return current + (target - current) * dampAlpha(speed, dt);
}

/** Smooth cubic ease in-out on 0..1. */
function smoothstep(t: number): number {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return c * c * (3 - 2 * c);
}

/** Resets every field of a reusable pose struct in-place (0 allocations). */
function resetPose(p: MochiPose): void {
  p.rootY = 0;
  p.rootRot = 0;
  p.shadowScale = 1;
  p.torsoX = 0;
  p.torsoY = 0;
  p.torsoRot = 0;
  p.torsoSX = 1;
  p.torsoSY = 1;
  p.headX = 0;
  p.headY = 0;
  p.headRot = 0;
  p.earLRot = 0;
  p.earRRot = 0;
  p.tail1 = 0;
  p.tail2 = 0;
  p.legBLRot = 0;
  p.legBLY = 0;
  p.legBRRot = 0;
  p.legBRY = 0;
  p.legFLRot = 0;
  p.legFLY = 0;
  p.legFRRot = 0;
  p.legFRY = 0;
  p.pupilX = 0;
  p.pupilY = 0;
}

/**
 * Evaluates the target pose for the current mode into `target` in-place.
 * Uses local `modeTime` so finite sequences (stretching, yawning, shaking) always
 * start smoothly from the beginning rather than jumping into a random mid-cycle frame.
 */
export function evaluateTargetPose(
  target: MochiPose,
  out: MochiPoseOutput,
  mode: MochiMode,
  playActivity: PlayActivity,
  isPetting: boolean,
  isStudying: boolean,
  clock: number,
  modeTime: number,
  walkPhase: number,
  locoBlend: number,
  lx: number,
  ly: number,
  earLTwitch: number,
  earRTwitch: number,
): void {
  resetPose(target);
  out.eyeMode = 'open';
  out.yawning = false;

  // Baseline gentle organic breathing + non-synchronized independent ear micro-twitches
  const breath = Math.sin(clock * 1.95 + Math.sin(clock * 0.43) * 0.35);
  const weightShift = Math.sin(clock * 0.72) * 0.55;
  target.earLRot = earLTwitch;
  target.earRRot = -earRTwitch;
  target.pupilX = lx * 3.4;
  target.pupilY = ly * 2.2;

  if (mode === 'walking' || mode === 'running') {
    const fast = mode === 'running';
    // Blend gait amplitude smoothly during acceleration / deceleration
    const env = Math.max(0.08, locoBlend);
    const sFL = Math.sin(walkPhase);
    const sBR = Math.sin(walkPhase - 0.24); // slight natural phase lag on hind leg
    const sFR = Math.sin(walkPhase + Math.PI);
    const sBL = Math.sin(walkPhase + Math.PI - 0.24);

    // Asymmetric paw lift: stays planted cleanly on ground half the cycle, arcs smoothly when swinging forward
    const liftFL = Math.pow(Math.max(0, Math.cos(walkPhase)), 1.35);
    const liftBR = Math.pow(Math.max(0, Math.cos(walkPhase - 0.24)), 1.35);
    const liftFR = Math.pow(Math.max(0, Math.cos(walkPhase + Math.PI)), 1.35);
    const liftBL = Math.pow(Math.max(0, Math.cos(walkPhase + Math.PI - 0.24)), 1.35);

    const swing = (fast ? 30 : 19) * env;
    const liftH = (fast ? 10.5 : 6.4) * env;

    target.legFLRot = sFL * swing;
    target.legFLY = -liftFL * liftH;
    target.legBRRot = sBR * swing * 0.94;
    target.legBRY = -liftBR * liftH;
    target.legFRRot = sFR * swing;
    target.legFRY = -liftFR * liftH;
    target.legBLRot = sBL * swing * 0.94;
    target.legBLY = -liftBL * liftH;

    // Double-beat stride bob + playful body compression/extension when running
    const bob = Math.abs(Math.sin(walkPhase)) * env;
    const stretchPhase = Math.sin(walkPhase * 2) * env;
    target.rootY = fast ? -bob * 7.8 : -bob * 3.4;
    target.torsoRot = fast ? 5.5 * env + stretchPhase * 3.4 : stretchPhase * 1.9;
    target.torsoSX = fast ? 1 + stretchPhase * 0.045 : 1 + stretchPhase * 0.016;
    target.torsoSY = fast ? 1 - stretchPhase * 0.032 : 1 - stretchPhase * 0.012;
    target.torsoY = fast ? bob * 0.6 : 0;

    // Subtle head stabilization so gaze stays calm while paws move
    target.headY = -bob * (fast ? 1.2 : 0.7);
    target.headRot = -target.torsoRot * 0.52 + (fast ? 3.2 * env : lx * 2.5);
    // Natural tail counter-balance wave
    target.tail1 = (fast ? 22 : 9) * env + Math.sin(walkPhase - 0.8) * (fast ? 18 : 12) * env;
    target.tail2 = Math.sin(walkPhase - 1.65) * (fast ? 24 : 16) * env;
    target.shadowScale = 1 - bob * (fast ? 0.17 : 0.08);

    if (fast) {
      target.earLRot -= 7 * env;
      target.earRRot += 7 * env;
      out.eyeMode = 'happy';
    }
  } else if (mode === 'sitting') {
    const slowBreath = Math.sin(clock * 1.65);
    target.torsoX = weightShift * 1.4;
    target.torsoY = 8;
    target.torsoSY = 1.07 + slowBreath * 0.024;
    target.torsoSX = 0.94 - slowBreath * 0.014;
    target.torsoRot = -7.5 + weightShift * 1.8;
    target.headX = weightShift * 0.9;
    target.headY = 4 + slowBreath * 0.85;
    target.headRot = lx * 5.2 + Math.sin(clock * 0.85) * 2.6;
    target.legBLRot = 46;
    target.legBLY = 2;
    target.legBRRot = 46;
    target.legBRY = 2;
    target.legFLRot = -3.5;
    target.legFLY = 4;
    target.legFRRot = 3.5;
    target.legFRY = 4;
    // Relaxed tail curl with soft tip flick
    target.tail1 = -52 + Math.sin(clock * 1.5) * 5;
    target.tail2 = -36 + Math.sin(clock * 1.5 - 0.95) * 8;
    target.shadowScale = 0.96;
  } else if (mode === 'stretching') {
    // Ordered sequence: front bow stretch -> gentle hold -> rear leg stretch -> calm recovery
    const cycle = (modeTime % 4.6) / 4.6;
    if (cycle < 0.68) {
      const p = cycle / 0.68;
      // Rise smoothly, hold peak luxuriously, ease back down
      const k =
        p < 0.28
          ? smoothstep(p / 0.28)
          : p < 0.72
            ? 1
            : 1 - smoothstep((p - 0.72) / 0.28);
      target.torsoRot = 15 * k;
      target.torsoY = 6.5 * k;
      target.torsoSX = 1 + 0.14 * k;
      target.torsoSY = 1 - 0.08 * k;
      target.headX = 9.5 * k;
      target.headY = 14 * k;
      target.headRot = -15 * k;
      target.legFLRot = -48 * k;
      target.legFLY = 8.5 * k;
      target.legFRRot = -40 * k;
      target.legFRY = 8.5 * k;
      target.legBLRot = 11 * k;
      target.legBLY = -2 * k;
      target.legBRRot = 7 * k;
      target.legBRY = -2 * k;
      target.tail1 = 42 * k + Math.sin(clock * 3.8) * 5 * k;
      target.tail2 = 18 * k + Math.sin(clock * 3.8 - 0.75) * 8 * k;
      target.earLRot -= 6 * k;
      target.earRRot += 6 * k;
      out.eyeMode = k > 0.35 ? 'closed' : 'open';
      target.shadowScale = 1 + 0.1 * k;
    } else {
      const p = (cycle - 0.68) / 0.32;
      const k = Math.sin(p * Math.PI);
      target.legBLRot = 40 * k;
      target.legBLY = 2 * k;
      target.torsoSX = 1 + 0.06 * k;
      target.torsoRot = -3 * k;
      target.tail1 = 22 * k;
      target.tail2 = 10 * k + Math.sin(clock * 2.5) * 6;
      target.headRot = -4 * k;
    }
  } else if (mode === 'sleeping') {
    const deep = Math.sin(clock * 1.18);
    // Tiny rare sleep twitch
    const twitchPulse = Math.sin(clock * 6.3 + Math.sin(clock * 1.7));
    const sleepTwitch = twitchPulse > 0.992 ? 5.5 : 0;

    target.torsoY = 14.5 + deep * 0.7;
    target.torsoSX = 1.15 + deep * 0.028;
    target.torsoSY = 0.85 + deep * 0.036;
    target.headX = 12;
    target.headY = 26.5 + deep * 1.35;
    target.headRot = -14 + deep * 0.8;
    target.legFLRot = -72;
    target.legFLY = 5;
    target.legFRRot = -65;
    target.legFRY = 6;
    target.legBLRot = 74;
    target.legBLY = 3;
    target.legBRRot = 68;
    target.legBRY = 4;
    target.tail1 = -62 + deep * 1.5;
    target.tail2 = -42 + deep * 3.5;
    target.earLRot = sleepTwitch + earLTwitch * 0.35;
    target.earRRot = -sleepTwitch * 0.5 - earRTwitch * 0.25;
    out.eyeMode = 'closed';
    target.shadowScale = 1.12 + deep * 0.015;
  } else if (mode === 'shaking') {
    // Damped wake-up fur shake fading smoothly out after ~1.3s
    const decay = Math.max(0, 1 - modeTime / 1.45);
    const shake = Math.sin(modeTime * 31) * 9.5 * decay;
    const wiggle = Math.sin(modeTime * 27 + 0.65) * 6.5 * decay;
    target.torsoX = wiggle * 0.42;
    target.torsoRot = shake * 0.52;
    target.headX = shake * 0.48;
    target.headRot = shake * 1.15;
    target.earLRot = shake * 1.65;
    target.earRRot = -shake * 1.65;
    target.tail1 = wiggle * 2.2;
    target.tail2 = shake * 2.4;
    out.eyeMode = decay > 0.32 ? 'closed' : 'open';
  } else if (mode === 'yawning') {
    const p = Math.min(1, modeTime / 2.65);
    const k =
      p < 0.34
        ? smoothstep(p / 0.34)
        : p < 0.68
          ? 1
          : 1 - smoothstep((p - 0.68) / 0.32);
    target.torsoSY = 1 + k * 0.055;
    target.torsoSX = 1 - k * 0.018;
    target.headY = -4.5 * k;
    target.headRot = -17 * k;
    target.earLRot -= 9 * k;
    target.earRRot += 9 * k;
    target.tail1 = Math.sin(clock * 1.6) * 6;
    target.tail2 = Math.sin(clock * 1.6 - 0.8) * 9;
    out.eyeMode = k > 0.2 ? 'closed' : 'open';
    out.yawning = k > 0.26;
  } else if (mode === 'happy') {
    const hop = Math.abs(Math.sin(clock * 5.8));
    target.rootY = -hop * 10.5;
    target.torsoRot = Math.sin(clock * 5.8) * 3.8;
    target.torsoSY = 1 + (hop - 0.5) * 0.06;
    target.torsoSX = 1 - (hop - 0.5) * 0.035;
    target.headRot = Math.sin(clock * 5.8 - 0.35) * 5.2;
    target.tail1 = 18 + Math.sin(clock * 9.8) * 18;
    target.tail2 = Math.sin(clock * 9.8 - 0.72) * 22;
    target.legFLRot = -hop * 14;
    target.legFLY = -hop * 4;
    target.legFRRot = hop * 14;
    target.legFRY = -hop * 4;
    target.legBLRot = hop * 11;
    target.legBLY = -hop * 2;
    target.legBRRot = -hop * 11;
    target.legBRY = -hop * 2;
    out.eyeMode = 'happy';
    target.shadowScale = 1 - hop * 0.2;
  } else if (mode === 'curious') {
    const tiltWobble = Math.sin(clock * 1.5) * 2.5;
    target.torsoSY = 1 + breath * 0.024;
    target.torsoRot = 1.5;
    target.headX = 2;
    target.headY = -1.2 + breath * 0.8;
    target.headRot = 12.5 + lx * 4.5 + tiltWobble;
    target.earLRot = -9 + earLTwitch * 0.6;
    target.earRRot = -5 - earRTwitch * 0.5;
    target.tail1 = 16 + Math.sin(clock * 3.1) * 12;
    target.tail2 = Math.sin(clock * 3.1 - 0.85) * 16;
  } else if (mode === 'playing') {
    if (playActivity === 'roll') {
      const wob = Math.sin(clock * 4.6);
      target.rootY = 6;
      target.rootRot = 168 + wob * 13;
      target.legFLRot = wob * 24;
      target.legFLY = -4;
      target.legFRRot = -wob * 24;
      target.legFRY = -4;
      target.legBLRot = -wob * 19;
      target.legBLY = -2;
      target.legBRRot = wob * 19;
      target.legBRY = -2;
      target.tail1 = Math.sin(clock * 7.2) * 18;
      target.tail2 = Math.sin(clock * 7.2 - 0.75) * 20;
      out.eyeMode = 'happy';
      target.shadowScale = 1.08;
    } else if (playActivity === 'butterfly') {
      const fx = Math.sin(clock * 2.4);
      const fy = Math.cos(clock * 3.9);
      const hop = Math.abs(Math.sin(clock * 4.2));
      target.rootY = -hop * 6.5;
      target.headRot = -10 + fx * 6.5;
      target.headY = -2 + fy * 1.4;
      target.pupilX = 2.6 + fx * 1.6;
      target.pupilY = -2.2 + fy * 1.2;
      target.legFRRot = -54 + Math.sin(clock * 9.5) * 16;
      target.legFRY = -11;
      target.legFLRot = 5;
      target.tail1 = 14 + Math.sin(clock * 8) * 15;
      target.tail2 = Math.sin(clock * 8 - 0.68) * 18;
      out.eyeMode = 'open';
      target.shadowScale = 1 - hop * 0.13;
    } else {
      // Gentle yarn-ball batting
      const bat = Math.sin(clock * 7.6);
      const ballX = Math.sin(clock * 3.6);
      target.torsoRot = 4.5;
      target.headY = 2;
      target.headRot = 7 + ballX * 3.5;
      target.pupilX = 2.8 + ballX * 1.4;
      target.pupilY = 2;
      target.legFRRot = -36 + bat * 22;
      target.legFRY = -5.5;
      target.tail1 = 16 + Math.sin(clock * 6.8) * 15;
      target.tail2 = Math.sin(clock * 6.8 - 0.72) * 18;
      out.eyeMode = 'happy';
    }
  } else {
    // IDLE: soft breathing, subtle sitting weight shift, natural head look & fluid tail sway
    target.torsoX = weightShift * 0.9;
    target.torsoSY = 1 + breath * 0.028;
    target.torsoSX = 1 - breath * 0.012;
    target.torsoRot = weightShift * 1.1;
    target.headY = breath * 1.1;
    target.headRot = lx * 5.5 + Math.sin(clock * 0.85) * 2.4;
    target.tail1 = Math.sin(clock * 1.85) * 10.5;
    target.tail2 = Math.sin(clock * 1.85 - 0.95) * 15.5;

    if (isStudying) {
      target.legFLRot = -8;
      target.legFLY = 3;
      target.legFRRot = 8;
      target.legFRY = 3;
      target.headY = 4 + breath * 0.8;
      target.headRot = -4 + lx * 3.5;
    }
  }

  // Petting overlay: cozy closed eyes, soft purr vibration & gentle lean into hand
  if (isPetting) {
    const purr = Math.sin(clock * 26) * 0.85;
    target.headY += 2 + purr * 0.35;
    target.headRot += 8.5;
    target.torsoX += purr * 0.32;
    target.earLRot -= 6;
    target.earRRot += 6;
    out.eyeMode = 'closed';
    target.tail1 = 14 + Math.sin(clock * 6.2) * 12;
    target.tail2 = Math.sin(clock * 6.2 - 0.7) * 14;
  }
}

/**
 * Blends `current` toward `target` in-place with PER-BODY-PART damping speeds:
 * - Ears & eyes respond snappily
 * - Head follows expressively
 * - Torso carries plush weight
 * - Tail tip trails softly behind tail base for natural overlapping follow-through
 */
export function blendPose(
  current: MochiPose,
  target: MochiPose,
  mode: MochiMode,
  dt: number,
): void {
  const isSleep = mode === 'sleeping';
  const isLoco = mode === 'walking' || mode === 'running';
  const isShake = mode === 'shaking';

  const rootSpeed = isLoco ? 12 : isSleep ? 4.2 : 8.5;
  const torsoSpeed = isShake ? 18 : isSleep ? 3.8 : isLoco ? 9.5 : 5.2;
  const headSpeed = isShake ? 20 : isSleep ? 3.6 : 7.8;
  const earSpeed = isShake ? 26 : 15;
  const tailBaseSpeed = isShake ? 18 : 6.2;
  const tailTipSpeed = isShake ? 16 : 4.2; // slower than base for organic whip lag
  const legSpeed = isLoco ? 14.5 : isSleep ? 4.0 : 6.4;
  const pupilSpeed = 11;

  current.rootY = damp(current.rootY, target.rootY, rootSpeed, dt);
  current.rootRot = damp(current.rootRot, target.rootRot, 6.2, dt);
  current.shadowScale = damp(current.shadowScale, target.shadowScale, rootSpeed, dt);

  current.torsoX = damp(current.torsoX, target.torsoX, torsoSpeed, dt);
  current.torsoY = damp(current.torsoY, target.torsoY, torsoSpeed, dt);
  current.torsoRot = damp(current.torsoRot, target.torsoRot, torsoSpeed, dt);
  current.torsoSX = damp(current.torsoSX, target.torsoSX, torsoSpeed, dt);
  current.torsoSY = damp(current.torsoSY, target.torsoSY, torsoSpeed, dt);

  current.headX = damp(current.headX, target.headX, headSpeed, dt);
  current.headY = damp(current.headY, target.headY, headSpeed, dt);
  current.headRot = damp(current.headRot, target.headRot, headSpeed, dt);

  current.earLRot = damp(current.earLRot, target.earLRot, earSpeed, dt);
  current.earRRot = damp(current.earRRot, target.earRRot, earSpeed, dt);

  current.tail1 = damp(current.tail1, target.tail1, tailBaseSpeed, dt);
  current.tail2 = damp(current.tail2, target.tail2, tailTipSpeed, dt);

  current.legBLRot = damp(current.legBLRot, target.legBLRot, legSpeed, dt);
  current.legBLY = damp(current.legBLY, target.legBLY, legSpeed, dt);
  current.legBRRot = damp(current.legBRRot, target.legBRRot, legSpeed, dt);
  current.legBRY = damp(current.legBRY, target.legBRY, legSpeed, dt);
  current.legFLRot = damp(current.legFLRot, target.legFLRot, legSpeed, dt);
  current.legFLY = damp(current.legFLY, target.legFLY, legSpeed, dt);
  current.legFRRot = damp(current.legFRRot, target.legFRRot, legSpeed, dt);
  current.legFRY = damp(current.legFRY, target.legFRY, legSpeed, dt);

  current.pupilX = damp(current.pupilX, target.pupilX, pupilSpeed, dt);
  current.pupilY = damp(current.pupilY, target.pupilY, pupilSpeed, dt);
}
