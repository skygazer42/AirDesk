import { describe, expect, it } from "vitest";
import { applyGestureToTaskSpace, createInitialTaskSpaceState } from "./taskSpace";
import type { AirDeskGesture } from "../gestures/types";

const taskIds = ["capture", "research", "prototype", "ship"];

describe("task space gesture controls", () => {
  it("selects the focused task when a pinch arrives", () => {
    const state = createInitialTaskSpaceState(taskIds);
    const next = applyGestureToTaskSpace(state, gesture({ type: "pinch" }));

    expect(next.selectedTaskId).toBe("capture");
    expect(next.effects).toContainEqual({ type: "select_task", taskId: "capture" });
  });

  it("rotates the 3D desktop from palm movement", () => {
    const state = createInitialTaskSpaceState(taskIds);
    const next = applyGestureToTaskSpace(state, gesture({ type: "open_palm", delta: { x: 0.15, y: -0.1 } }));

    expect(next.rotation.y).toBeGreaterThan(state.rotation.y);
    expect(next.rotation.x).toBeLessThan(state.rotation.x);
  });

  it("moves focus to the next task on a two-finger slide", () => {
    const state = createInitialTaskSpaceState(taskIds);
    const next = applyGestureToTaskSpace(state, gesture({ type: "two_finger_slide", direction: "right" }));

    expect(next.focusedTaskId).toBe("research");
    expect(next.effects).toContainEqual({ type: "focus_task", taskId: "research" });
  });

  it("pauses gesture motion after a fist lock", () => {
    const paused = applyGestureToTaskSpace(createInitialTaskSpaceState(taskIds), gesture({ type: "fist" }));
    const afterPalm = applyGestureToTaskSpace(paused, gesture({ type: "open_palm", delta: { x: 0.2, y: 0.2 } }));

    expect(paused.isPaused).toBe(true);
    expect(afterPalm.rotation).toEqual(paused.rotation);
  });

  it("focuses a task from a pointing position", () => {
    const state = createInitialTaskSpaceState(taskIds);
    const next = applyGestureToTaskSpace(state, gesture({ type: "point", position: { x: 0.78, y: 0.3 } }));

    expect(next.focusedTaskId).toBe("ship");
  });

  it("opens the command palette when the user draws a circle", () => {
    const state = createInitialTaskSpaceState(taskIds);
    const next = applyGestureToTaskSpace(state, gesture({ type: "circle" }));

    expect(next.isCommandPaletteOpen).toBe(true);
    expect(next.effects).toContainEqual({ type: "open_command_palette" });
  });
});

function gesture(overrides: Partial<AirDeskGesture>): AirDeskGesture {
  return {
    type: "none",
    confidence: 1,
    timestamp: 1000,
    ...overrides,
  };
}
