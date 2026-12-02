import { Matrix4, Quaternion, Vector3 } from "three";
import type { HeadPose } from "../types/glasses.ts";

/** Vertical FOV (degrees) used by MediaPipe FaceLandmarker's internal camera frustum. */
export const MEDIAPIPE_CAMERA_FOV_DEG = 63;

/** Canonical nose-bridge (nasion) offset [x, y, z] in MediaPipe metric centimeters. */
export const CANONICAL_NOSE_BRIDGE_CM: readonly [number, number, number] = [
  0, 2.8, 6.5,
];

/** MediaPipe 478-mesh landmark indices used for anatomical width calibration. */
export const FACE_LANDMARK_INDEX = {
  NOSE_BRIDGE: 168,
  LEFT_EYE_OUTER: 33,
  RIGHT_EYE_OUTER: 263,
  LEFT_TEMPLE: 127,
  RIGHT_TEMPLE: 356,
} as const;

const CANONICAL_TEMPLE_TO_EYE_RATIO = 1.52;
const MAX_LOST_GAP_MS = 300;

export interface RawPose {
  position: [number, number, number];
  quaternion: [number, number, number, number];
  scale: number;
}

export interface MinimalLandmark {
  x: number;
  y: number;
  z: number;
}

/**
 * Adjusts the Three.js PerspectiveCamera vertical FOV so its projection matches a
 * CSS `object-fit: cover` video element across any viewport aspect ratio.
 */
export function computeCoverCameraFov(
  videoAspect: number,
  viewportAspect: number,
  baseVerticalFovDeg: number = MEDIAPIPE_CAMERA_FOV_DEG,
): number {
  if (
    !Number.isFinite(videoAspect) ||
    !Number.isFinite(viewportAspect) ||
    videoAspect <= 0 ||
    viewportAspect <= 0
  ) {
    return baseVerticalFovDeg;
  }

  // When viewport is narrower/taller than video, height fits 1:1 and sides crop.
  if (viewportAspect <= videoAspect) {
    return baseVerticalFovDeg;
  }

  // When viewport is wider than video, width fits 1:1 and top/bottom crop.
  const halfRad = (baseVerticalFovDeg * Math.PI) / 360;
  const croppedHalfTan = Math.tan(halfRad) * (videoAspect / viewportAspect);
  return (2 * Math.atan(croppedHalfTan) * 180) / Math.PI;
}

/**
 * Decomposes MediaPipe's 4x4 facialTransformationMatrix into camera-space
 * position, unit quaternion, and uniform scale.
 *
 * When `mirrored` is true (selfie mirror view), applies similarity reflection
 * M' = S_x * M * S_x (det = +1) so X translation, yaw, and roll mirror naturally
 * without inverting triangle winding or surface normals.
 */
export function decomposeFacialMatrix(
  matrixData: ArrayLike<number>,
  mirrored: boolean = true,
): RawPose | null {
  if (!matrixData || matrixData.length < 16) return null;
  for (let i = 0; i < 16; i++) {
    if (!Number.isFinite(matrixData[i])) return null;
  }

  const mat = new Matrix4();
  const looksRowMajor =
    Math.abs(matrixData[3]) +
      Math.abs(matrixData[7]) +
      Math.abs(matrixData[11]) >
      0.01 &&
    Math.abs(matrixData[12]) +
      Math.abs(matrixData[13]) +
      Math.abs(matrixData[14]) <
      1e-4;

  if (looksRowMajor) {
    mat.set(
      matrixData[0],
      matrixData[1],
      matrixData[2],
      matrixData[3],
      matrixData[4],
      matrixData[5],
      matrixData[6],
      matrixData[7],
      matrixData[8],
      matrixData[9],
      matrixData[10],
      matrixData[11],
      matrixData[12],
      matrixData[13],
      matrixData[14],
      matrixData[15],
    );
  } else {
    mat.fromArray(matrixData);
  }

  if (mirrored) {
    // Conjugate by diag(-1, 1, 1, 1): negate entries where (row === 0) !== (col === 0).
    const e = mat.elements;
    e[1] = -e[1];
    e[2] = -e[2];
    e[3] = -e[3];
    e[4] = -e[4];
    e[8] = -e[8];
    e[12] = -e[12];
  }

  const pos = new Vector3();
  const quat = new Quaternion();
  const scl = new Vector3();
  mat.decompose(pos, quat, scl);
  quat.normalize();

  const uniformScale = (Math.abs(scl.x) + Math.abs(scl.y) + Math.abs(scl.z)) / 3;
  if (!Number.isFinite(uniformScale) || uniformScale <= 0) return null;

  return {
    position: [pos.x, pos.y, pos.z],
    quaternion: [quat.x, quat.y, quat.z, quat.w],
    scale: uniformScale,
  };
}

