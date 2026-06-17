export type AgentTaskStatus = "running" | "ready" | "blocked" | "done";

export interface AgentTask {
  id: string;
  title: string;
  agent: string;
  status: AgentTaskStatus;
  artifact: string;
  file: string;
  web: string;
  progress: number;
  logs: string[];
}

export const agentTasks: AgentTask[] = [
  {
    id: "capture",
    title: "Camera Calibration",
    agent: "Vision Scout",
    status: "running",
    artifact: "21-point landmark stream",
    file: "src/gestures/recognizer.ts",
    web: "mediapipe hand landmarker",
    progress: 72,
    logs: ["camera stream armed", "landmark smoothing active", "pinch threshold tuned"],
  },
  {
    id: "research",
    title: "Interaction Contract",
    agent: "UX Analyst",
    status: "ready",
    artifact: "gesture-to-command map",
    file: "src/airdesk/taskSpace.ts",
    web: "local command endpoint",
    progress: 56,
    logs: ["fist lock mapped", "circle opens palette", "keyboard fallbacks registered"],
  },
  {
    id: "prototype",
    title: "3D Task Space",
    agent: "Spatial Builder",
    status: "running",
    artifact: "Three.js desk deck",
    file: "src/components/TaskSpaceCanvas.tsx",
    web: "task card renderer",
    progress: 64,
    logs: ["card textures baked", "focus rail animated", "canvas pixel probe ready"],
  },
  {
    id: "review",
    title: "Artifact Review",
    agent: "Reviewer",
    status: "blocked",
    artifact: "agent output bundle",
    file: "docs/plans/airdesk-mvp.md",
    web: "artifact browser",
    progress: 38,
    logs: ["needs local agent endpoint", "fallback response available", "awaiting command"],
  },
  {
    id: "ship",
    title: "Demo Runbook",
    agent: "Release Pilot",
    status: "ready",
    artifact: "webcam demo script",
    file: "README.md",
    web: "localhost preview",
    progress: 45,
    logs: ["start camera", "draw circle", "pinch active card"],
  },
];
