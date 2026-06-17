export interface CameraAccessEnvironment {
  isSecureContext: boolean;
  protocol: string;
  hostname: string;
  hasMediaDevices: boolean;
  hasGetUserMedia: boolean;
}

export interface CameraSourceNoteInput {
  activeDeviceLabel: string | null;
  deviceCount: number;
  status: string;
  environment: CameraAccessEnvironment;
}

export function getCameraAccessIssue(environment: CameraAccessEnvironment): string | null {
  if (!environment.isSecureContext || !environment.hasMediaDevices || !environment.hasGetUserMedia) {
    if (environment.protocol === "http:" && !isLoopbackHost(environment.hostname)) {
      return "Camera access is blocked on plain HTTP network URLs. Open http://localhost:4174 on the same machine, or serve AirDesk over HTTPS. The camera must be connected to the browser machine, not just the dev server.";
    }

    return "This browser does not expose camera access here. Use a modern Chromium/Safari/Firefox browser with camera permissions enabled.";
  }

  return null;
}

export function getCameraErrorMessage(caught: unknown): string {
  if (caught instanceof DOMException) {
    switch (caught.name) {
      case "NotAllowedError":
      case "SecurityError":
        return "Camera permission was blocked by the browser. Enable camera permission for this site, then press Start again.";
      case "NotFoundError":
      case "DevicesNotFoundError":
        return "No camera was found. Connect a camera to the same machine running this browser, then press Start again.";
      case "NotReadableError":
      case "TrackStartError":
        return "The camera is already using another app or the device could not start. Close other camera apps and retry.";
      case "OverconstrainedError":
      case "ConstraintNotSatisfiedError":
        return "The selected camera could not satisfy the requested video settings. Choose another camera or retry with the default source.";
      default:
        return caught.message || "Unable to start hand tracking.";
    }
  }

  if (caught instanceof Error) {
    return caught.message || caught.name || "Unable to start hand tracking.";
  }

  if (typeof caught === "string") {
    return caught || "Unable to start hand tracking.";
  }

  if (isMessageLike(caught)) {
    return caught.message;
  }

  return "Unable to start hand tracking.";
}

export function getCameraSourceNote(input: CameraSourceNoteInput): string {
  if (input.activeDeviceLabel) {
    return `Using ${input.activeDeviceLabel}`;
  }

  const accessIssue = getCameraAccessIssue(input.environment);
  if (accessIssue) {
    return accessIssue;
  }

  if (input.status === "error") {
    return "Fix the camera issue above, then press Start again.";
  }

  if (input.deviceCount > 0) {
    const sourceLabel = input.deviceCount === 1 ? "camera source" : "camera sources";
    return `Detected ${input.deviceCount} ${sourceLabel}. Select the external camera if needed, then press Start.`;
  }

  return `Ready on ${input.environment.hostname || "this secure origin"}; press Start and allow camera permission.`;
}

export function isLoopbackHost(hostname: string): boolean {
  return hostname === "localhost" || hostname === "127.0.0.1" || hostname === "::1";
}

function isMessageLike(value: unknown): value is { message: string } {
  return Boolean(
    value &&
      typeof value === "object" &&
      "message" in value &&
      typeof (value as { message?: unknown }).message === "string" &&
      (value as { message: string }).message.length > 0,
  );
}
