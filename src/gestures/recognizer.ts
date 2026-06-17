import type { AirDeskGesture, GestureDirection, GestureRecognitionOptions, HandLandmark } from "./types";

const wrist = 0;
const thumbTip = 4;
const indexMcp = 5;
const indexPip = 6;
const indexTip = 8;
const middleMcp = 9;
const middlePip = 10;
const middleTip = 12;
const ringMcp = 13;
const ringPip = 14;
const ringTip = 16;
const pinkyMcp = 17;
const pinkyPip = 18;
const pinkyTip = 20;

const slideThreshold = 0.085;
const pinchThreshold = 0.055;

type FingerState = {
  index: boolean;
  middle: boolean;
  ring: boolean;
  pinky: boolean;
};

export function classifyGesture(landmarks: HandLandmark[], options: GestureRecognitionOptions = {}): AirDeskGesture {
  const timestamp = options.now ?? performanceNow();
  const fingers = getFingerState(landmarks);
  const position = pointFrom(landmarks[indexTip]);
  const previousCenter = options.previous ? palmCenter(options.previous) : undefined;
  const currentCenter = palmCenter(landmarks);
  const delta = previousCenter ? vectorBetween(previousCenter, currentCenter) : { x: 0, y: 0 };

  const circleConfidence = classifyCircle(options.history);
  if (circleConfidence > 0.75) {
    return gesture("circle", circleConfidence, timestamp, { position });
  }

  const pinchDistance = distance(landmarks[thumbTip], landmarks[indexTip]);
  if (pinchDistance < pinchThreshold) {
    return gesture("pinch", confidenceFromDistance(pinchDistance, pinchThreshold), timestamp, { position });
  }

  const extendedCount = Object.values(fingers).filter(Boolean).length;
  if (extendedCount === 0) {
    return gesture("fist", 0.95, timestamp, { position });
  }

  if (isTwoFingerPose(fingers)) {
    const magnitude = Math.hypot(delta.x, delta.y);
    if (magnitude > slideThreshold) {
      return gesture("two_finger_slide", clamp(magnitude / 0.18, 0.72, 1), timestamp, {
        position,
        delta,
        direction: directionFromDelta(delta),
      });
    }
  }

  if (fingers.index && !fingers.middle && !fingers.ring && !fingers.pinky) {
    return gesture("point", 0.9, timestamp, { position });
  }

  if (extendedCount >= 4) {
    return gesture("open_palm", 0.9, timestamp, { position, delta });
  }

  return gesture("none", 0.25, timestamp, { position });
}

function gesture(
  type: AirDeskGesture["type"],
  confidence: number,
  timestamp: number,
  extras: {
    position?: { x: number; y: number };
    delta?: { x: number; y: number };
    direction?: GestureDirection;
  } = {},
): AirDeskGesture {
  return {
    type,
    confidence: clamp(confidence, 0, 1),
    timestamp,
    ...extras,
  };
}

function getFingerState(landmarks: HandLandmark[]): FingerState {
  return {
    index: isFingerExtended(landmarks, indexTip, indexPip, indexMcp),
    middle: isFingerExtended(landmarks, middleTip, middlePip, middleMcp),
    ring: isFingerExtended(landmarks, ringTip, ringPip, ringMcp),
    pinky: isFingerExtended(landmarks, pinkyTip, pinkyPip, pinkyMcp),
  };
}

function isFingerExtended(landmarks: HandLandmark[], tipIndex: number, pipIndex: number, mcpIndex: number): boolean {
  const tip = landmarks[tipIndex];
  const pip = landmarks[pipIndex];
  const mcp = landmarks[mcpIndex];

  if (!tip || !pip || !mcp) {
    return false;
  }

  return tip.y < pip.y - 0.025 && tip.y < mcp.y - 0.08;
}

function isTwoFingerPose(fingers: FingerState): boolean {
  return fingers.index && fingers.middle && !fingers.ring && !fingers.pinky;
}

function classifyCircle(history: HandLandmark[][] | undefined): number {
  if (!history || history.length < 12) {
    return 0;
  }

  const points = history.map((frame) => frame[indexTip]).filter(Boolean) as HandLandmark[];
  if (points.length < 12) {
    return 0;
  }

  const center = {
    x: points.reduce((total, point) => total + point.x, 0) / points.length,
    y: points.reduce((total, point) => total + point.y, 0) / points.length,
  };
  const radii = points.map((point) => distance(point, center));
  const averageRadius = radii.reduce((total, radius) => total + radius, 0) / radii.length;

  if (averageRadius < 0.035) {
    return 0;
  }

  const radiusVariance =
    radii.reduce((total, radius) => total + Math.abs(radius - averageRadius), 0) / radii.length / averageRadius;
  const closure = distance(points[0]!, points.at(-1)!);
  let angleTravel = 0;

  for (let index = 1; index < points.length; index += 1) {
    const previousAngle = Math.atan2(points[index - 1]!.y - center.y, points[index - 1]!.x - center.x);
    const currentAngle = Math.atan2(points[index]!.y - center.y, points[index]!.x - center.x);
    angleTravel += Math.abs(normalizeAngle(currentAngle - previousAngle));
  }

  const travelScore = clamp(angleTravel / (Math.PI * 2), 0, 1);
  const closureScore = clamp(1 - closure / (averageRadius * 1.25), 0, 1);
  const roundnessScore = clamp(1 - radiusVariance * 2.5, 0, 1);

  return travelScore * 0.45 + closureScore * 0.3 + roundnessScore * 0.25;
}

function directionFromDelta(delta: { x: number; y: number }): GestureDirection {
  if (Math.abs(delta.x) >= Math.abs(delta.y)) {
    return delta.x >= 0 ? "right" : "left";
  }

  return delta.y >= 0 ? "down" : "up";
}

function palmCenter(landmarks: HandLandmark[]): { x: number; y: number } {
  const anchors = [landmarks[wrist], landmarks[indexMcp], landmarks[middleMcp], landmarks[ringMcp], landmarks[pinkyMcp]].filter(
    Boolean,
  ) as HandLandmark[];

  return {
    x: anchors.reduce((total, point) => total + point.x, 0) / anchors.length,
    y: anchors.reduce((total, point) => total + point.y, 0) / anchors.length,
  };
}

function vectorBetween(from: { x: number; y: number }, to: { x: number; y: number }): { x: number; y: number } {
  return { x: to.x - from.x, y: to.y - from.y };
}

function pointFrom(point: HandLandmark | undefined): { x: number; y: number } {
  return {
    x: clamp(point?.x ?? 0.5, 0, 1),
    y: clamp(point?.y ?? 0.5, 0, 1),
  };
}

function distance(a: { x: number; y: number } | undefined, b: { x: number; y: number } | undefined): number {
  if (!a || !b) {
    return Number.POSITIVE_INFINITY;
  }

  return Math.hypot(a.x - b.x, a.y - b.y);
}

function confidenceFromDistance(value: number, threshold: number): number {
  return clamp(1 - value / threshold + 0.55, 0.55, 1);
}

function normalizeAngle(angle: number): number {
  let next = angle;
  while (next > Math.PI) {
    next -= Math.PI * 2;
  }
  while (next < -Math.PI) {
    next += Math.PI * 2;
  }
  return next;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function performanceNow(): number {
  return typeof performance === "undefined" ? Date.now() : performance.now();
}
