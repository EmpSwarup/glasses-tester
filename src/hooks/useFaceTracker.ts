"use client";

import { FaceLandmarker, FilesetResolver } from "@mediapipe/tasks-vision";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  createEmptyHeadPose,
  decomposeFacialMatrix,
  estimateFrontalTempleFactor,
  PoseSmoother,
} from "@/lib/poseMath";
import type { HeadPose, TrackerStatus } from "@/types/glasses";

const WASM_BASE_PATH = "/wasm";
const MODEL_ASSET_PATH = "/models/face_landmarker.task";
const FACE_LOST_GRACE_MS = 180;

export interface UseFaceTrackerOptions {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  enabled: boolean;
  mirrored?: boolean;
}

export interface UseFaceTrackerResult {
  poseRef: React.RefObject<HeadPose>;
  faceDetected: boolean;
  status: TrackerStatus;
  errorMessage: string | null;
  recenter: () => void;
}

async function createFaceLandmarkerWithFallback(): Promise<FaceLandmarker> {
  const vision = await FilesetResolver.forVisionTasks(WASM_BASE_PATH);
  const sharedOptions = {
    runningMode: "VIDEO" as const,
    numFaces: 1,
    outputFacialTransformationMatrixes: true,
    outputFaceBlendshapes: false,
    minFaceDetectionConfidence: 0.5,
    minFacePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  };

  try {
    return await FaceLandmarker.createFromOptions(vision, {
      ...sharedOptions,
      baseOptions: {
        modelAssetPath: MODEL_ASSET_PATH,
        delegate: "GPU",
      },
    });
  } catch {
    // Fallback to WASM CPU delegate if WebGL2 GPU delegate is unsupported.
    return await FaceLandmarker.createFromOptions(vision, {
      ...sharedOptions,
      baseOptions: {
        modelAssetPath: MODEL_ASSET_PATH,
        delegate: "CPU",
      },
    });
  }
}

export function useFaceTracker({
  videoRef,
  enabled,
  mirrored = true,
}: UseFaceTrackerOptions): UseFaceTrackerResult {
  const poseRef = useRef<HeadPose>(createEmptyHeadPose());
  const smootherRef = useRef<PoseSmoother>(new PoseSmoother());
  const landmarkerRef = useRef<FaceLandmarker | null>(null);

  const [status, setStatus] = useState<TrackerStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [faceDetected, setFaceDetected] = useState(false);

  const recenter = useCallback(() => {
    smootherRef.current.reset();
  }, []);

  // Lazy-initialize local MediaPipe FaceLandmarker only when AR tracking is enabled.
  useEffect(() => {
    if (!enabled || landmarkerRef.current) {
      return;
    }

    let cancelled = false;

    async function init() {
      setStatus("loading");
      setErrorMessage(null);
      try {
        const instance = await createFaceLandmarkerWithFallback();
        if (cancelled) {
          instance.close();
          return;
        }
        landmarkerRef.current = instance;
        setStatus("ready");
      } catch (err) {
        if (cancelled) return;
        setStatus("error");
        setErrorMessage(
          err instanceof Error
            ? err.message
            : "Failed to initialize MediaPipe FaceLandmarker.",
        );
      }
    }

    void init();

    return () => {
      cancelled = true;
    };
  }, [enabled]);

  // Release MediaPipe resources on unmount.
  useEffect(() => {
    return () => {
      if (landmarkerRef.current) {
        landmarkerRef.current.close();
        landmarkerRef.current = null;
      }
    };
  }, []);

  // Run per-video-frame 6-DoF tracking loop without triggering React re-renders per frame.
  useEffect(() => {
    if (!enabled || status !== "ready" || !landmarkerRef.current) {
      return;
    }

    let rafId = 0;
    let lastVideoTime = -1;
    let lastTimestampMs = 0;
    let lastSeenFaceMs = 0;
    let detectedState = false;

    const updateDetectedState = (next: boolean) => {
      if (detectedState !== next) {
        detectedState = next;
        setFaceDetected(next);
      }
    };

    const tick = () => {
      const video = videoRef.current;
      const landmarker = landmarkerRef.current;

      if (
        video &&
        landmarker &&
        video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA &&
        video.videoWidth > 0 &&
        video.videoHeight > 0 &&
        !video.paused
      ) {
        const nowMs = Math.max(performance.now(), lastTimestampMs + 1);

        if (video.currentTime !== lastVideoTime) {
          lastVideoTime = video.currentTime;
          lastTimestampMs = nowMs;

          const result = landmarker.detectForVideo(video, nowMs);
          const matrixEntry = result.facialTransformationMatrixes?.[0];
          const landmarks = result.faceLandmarks?.[0];

          const rawPose = matrixEntry
            ? decomposeFacialMatrix(matrixEntry.data, mirrored)
            : null;

          if (rawPose) {
            const videoAspect = video.videoWidth / video.videoHeight;
            const templeFactor = landmarks
              ? estimateFrontalTempleFactor(landmarks, videoAspect)
              : null;

            poseRef.current = smootherRef.current.update(
              rawPose,
              nowMs,
              templeFactor,
            );
            lastSeenFaceMs = nowMs;
            updateDetectedState(true);
          } else if (nowMs - lastSeenFaceMs > FACE_LOST_GRACE_MS) {
            poseRef.current.detected = false;
            updateDetectedState(false);
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      poseRef.current.detected = false;
      setFaceDetected(false);
    };
  }, [enabled, mirrored, status, videoRef]);

  return {
    poseRef,
    faceDetected,
    status,
    errorMessage,
    recenter,
  };
}
