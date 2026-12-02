export type GlassesStyleId =
  | "wayfarer"
  | "aviator"
  | "round"
  | "cateye"
  | "rimless";

export interface GlassesConfig {
  style: GlassesStyleId;
  frameColor: string;
  frameMetalness: number;
  frameRoughness: number;
  lensColor: string;
  lensOpacity: number;
}

export type WebcamStatus =
  | "idle"
  | "requesting"
  | "ready"
  | "denied"
  | "unavailable"
  | "error";

export type TrackerStatus = "idle" | "loading" | "ready" | "error";

export interface VideoDimensions {
  width: number;
  height: number;
}

export interface HeadPose {
  detected: boolean;
  /** Camera-space head center [x, y, z] in MediaPipe metric centimeters. */
  position: [number, number, number];
  /** Camera-space orientation unit quaternion [x, y, z, w]. */
  quaternion: [number, number, number, number];
  /** Combined rigid + anatomical temple-width scale multiplier. */
  scale: number;
  /** Column-major 4x4 rigid+scale matrix ready for Three.js Object3D. */
  matrix: Float32Array;
  /** Performance timestamp (ms) of the last valid detection. */
  timestampMs: number;
}
