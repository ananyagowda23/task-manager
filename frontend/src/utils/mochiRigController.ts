import type { MochiMode, PlayActivity } from '../context/MochiContext';
import {
  ELBOW_TO_PAW,
  GROUND_Y,
  HIP_TO_KNEE,
  KNEE_TO_PAW,
  SHOULDER_TO_ELBOW,
  clamp,
  createFootTarget,
  createIKResult,
  createSpring,
  evalGaitFoot,
  smoothstep,
  solveTwoBoneIK,
  stepSpring,
  type FootTarget,
  type IKResult,
  type Spring1D,
} from './mochiRigMath';

/** Canonical anatomical anchors in SVG space (`viewBox="0 0 220 176"`, facing right). */
export const RIG = {
  PELVIS_X: 90,
  PELVIS_Y: 117,
  SPINE_OFFSET_X: 16, // relative to pelvis -> world 106
  SPINE_OFFSET_Y: -2, // relative to pelvis -> world 115
  BL_HIP_LOCAL_X: -8, // world 82
  BL_HIP_LOCAL_Y: 1, // world 118
  BR_HIP_LOCAL_X: 4, // world 94
  BR_HIP_LOCAL_Y: 3, // world 120
  FL_SHOULDER_LOCAL_X: 14, // relative to spine -> world 120
  FL_SHOULDER_LOCAL_Y: 2, // world 117
  FR_SHOULDER_LOCAL_X: 25, // relative to spine -> world 131
  FR_SHOULDER_LOCAL_Y: 4, // world 119
  NECK_LOCAL_X: 18, // relative to spine -> world 124
  NECK_LOCAL_Y: -17, // world 98
  BL_REST_X: 80,
  BR_REST_X: 93,
  FL_REST_X: 120,
  FR_REST_X: 133,
} as const;

export type EyeMode = 'open' | 'closed' | 'happy' | 'sleepy';

export interface RigFrameState {
  // World transforms
  rootY: number;
  rootRot: number;
  pelvisX: number;
  pelvisY: number;
  pelvisRot: number;
  spineRot: number;
  spineScaleX: number;
  spineScaleY: number;
  neckRot: number;
  headRot: number;
  headX: number;
  headY: number;
  earLRot: number;
  earRRot: number;
  tail1Rot: number;
  tail2Rot: number;
  tail3Rot: number;
  // Computed world hip/shoulder positions (used directly by IK legs in root space)
  blHipX: number;
  blHipY: number;
  brHipX: number;
  brHipY: number;
  flShX: number;
  flShY: number;
  frShX: number;
  frShY: number;
  // Analytical 2-bone IK results for all 4 legs + paws
  ikBL: IKResult;
  ikBR: IKResult;
  ikFL: IKResult;
  ikFR: IKResult;
  // Facial expression
  eyeMode: EyeMode;
  blinkScale: number;
  eyelidDroop: number; // 0 = wide open, 1 = closed
  pupilX: number;
  pupilY: number;
  yawnOpen: number; // 0..1
  shadowX: number;
  shadowScale: number;
  showToeBeans: boolean;
}

function rotatePoint(
  px: number,
  py: number,
  deg: number,
): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  const c = Math.cos(rad);
  const s = Math.sin(rad);
  return { x: px * c - py * s, y: px * s + py * c };
}

export class MochiRigController {
  // Velocity-preserving 2nd-order springs for every body degree of freedom
  private rootY = createSpring(0);
  private rootRot = createSpring(0);
  private pelvisX = createSpring(RIG.PELVIS_X);
  private pelvisY = createSpring(RIG.PELVIS_Y);
  private pelvisRot = createSpring(0);
  private spineRot = createSpring(0);
  private spineSX = createSpring(1);
  private spineSY = createSpring(1);
  private neckRot = createSpring(0);
  private headRot = createSpring(0);
  private headX = createSpring(0);
  private headY = createSpring(0);
  private earL = createSpring(0);
  private earR = createSpring(0);
  private tail1 = createSpring(0);
  private tail2 = createSpring(0);
  private tail3 = createSpring(0);
  private pupilX = createSpring(0);
  private pupilY = createSpring(0);
  private yawnOpen = createSpring(0);
  private eyelidDroop = createSpring(0);

  // Separate springs for all 4 foot world targets (so interrupted walks/sits blend smoothly!)
  private footBLX = createSpring(RIG.BL_REST_X);
  private footBLY = createSpring(GROUND_Y);
  private footBRX = createSpring(RIG.BR_REST_X);
  private footBRY = createSpring(GROUND_Y);
  private footFLX = createSpring(RIG.FL_REST_X);
  private footFLY = createSpring(GROUND_Y);
  private footFRX = createSpring(RIG.FR_REST_X);
  private footFRY = createSpring(GROUND_Y);

  private pawTiltBL: Spring1D = createSpring(0);
  private pawTiltBR: Spring1D = createSpring(0);
  private pawTiltFL: Spring1D = createSpring(0);
  private pawTiltFR: Spring1D = createSpring(0);

  // Reusable scratch structs (ZERO allocations per frame)
  private ftBL: FootTarget = createFootTarget();
  private ftBR: FootTarget = createFootTarget();
  private ftFL: FootTarget = createFootTarget();
  private ftFR: FootTarget = createFootTarget();

  // Timers & state clocks
  private clock = 0;
  private modeTime = 0;
  private prevMode: MochiMode = 'idle';
  private walkPhase = 0;
  private walkSpeed = 0;
  private locoBlend = 0;

