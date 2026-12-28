import { memo, useEffect, useId, useRef, useState, type MutableRefObject } from 'react';
import type { MochiFacing, MochiMode, PlayActivity } from '../context/MochiContext';
import type { AccessoryId, OutfitId } from '../data/homeData';
import {
  MochiRigController,
  RIG,
  type EyeMode,
} from '../utils/mochiRigController';
import {
  ELBOW_TO_PAW,
  GROUND_Y,
  HIP_TO_KNEE,
  KNEE_TO_PAW,
  SHOULDER_TO_ELBOW,
} from '../utils/mochiRigMath';

interface MochiKittenProps {
  mode: MochiMode;
  playActivity?: PlayActivity;
  facing?: MochiFacing;
  isPetting?: boolean;
  equippedAccessory?: AccessoryId | null;
  equippedOutfit?: OutfitId | null;
  isStudying?: boolean;
  compact?: boolean;
  tabHidden?: boolean;
  moveSpeedRef?: MutableRefObject<number>;
}

const STROKE = '#4A3B3F';

/**
 * Hierarchically articulated soft-3D SVG kitten driven by:
 * - Analytical 2-bone IK on all 4 legs (true knee/elbow bend + flat GROUND_Y paw lock)
 * - 2nd-order velocity-preserving springs across pelvis, spine, neck, head, ears & 3-segment tail
 * - True 4-beat lateral cat walk & rotary bounding cat gallop
 *
 * Single RAF loop, 0 React re-renders/frame, 0 per-frame heap allocations,
 * pauses automatically when tabHidden, offscreen, or prefers-reduced-motion.
 */
