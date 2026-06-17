import type { AirDeskGesture, GestureDirection } from "../gestures/types";

export interface TaskSpaceState {
  taskIds: string[];
  focusedIndex: number;
  focusedTaskId: string;
  selectedTaskId: string | null;
  rotation: { x: number; y: number };
  isPaused: boolean;
  isCommandPaletteOpen: boolean;
  effects: TaskSpaceEffect[];
}

export type TaskSpaceEffect =
  | { type: "select_task"; taskId: string }
  | { type: "focus_task"; taskId: string }
  | { type: "open_command_palette" }
  | { type: "pause" }
  | { type: "resume" };

export function createInitialTaskSpaceState(taskIds: string[]): TaskSpaceState {
  const ids = taskIds.length > 0 ? [...taskIds] : ["empty"];

  return {
    taskIds: ids,
    focusedIndex: 0,
    focusedTaskId: ids[0]!,
    selectedTaskId: null,
    rotation: { x: -0.08, y: 0.18 },
    isPaused: false,
    isCommandPaletteOpen: false,
    effects: [],
  };
}

export function applyGestureToTaskSpace(state: TaskSpaceState, gesture: AirDeskGesture): TaskSpaceState {
  const base = { ...state, effects: [] };

  if (gesture.type === "fist") {
    return {
      ...base,
      isPaused: !state.isPaused,
      effects: [{ type: state.isPaused ? "resume" : "pause" }],
    };
  }

  if (state.isPaused) {
    return base;
  }

  switch (gesture.type) {
    case "pinch":
      return {
        ...base,
        selectedTaskId: state.focusedTaskId,
        effects: [{ type: "select_task", taskId: state.focusedTaskId }],
      };
    case "open_palm":
      return {
        ...base,
        rotation: {
          x: clamp(state.rotation.x + (gesture.delta?.y ?? 0) * 1.2, -0.75, 0.65),
          y: clamp(state.rotation.y + (gesture.delta?.x ?? 0) * 1.65, -0.95, 0.95),
        },
      };
    case "two_finger_slide":
      return focusByIndex(base, state.focusedIndex + slideStep(gesture.direction));
    case "point":
      return focusByPosition(base, gesture.position?.x ?? 0.5);
    case "circle":
      return {
        ...base,
        isCommandPaletteOpen: true,
        effects: [{ type: "open_command_palette" }],
      };
    default:
      return base;
  }
}

function focusByPosition(state: TaskSpaceState, x: number): TaskSpaceState {
  const nextIndex = clamp(Math.floor(clamp(x, 0, 0.999) * state.taskIds.length), 0, state.taskIds.length - 1);
  return focusByIndex(state, nextIndex);
}

function focusByIndex(state: TaskSpaceState, requestedIndex: number): TaskSpaceState {
  const nextIndex = wrapIndex(requestedIndex, state.taskIds.length);
  const taskId = state.taskIds[nextIndex]!;

  if (taskId === state.focusedTaskId) {
    return state;
  }

  return {
    ...state,
    focusedIndex: nextIndex,
    focusedTaskId: taskId,
    effects: [{ type: "focus_task", taskId }],
  };
}

function slideStep(direction: GestureDirection | undefined): number {
  if (direction === "left" || direction === "up") {
    return -1;
  }

  return 1;
}

function wrapIndex(index: number, length: number): number {
  return ((index % length) + length) % length;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
