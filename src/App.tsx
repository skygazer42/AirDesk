import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Command, Cpu, Pause, Play, RotateCcw } from "lucide-react";
import { applyGestureToTaskSpace, createInitialTaskSpaceState, type TaskSpaceState } from "./airdesk/taskSpace";
import { agentTasks } from "./airdesk/tasks";
import { CameraPanel } from "./components/CameraPanel";
import { CommandPalette } from "./components/CommandPalette";
import { GestureControls } from "./components/GestureControls";
import { TaskInspector } from "./components/TaskInspector";
import { TaskSpaceCanvas } from "./components/TaskSpaceCanvas";
import type { AirDeskGesture } from "./gestures/types";
import { useHandTracking } from "./hooks/useHandTracking";

const taskIds = agentTasks.map((task) => task.id);
const commandEndpoint = import.meta.env.VITE_AIRDESK_COMMAND_ENDPOINT as string | undefined;

export function App() {
  const tracking = useHandTracking();
  const [spaceState, setSpaceState] = useState<TaskSpaceState>(() => createInitialTaskSpaceState(taskIds));
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [eventLog, setEventLog] = useState<string[]>(["AirDesk booted"]);
  const lastLiveGesture = useRef<{ type: string; timestamp: number }>({ type: "none", timestamp: 0 });

  const focusedTask = useMemo(
    () => agentTasks.find((task) => task.id === spaceState.focusedTaskId) ?? agentTasks[0]!,
    [spaceState.focusedTaskId],
  );

  const applyGesture = useCallback((gesture: AirDeskGesture, source: "camera" | "fallback") => {
    setSpaceState((current) => {
      const next = applyGestureToTaskSpace(current, gesture);
      if (next.effects.some((effect) => effect.type === "open_command_palette")) {
        setIsPaletteOpen(true);
      }
      if (next.effects.length > 0 || gesture.type === "open_palm") {
        setEventLog((items) => [`${source}: ${gesture.type.replaceAll("_", " ")}`, ...items].slice(0, 5));
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const gesture = tracking.gesture;
    if (gesture.type === "none") {
      return;
    }

    const cooldown = gesture.type === "open_palm" ? 60 : 850;
    const last = lastLiveGesture.current;
    if (last.type === gesture.type && gesture.timestamp - last.timestamp < cooldown) {
      return;
    }

    lastLiveGesture.current = { type: gesture.type, timestamp: gesture.timestamp };
    applyGesture(gesture, "camera");
  }, [applyGesture, tracking.gesture]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isCommandShortcut = (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
      if (isCommandShortcut) {
        event.preventDefault();
        setIsPaletteOpen(true);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const resetSpace = () => {
    setSpaceState(createInitialTaskSpaceState(taskIds));
    setEventLog((items) => ["space reset", ...items].slice(0, 5));
  };

  return (
    <main className="app-shell">
      <section className="workspace" aria-label="AirDesk workspace">
        <div className="top-rail">
          <div>
            <p className="eyebrow">Webcam Hand Tracking + AI Command Palette + 3D Task Space</p>
            <h1>AirDesk</h1>
          </div>
          <div className="top-actions">
            <button type="button" className="icon-text-button" onClick={() => setIsPaletteOpen(true)}>
              <Command size={18} aria-hidden="true" />
              <span>Command</span>
            </button>
            <button type="button" className="icon-text-button" onClick={resetSpace}>
              <RotateCcw size={18} aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        <div className="space-stage">
          <TaskSpaceCanvas tasks={agentTasks} state={spaceState} />
          <div className="gesture-status" aria-label="Current gesture status">
            <Cpu size={18} aria-hidden="true" />
            <span>{tracking.gesture.type.replaceAll("_", " ")}</span>
            <strong>{Math.round(tracking.gesture.confidence * 100)}%</strong>
          </div>
        </div>
      </section>

      <section className="side-stack" aria-label="AirDesk controls">
        <CameraPanel
          videoRef={tracking.videoRef}
          status={tracking.status}
          error={tracking.error}
          devices={tracking.devices}
          selectedDeviceId={tracking.selectedDeviceId}
          activeDeviceLabel={tracking.activeDeviceLabel}
          landmarks={tracking.landmarks}
          gesture={tracking.gesture}
          onStart={() => void tracking.start()}
          onStop={tracking.stop}
          onSelectDevice={tracking.selectDevice}
          onRefreshDevices={() => void tracking.refreshDevices()}
        />

        <GestureControls onGesture={(gesture) => applyGesture(gesture, "fallback")} />

        <TaskInspector task={focusedTask} selectedTaskId={spaceState.selectedTaskId} />

        <section className="event-panel" aria-label="Recent events">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">Agent Trace</p>
              <h2>Recent Events</h2>
            </div>
            {spaceState.isPaused ? <Pause size={18} aria-label="Locked" /> : <Play size={18} aria-label="Live" />}
          </div>
          <div className="event-list">
            {eventLog.map((item, index) => (
              <p key={`${item}-${index}`}>{item}</p>
            ))}
          </div>
        </section>
      </section>

      <CommandPalette
        isOpen={isPaletteOpen}
        endpoint={commandEndpoint}
        activeTask={focusedTask}
        onClose={() => setIsPaletteOpen(false)}
      />
    </main>
  );
}
