import { describe, expect, it } from "vitest";
import { classifyGesture } from "./recognizer";
import { makeCircleHistory, makeHandLandmarks } from "../test/handFixtures";

describe("classifyGesture", () => {
  it("classifies a thumb-index pinch as a click/select gesture", () => {
    const gesture = classifyGesture(makeHandLandmarks({ thumbNearIndex: true }));

    expect(gesture.type).toBe("pinch");
    expect(gesture.confidence).toBeGreaterThan(0.8);
  });

  it("classifies a folded hand as a fist pause gesture", () => {
    const gesture = classifyGesture(
      makeHandLandmarks({
        index: "folded",
        middle: "folded",
        ring: "folded",
        pinky: "folded",
      }),
    );

    expect(gesture.type).toBe("fist");
    expect(gesture.confidence).toBeGreaterThan(0.8);
  });

  it("classifies an index-only hand as a pointing gesture with screen position", () => {
    const gesture = classifyGesture(
      makeHandLandmarks({
        index: "extended",
        middle: "folded",
        ring: "folded",
        pinky: "folded",
      }),
    );

    expect(gesture.type).toBe("point");
    expect(gesture.position).toEqual(expect.objectContaining({ x: expect.any(Number), y: expect.any(Number) }));
  });

  it("classifies an open hand as a palm movement control", () => {
    const previous = makeHandLandmarks({ offset: { x: -0.05, y: 0.02 } });
    const current = makeHandLandmarks({ offset: { x: 0.03, y: -0.02 } });

    const gesture = classifyGesture(current, { previous });

    expect(gesture.type).toBe("open_palm");
    expect(gesture.delta).toEqual(expect.objectContaining({ x: expect.any(Number), y: expect.any(Number) }));
  });

  it("classifies a moving two-finger pose as a slide with direction", () => {
    const previous = makeHandLandmarks({
      index: "extended",
      middle: "extended",
      ring: "folded",
      pinky: "folded",
      offset: { x: -0.12, y: 0 },
    });
    const current = makeHandLandmarks({
      index: "extended",
      middle: "extended",
      ring: "folded",
      pinky: "folded",
      offset: { x: 0.08, y: 0 },
    });

    const gesture = classifyGesture(current, { previous });

    expect(gesture.type).toBe("two_finger_slide");
    expect(gesture.direction).toBe("right");
  });

  it("classifies a closed index path as a circle command gesture", () => {
    const history = makeCircleHistory();
    const gesture = classifyGesture(history.at(-1)!, { history });

    expect(gesture.type).toBe("circle");
    expect(gesture.confidence).toBeGreaterThan(0.75);
  });
});
