import type { HandLandmark } from "../gestures/types";

type FingerName = "thumb" | "index" | "middle" | "ring" | "pinky";

type FingerPose = "extended" | "folded";

type HandOptions = Partial<Record<FingerName, FingerPose>> & {
  thumbNearIndex?: boolean;
  center?: { x: number; y: number };
  offset?: { x: number; y: number };
};

const fingerIndices: Record<Exclude<FingerName, "thumb">, [number, number, number, number]> = {
  index: [5, 6, 7, 8],
  middle: [9, 10, 11, 12],
  ring: [13, 14, 15, 16],
  pinky: [17, 18, 19, 20],
};

const fingerX: Record<FingerName, number> = {
  thumb: -0.16,
  index: -0.06,
  middle: 0,
  ring: 0.06,
  pinky: 0.12,
};

export function makeHandLandmarks(options: HandOptions = {}): HandLandmark[] {
  const center = options.center ?? { x: 0.5, y: 0.58 };
  const offset = options.offset ?? { x: 0, y: 0 };
  const hand = Array.from({ length: 21 }, () => ({ x: center.x + offset.x, y: center.y + offset.y, z: 0 }));

  hand[0] = { x: center.x + offset.x, y: center.y + 0.22 + offset.y, z: 0 };
  hand[1] = { x: center.x - 0.09 + offset.x, y: center.y + 0.13 + offset.y, z: 0 };
  hand[2] = { x: center.x - 0.14 + offset.x, y: center.y + 0.06 + offset.y, z: 0 };
  hand[3] = { x: center.x - 0.17 + offset.x, y: center.y + 0.01 + offset.y, z: 0 };
  hand[4] = {
    x: center.x + (options.thumbNearIndex ? -0.065 : fingerX.thumb) + offset.x,
    y: center.y + (options.thumbNearIndex ? -0.18 : -0.01) + offset.y,
    z: 0,
  };

  for (const [name, indices] of Object.entries(fingerIndices) as Array<[
    Exclude<FingerName, "thumb">,
    [number, number, number, number],
  ]>) {
    const pose = options[name] ?? "extended";
    const baseX = center.x + fingerX[name] + offset.x;
    const baseY = center.y + offset.y;
    const [mcp, pip, dip, tip] = indices;

    hand[mcp] = { x: baseX, y: baseY + 0.02, z: 0 };
    hand[pip] = { x: baseX, y: baseY - 0.07, z: 0 };

    if (pose === "extended") {
      hand[dip] = { x: baseX, y: baseY - 0.14, z: 0 };
      hand[tip] = { x: baseX, y: baseY - 0.22, z: 0 };
    } else {
      hand[dip] = { x: baseX + 0.01, y: baseY + 0.01, z: 0 };
      hand[tip] = { x: baseX + 0.015, y: baseY + 0.07, z: 0 };
    }
  }

  return hand as HandLandmark[];
}

export function makeCircleHistory(points = 18): HandLandmark[][] {
  const center = { x: 0.5, y: 0.5 };
  const radius = 0.1;

  return Array.from({ length: points }, (_, index) => {
    const angle = (index / (points - 1)) * Math.PI * 2;
    return makeHandLandmarks({
      index: "extended",
      middle: "folded",
      ring: "folded",
      pinky: "folded",
      center: {
        x: center.x + Math.cos(angle) * radius,
        y: center.y + Math.sin(angle) * radius,
      },
    });
  });
}