export const MochiKitten = memo(function MochiKitten({
  mode,
  playActivity = 'ball',
  facing = 'right',
  isPetting = false,
  equippedAccessory = null,
  equippedOutfit = null,
  isStudying = false,
  compact = false,
  tabHidden = false,
  moveSpeedRef,
}: MochiKittenProps) {
  const uid = useId().replace(/:/g, '');

  const stateRef = useRef({
    mode,
    playActivity,
    isPetting,
    facing,
    isStudying,
    tabHidden,
    moveSpeedRef,
  });
  stateRef.current = {
    mode,
    playActivity,
    isPetting,
    facing,
    isStudying,
    tabHidden,
    moveSpeedRef,
  };

  const [reducedMotion, setReducedMotion] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [inViewport, setInViewport] = useState(true);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Anatomical SVG joint refs
  const svgRef = useRef<SVGSVGElement>(null);
  const shadowRef = useRef<SVGEllipseElement>(null);
  const rootRef = useRef<SVGGElement>(null);
  const pelvisRef = useRef<SVGGElement>(null);
  const spineRef = useRef<SVGGElement>(null);
  const neckRef = useRef<SVGGElement>(null);
  const headRef = useRef<SVGGElement>(null);
  const earLRef = useRef<SVGGElement>(null);
  const earRRef = useRef<SVGGElement>(null);

  // 3-segment inertial spring tail
  const tail1Ref = useRef<SVGGElement>(null);
  const tail2Ref = useRef<SVGGElement>(null);
  const tail3Ref = useRef<SVGGElement>(null);

  // 4 legs x 3 articulated joints (hip/shoulder -> knee/elbow -> ankle/paw)
  const blHipRef = useRef<SVGGElement>(null);
  const blKneeRef = useRef<SVGGElement>(null);
  const blPawRef = useRef<SVGGElement>(null);
  const brHipRef = useRef<SVGGElement>(null);
  const brKneeRef = useRef<SVGGElement>(null);
  const brPawRef = useRef<SVGGElement>(null);
  const flHipRef = useRef<SVGGElement>(null);
  const flKneeRef = useRef<SVGGElement>(null);
  const flPawRef = useRef<SVGGElement>(null);
  const frHipRef = useRef<SVGGElement>(null);
  const frKneeRef = useRef<SVGGElement>(null);
  const frPawRef = useRef<SVGGElement>(null);

  // Face refs
  const eyesOpenRef = useRef<SVGGElement>(null);
  const eyesClosedRef = useRef<SVGGElement>(null);
  const eyesHappyRef = useRef<SVGGElement>(null);
  const pupilsRef = useRef<SVGGElement>(null);
  const eyelidLRef = useRef<SVGRectElement>(null);
  const eyelidRRef = useRef<SVGRectElement>(null);
  const mouthSmileRef = useRef<SVGPathElement>(null);
  const mouthYawnRef = useRef<SVGGElement>(null);
  const mouthYawnInnerRef = useRef<SVGEllipseElement>(null);
  const beanBLRef = useRef<SVGCircleElement>(null);
  const beanBRRef = useRef<SVGCircleElement>(null);
  const beanFLRef = useRef<SVGCircleElement>(null);
  const beanFRRef = useRef<SVGCircleElement>(null);

  // Play props
  const ballRef = useRef<SVGGElement>(null);
  const butterflyRef = useRef<SVGGElement>(null);
  const wingLRef = useRef<SVGEllipseElement>(null);
  const wingRRef = useRef<SVGEllipseElement>(null);

  // Persistent controller & look target (no allocations inside RAF)
  const controllerRef = useRef<MochiRigController | null>(null);
  if (!controllerRef.current) {
    controllerRef.current = new MochiRigController();
  }
  const lookTargetRef = useRef({ x: 0, y: 0, active: false });

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInViewport(entry.isIntersecting);
      },
      { threshold: 0.01 },
    );
    observer.observe(svg);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (stateRef.current.tabHidden) return;
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.56;
      const cy = rect.top + rect.height * 0.4;
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      if (Math.hypot(dx, dy) > 360) {
        lookTargetRef.current.x = 0;
        lookTargetRef.current.y = 0;
        lookTargetRef.current.active = false;
        return;
      }
      const flip = stateRef.current.facing === 'left' ? -1 : 1;
      lookTargetRef.current.x = Math.max(-1, Math.min(1, (dx / 150) * flip));
      lookTargetRef.current.y = Math.max(-1, Math.min(1, dy / 140));
      lookTargetRef.current.active = true;
    };

    const onPointerLeave = () => {
      lookTargetRef.current.x = 0;
      lookTargetRef.current.y = 0;
      lookTargetRef.current.active = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);
    return () => {
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  useEffect(() => {
    const controller = controllerRef.current;
    if (!controller) return;

    const applyFrame = (clock: number) => {
      const f = controller.frame;
      const setT = (el: SVGElement | null, val: string) => {
        if (el) el.setAttribute('transform', val);
      };

      setT(rootRef.current, `translate(0 ${f.rootY.toFixed(2)}) rotate(${f.rootRot.toFixed(2)} 108 118)`);

      if (shadowRef.current) {
        shadowRef.current.setAttribute('cx', f.shadowX.toFixed(1));
        shadowRef.current.setAttribute('rx', (50 * f.shadowScale).toFixed(1));
        shadowRef.current.setAttribute('opacity', Math.max(0.1, 0.25 * f.shadowScale).toFixed(2));
      }

      // Hierarchical body chain: pelvis -> spine -> neck -> head
      setT(
        pelvisRef.current,
        `translate(${f.pelvisX.toFixed(2)} ${f.pelvisY.toFixed(2)}) rotate(${f.pelvisRot.toFixed(2)})`,
      );
      setT(
        spineRef.current,
        `translate(${RIG.SPINE_OFFSET_X} ${RIG.SPINE_OFFSET_Y}) rotate(${f.spineRot.toFixed(2)}) scale(${f.spineScaleX.toFixed(3)} ${f.spineScaleY.toFixed(3)})`,
      );
      setT(
        neckRef.current,
        `translate(${RIG.NECK_LOCAL_X} ${RIG.NECK_LOCAL_Y}) rotate(${f.neckRot.toFixed(2)})`,
      );
      setT(
        headRef.current,
        `translate(${f.headX.toFixed(2)} ${f.headY.toFixed(2)}) rotate(${f.headRot.toFixed(2)})`,
      );
      setT(earLRef.current, `rotate(${f.earLRot.toFixed(2)} -28 -36)`);
      setT(earRRef.current, `rotate(${f.earRRot.toFixed(2)} 28 -36)`);

      // 3-segment inertial tail
      setT(tail1Ref.current, `rotate(${f.tail1Rot.toFixed(2)})`);
      setT(tail2Ref.current, `rotate(${f.tail2Rot.toFixed(2)})`);
      setT(tail3Ref.current, `rotate(${f.tail3Rot.toFixed(2)})`);

      // 2-bone IK limbs positioned at exact computed world sockets (so paws lock strictly on GROUND_Y!)
      setT(blHipRef.current, `translate(${f.blHipX.toFixed(2)} ${f.blHipY.toFixed(2)}) rotate(${f.ikBL.hipAngle.toFixed(2)})`);
      setT(blKneeRef.current, `translate(0 ${HIP_TO_KNEE}) rotate(${f.ikBL.kneeAngle.toFixed(2)})`);
      setT(blPawRef.current, `translate(0 ${KNEE_TO_PAW}) rotate(${f.ikBL.ankleAngle.toFixed(2)})`);

      setT(brHipRef.current, `translate(${f.brHipX.toFixed(2)} ${f.brHipY.toFixed(2)}) rotate(${f.ikBR.hipAngle.toFixed(2)})`);
      setT(brKneeRef.current, `translate(0 ${HIP_TO_KNEE}) rotate(${f.ikBR.kneeAngle.toFixed(2)})`);
      setT(brPawRef.current, `translate(0 ${KNEE_TO_PAW}) rotate(${f.ikBR.ankleAngle.toFixed(2)})`);

      setT(flHipRef.current, `translate(${f.flShX.toFixed(2)} ${f.flShY.toFixed(2)}) rotate(${f.ikFL.hipAngle.toFixed(2)})`);
      setT(flKneeRef.current, `translate(0 ${SHOULDER_TO_ELBOW}) rotate(${f.ikFL.kneeAngle.toFixed(2)})`);
      setT(flPawRef.current, `translate(0 ${ELBOW_TO_PAW}) rotate(${f.ikFL.ankleAngle.toFixed(2)})`);

      setT(frHipRef.current, `translate(${f.frShX.toFixed(2)} ${f.frShY.toFixed(2)}) rotate(${f.ikFR.hipAngle.toFixed(2)})`);
      setT(frKneeRef.current, `translate(0 ${SHOULDER_TO_ELBOW}) rotate(${f.ikFR.kneeAngle.toFixed(2)})`);
      setT(frPawRef.current, `translate(0 ${ELBOW_TO_PAW}) rotate(${f.ikFR.ankleAngle.toFixed(2)})`);

      // Toe bean peeks during playful roll
      const beanOp = f.showToeBeans ? '0.95' : '0';
      if (beanBLRef.current) beanBLRef.current.style.opacity = beanOp;
      if (beanBRRef.current) beanBRRef.current.style.opacity = beanOp;
      if (beanFLRef.current) beanFLRef.current.style.opacity = beanOp;
      if (beanFRRef.current) beanFRRef.current.style.opacity = beanOp;

      // Facial expressions & smooth eyelids
      const showEye: EyeMode = f.eyeMode;
      if (eyesOpenRef.current) eyesOpenRef.current.style.opacity = showEye === 'open' || showEye === 'sleepy' ? '1' : '0';
      if (eyesClosedRef.current) eyesClosedRef.current.style.opacity = showEye === 'closed' ? '1' : '0';
      if (eyesHappyRef.current) eyesHappyRef.current.style.opacity = showEye === 'happy' ? '1' : '0';

      if (eyesOpenRef.current) {
        setT(
          eyesOpenRef.current,
          `translate(0 ${((1 - f.blinkScale) * 2).toFixed(2)}) scale(1 ${f.blinkScale.toFixed(3)})`,
        );
      }
      const lidH = (f.eyelidDroop * 14).toFixed(2);
      if (eyelidLRef.current) eyelidLRef.current.setAttribute('height', lidH);
      if (eyelidRRef.current) eyelidRRef.current.setAttribute('height', lidH);

      setT(pupilsRef.current, `translate(${f.pupilX.toFixed(2)} ${f.pupilY.toFixed(2)})`);

      // Smooth yawning jaw opening
      const isYawn = f.yawnOpen > 0.14;
      if (mouthSmileRef.current) mouthSmileRef.current.style.opacity = isYawn ? '0' : '1';
      if (mouthYawnRef.current) mouthYawnRef.current.style.opacity = isYawn ? '1' : '0';
      if (mouthYawnInnerRef.current && isYawn) {
        mouthYawnInnerRef.current.setAttribute('ry', (2.5 + f.yawnOpen * 6.5).toFixed(2));
        mouthYawnInnerRef.current.setAttribute('rx', (3.6 + f.yawnOpen * 3.4).toFixed(2));
      }

      // Play props synced directly with kitten tracking clock
      if (ballRef.current) {
        const bx = 178 + Math.sin(clock * 3.4) * 14;
        setT(ballRef.current, `translate(${bx.toFixed(1)} ${GROUND_Y - 7}) rotate(${(clock * 195).toFixed(1)})`);
      }
      if (butterflyRef.current) {
        const fx = 168 + Math.sin(clock * 2.2) * 15;
        const fy = 46 + Math.cos(clock * 3.5) * 13;
        setT(butterflyRef.current, `translate(${fx.toFixed(1)} ${fy.toFixed(1)})`);
        const flap = 0.35 + 0.65 * Math.abs(Math.sin(clock * 15));
        const flapStr = `scale(${flap.toFixed(2)} 1)`;
        if (wingLRef.current) wingLRef.current.setAttribute('transform', flapStr);
        if (wingRRef.current) wingRRef.current.setAttribute('transform', flapStr);
      }
    };

    // Always render one grounded rest pose immediately (even under reduced-motion!)
    controller.step(
      0.016,
      stateRef.current.mode,
      stateRef.current.playActivity,
      stateRef.current.isPetting,
      stateRef.current.isStudying,
      false,
      0,
      0,
      0,
    );
    applyFrame(0);

    if (tabHidden || reducedMotion || !inViewport) {
      return;
    }

    let rafId = 0;
    let lastTime = performance.now();
    let clock = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      clock += dt;

      const s = stateRef.current;
      const extSpeed = s.moveSpeedRef ? s.moveSpeedRef.current : 0;

      controller.step(
        dt,
        s.mode,
        s.playActivity,
        s.isPetting,
        s.isStudying,
        lookTargetRef.current.active,
        lookTargetRef.current.x,
        lookTargetRef.current.y,
        extSpeed,
      );
      applyFrame(clock);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [inViewport, reducedMotion, tabHidden]);

  const outfitColor =
    equippedOutfit === 'sweater'
      ? '#F5B8DA'
      : equippedOutfit === 'hoodie'
        ? '#B6CBEA'
        : equippedOutfit === 'cape'
          ? '#9BAE64'
          : null;

  const w = compact ? 98 : 150;
  const h = compact ? 78 : 120;

  return (
    <svg
      ref={svgRef}
      viewBox="0 0 220 176"
      width={w}
      height={h}
      role="img"
      aria-label={`Mochi the fluffy kitten (${mode})`}
      className="select-none overflow-visible block"
      style={{
        transform: facing === 'left' && mode !== 'sleeping' ? 'scaleX(-1)' : 'scaleX(1)',
        transformOrigin: 'center',
        transition: 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <defs>
        <radialGradient id={`${uid}-fur-head`} cx="40%" cy="28%" r="72%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="68%" stopColor="#FBF4EA" />
          <stop offset="100%" stopColor="#E6D8D3" />
        </radialGradient>
        <radialGradient id={`${uid}-fur-body`} cx="42%" cy="26%" r="74%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="65%" stopColor="#F8F0E6" />
          <stop offset="100%" stopColor="#E2D4CE" />
        </radialGradient>
        <linearGradient id={`${uid}-fur-far`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#EFE6DF" />
          <stop offset="100%" stopColor="#DFD1CB" />
        </linearGradient>
        <linearGradient id={`${uid}-ear`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFD8E9" />
          <stop offset="100%" stopColor="#EE9CC2" />
        </linearGradient>
        <radialGradient id={`${uid}-eye`} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#3B313C" />
          <stop offset="55%" stopColor="#1D1920" />
          <stop offset="100%" stopColor="#120F14" />
        </radialGradient>
        <radialGradient id={`${uid}-blush`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F5A8D0" stopOpacity="0.72" />
          <stop offset="100%" stopColor="#F5B8DA" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-nose`} cx="40%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFC0DA" />
          <stop offset="100%" stopColor="#E47AA8" />
        </radialGradient>
        <radialGradient id={`${uid}-shadow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#583E4A" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#583E4A" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Ground contact shadow anchored directly beneath GROUND_Y */}
      <ellipse ref={shadowRef} cx={106} cy={GROUND_Y + 4} rx={50} ry={9.5} fill={`url(#${uid}-shadow)`} />

      <g ref={rootRef}>
        {/* ===== FAR LEGS (2-bone IK, subtly shaded back plane for crisp depth) ===== */}
        {/* Hind Left (BL) */}
        <g ref={blHipRef}>
          <line x1={0} y1={0} x2={0} y2={HIP_TO_KNEE} stroke={STROKE} strokeWidth={15.5} strokeLinecap="round" />
          <line x1={0} y1={0} x2={0} y2={HIP_TO_KNEE} stroke={`url(#${uid}-fur-far)`} strokeWidth={11} strokeLinecap="round" />
          <g ref={blKneeRef}>
            <line x1={0} y1={0} x2={0} y2={KNEE_TO_PAW} stroke={STROKE} strokeWidth={13} strokeLinecap="round" />
            <line x1={0} y1={0} x2={0} y2={KNEE_TO_PAW} stroke={`url(#${uid}-fur-far)`} strokeWidth={8.8} strokeLinecap="round" />
            <g ref={blPawRef}>
              <ellipse cx={3.5} cy={0.5} rx={7.6} ry={4.6} fill={`url(#${uid}-fur-far)`} stroke={STROKE} strokeWidth={2} />
              <circle ref={beanBLRef} cx={4.5} cy={0.5} r={2.8} fill="#FFB9D7" style={{ opacity: 0 }} />
            </g>
          </g>
        </g>

        {/* Front Left (FL) */}
        <g ref={flHipRef}>
          <line x1={0} y1={0} x2={0} y2={SHOULDER_TO_ELBOW} stroke={STROKE} strokeWidth={14.5} strokeLinecap="round" />
          <line x1={0} y1={0} x2={0} y2={SHOULDER_TO_ELBOW} stroke={`url(#${uid}-fur-far)`} strokeWidth={10.2} strokeLinecap="round" />
          <g ref={flKneeRef}>
            <line x1={0} y1={0} x2={0} y2={ELBOW_TO_PAW} stroke={STROKE} strokeWidth={12.5} strokeLinecap="round" />
            <line x1={0} y1={0} x2={0} y2={ELBOW_TO_PAW} stroke={`url(#${uid}-fur-far)`} strokeWidth={8.4} strokeLinecap="round" />
            <g ref={flPawRef}>
              <ellipse cx={3.2} cy={0.5} rx={7.4} ry={4.5} fill={`url(#${uid}-fur-far)`} stroke={STROKE} strokeWidth={2} />
              <circle ref={beanFLRef} cx={4.2} cy={0.5} r={2.8} fill="#FFB9D7" style={{ opacity: 0 }} />
            </g>
          </g>
        </g>

        {/* ===== HIERARCHICAL BODY: PELVIS -> TAIL(3-seg) & SPINE -> CHEST -> NECK -> HEAD ===== */}
        <g ref={pelvisRef}>
          {/* 3-segment inertial spring tail mounted straight on rump */}
          <g transform="translate(-23 -4)">
            <g ref={tail1Ref}>
              <line x1={0} y1={0} x2={-20} y2={-12} stroke={STROKE} strokeWidth={16.5} strokeLinecap="round" />
              <line x1={0} y1={0} x2={-20} y2={-12} stroke={`url(#${uid}-fur-body)`} strokeWidth={11.8} strokeLinecap="round" />
              <g transform="translate(-20 -12)">
                <g ref={tail2Ref}>
                  <line x1={0} y1={0} x2={-10} y2={-20} stroke={STROKE} strokeWidth={15.5} strokeLinecap="round" />
                  <line x1={0} y1={0} x2={-10} y2={-20} stroke={`url(#${uid}-fur-head)`} strokeWidth={11} strokeLinecap="round" />
                  <g transform="translate(-10 -20)">
                    <g ref={tail3Ref}>
                      <line x1={0} y1={0} x2={8} y2={-15} stroke={STROKE} strokeWidth={14.5} strokeLinecap="round" />
                      <line x1={0} y1={0} x2={8} y2={-15} stroke={`url(#${uid}-fur-head)`} strokeWidth={10} strokeLinecap="round" />
                      <circle cx={8} cy={-15} r={4.5} fill="#FCE8F2" opacity={0.7} />
                    </g>
                  </g>
                </g>
              </g>
            </g>
          </g>

          {/* Lower torso / plush hindquarters */}
          <ellipse
            cx={0}
            cy={0}
            rx={28}
            ry={22}
            fill={outfitColor ?? `url(#${uid}-fur-body)`}
            stroke={STROKE}
            strokeWidth={2.5}
          />
          {!outfitColor && (
            <ellipse cx={6} cy={7} rx={16} ry={10} fill="#FFFFFF" opacity={0.7} />
          )}

          {/* Spine / waist joint driving chest, shoulders, neck & head */}
          <g ref={spineRef}>
            {/* Upper torso / plush chest */}
            <ellipse
              cx={14}
              cy={-2}
              rx={26}
              ry={23}
              fill={outfitColor ?? `url(#${uid}-fur-head)`}
              stroke={STROKE}
              strokeWidth={2.5}
            />
            {/* Smooth belly bridge erasing seam between pelvis & chest */}
            <ellipse
              cx={2}
              cy={1}
              rx={18}
              ry={18}
              fill={outfitColor ?? `url(#${uid}-fur-body)`}
            />
            {!outfitColor && (
              <ellipse cx={16} cy={7} rx={15} ry={11} fill="#FFFFFF" opacity={0.78} />
            )}

            {/* Outfits ride organically on the articulated chest */}
            {equippedOutfit === 'sweater' && (
              <path
                d="M-12 -2 Q12 10 36 -4"
                fill="none"
                stroke="#8a2b63"
                strokeWidth={2.3}
                strokeDasharray="4 3"
                strokeLinecap="round"
              />
            )}
            {equippedOutfit === 'hoodie' && (
              <path d="M6 -14 V10 M22 -14 V10" fill="none" stroke="#4A3B3F" strokeWidth={2} strokeLinecap="round" />
            )}
            {equippedOutfit === 'cape' && (
              <path
                d="M-24 -6 Q12 -18 36 -4 L30 16 Q6 10 -20 16 Z"
                fill="#9BAE64"
                stroke={STROKE}
                strokeWidth={2.2}
                strokeLinejoin="round"
              />
            )}

            {/* Fluffy white chest ruff */}
            <path
              d="M4 -14 Q14 -6 22 -12 Q28 -6 35 -12"
              fill="#FFFFFF"
              stroke="#E6D5D0"
              strokeWidth={1.6}
              strokeLinecap="round"
            />

            {/* Neck joint connecting chest seamlessly to head */}
            <g ref={neckRef}>
              <ellipse cx={0} cy={-4} rx={18} ry={13} fill={`url(#${uid}-fur-head)`} />

              {/* Optional scarf rides smoothly on neck */}
              {equippedAccessory === 'scarf' && (
                <g transform="translate(-4 -4)">
                  <path
                    d="M-28 0 Q2 13 30 -1 L26 10 Q2 21 -24 10 Z"
                    fill="#F5D867"
                    stroke={STROKE}
                    strokeWidth={2.2}
                    strokeLinejoin="round"
                  />
                  <path
                    d="M14 9 L24 26 L8 24 Z"
                    fill="#F5D867"
                    stroke={STROKE}
                    strokeWidth={2}
                    strokeLinejoin="round"
                  />
                </g>
              )}

              {/* Articulated Mochi head (recognizable white fluffy face!) */}
              <g ref={headRef}>
                <g transform="translate(-2 -26)">
                  {/* Left rounded ear */}
                  <g ref={earLRef}>
                    <path
                      d="M-38 -12 Q-42 -48 -32 -50 Q-20 -48 -10 -24 Z"
                      fill={`url(#${uid}-fur-head)`}
                      stroke={STROKE}
                      strokeWidth={2.6}
                      strokeLinejoin="round"
                    />
                    <path
                      d="M-34 -18 Q-35 -39 -30 -41 Q-22 -39 -16 -24 Z"
                      fill={`url(#${uid}-ear)`}
                    />
                  </g>

                  {/* Right rounded ear */}
                  <g ref={earRRef}>
                    <path
                      d="M38 -12 Q42 -48 32 -50 Q20 -48 10 -24 Z"
                      fill={`url(#${uid}-fur-head)`}
                      stroke={STROKE}
                      strokeWidth={2.6}
                      strokeLinejoin="round"
                    />
                    <path
                      d="M34 -18 Q35 -39 30 -41 Q22 -39 16 -24 Z"
                      fill={`url(#${uid}-ear)`}
                    />
                  </g>

                  {/* Crown / Bow accessories ride directly on head */}
                  {equippedAccessory === 'crown' && (
                    <path
                      d="M-18 -34 L-14 -54 L-4 -42 L0 -60 L5 -42 L14 -54 L18 -34 Z"
                      fill="#F5D867"
                      stroke={STROKE}
                      strokeWidth={2.2}
                      strokeLinejoin="round"
                    />
                  )}
                  {equippedAccessory === 'bow' && (
                    <g transform="translate(24 -36) rotate(18)">
                      <path
                        d="M0 0 L-12 -8 L-10 8 Z M0 0 L12 -8 L10 8 Z"
                        fill="#e07ab5"
                        stroke={STROKE}
                        strokeWidth={2}
                        strokeLinejoin="round"
                      />
                      <circle cx={0} cy={0} r={3.5} fill="#F5D867" stroke={STROKE} strokeWidth={1.8} />
                    </g>
                  )}

                  {/* Signature fluffy rounded Mochi head with cheek tufts */}
                  <path
                    d="M0 -36 C34 -36 53 -14 51 8 C57 14 51 20 43 22 C35 35 18 41 0 41 C-18 41 -35 35 -43 22 C-51 20 -57 14 -51 8 C-53 -14 -34 -36 0 -36 Z"
                    fill={`url(#${uid}-fur-head)`}
                    stroke={STROKE}
                    strokeWidth={2.6}
                    strokeLinejoin="round"
                  />
                  {/* Soft specular fur highlight */}
                  <ellipse cx={-7} cy={-24} rx={21} ry={6.5} fill="#FFFFFF" opacity={0.78} />

                  {/* Pink radial blush cheeks */}
                  <ellipse cx={-28} cy={16} rx={11.5} ry={7.8} fill={`url(#${uid}-blush)`} />
                  <ellipse cx={28} cy={16} rx={11.5} ry={7.8} fill={`url(#${uid}-blush)`} />

                  {/* Soft whiskers */}
                  <g stroke="#B8A3A7" strokeWidth={1.4} strokeLinecap="round" opacity={0.72}>
                    <path d="M-48 10 L-36 12 M-50 18 L-37 17" />
                    <path d="M48 10 L36 12 M50 18 L37 17" />
                  </g>

                  {/* Open expressive glossy eyes + tracking pupils + soft eyelids */}
                  <g ref={eyesOpenRef} style={{ transformBox: 'fill-box', transformOrigin: 'center' }}>
                    <g ref={pupilsRef}>
                      <ellipse cx={-17} cy={4} rx={8} ry={9} fill={`url(#${uid}-eye)`} />
                      <circle cx={-19.6} cy={0.6} r={3} fill="#FFFFFF" />
                      <circle cx={-14.5} cy={7.2} r={1.35} fill="#FFFFFF" opacity={0.9} />

                      <ellipse cx={17} cy={4} rx={8} ry={9} fill={`url(#${uid}-eye)`} />
                      <circle cx={14.4} cy={0.6} r={3} fill="#FFFFFF" />
                      <circle cx={19.5} cy={7.2} r={1.35} fill="#FFFFFF" opacity={0.9} />
                    </g>
                    {/* Smooth descending upper eyelids for natural sleepy droop */}
                    <rect ref={eyelidLRef} x={-26} y={-6} width={18} height={0} rx={5} fill="#FBF4EA" />
                    <rect ref={eyelidRRef} x={8} y={-6} width={18} height={0} rx={5} fill="#FBF4EA" />
                  </g>

                  {/* Closed / sleeping / petting eyes */}
                  <g ref={eyesClosedRef} style={{ opacity: 0 }}>
                    <path
                      d="M-25 5 Q-17 12 -9 5 M9 5 Q17 12 25 5"
                      fill="none"
                      stroke={STROKE}
                      strokeWidth={3}
                      strokeLinecap="round"
                    />
                  </g>

                  {/* Happy sparkling arcs */}
                  <g ref={eyesHappyRef} style={{ opacity: 0 }}>
                    <path
                      d="M-25 7 Q-17 -6 -9 7 M9 7 Q17 -6 25 7"
                      fill="none"
                      stroke={STROKE}
                      strokeWidth={3.2}
                      strokeLinecap="round"
                    />
                    <path d="M-14 -6 l1 -2 1 2 2 1-2 1-1 2-1-2-2-1z" fill="#F5D867" />
                    <path d="M20 -6 l1 -2 1 2 2 1-2 1-1 2-1-2-2-1z" fill="#F5D867" />
                  </g>

                  {/* Tiny glasses accessory or studying look */}
                  {(equippedAccessory === 'glasses' || isStudying) && (
                    <g fill="rgba(182,203,234,0.18)" stroke={STROKE} strokeWidth={2.2} strokeLinecap="round">
                      <circle cx={-17} cy={4} r={12.2} />
                      <circle cx={17} cy={4} r={12.2} />
                      <path d="M-4.8 4 H4.8" />
                    </g>
                  )}

                  {/* Sculpted pink heart-triangle nose */}
                  <path
                    d="M-3.5 12.5 Q0 11 3.5 12.5 Q2 16.5 0 17 Q-2 16.5 -3.5 12.5 Z"
                    fill={`url(#${uid}-nose)`}
                  />

                  {/* Signature w-mouth */}
                  <path
                    ref={mouthSmileRef}
                    d="M-8 19 Q-4 24 0 19 Q4 24 8 19"
                    fill="none"
                    stroke={STROKE}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                  />

                  {/* Smooth animated yawn mouth */}
                  <g ref={mouthYawnRef} style={{ opacity: 0 }}>
                    <ellipse
                      ref={mouthYawnInnerRef}
                      cx={0}
                      cy={23}
                      rx={6.5}
                      ry={7.5}
                      fill="#6E3B4A"
                      stroke={STROKE}
                      strokeWidth={1.8}
                    />
                    <ellipse cx={0} cy={27} rx={4} ry={2.5} fill="#FF9CC0" />
                  </g>
                </g>
              </g>
            </g>

            {/* Study mini book when studying & settled */}
            {isStudying && mode !== 'sleeping' && mode !== 'walking' && mode !== 'running' && mode !== 'jumping' && (
              <g transform="translate(22 18) rotate(-6)">
                <path
                  d="M0 5 Q11 0 22 5 Q33 0 44 5 L42 19 Q32 14 22 19 Q12 14 2 19 Z"
                  fill="#FBF5E6"
                  stroke={STROKE}
                  strokeWidth={2}
                  strokeLinejoin="round"
                />
                <path d="M22 5 V19" stroke={STROKE} strokeWidth={1.8} />
                <path d="M6 10 H16 M28 10 H38" stroke="#e07ab5" strokeWidth={1.5} strokeLinecap="round" />
              </g>
            )}
          </g>
        </g>

        {/* ===== NEAR LEGS (2-bone IK, bright fluffy white foreground plane!) ===== */}
        {/* Hind Right (BR) */}
        <g ref={brHipRef}>
          <line x1={0} y1={0} x2={0} y2={HIP_TO_KNEE} stroke={STROKE} strokeWidth={16.5} strokeLinecap="round" />
          <line x1={0} y1={0} x2={0} y2={HIP_TO_KNEE} stroke={`url(#${uid}-fur-body)`} strokeWidth={11.8} strokeLinecap="round" />
          <g ref={brKneeRef}>
            <line x1={0} y1={0} x2={0} y2={KNEE_TO_PAW} stroke={STROKE} strokeWidth={13.5} strokeLinecap="round" />
            <line x1={0} y1={0} x2={0} y2={KNEE_TO_PAW} stroke={`url(#${uid}-fur-head)`} strokeWidth={9.2} strokeLinecap="round" />
            <g ref={brPawRef}>
              <ellipse cx={3.8} cy={0.5} rx={8} ry={4.9} fill={`url(#${uid}-fur-head)`} stroke={STROKE} strokeWidth={2.1} />
              <circle ref={beanBRRef} cx={4.8} cy={0.5} r={3} fill="#FFB9D7" style={{ opacity: 0 }} />
            </g>
          </g>
        </g>

        {/* Front Right (FR) */}
        <g ref={frHipRef}>
          <line x1={0} y1={0} x2={0} y2={SHOULDER_TO_ELBOW} stroke={STROKE} strokeWidth={15.5} strokeLinecap="round" />
          <line x1={0} y1={0} x2={0} y2={SHOULDER_TO_ELBOW} stroke={`url(#${uid}-fur-head)`} strokeWidth={11} strokeLinecap="round" />
          <g ref={frKneeRef}>
            <line x1={0} y1={0} x2={0} y2={ELBOW_TO_PAW} stroke={STROKE} strokeWidth={13} strokeLinecap="round" />
            <line x1={0} y1={0} x2={0} y2={ELBOW_TO_PAW} stroke={`url(#${uid}-fur-head)`} strokeWidth={8.8} strokeLinecap="round" />
            <g ref={frPawRef}>
              <ellipse cx={3.5} cy={0.5} rx={7.8} ry={4.8} fill={`url(#${uid}-fur-head)`} stroke={STROKE} strokeWidth={2.1} />
              <circle ref={beanFRRef} cx={4.5} cy={0.5} r={3} fill="#FFB9D7" style={{ opacity: 0 }} />
            </g>
          </g>
        </g>
      </g>

      {/* Play prop: Rolling pastel yarn ball anchored cleanly on GROUND_Y */}
      {mode === 'playing' && playActivity === 'ball' && (
        <g ref={ballRef}>
          <circle cx={0} cy={0} r={10} fill="#F5B8DA" stroke={STROKE} strokeWidth={2} />
          <path d="M-7 -4 Q0 0 7 -4 M-8 3 Q0 7 8 3 M-3 -9 Q2 0 -2 9" fill="none" stroke="#8a2b63" strokeWidth={1.3} />
        </g>
      )}

      {/* Play prop: Fluttering butterfly */}
      {mode === 'playing' && playActivity === 'butterfly' && (
        <g ref={butterflyRef}>
          <ellipse ref={wingLRef} cx={-6} cy={0} rx={6.5} ry={5} fill="#F5D867" stroke={STROKE} strokeWidth={1.5} />
          <ellipse ref={wingRRef} cx={6} cy={0} rx={6.5} ry={5} fill="#F5B8DA" stroke={STROKE} strokeWidth={1.5} />
          <line x1={0} y1={-4} x2={0} y2={5} stroke={STROKE} strokeWidth={1.8} strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
});