  // Natural blinking & independent ear twitch schedulers
  private nextBlinkAt = 2.4 + Math.random() * 2.6;
  private blinkProgress = -1;
  private doubleBlink = false;
  private earLTwitchAt = 3.2 + Math.random() * 3.8;
  private earLTwitchT = -1;
  private earRTwitchAt = 4.5 + Math.random() * 4.4;
  private earRTwitchT = -1;
  private wanderLookAt = 2.8;
  private wanderX = 0;
  private wanderY = 0;
  private prevPelvisYVel = 0;

  // Caller reads directly from this single reused output struct
  public readonly frame: RigFrameState = {
    rootY: 0,
    rootRot: 0,
    pelvisX: RIG.PELVIS_X,
    pelvisY: RIG.PELVIS_Y,
    pelvisRot: 0,
    spineRot: 0,
    spineScaleX: 1,
    spineScaleY: 1,
    neckRot: 0,
    headRot: 0,
    headX: 0,
    headY: 0,
    earLRot: 0,
    earRRot: 0,
    tail1Rot: 0,
    tail2Rot: 0,
    tail3Rot: 0,
    blHipX: RIG.PELVIS_X + RIG.BL_HIP_LOCAL_X,
    blHipY: RIG.PELVIS_Y + RIG.BL_HIP_LOCAL_Y,
    brHipX: RIG.PELVIS_X + RIG.BR_HIP_LOCAL_X,
    brHipY: RIG.PELVIS_Y + RIG.BR_HIP_LOCAL_Y,
    flShX: RIG.PELVIS_X + RIG.SPINE_OFFSET_X + RIG.FL_SHOULDER_LOCAL_X,
    flShY: RIG.PELVIS_Y + RIG.SPINE_OFFSET_Y + RIG.FL_SHOULDER_LOCAL_Y,
    frShX: RIG.PELVIS_X + RIG.SPINE_OFFSET_X + RIG.FR_SHOULDER_LOCAL_X,
    frShY: RIG.PELVIS_Y + RIG.SPINE_OFFSET_Y + RIG.FR_SHOULDER_LOCAL_Y,
    ikBL: createIKResult(),
    ikBR: createIKResult(),
    ikFL: createIKResult(),
    ikFR: createIKResult(),
    eyeMode: 'open',
    blinkScale: 1,
    eyelidDroop: 0,
    pupilX: 0,
    pupilY: 0,
    yawnOpen: 0,
    shadowX: 106,
    shadowScale: 1,
    showToeBeans: false,
  };

