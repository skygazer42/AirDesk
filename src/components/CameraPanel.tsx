import { Camera, CameraOff, Hand, RadioTower, RefreshCw } from "lucide-react";
import { useEffect, useRef } from "react";
import { getCameraSourceNote } from "../camera/cameraSupport";
import type { AirDeskGesture, HandLandmark } from "../gestures/types";

interface CameraPanelProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  status: string;
  error: string | null;
  devices: MediaDeviceInfo[];
  selectedDeviceId: string;
  activeDeviceLabel: string | null;
  landmarks: HandLandmark[];
  gesture: AirDeskGesture;
  onStart: () => void;
  onStop: () => void;
  onSelectDevice: (deviceId: string) => void;
  onRefreshDevices: () => void;
}

const connections: Array<[number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [3, 4],
  [0, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [5, 9],
  [9, 10],
  [10, 11],
  [11, 12],
  [9, 13],
  [13, 14],
  [14, 15],
  [15, 16],
  [13, 17],
  [17, 18],
  [18, 19],
  [19, 20],
  [0, 17],
];

export function CameraPanel({
  videoRef,
  status,
  error,
  devices,
  selectedDeviceId,
  activeDeviceLabel,
  landmarks,
  gesture,
  onStart,
  onStop,
  onSelectDevice,
  onRefreshDevices,
}: CameraPanelProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isActive = status === "tracking" || status === "camera_ready" || status === "loading";
  const sourceNote = getCameraSourceNote({
    activeDeviceLabel,
    deviceCount: devices.length,
    status,
    environment: {
      isSecureContext: window.isSecureContext,
      protocol: window.location.protocol,
      hostname: window.location.hostname,
      hasMediaDevices: Boolean(navigator.mediaDevices),
      hasGetUserMedia: typeof navigator.mediaDevices?.getUserMedia === "function",
    },
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video) {
      return;
    }

    const context = canvas.getContext("2d");
    if (!context) {
      return;
    }

    const width = video.clientWidth || 640;
    const height = video.clientHeight || 360;
    const pixelRatio = window.devicePixelRatio || 1;
    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    context.clearRect(0, 0, width, height);

    if (landmarks.length !== 21) {
      return;
    }

    context.save();
    context.scale(-1, 1);
    context.translate(-width, 0);
    context.lineWidth = 2;
    context.strokeStyle = "oklch(78% 0.17 136)";
    context.fillStyle = "oklch(88% 0.16 96)";

    for (const [from, to] of connections) {
      const start = landmarks[from];
      const end = landmarks[to];
      if (!start || !end) {
        continue;
      }

      context.beginPath();
      context.moveTo(start.x * width, start.y * height);
      context.lineTo(end.x * width, end.y * height);
      context.stroke();
    }

    for (const point of landmarks) {
      context.beginPath();
      context.arc(point.x * width, point.y * height, 4.5, 0, Math.PI * 2);
      context.fill();
    }

    context.restore();
  }, [landmarks, videoRef]);

  return (
    <section className="camera-panel" aria-label="Camera hand tracking">
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Input Layer</p>
          <h2>Hand Landmarker</h2>
        </div>
        <div className={`tracking-pill tracking-pill--${status}`}>
          <RadioTower size={16} aria-hidden="true" />
          <span>{status.replace("_", " ")}</span>
        </div>
      </div>

      <div className="camera-frame">
        <video ref={videoRef} className="camera-video" playsInline muted />
        <canvas ref={canvasRef} className="landmark-overlay" aria-hidden="true" />
        <div className="camera-reticle" aria-hidden="true" />
        {landmarks.length === 0 ? (
          <div className="camera-empty">
            <Hand size={24} aria-hidden="true" />
            <span>{isActive ? "Waiting for hand" : "Camera idle"}</span>
          </div>
        ) : null}
      </div>

      <div className="camera-footer">
        <div>
          <span className="metric-label">Gesture</span>
          <strong>{gesture.type.replaceAll("_", " ")}</strong>
        </div>
        <div>
          <span className="metric-label">Confidence</span>
          <strong>{Math.round(gesture.confidence * 100)}%</strong>
        </div>
        <button type="button" className="icon-text-button" onClick={isActive ? onStop : onStart}>
          {isActive ? <CameraOff size={18} aria-hidden="true" /> : <Camera size={18} aria-hidden="true" />}
          <span>{isActive ? "Stop" : "Start"}</span>
        </button>
      </div>

      <div className="camera-source-row">
        <label htmlFor="camera-source">Camera source</label>
        <select
          id="camera-source"
          value={selectedDeviceId}
          disabled={isActive}
          onChange={(event) => onSelectDevice(event.target.value)}
        >
          <option value="">Default camera</option>
          {devices.map((device, index) => (
            <option key={device.deviceId || `camera-${index}`} value={device.deviceId}>
              {device.label || `Camera ${index + 1}`}
            </option>
          ))}
        </select>
        <button
          type="button"
          className="icon-button"
          title="Scan cameras"
          aria-label="Scan cameras"
          onClick={onRefreshDevices}
        >
          <RefreshCw size={18} aria-hidden="true" />
        </button>
      </div>

      <p className="camera-source-note">{sourceNote}</p>

      {error ? <p className="camera-error">{error}</p> : null}
    </section>
  );
}
