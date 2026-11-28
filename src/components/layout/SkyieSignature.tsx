import { useEffect, useRef } from 'react';
import type { ComponentProps } from 'react';
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from 'framer-motion';
import type { MotionValue } from 'framer-motion';

const STROKE =
  'M28 11C24 4 12 4 8 11C4 18 14 23 22 29C30 35 31 46 21 51C12 55 4 49 6 42C8 35 20 35 29 36C34 36 42 22 45 11C47 4 42 3 39 10C35 20 33 38 33 47C33 42 36 33 42 29C47 26 52 27 50 32C48 36 40 37 36 36C41 37 47 43 52 46C56 48 60 39 62 32C64 26 65 26 65 34C65 42 68 45 73 41C77 37 80 30 81 26C81 36 80 51 74 56C69 60 63 57 65 51C67 45 78 39 87 35C91 33 94 28 95 25C94 31 93 41 96 44C99 47 105 42 109 36C113 31 118 26 115 24C111 22 106 28 106 36C106 43 113 46 121 41C127 37 132 31 138 28C145 24 152 23 153 27C154 31 146 39 141 38C136 37 137 28 144 25C150 22 156 26 154 33C152 39 156 42 162 39C169 35 171 23 164 16C155 8 139 10 132 21C125 32 128 47 141 51C154 55 174 44 198 35';

const DRAW_DURATION = 1.65;
const DRAW_EASE = [0.35, 0, 0.65, 0.65] as const;
const INK_FADE_DURATION = 0.3;
const PEN_EASE = [0.25, 0.46, 0.45, 0.94] as const;
const PEN_LAND_DURATION = 0.14;
const PEN_HOP_DURATION = 0.22;
const PEN_DOT_TAP_DURATION = 0.08;
const PEN_LIFT_DURATION = 0.18;
const PEN_LIFT_OVERLAP = 0.06;
const PEN_LIFT_DISTANCE = 12;
const PEN_ANGLE = 45;
const DOT_X = 96;
const DOT_Y = 16.5;
const DOT_RADIUS = 1.1;

type SignatureValues = {
  progress: MotionValue<number>;
  inkOpacity: MotionValue<number>;
  penLift: MotionValue<number>;
  dotPhase: MotionValue<number>;
  dotOpacity: MotionValue<number>;
};

interface SkyieSignatureProps {
  className?: string;
  onComplete?: () => void;
}

let strokeLength: number | undefined;

function getNibPoint(
  path: SVGPathElement | null,
  progress: number,
  lift: number,
  dotPhase: number
) {
  let point = { x: 0, y: 0 };
  if (path) {
    strokeLength ??= path.getTotalLength();
    point = path.getPointAtLength(progress * strokeLength);
  }

  const baseX = point.x + (DOT_X - point.x) * dotPhase;
  const baseY = point.y + (DOT_Y - point.y) * dotPhase;

  const distance = lift * PEN_LIFT_DISTANCE;
  const angle = (PEN_ANGLE * Math.PI) / 180;

  return {
    x: baseX + distance * Math.sin(angle),
    y: baseY - distance * Math.cos(angle),
  };
}

function drawSignature({
  progress,
  inkOpacity,
  penLift,
  dotPhase,
  dotOpacity,
}: SignatureValues) {
  return animate([
    [dotPhase, 0, { duration: 0 }],
    [dotOpacity, 0, { duration: 0 }],
    [penLift, 0, { duration: PEN_LAND_DURATION, ease: PEN_EASE }],
    [inkOpacity, [0, 1], { duration: 0 }],
    [progress, [0, 1], { duration: DRAW_DURATION, ease: DRAW_EASE }],
    [
      penLift,
      0.65,
      {
        duration: 0.12,
        ease: PEN_EASE,
        at: `-${PEN_LIFT_OVERLAP}`,
      },
    ],
    [dotPhase, [0, 1], { duration: PEN_HOP_DURATION, ease: PEN_EASE }],
    [penLift, 0, { duration: PEN_DOT_TAP_DURATION, ease: PEN_EASE }],
    [dotOpacity, [0, 1], { duration: 0.04 }],
    [penLift, 1, { duration: PEN_LIFT_DURATION, ease: PEN_EASE }],
  ]);
}

function fadeInSignature({
  progress,
  inkOpacity,
  dotOpacity,
}: SignatureValues) {
  progress.set(1);
  return animate([
    [inkOpacity, [0, 1], { duration: INK_FADE_DURATION }],
    [dotOpacity, [0, 1], { duration: INK_FADE_DURATION, at: 0 }],
  ]);
}

function TechnicalPen(props: ComponentProps<'g'>) {
  return (
    <g className="fill-[#F9F9F8]" {...props}>
      <path d="M-5 -34V-74Q-5 -76 -3 -76H3Q5 -76 5 -74V-34Z" />
      <path className="fill-current" d="M-5.5 -30H5.5V-34H-5.5Z" />
      <path d="M-4.5 -14H4.5V-30H-4.5Z" />
      <path d="M-1.5 -6L-4.5 -14H4.5L1.5 -6Z" />
      <path d="M0 0V-6" />
    </g>
  );
}

export const SkyieSignature = ({
  className = '',
  onComplete,
}: SkyieSignatureProps) => {
  const pathRef = useRef<SVGPathElement>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const shouldReduceMotion = useReducedMotion();

  const progress = useMotionValue(0);
  const inkOpacity = useMotionValue(0);
  const penLift = useMotionValue(1);
  const dotPhase = useMotionValue(0);
  const dotOpacity = useMotionValue(0);

  const nibPoint = useTransform(() =>
    getNibPoint(pathRef.current, progress.get(), penLift.get(), dotPhase.get())
  );
  const penX = useTransform(nibPoint, (point) => point.x);
  const penY = useTransform(nibPoint, (point) => point.y);
  const penOpacity = useTransform(penLift, [0, 1], [1, 0]);

  useEffect(() => {
    let cancelled = false;
    const values = { progress, inkOpacity, penLift, dotPhase, dotOpacity };
    const controls = shouldReduceMotion
      ? fadeInSignature(values)
      : drawSignature(values);

    void controls.then(() => {
      if (!cancelled) {
        onCompleteRef.current?.();
      }
    });

    return () => {
      cancelled = true;
      controls.stop();
    };
  }, [shouldReduceMotion, progress, inkOpacity, penLift, dotPhase, dotOpacity]);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className={`block h-auto ${className}`}
      fill="none"
      viewBox="0 0 201 60"
      overflow="visible"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="1.5"
      aria-hidden="true"
    >
      <motion.path
        ref={pathRef}
        d={STROKE}
        initial={{ pathSpacing: 2 }}
        style={{ pathLength: progress, opacity: inkOpacity }}
      />

      <motion.circle
        cx={DOT_X}
        cy={DOT_Y}
        r={DOT_RADIUS}
        fill="currentColor"
        stroke="none"
        style={{ opacity: dotOpacity }}
      />

      <motion.g style={{ x: penX, y: penY, opacity: penOpacity }}>
        <TechnicalPen transform={`rotate(${PEN_ANGLE})`} />
      </motion.g>
    </svg>
  );
};