/**
 * Estimates a subtle anatomical temple-width multiplier near frontal pose so broad
 * or narrow faces get proportional frame width without foreshortening during yaw turns.
 */
export function estimateFrontalTempleFactor(
  landmarks: readonly MinimalLandmark[],
  videoAspect: number = 16 / 9,
): number | null {
  if (landmarks.length <= FACE_LANDMARK_INDEX.RIGHT_TEMPLE) return null;

  const nose = landmarks[FACE_LANDMARK_INDEX.NOSE_BRIDGE];
  const leftTemple = landmarks[FACE_LANDMARK_INDEX.LEFT_TEMPLE];
  const rightTemple = landmarks[FACE_LANDMARK_INDEX.RIGHT_TEMPLE];
  const leftEye = landmarks[FACE_LANDMARK_INDEX.LEFT_EYE_OUTER];
  const rightEye = landmarks[FACE_LANDMARK_INDEX.RIGHT_EYE_OUTER];

  const templeMidX = (leftTemple.x + rightTemple.x) * 0.5;
  const templeSpan2DX = Math.abs(rightTemple.x - leftTemple.x);
  if (templeSpan2DX < 1e-3) return null;

  // Skip calibration update when head yaw shifts nose away from temple midpoint.
  const yawAsymmetry = Math.abs(nose.x - templeMidX) / templeSpan2DX;
  if (yawAsymmetry > 0.12) return null;

  const dist3D = (a: MinimalLandmark, b: MinimalLandmark) => {
    const dx = (a.x - b.x) * videoAspect;
    const dy = a.y - b.y;
    const dz = (a.z - b.z) * videoAspect;
    return Math.hypot(dx, dy, dz);
  };

  const templeDist = dist3D(leftTemple, rightTemple);
  const eyeDist = dist3D(leftEye, rightEye);
  if (eyeDist < 1e-4) return null;

  const ratio = (templeDist / eyeDist) / CANONICAL_TEMPLE_TO_EYE_RATIO;
  return Math.min(1.12, Math.max(0.9, ratio));
}

function expSmoothingAlpha(dtSec: number, cutoffHz: number): number {
  if (dtSec <= 0 || cutoffHz <= 0) return 1;
  const tau = 1 / (2 * Math.PI * cutoffHz);
  return 1 / (1 + tau / dtSec);
}

export function createEmptyHeadPose(): HeadPose {
  const identity = new Float32Array(16);
  identity[0] = 1;
  identity[5] = 1;
  identity[10] = 1;
  identity[15] = 1;
  return {
    detected: false,
    position: [0, 0, -50],
    quaternion: [0, 0, 0, 1],
    scale: 1,
    matrix: identity,
    timestampMs: 0,
  };
}

export interface PoseSmootherOptions {
  minCutoffHz?: number;
  betaPosition?: number;
  betaRotation?: number;
  scaleCutoffHz?: number;
}

/**
 * Frame-rate-independent velocity-adaptive exponential smoother (1€-style)
 * for 6-DoF rigid head pose. Eliminates micro-jitter at rest while keeping
 * rapid head turns lag-free.
 */
