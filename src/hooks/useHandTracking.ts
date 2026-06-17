import { useCallback, useEffect, useRef, useState } from "react";
import { FilesetResolver, HandLandmarker } from "@mediapipe/tasks-vision";
import { getCameraAccessIssue, getCameraErrorMessage } from "../camera/cameraSupport";
import { classifyGesture } from "../gestures/recognizer";
import type { AirDeskGesture, HandLandmark } from "../gestures/types";

const wasmBaseUrl = "/vendor/mediapipe/wasm";
const handModelUrl = "/vendor/mediapipe/models/hand_landmarker.task";

type TrackingStatus = "idle" | "loading" | "camera_ready" | "tracking" | "error";

export interface HandTrackingState {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  status: TrackingStatus;
  error: string | null;
  devices: MediaDeviceInfo[];
  selectedDeviceId: string;
  activeDeviceLabel: string | null;
  landmarks: HandLandmark[];
  gesture: AirDeskGesture;
  start: () => Promise<void>;
  stop: () => void;
  refreshDevices: () => Promise<void>;
  selectDevice: (deviceId: string) => void;
}

const idleGesture: AirDeskGesture = {
  type: "none",
  confidence: 0,
  timestamp: 0,
};

export function useHandTracking(): HandTrackingState {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const landmarkerRef = useRef<HandLandmarker | null>(null);
  const frameRef = useRef<number | null>(null);
  const previousRef = useRef<HandLandmark[] | undefined>(undefined);
  const historyRef = useRef<HandLandmark[][]>([]);
  const [status, setStatus] = useState<TrackingStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState("");
  const [activeDeviceLabel, setActiveDeviceLabel] = useState<string | null>(null);
  const [landmarks, setLandmarks] = useState<HandLandmark[]>([]);
  const [gesture, setGesture] = useState<AirDeskGesture>(idleGesture);

  const releaseCamera = useCallback(() => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }

    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    previousRef.current = undefined;
    historyRef.current = [];
    setActiveDeviceLabel(null);
  }, []);

  const stop = useCallback(() => {
    releaseCamera();
    setLandmarks([]);
    setGesture(idleGesture);
    setError(null);
    setStatus("idle");
  }, [releaseCamera]);

  const refreshDevices = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) {
      setDevices([]);
      return;
    }

    const nextDevices = (await navigator.mediaDevices.enumerateDevices()).filter((device) => device.kind === "videoinput");
    setDevices(nextDevices);
  }, []);

  const selectDevice = useCallback((deviceId: string) => {
    setSelectedDeviceId(deviceId);
  }, []);

  const detectFrame = useCallback(() => {
    const video = videoRef.current;
    const landmarker = landmarkerRef.current;

    if (!video || !landmarker || video.readyState < HTMLMediaElement.HAVE_CURRENT_DATA) {
      frameRef.current = requestAnimationFrame(detectFrame);
      return;
    }

    let results: ReturnType<HandLandmarker["detectForVideo"]>;
    try {
      results = landmarker.detectForVideo(video, performance.now());
    } catch (caught) {
      setError(`Camera preview is live, but hand tracking failed: ${getCameraErrorMessage(caught)}. Press Stop, then Start to retry.`);
      setStatus("camera_ready");
      return;
    }

    const nextLandmarks = (results.landmarks[0] ?? []) as HandLandmark[];

    if (nextLandmarks.length === 21) {
      historyRef.current = [...historyRef.current.slice(-20), nextLandmarks];
      const options = {
        history: historyRef.current,
        now: performance.now(),
      };
      const nextGesture = previousRef.current
        ? classifyGesture(nextLandmarks, { ...options, previous: previousRef.current })
        : classifyGesture(nextLandmarks, options);
      previousRef.current = nextLandmarks;
      setLandmarks(nextLandmarks);
      setGesture(nextGesture);
      setStatus("tracking");
    } else {
      setLandmarks([]);
      setGesture(idleGesture);
      setStatus("camera_ready");
    }

    frameRef.current = requestAnimationFrame(detectFrame);
  }, []);

  const start = useCallback(async () => {
    setError(null);
    setStatus("loading");

    try {
      const accessIssue = getCameraAccessIssue({
        isSecureContext: window.isSecureContext,
        protocol: window.location.protocol,
        hostname: window.location.hostname,
        hasMediaDevices: Boolean(navigator.mediaDevices),
        hasGetUserMedia: typeof navigator.mediaDevices?.getUserMedia === "function",
      });

      if (accessIssue) {
        throw new Error(accessIssue);
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: createVideoConstraints(selectedDeviceId),
        audio: false,
      });
      streamRef.current = stream;
      const videoTrack = stream.getVideoTracks()[0];
      setActiveDeviceLabel(videoTrack?.label || "Camera stream active");

      const video = videoRef.current;
      if (!video) {
        throw new Error("Camera preview is not mounted.");
      }

      video.srcObject = stream;
      await video.play();
      setStatus("camera_ready");
      void refreshDevices();
    } catch (caught) {
      releaseCamera();
      setLandmarks([]);
      setGesture(idleGesture);
      setError(getCameraErrorMessage(caught));
      setStatus("error");
      return;
    }

    try {
      if (!landmarkerRef.current) {
        const vision = await FilesetResolver.forVisionTasks(wasmBaseUrl);
        landmarkerRef.current = await createHandLandmarker(vision);
      }

      frameRef.current = requestAnimationFrame(detectFrame);
    } catch (caught) {
      setLandmarks([]);
      setGesture(idleGesture);
      setError(`Camera preview is live, but hand tracking failed: ${getCameraErrorMessage(caught)}. Press Stop, then Start to retry.`);
      setStatus("camera_ready");
    }
  }, [detectFrame, refreshDevices, releaseCamera, selectedDeviceId]);

  useEffect(() => {
    void refreshDevices();
  }, [refreshDevices]);

  useEffect(() => stop, [stop]);

  return {
    videoRef,
    status,
    error,
    devices,
    selectedDeviceId,
    activeDeviceLabel,
    landmarks,
    gesture,
    start,
    stop,
    refreshDevices,
    selectDevice,
  };
}

function createVideoConstraints(deviceId: string): MediaTrackConstraints {
  return {
    ...(deviceId ? { deviceId: { exact: deviceId } } : { facingMode: "user" }),
    width: { ideal: 1280 },
    height: { ideal: 720 },
  };
}

async function createHandLandmarker(vision: Awaited<ReturnType<typeof FilesetResolver.forVisionTasks>>) {
  const sharedOptions = {
    runningMode: "VIDEO" as const,
    numHands: 1,
  };

  try {
    return await HandLandmarker.createFromOptions(vision, {
      ...sharedOptions,
      baseOptions: {
        modelAssetPath: handModelUrl,
        delegate: "GPU",
      },
    });
  } catch {
    return HandLandmarker.createFromOptions(vision, {
      ...sharedOptions,
      baseOptions: {
        modelAssetPath: handModelUrl,
        delegate: "CPU",
      },
    });
  }
}
