"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { VideoDimensions, WebcamStatus } from "@/types/glasses";

const DEFAULT_DIMENSIONS: VideoDimensions = { width: 1280, height: 720 };

export interface UseWebcamOptions {
  enabled?: boolean;
}

export interface UseWebcamResult {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  status: WebcamStatus;
  errorMessage: string | null;
  dimensions: VideoDimensions;
  retry: () => void;
}

function classifyMediaError(err: unknown): {
  status: WebcamStatus;
  message: string;
} {
  const name = err instanceof DOMException ? err.name : "";
  if (
    name === "NotAllowedError" ||
    name === "PermissionDeniedError" ||
    name === "SecurityError"
  ) {
    return {
      status: "denied",
      message:
        "Camera permission was blocked. Allow camera access in your browser address bar, then try again.",
    };
  }
  if (name === "NotFoundError" || name === "DevicesNotFoundError") {
    return {
      status: "unavailable",
      message: "No camera was detected on this device.",
    };
  }
  if (name === "NotReadableError" || name === "TrackStartError") {
    return {
      status: "error",
      message:
        "Your camera is in use by another app. Close it and try again.",
    };
  }
  return {
    status: "error",
    message:
      err instanceof Error ? err.message : "Unable to start camera stream.",
  };
}

export function useWebcam(options: UseWebcamOptions = {}): UseWebcamResult {
  const { enabled = true } = options;
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [status, setStatus] = useState<WebcamStatus>("idle");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [dimensions, setDimensions] =
    useState<VideoDimensions>(DEFAULT_DIMENSIONS);
  const [attempt, setAttempt] = useState(0);

  const retry = useCallback(() => {
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    const videoElAtMount = videoRef.current;

    if (!enabled) {
      if (videoElAtMount) {
        videoElAtMount.srcObject = null;
      }
      return;
    }

    let cancelled = false;
    let activeStream: MediaStream | null = null;

    const stopStream = (stream: MediaStream | null) => {
      if (!stream) return;
      for (const track of stream.getTracks()) {
        track.stop();
      }
    };

    async function startCamera() {
      if (
        typeof navigator === "undefined" ||
        !navigator.mediaDevices?.getUserMedia
      ) {
        setStatus("unavailable");
        setErrorMessage(
          "Camera access requires HTTPS or localhost in a modern WebRTC browser.",
        );
        return;
      }

      setStatus("requesting");
      setErrorMessage(null);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: false,
          video: {
            facingMode: "user",
            width: { ideal: DEFAULT_DIMENSIONS.width },
            height: { ideal: DEFAULT_DIMENSIONS.height },
          },
        });

        if (cancelled) {
          stopStream(stream);
          return;
        }

        activeStream = stream;
        const videoEl = videoRef.current;
        if (!videoEl) {
          stopStream(stream);
          return;
        }

        videoEl.srcObject = stream;
        const syncDimensions = () => {
          if (videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
            setDimensions({
              width: videoEl.videoWidth,
              height: videoEl.videoHeight,
            });
          }
        };

        videoEl.addEventListener("loadedmetadata", syncDimensions);
        videoEl.addEventListener("resize", syncDimensions);

        await videoEl.play();
        if (cancelled) {
          stopStream(stream);
          return;
        }

        syncDimensions();
        setStatus("ready");
      } catch (err) {
        if (cancelled) return;
        const classified = classifyMediaError(err);
        setStatus(classified.status);
        setErrorMessage(classified.message);
      }
    }

    void startCamera();

    return () => {
      cancelled = true;
      stopStream(activeStream);
      if (videoElAtMount) {
        videoElAtMount.srcObject = null;
      }
    };
  }, [attempt, enabled]);

  return {
    videoRef,
    status: enabled ? status : "idle",
    errorMessage: enabled ? errorMessage : null,
    dimensions,
    retry,
  };
}
