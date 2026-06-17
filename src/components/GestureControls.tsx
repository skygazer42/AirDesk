import { CircleDot, Hand, Lock, MousePointerClick, ScanLine, Waves } from "lucide-react";
import type { AirDeskGesture, GestureType } from "../gestures/types";

interface GestureControlsProps {
  onGesture: (gesture: AirDeskGesture) => void;
}

const controls: Array<{
  type: GestureType;
  label: string;
  icon: typeof MousePointerClick;
  gesture: Partial<AirDeskGesture>;
}> = [
  { type: "pinch", label: "Pinch", icon: MousePointerClick, gesture: { type: "pinch" } },
  { type: "open_palm", label: "Palm", icon: Hand, gesture: { type: "open_palm", delta: { x: 0.12, y: -0.04 } } },
  { type: "two_finger_slide", label: "Slide", icon: Waves, gesture: { type: "two_finger_slide", direction: "right" } },
  { type: "fist", label: "Lock", icon: Lock, gesture: { type: "fist" } },
  { type: "point", label: "Point", icon: ScanLine, gesture: { type: "point", position: { x: 0.72, y: 0.35 } } },
  { type: "circle", label: "Circle", icon: CircleDot, gesture: { type: "circle" } },
];

export function GestureControls({ onGesture }: GestureControlsProps) {
  return (
    <section className="gesture-controls" aria-label="Gesture fallback controls">
      <div>
        <p className="eyebrow">Fallback Controls</p>
        <h2>Gesture Pad</h2>
      </div>
      <div className="gesture-button-grid">
        {controls.map((control) => {
          const Icon = control.icon;
          return (
            <button
              key={control.type}
              type="button"
              className="gesture-button"
              title={control.label}
              onClick={() =>
                onGesture({
                  type: "none",
                  confidence: 1,
                  timestamp: performance.now(),
                  ...control.gesture,
                })
              }
            >
              <Icon size={18} aria-hidden="true" />
              <span>{control.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