  public step(
    dtRaw: number,
    mode: MochiMode,
    playActivity: PlayActivity,
    isPetting: boolean,
    isStudying: boolean,
    lookActive: boolean,
    lookX: number,
    lookY: number,
    externalSpeedHint = 0, // optional px/sec speed from MochiCompanion roaming/nav
  ): RigFrameState {
    const dt = clamp(dtRaw, 0.0005, 0.05);
    this.clock += dt;

    if (mode !== this.prevMode) {
      this.prevMode = mode;
      this.modeTime = 0;
    } else {
      this.modeTime += dt;
    }

    const t = this.clock;
    const mt = this.modeTime;

    // Blink scheduler (with natural irregular double-blink)
    if (this.blinkProgress < 0 && t >= this.nextBlinkAt) {
      this.blinkProgress = 0;
      this.doubleBlink = Math.random() < 0.22;
    }
    let blinkScale = 1;
    if (this.blinkProgress >= 0) {
      this.blinkProgress += dt / 0.16;
      if (this.blinkProgress >= 1) {
        if (this.doubleBlink) {
          this.doubleBlink = false;
          this.blinkProgress = -1;
          this.nextBlinkAt = t + 0.18;
        } else {
          this.blinkProgress = -1;
          this.nextBlinkAt = t + 2.5 + Math.random() * 3.8;
        }
      } else {
        blinkScale = Math.max(0.06, Math.abs(Math.cos(this.blinkProgress * Math.PI)));
      }
    }

    // Independent L & R ear micro-twitches
    if (this.earLTwitchT < 0 && t >= this.earLTwitchAt) this.earLTwitchT = 0;
    let earLTw = 0;
    if (this.earLTwitchT >= 0) {
      this.earLTwitchT += dt / 0.34;
      if (this.earLTwitchT >= 1) {
        this.earLTwitchT = -1;
        this.earLTwitchAt = t + 3.4 + Math.random() * 5.2;
      } else {
        earLTw = Math.sin(this.earLTwitchT * Math.PI * 3) * 9 * (1 - this.earLTwitchT);
      }
    }

    if (this.earRTwitchT < 0 && t >= this.earRTwitchAt) this.earRTwitchT = 0;
    let earRTw = 0;
    if (this.earRTwitchT >= 0) {
      this.earRTwitchT += dt / 0.32;
      if (this.earRTwitchT >= 1) {
        this.earRTwitchT = -1;
        this.earRTwitchAt = t + 4.1 + Math.random() * 5.6;
      } else {
        earRTw = Math.sin(this.earRTwitchT * Math.PI * 3) * 9.5 * (1 - this.earRTwitchT);
      }
    }

    // Autonomous ambient glance when pointer isn't near
    if (t >= this.wanderLookAt) {
      this.wanderLookAt = t + 2.5 + Math.random() * 2.8;
      if (Math.random() < 0.42) {
        this.wanderX = 0;
        this.wanderY = 0;
      } else {
        this.wanderX = (Math.random() - 0.5) * 1.45;
        this.wanderY = (Math.random() - 0.5) * 0.65;
      }
    }
    const lx = lookActive ? lookX : this.wanderX;
    const ly = lookActive ? lookY : this.wanderY;

    // Default target values
    const breath = Math.sin(t * 1.9 + Math.sin(t * 0.41) * 0.35);
    const weightShift = Math.sin(t * 0.68);

    let tRootY = 0;
    let tRootRot = 0;
    let tPelvisX: number = RIG.PELVIS_X;
    let tPelvisY: number = RIG.PELVIS_Y;
    let tPelvisRot = 0;
    let tSpineRot = 0;
    let tSpineSX = 1;
    let tSpineSY = 1;
    let tNeckRot = 0;
    let tHeadRot = lx * 4.5;
    let tHeadX = 0;
    let tHeadY = 0;
    let tEarL = earLTw;
    let tEarR = -earRTw;
    let tTail1 = Math.sin(t * 1.9) * 10;
    let tTail2 = Math.sin(t * 1.9 - 0.75) * 13;
    let tTail3 = Math.sin(t * 1.9 - 1.55) * 16;
    let tPupilX = lx * 3.4;
    let tPupilY = ly * 2.2;
    let tYawn = 0;
    let tDroop = 0;
    let eyeMode: EyeMode = 'open';
    let showToeBeans = false;
    let shadowScale = 1;

    // Default planted paw targets strictly on GROUND_Y
    this.ftBL.x = RIG.BL_REST_X; this.ftBL.y = GROUND_Y; this.ftBL.stance = 1; this.ftBL.pawTilt = 0;
    this.ftBR.x = RIG.BR_REST_X; this.ftBR.y = GROUND_Y; this.ftBR.stance = 1; this.ftBR.pawTilt = 0;
    this.ftFL.x = RIG.FL_REST_X; this.ftFL.y = GROUND_Y; this.ftFL.stance = 1; this.ftFL.pawTilt = 0;
    this.ftFR.x = RIG.FR_REST_X; this.ftFR.y = GROUND_Y; this.ftFR.stance = 1; this.ftFR.pawTilt = 0;

    // Locomotion acceleration/deceleration & real velocity coupling
    const wantLoco = mode === 'walking' || mode === 'running';
    const baseHz = mode === 'running' ? 2.15 : mode === 'walking' ? 1.18 : 0;
    const speedFactor =
      externalSpeedHint > 20
        ? clamp(externalSpeedHint / (mode === 'running' ? 320 : 120), 0.78, 1.38)
        : 1;
    const targetHz = baseHz * speedFactor;
    this.walkSpeed += (targetHz - this.walkSpeed) * (1 - Math.exp(-(wantLoco ? 6.5 : 7.2) * dt));
    this.locoBlend += ((wantLoco ? 1 : 0) - this.locoBlend) * (1 - Math.exp(-(wantLoco ? 6.2 : 5.8) * dt));
    this.walkPhase = (this.walkPhase + dt * this.walkSpeed) % 1;

    // Inertial tail reaction to vertical hip velocity
    const hipVelBoost = clamp((this.pelvisY.v - this.prevPelvisYVel) * 0.08, -14, 14);
    this.prevPelvisYVel = this.pelvisY.v;

    if (mode === 'walking' || mode === 'running') {
      const fast = mode === 'running';
      const env = Math.max(0.08, this.locoBlend);
      const duty = fast ? 0.39 : 0.66;
      const stride = fast ? 34 : 24;
      const lift = fast ? 14 : 9;

      // TRUE 4-beat lateral cat walk (BL -> FL -> BR -> FR) vs rotary bounding cat gallop!
      if (fast) {
        evalGaitFoot(this.ftBL, RIG.BL_REST_X, this.walkPhase + 0.0, duty, stride, lift, env);
        evalGaitFoot(this.ftBR, RIG.BR_REST_X, this.walkPhase + 0.14, duty, stride, lift, env);
        evalGaitFoot(this.ftFL, RIG.FL_REST_X, this.walkPhase + 0.48, duty, stride, lift, env);
        evalGaitFoot(this.ftFR, RIG.FR_REST_X, this.walkPhase + 0.62, duty, stride, lift, env);
      } else {
        evalGaitFoot(this.ftBL, RIG.BL_REST_X, this.walkPhase + 0.0, duty, stride, lift, env);
        evalGaitFoot(this.ftFL, RIG.FL_REST_X, this.walkPhase + 0.25, duty, stride, lift, env);
        evalGaitFoot(this.ftBR, RIG.BR_REST_X, this.walkPhase + 0.5, duty, stride, lift, env);
        evalGaitFoot(this.ftFR, RIG.FR_REST_X, this.walkPhase + 0.75, duty, stride, lift, env);
      }

      const cycleRad = this.walkPhase * Math.PI * 2;
      if (fast) {
        // Real spine flexion (gather) -> extension (leap) during bounding gallop!
        const gather = Math.sin(cycleRad - 0.55) * env;
        const airborne = Math.max(0, Math.sin(cycleRad + 0.35)) * env;
        tRootY = -airborne * 11;
        tPelvisY = RIG.PELVIS_Y - 1 + gather * 2.5;
        tPelvisRot = 9 * env - gather * 9;
        tSpineRot = -6 * env + gather * 13;
        tSpineSX = 1 + (0.09 - gather * 0.05) * env;
        tSpineSY = 1 - (0.05 - gather * 0.03) * env;
        // Stabilize head against rapid spine pitching
        tNeckRot = -tSpineRot * 0.45 - tPelvisRot * 0.3;
        tHeadRot = 2.5 * env - tSpineRot * 0.22;
        tHeadY = -airborne * 1.4;
        tTail1 = (16 + Math.sin(cycleRad - 0.8) * 18) * env;
        tTail2 = Math.sin(cycleRad - 1.55) * 24 * env;
        tTail3 = Math.sin(cycleRad - 2.3) * 28 * env;
        tEarL -= 9 * env;
        tEarR += 9 * env;
        eyeMode = 'happy';
        shadowScale = 1 - airborne * 0.24;
      } else {
        // Smooth weight transfer & hip/shoulder counter-roll during 4-beat walk
        const bob = Math.sin(cycleRad * 2) * env;
        const sway = Math.sin(cycleRad) * env;
        tPelvisX = RIG.PELVIS_X + sway * 1.5;
        tPelvisY = RIG.PELVIS_Y - 1 + bob * 1.8;
        tPelvisRot = sway * 2.6;
        tSpineRot = -sway * 2.8 + bob * 1.2;
        tNeckRot = -tSpineRot * 0.45;
        tHeadRot = lx * 2.8 + sway * 1.2;
        tHeadY = -bob * 0.7;
        tTail1 = (8 + Math.sin(cycleRad - 0.65) * 12) * env;
        tTail2 = Math.sin(cycleRad - 1.4) * 16 * env;
        tTail3 = Math.sin(cycleRad - 2.15) * 19 * env;
        shadowScale = 1 - Math.max(0, -bob) * 0.06;
      }
    } else if (mode === 'sitting') {
      // Coordinated sit-down transition: shift weight back -> tuck hind legs -> upright spine -> wrap tail
      const s = smoothstep(Math.min(1, mt / 0.55));
      tPelvisX = RIG.PELVIS_X - 5 * s + weightShift * 1.1;
      tPelvisY = RIG.PELVIS_Y + 9.5 * s + breath * 0.45;
      tPelvisRot = -11 * s;
      tSpineRot = -10 * s + weightShift * 1.5;
      tSpineSX = 0.96 - breath * 0.012;
      tSpineSY = 1.04 + breath * 0.025;
      tNeckRot = 16 * s; // counter-tilt so head stays level and dignified!
      tHeadRot = lx * 5.2 + Math.sin(t * 0.85) * 2.8 + 4 * s;
      tHeadY = 1.5 * s + breath * 0.8;

      // Hind legs tucked neatly forward beneath haunches on GROUND_Y
      this.ftBL.x = RIG.BL_REST_X + 6 * s;
      this.ftBR.x = RIG.BR_REST_X + 7 * s;
      // Front paws planted cleanly right in front of chest
      this.ftFL.x = RIG.FL_REST_X - 2 * s;
      this.ftFR.x = RIG.FR_REST_X - 2 * s;

      // Curled wrap-around tail
      tTail1 = -48 * s + Math.sin(t * 1.45) * 4.5;
      tTail2 = -34 * s + Math.sin(t * 1.45 - 0.8) * 6.5;
      tTail3 = -18 * s + Math.sin(t * 1.45 - 1.6) * 8;
      shadowScale = 0.95;
    } else if (mode === 'sleeping') {
      // Settle down smoothly into cozy curled cat loaf
      const s = smoothstep(Math.min(1, mt / 0.9));
      const deep = Math.sin(t * 1.12);
      const rareTwitch = Math.sin(t * 5.9 + Math.sin(t * 1.3)) > 0.992 ? 6 : 0;

      tPelvisX = RIG.PELVIS_X + 1 * s;
      tPelvisY = RIG.PELVIS_Y + 18 * s + deep * 0.7;
      tPelvisRot = 4 * s;
      tSpineRot = 8 * s;
      tSpineSX = 1.12 + deep * 0.032;
      tSpineSY = 0.88 + deep * 0.038;
      tNeckRot = 14 * s;
      tHeadX = 6 * s;
      tHeadY = 11 * s + deep * 1.2;
      tHeadRot = -16 * s + deep * 0.8;

      // All 4 paws tucked snugly onto ground plane
      this.ftBL.x = RIG.BL_REST_X + 8 * s;
      this.ftBR.x = RIG.BR_REST_X + 9 * s;
      this.ftFL.x = RIG.FL_REST_X - 10 * s;
      this.ftFR.x = RIG.FR_REST_X - 11 * s;

      tTail1 = -58 * s + deep * 1.5;
      tTail2 = -42 * s + deep * 2.5;
      tTail3 = -28 * s + deep * 3;
      tEarL = rareTwitch + earLTw * 0.35;
      tEarR = -rareTwitch * 0.5 - earRTw * 0.25;
      tDroop = s;
      eyeMode = s > 0.65 ? 'closed' : 'sleepy';
      shadowScale = 1.12 + deep * 0.015;
    } else if (mode === 'stretching') {
      // Full cat pandiculation: front paws slide forward -> chest drops low -> rump lifts high -> rear leg extend -> recover
      const cycle = (mt % 4.6) / 4.6;
      if (cycle < 0.68) {
        const p = cycle / 0.68;
        const k =
          p < 0.28
            ? smoothstep(p / 0.28)
            : p < 0.72
              ? 1
              : 1 - smoothstep((p - 0.72) / 0.28);

        // Front paws slide forward strictly along GROUND_Y while rump lifts!
        this.ftFL.x = RIG.FL_REST_X + 18 * k;
        this.ftFR.x = RIG.FR_REST_X + 19 * k;
        this.ftBL.x = RIG.BL_REST_X - 5 * k;
        this.ftBR.x = RIG.BR_REST_X - 4 * k;

        tPelvisY = RIG.PELVIS_Y - 7 * k;
        tPelvisRot = 24 * k; // rump lifts high!
        tSpineRot = -18 * k; // spine scoops into luxurious bow!
        tSpineSX = 1 + 0.14 * k;
        tSpineSY = 1 - 0.08 * k;
        tNeckRot = -12 * k;
        tHeadY = 7 * k;
        tHeadRot = -16 * k;
        tTail1 = 44 * k + Math.sin(t * 3.6) * 4 * k;
        tTail2 = 22 * k + Math.sin(t * 3.6 - 0.7) * 6 * k;
        tTail3 = 10 * k + Math.sin(t * 3.6 - 1.4) * 8 * k;
        tEarL -= 7 * k;
        tEarR += 7 * k;
        tDroop = k * 0.9;
        eyeMode = k > 0.35 ? 'closed' : 'sleepy';
        shadowScale = 1.12;
      } else {
        // Adorable rear-leg extension back
        const p = (cycle - 0.68) / 0.32;
        const k = Math.sin(p * Math.PI);
        this.ftBL.x = RIG.BL_REST_X - 18 * k;
        this.ftBL.y = GROUND_Y - 6 * k;
        tPelvisRot = -5 * k;
        tSpineRot = 5 * k;
        tTail1 = 22 * k;
        tTail2 = 12 * k;
        tHeadRot = -4 * k;
      }
    } else if (mode === 'jumping') {
      // Complete 5-phase jump: anticipation crouch -> takeoff -> airborne arc -> landing catch -> squash recovery
      const p = clamp(mt / 1.25, 0, 1);
      if (p < 0.22) {
        // Anticipation crouch (coiling springs!)
        const k = smoothstep(p / 0.22);
        tPelvisY = RIG.PELVIS_Y + 12 * k;
        tPelvisRot = -10 * k;
        tSpineRot = 12 * k;
        tSpineSX = 1 + 0.08 * k;
        tSpineSY = 1 - 0.1 * k;
        tHeadRot = -10 * k;
        tPupilY = -3 * k;
        tTail1 = -24 * k;
        tTail2 = -16 * k;
        shadowScale = 1 + 0.1 * k;
      } else if (p < 0.66) {
        // Takeoff + parabolic flight arc
        const air = (p - 0.22) / 0.44;
        const arc = Math.sin(air * Math.PI);
        const slope = Math.cos(air * Math.PI); // + rising, - descending
        tRootY = -arc * 42;
        tPelvisRot = -slope * 18;
        tSpineRot = slope * 10;
        tSpineSX = 1 + 0.1 * arc;
        tSpineSY = 1 - 0.06 * arc;
        tNeckRot = -slope * 8;
        // Front paws reach out forward, hind paws kick back cleanly in mid-air
        this.ftFL.x = RIG.FL_REST_X + 10 * arc;
        this.ftFL.y = GROUND_Y - 10 * arc;
        this.ftFR.x = RIG.FR_REST_X + 12 * arc;
        this.ftFR.y = GROUND_Y - 10 * arc;
        this.ftBL.x = RIG.BL_REST_X - 10 * arc;
        this.ftBL.y = GROUND_Y - 8 * arc;
        this.ftBR.x = RIG.BR_REST_X - 9 * arc;
        this.ftBR.y = GROUND_Y - 8 * arc;
        tTail1 = 26 * arc - slope * 16;
        tTail2 = 18 * arc;
        tTail3 = 12 * arc;
        tEarL -= 10 * arc;
        tEarR += 10 * arc;
        eyeMode = 'happy';
        shadowScale = 1 - arc * 0.42;
      } else if (p < 0.84) {
        // Cushioned landing squash absorption
        const land = (p - 0.66) / 0.18;
        const k = Math.sin(land * Math.PI);
        tPelvisY = RIG.PELVIS_Y + 9 * k;
        tSpineRot = 8 * k;
        tSpineSX = 1 + 0.09 * k;
        tSpineSY = 1 - 0.09 * k;
        tHeadY = 4 * k;
        tTail1 = 18 * k;
        shadowScale = 1 + 0.12 * k;
      } else {
        // Soft joyful recovery settle back to standing
        const rec = smoothstep((p - 0.84) / 0.16);
        tTail1 = Math.sin(t * 7) * 14 * (1 - rec * 0.4);
      }
    } else if (mode === 'yawning') {
      const p = clamp(mt / 2.65, 0, 1);
      const k =
        p < 0.34
          ? smoothstep(p / 0.34)
          : p < 0.68
            ? 1
            : 1 - smoothstep((p - 0.68) / 0.32);
      tPelvisY = RIG.PELVIS_Y + 2 * k;
      tSpineRot = -6 * k;
      tSpineSY = 1 + k * 0.06;
      tNeckRot = -8 * k;
      tHeadY = -4 * k;
      tHeadRot = -18 * k;
      tEarL -= 10 * k;
      tEarR += 10 * k;
      tYawn = k;
      tDroop = k;
      eyeMode = k > 0.2 ? 'closed' : 'sleepy';
      tTail1 = Math.sin(t * 1.6) * 6;
    } else if (mode === 'shaking') {
      // Travelling wave shake cascading head -> neck -> spine -> pelvis -> tail!
      const decay = Math.max(0, 1 - mt / 1.45);
      tHeadRot = Math.sin(mt * 33) * 12 * decay;
      tNeckRot = Math.sin(mt * 33 - 0.5) * 9 * decay;
      tSpineRot = Math.sin(mt * 31 - 1.0) * 6.5 * decay;
      tPelvisRot = Math.sin(mt * 29 - 1.5) * 4.5 * decay;
      tEarL = Math.sin(mt * 35) * 17 * decay;
      tEarR = -Math.sin(mt * 35 + 0.3) * 17 * decay;
      tTail1 = Math.sin(mt * 28 - 2.0) * 18 * decay;
      tTail2 = Math.sin(mt * 28 - 2.7) * 24 * decay;
      tTail3 = Math.sin(mt * 28 - 3.3) * 28 * decay;
      eyeMode = decay > 0.32 ? 'closed' : 'open';
    } else if (mode === 'happy') {
      const hop = Math.abs(Math.sin(t * 5.6));
      tRootY = -hop * 12;
      tPelvisRot = Math.sin(t * 5.6) * 4;
      tSpineRot = -Math.sin(t * 5.6) * 3;
      tSpineSY = 1 + (hop - 0.5) * 0.06;
      tSpineSX = 1 - (hop - 0.5) * 0.035;
      tHeadRot = Math.sin(t * 5.6 - 0.3) * 5;
      tTail1 = 22 + Math.sin(t * 9.8) * 18;
      tTail2 = Math.sin(t * 9.8 - 0.72) * 22;
      tTail3 = Math.sin(t * 9.8 - 1.4) * 25;
      // Tuck paws slightly while airborne at hop peak
      this.ftFL.y = GROUND_Y - hop * 6;
      this.ftFR.y = GROUND_Y - hop * 6;
      this.ftBL.y = GROUND_Y - hop * 5;
      this.ftBR.y = GROUND_Y - hop * 5;
      eyeMode = 'happy';
      shadowScale = 1 - hop * 0.22;
    } else if (mode === 'curious') {
      const tilt = Math.sin(t * 1.35) * 2.5;
      tPelvisY = RIG.PELVIS_Y + 2;
      tSpineRot = 5;
      tNeckRot = 6;
      tHeadRot = 13.5 + lx * 4.5 + tilt;
      tEarL = -10 + earLTw * 0.6;
      tEarR = -5 - earRTw * 0.5;
      // Subtle inquisitive tiny front paw lift!
      const liftK = smoothstep(Math.min(1, mt / 0.4)) * (0.65 + 0.35 * Math.sin(t * 2.1));
      this.ftFR.x = RIG.FR_REST_X + 6 * liftK;
      this.ftFR.y = GROUND_Y - 11 * liftK;
      tTail1 = 18 + Math.sin(t * 2.8) * 11;
      tTail2 = Math.sin(t * 2.8 - 0.8) * 16;
      tTail3 = Math.sin(t * 2.8 - 1.6) * 20;
    } else if (mode === 'playing') {
      if (playActivity === 'roll') {
        const wob = Math.sin(t * 4.4);
        tRootY = 8;
        tRootRot = 166 + wob * 12;
        this.ftFL.x = RIG.FL_REST_X + wob * 10;
        this.ftFL.y = GROUND_Y - 10;
        this.ftFR.x = RIG.FR_REST_X - wob * 10;
        this.ftFR.y = GROUND_Y - 12;
        this.ftBL.x = RIG.BL_REST_X - wob * 9;
        this.ftBL.y = GROUND_Y - 8;
        this.ftBR.x = RIG.BR_REST_X + wob * 9;
        this.ftBR.y = GROUND_Y - 10;
        tTail1 = Math.sin(t * 7.2) * 18;
        tTail2 = Math.sin(t * 7.2 - 0.7) * 22;
        eyeMode = 'happy';
        showToeBeans = true;
        shadowScale = 1.08;
      } else if (playActivity === 'butterfly') {
        // Track figure-8 butterfly -> gentle crouch -> playful vertical hop swipe
        const bx = Math.sin(t * 2.2);
        const by = Math.cos(t * 3.5);
        const pounce = Math.max(0, Math.sin(t * 2.5 - 0.8));
        const swipe = pounce > 0.55 ? (pounce - 0.55) / 0.45 : 0;
        tRootY = -swipe * 12;
        tPelvisY = RIG.PELVIS_Y + 4 * (1 - swipe);
        tSpineRot = -6 * swipe + 5 * (1 - swipe);
        tHeadRot = -9 + bx * 7;
        tPupilX = 2.6 + bx * 1.8;
        tPupilY = -2.6 + by * 1.4;
        this.ftFR.x = RIG.FR_REST_X + 18 * swipe;
        this.ftFR.y = GROUND_Y - 24 * swipe - Math.sin(t * 10) * 4 * swipe;
        tTail1 = 16 + Math.sin(t * 8) * 15;
        tTail2 = Math.sin(t * 8 - 0.65) * 18;
        shadowScale = 1 - swipe * 0.16;
      } else {
        // Track rolling yarn ball -> crouch wiggle -> playful paw bat!
        const ballX = Math.sin(t * 3.4);
        const bat = Math.max(0, Math.sin(t * 5.2));
        tPelvisY = RIG.PELVIS_Y + 5;
        tSpineRot = 6;
        tNeckRot = 4;
        tHeadRot = 6 + ballX * 4;
        tPupilX = 2.8 + ballX * 1.6;
        tPupilY = 2.2;
        this.ftFR.x = RIG.FR_REST_X + 15 * bat;
        this.ftFR.y = GROUND_Y - 12 * bat;
        tTail1 = 16 + Math.sin(t * 6.8) * 15;
        tTail2 = Math.sin(t * 6.8 - 0.7) * 18;
        eyeMode = 'happy';
      }
    } else {
      // IDLE: alive breathing, natural weight shift, soft tail sway & calm gaze
      tPelvisX = RIG.PELVIS_X + weightShift * 1.2;
      tPelvisY = RIG.PELVIS_Y + breath * 0.55;
      tSpineRot = weightShift * 1.2;
      tSpineSY = 1 + breath * 0.026;
      tSpineSX = 1 - breath * 0.011;
      tHeadY = breath * 0.9;
      tHeadRot = lx * 5.5 + Math.sin(t * 0.85) * 2.4;
      tTail1 = Math.sin(t * 1.75) * 10 + hipVelBoost;
      tTail2 = Math.sin(t * 1.75 - 0.8) * 14;
      tTail3 = Math.sin(t * 1.75 - 1.6) * 18;

      if (isStudying) {
        tPelvisY = RIG.PELVIS_Y + 7;
        tSpineRot = 4;
        tHeadY = 2 + breath * 0.8;
        tHeadRot = -3 + lx * 3.5;
      }
    }

    // Petting layer: gentle cozy lean into hand, purr micro-vibration & peacefully closed eyes
    if (isPetting) {
      const purr = Math.sin(t * 25) * 0.75;
      tHeadY += 2 + purr * 0.35;
      tHeadRot += 8.5;
      tPelvisX += purr * 0.25;
      tEarL -= 6;
      tEarR += 6;
      tDroop = 1;
      eyeMode = 'closed';
      tTail1 = 14 + Math.sin(t * 5.8) * 11;
      tTail2 = Math.sin(t * 5.8 - 0.7) * 14;
      tTail3 = Math.sin(t * 5.8 - 1.4) * 16;
    }

    // Step 2nd-order velocity-preserving springs (distinct physics per body group!)
    const isSleep = mode === 'sleeping';
    const isLoco = mode === 'walking' || mode === 'running';
    const isShake = mode === 'shaking';

    const f = this.frame;
    f.rootY = stepSpring(this.rootY, tRootY, isLoco ? 17 : 12, 0.82, dt);
    f.rootRot = stepSpring(this.rootRot, tRootRot, 8.5, 0.86, dt);
    f.pelvisX = stepSpring(this.pelvisX, tPelvisX, isSleep ? 5.5 : 10, 0.88, dt);
    f.pelvisY = stepSpring(this.pelvisY, tPelvisY, isSleep ? 5.2 : 11, 0.86, dt);
    f.pelvisRot = stepSpring(this.pelvisRot, tPelvisRot, isShake ? 20 : 9.5, 0.84, dt);
    f.spineRot = stepSpring(this.spineRot, tSpineRot, isShake ? 22 : 10, 0.82, dt);
    f.spineScaleX = stepSpring(this.spineSX, tSpineSX, 9.5, 0.84, dt);
    f.spineScaleY = stepSpring(this.spineSY, tSpineSY, 9.5, 0.84, dt);
    f.neckRot = stepSpring(this.neckRot, tNeckRot, isShake ? 24 : 11.5, 0.8, dt);
    f.headRot = stepSpring(this.headRot, tHeadRot, isShake ? 26 : 11, 0.78, dt);
    f.headX = stepSpring(this.headX, tHeadX, 11, 0.85, dt);
    f.headY = stepSpring(this.headY, tHeadY, 11, 0.85, dt);
    // Lively springy ears (lower damping = tiny natural bounce!)
    f.earLRot = stepSpring(this.earL, tEarL, isShake ? 30 : 18, 0.65, dt);
    f.earRRot = stepSpring(this.earR, tEarR, isShake ? 30 : 18, 0.65, dt);
    // Progressive overlapping inertial tail chain!
    f.tail1Rot = stepSpring(this.tail1, tTail1 + hipVelBoost * 0.45, 9.5, 0.72, dt);
    f.tail2Rot = stepSpring(this.tail2, tTail2, 7.8, 0.68, dt);
    f.tail3Rot = stepSpring(this.tail3, tTail3, 6.2, 0.62, dt);

    f.pupilX = stepSpring(this.pupilX, tPupilX, 15, 0.9, dt);
    f.pupilY = stepSpring(this.pupilY, tPupilY, 15, 0.9, dt);
    f.yawnOpen = stepSpring(this.yawnOpen, tYawn, 13, 0.85, dt);
    f.eyelidDroop = stepSpring(this.eyelidDroop, tDroop, 9, 0.92, dt);
    f.eyeMode = eyeMode;
    f.blinkScale = blinkScale;
    f.showToeBeans = showToeBeans;
    f.shadowScale = shadowScale;
    f.shadowX = f.pelvisX + 16;

    // Step foot targets via fast crisp springs during gait, soft settle during rest/sit/sleep
    const footOmega = isLoco ? 28 : mode === 'jumping' ? 22 : 11;
    const footZeta = isLoco ? 0.96 : 0.88;

    // Keep stance feet razor-sharp locked onto GROUND_Y during walk/run so ZERO floating/sliding!
    const fxBL =
      isLoco && this.ftBL.stance > 0.5
        ? ((this.footBLX.x = this.ftBL.x), (this.footBLX.v = 0), this.ftBL.x)
        : stepSpring(this.footBLX, this.ftBL.x, footOmega, footZeta, dt);
    const fyBL =
      isLoco && this.ftBL.stance > 0.5
        ? ((this.footBLY.x = GROUND_Y), (this.footBLY.v = 0), GROUND_Y)
        : stepSpring(this.footBLY, this.ftBL.y, footOmega, footZeta, dt);

    const fxBR =
      isLoco && this.ftBR.stance > 0.5
        ? ((this.footBRX.x = this.ftBR.x), (this.footBRX.v = 0), this.ftBR.x)
        : stepSpring(this.footBRX, this.ftBR.x, footOmega, footZeta, dt);
    const fyBR =
      isLoco && this.ftBR.stance > 0.5
        ? ((this.footBRY.x = GROUND_Y), (this.footBRY.v = 0), GROUND_Y)
        : stepSpring(this.footBRY, this.ftBR.y, footOmega, footZeta, dt);

    const fxFL =
      isLoco && this.ftFL.stance > 0.5
        ? ((this.footFLX.x = this.ftFL.x), (this.footFLX.v = 0), this.ftFL.x)
        : stepSpring(this.footFLX, this.ftFL.x, footOmega, footZeta, dt);
    const fyFL =
      isLoco && this.ftFL.stance > 0.5
        ? ((this.footFLY.x = GROUND_Y), (this.footFLY.v = 0), GROUND_Y)
        : stepSpring(this.footFLY, this.ftFL.y, footOmega, footZeta, dt);

    const fxFR =
      isLoco && this.ftFR.stance > 0.5
        ? ((this.footFRX.x = this.ftFR.x), (this.footFRX.v = 0), this.ftFR.x)
        : stepSpring(this.footFRX, this.ftFR.x, footOmega, footZeta, dt);
    const fyFR =
      isLoco && this.ftFR.stance > 0.5
        ? ((this.footFRY.x = GROUND_Y), (this.footFRY.v = 0), GROUND_Y)
        : stepSpring(this.footFRY, this.ftFR.y, footOmega, footZeta, dt);

    const ptBL = stepSpring(this.pawTiltBL, this.ftBL.pawTilt, 16, 0.9, dt);
    const ptBR = stepSpring(this.pawTiltBR, this.ftBR.pawTilt, 16, 0.9, dt);
    const ptFL = stepSpring(this.pawTiltFL, this.ftFL.pawTilt, 16, 0.9, dt);
    const ptFR = stepSpring(this.pawTiltFR, this.ftFR.pawTilt, 16, 0.9, dt);

    // Compute exact world hip & shoulder socket positions from current pelvis & spine transforms!
    const blLocal = rotatePoint(RIG.BL_HIP_LOCAL_X, RIG.BL_HIP_LOCAL_Y, f.pelvisRot);
    const brLocal = rotatePoint(RIG.BR_HIP_LOCAL_X, RIG.BR_HIP_LOCAL_Y, f.pelvisRot);
    f.blHipX = f.pelvisX + blLocal.x;
    f.blHipY = f.pelvisY + blLocal.y;
    f.brHipX = f.pelvisX + brLocal.x;
    f.brHipY = f.pelvisY + brLocal.y;

    const spineBaseRot = rotatePoint(RIG.SPINE_OFFSET_X, RIG.SPINE_OFFSET_Y, f.pelvisRot);
    const spineWX = f.pelvisX + spineBaseRot.x;
    const spineWY = f.pelvisY + spineBaseRot.y;
    const totalSpineRot = f.pelvisRot + f.spineRot;
    const flLocal = rotatePoint(
      RIG.FL_SHOULDER_LOCAL_X * f.spineScaleX,
      RIG.FL_SHOULDER_LOCAL_Y * f.spineScaleY,
      totalSpineRot,
    );
    const frLocal = rotatePoint(
      RIG.FR_SHOULDER_LOCAL_X * f.spineScaleX,
      RIG.FR_SHOULDER_LOCAL_Y * f.spineScaleY,
      totalSpineRot,
    );
    f.flShX = spineWX + flLocal.x;
    f.flShY = spineWY + flLocal.y;
    f.frShX = spineWX + frLocal.x;
    f.frShY = spineWY + frLocal.y;

    // Solve analytical 2-bone IK for all 4 legs!
    // Hind legs bend forward (-1 = cat stifle knee); Front legs bend gently backward (+1 = cat elbow)
    solveTwoBoneIK(f.ikBL, f.blHipX, f.blHipY, fxBL, fyBL, HIP_TO_KNEE, KNEE_TO_PAW, -1, ptBL);
    solveTwoBoneIK(f.ikBR, f.brHipX, f.brHipY, fxBR, fyBR, HIP_TO_KNEE, KNEE_TO_PAW, -1, ptBR);
    solveTwoBoneIK(f.ikFL, f.flShX, f.flShY, fxFL, fyFL, SHOULDER_TO_ELBOW, ELBOW_TO_PAW, 1, ptFL);
    solveTwoBoneIK(f.ikFR, f.frShX, f.frShY, fxFR, fyFR, SHOULDER_TO_ELBOW, ELBOW_TO_PAW, 1, ptFR);

    return f;
  }
}
