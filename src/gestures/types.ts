export interface HandLandmark {
  x: number;
  y: number;
  z?: number;
}

export type GestureDirection = "left" | "right" | "up" | "down";

export type GestureType = "none" | "pinch" | "fist" | "point" | "open_palm" | "two_finger_slide" | "circle";

export interface AirDeskGesture {
  type: GestureType;
  confidence: number;
  timestamp: number;
  position?: { x: number; y: number };
  delta?: { x: number; y: number };
  direction?: GestureDirection;
}

export interface GestureRecognitionOptions {
  previous?: HandLandmark[];
  history?: HandLandmark[][];
  now?: number;
}