export class PoseSmoother {
  private readonly minCutoffHz: number;
  private readonly betaPosition: number;
  private readonly betaRotation: number;
  private readonly scaleCutoffHz: number;

  private initialized = false;
  private lastTimestampMs = 0;
  private anatomicalFactor = 1;

  private readonly pos = new Vector3();
  private readonly quat = new Quaternion();
  private scale = 1;

  private readonly tmpTargetPos = new Vector3();
  private readonly tmpTargetQuat = new Quaternion();
  private readonly tmpScaleVec = new Vector3();
  private readonly tmpMat = new Matrix4();
  private readonly outMatrix = new Float32Array(16);

  constructor(options: PoseSmootherOptions = {}) {
    this.minCutoffHz = options.minCutoffHz ?? 1.8;
    this.betaPosition = options.betaPosition ?? 0.35;
    this.betaRotation = options.betaRotation ?? 1.6;
    this.scaleCutoffHz = options.scaleCutoffHz ?? 1.2;
  }

  reset(): void {
    this.initialized = false;
    this.lastTimestampMs = 0;
  }

  update(
    raw: RawPose,
    timestampMs: number,
    frontalTempleFactor: number | null = null,
  ): HeadPose {
    this.tmpTargetPos.set(raw.position[0], raw.position[1], raw.position[2]);
    this.tmpTargetQuat
      .set(
        raw.quaternion[0],
        raw.quaternion[1],
        raw.quaternion[2],
        raw.quaternion[3],
      )
      .normalize();

    const gapMs = timestampMs - this.lastTimestampMs;
    const shouldSnap = !this.initialized || gapMs <= 0 || gapMs > MAX_LOST_GAP_MS;

    if (frontalTempleFactor !== null) {
      this.anatomicalFactor = this.initialized
        ? this.anatomicalFactor + (frontalTempleFactor - this.anatomicalFactor) * 0.15
        : frontalTempleFactor;
    }

    const targetScale = raw.scale * this.anatomicalFactor;

    if (shouldSnap) {
      this.pos.copy(this.tmpTargetPos);
      this.quat.copy(this.tmpTargetQuat);
      this.scale = targetScale;
      this.initialized = true;
    } else {
      const dtSec = Math.min(0.1, gapMs / 1000);

      // Ensure shortest-arc quaternion interpolation.
      if (this.quat.dot(this.tmpTargetQuat) < 0) {
        this.tmpTargetQuat.set(
          -this.tmpTargetQuat.x,
          -this.tmpTargetQuat.y,
          -this.tmpTargetQuat.z,
          -this.tmpTargetQuat.w,
        );
      }

      const linearSpeedCmPerSec = this.pos.distanceTo(this.tmpTargetPos) / dtSec;
      const dot = Math.min(1, Math.abs(this.quat.dot(this.tmpTargetQuat)));
      const angularSpeedRadPerSec = (2 * Math.acos(dot)) / dtSec;

      const posCutoff = this.minCutoffHz + this.betaPosition * linearSpeedCmPerSec;
      const rotCutoff = this.minCutoffHz + this.betaRotation * angularSpeedRadPerSec;

      this.pos.lerp(this.tmpTargetPos, expSmoothingAlpha(dtSec, posCutoff));
      this.quat
        .slerp(this.tmpTargetQuat, expSmoothingAlpha(dtSec, rotCutoff))
        .normalize();
      this.scale +=
        (targetScale - this.scale) * expSmoothingAlpha(dtSec, this.scaleCutoffHz);
    }

    this.lastTimestampMs = timestampMs;
    this.tmpScaleVec.setScalar(this.scale);
    this.tmpMat.compose(this.pos, this.quat, this.tmpScaleVec);
    this.outMatrix.set(this.tmpMat.elements);

    return {
      detected: true,
      position: [this.pos.x, this.pos.y, this.pos.z],
      quaternion: [this.quat.x, this.quat.y, this.quat.z, this.quat.w],
      scale: this.scale,
      matrix: this.outMatrix,
      timestampMs,
    };
  }
}
