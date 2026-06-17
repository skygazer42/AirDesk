import { describe, expect, it } from "vitest";
import { getCameraAccessIssue, getCameraErrorMessage, getCameraSourceNote } from "./cameraSupport";

describe("camera support diagnostics", () => {
  it("explains why camera APIs are missing on an insecure network origin", () => {
    const issue = getCameraAccessIssue({
      isSecureContext: false,
      protocol: "http:",
      hostname: "192.168.3.6",
      hasMediaDevices: false,
      hasGetUserMedia: false,
    });

    expect(issue).toContain("http://localhost:4174");
    expect(issue).toContain("HTTPS");
  });

  it("does not block localhost even when protocol is http", () => {
    const issue = getCameraAccessIssue({
      isSecureContext: true,
      protocol: "http:",
      hostname: "localhost",
      hasMediaDevices: true,
      hasGetUserMedia: true,
    });

    expect(issue).toBeNull();
  });

  it("normalizes permission denial into an actionable message", () => {
    const message = getCameraErrorMessage(new DOMException("Permission denied", "NotAllowedError"));

    expect(message).toContain("permission");
    expect(message).toContain("browser");
  });

  it("normalizes missing devices into a physical camera message", () => {
    const message = getCameraErrorMessage(new DOMException("No camera", "NotFoundError"));

    expect(message).toContain("No camera was found");
    expect(message).toContain("same machine");
  });

  it("normalizes busy devices into an app conflict message", () => {
    const message = getCameraErrorMessage(new DOMException("Could not start", "NotReadableError"));

    expect(message).toContain("already using");
  });

  it("preserves string errors thrown by third-party libraries", () => {
    const message = getCameraErrorMessage("failed to load wasm");

    expect(message).toBe("failed to load wasm");
  });

  it("extracts message fields from non-Error objects", () => {
    const message = getCameraErrorMessage({ message: "model fetch failed" });

    expect(message).toBe("model fetch failed");
  });

  it("shows a ready note when localhost camera APIs are available", () => {
    const message = getCameraSourceNote({
      activeDeviceLabel: null,
      deviceCount: 0,
      status: "idle",
      environment: {
        isSecureContext: true,
        protocol: "http:",
        hostname: "localhost",
        hasMediaDevices: true,
        hasGetUserMedia: true,
      },
    });

    expect(message).toContain("Ready on localhost");
    expect(message).toContain("press Start");
  });

  it("shows detected camera count before a source is active", () => {
    const message = getCameraSourceNote({
      activeDeviceLabel: null,
      deviceCount: 2,
      status: "idle",
      environment: {
        isSecureContext: true,
        protocol: "http:",
        hostname: "localhost",
        hasMediaDevices: true,
        hasGetUserMedia: true,
      },
    });

    expect(message).toContain("Detected 2 camera sources");
    expect(message).toContain("external camera");
  });

  it("prioritizes the active camera label once a stream starts", () => {
    const message = getCameraSourceNote({
      activeDeviceLabel: "USB Camera",
      deviceCount: 2,
      status: "camera_ready",
      environment: {
        isSecureContext: true,
        protocol: "http:",
        hostname: "localhost",
        hasMediaDevices: true,
        hasGetUserMedia: true,
      },
    });

    expect(message).toBe("Using USB Camera");
  });
});
