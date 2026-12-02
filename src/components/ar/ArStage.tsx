"use client";

import type { IconHandle } from "@animateicons/react";
import { RefreshCwIcon, RotateCcwIcon } from "@animateicons/react/lucide";
import { Icon, addCollection } from "@iconify/react";
import { icons as svgSpinnerIcons } from "@iconify-json/svg-spinners";
import { Sunglasses, VideoCameraSlash } from "@phosphor-icons/react";
import { Canvas } from "@react-three/fiber";
import { EyeIcon, EyeOffIcon } from "lucide-animated";
import { Eye, EyeOff, RefreshCw, RotateCcw } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useRef } from "react";
import { GlassesScene } from "@/components/ar/GlassesScene";
import { MEDIAPIPE_CAMERA_FOV_DEG } from "@/lib/poseMath";
import type {
  GlassesConfig,
  HeadPose,
  TrackerStatus,
  VideoDimensions,
  WebcamStatus,
} from "@/types/glasses";

addCollection(svgSpinnerIcons);

export interface ArStageProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  webcamStatus: WebcamStatus;
  webcamError: string | null;
  videoDimensions: VideoDimensions;
  onRetryCamera: () => void;
  poseRef: React.RefObject<HeadPose>;
  faceDetected: boolean;
  trackerStatus: TrackerStatus;
  trackerError: string | null;
  onRecenter: () => void;
  config: GlassesConfig;
  glassesVisible: boolean;
  onToggleGlassesVisible: () => void;
}

export function ArStage({
  videoRef,
  webcamStatus,
  webcamError,
  videoDimensions,
  onRetryCamera,
  poseRef,
  faceDetected,
  trackerStatus,
  trackerError,
  onRecenter,
  config,
  glassesVisible,
  onToggleGlassesVisible,
}: ArStageProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const recenterIconRef = useRef<IconHandle>(null);
  const retryIconRef = useRef<IconHandle>(null);
  const isCameraReady = webcamStatus === "ready";
  const isStarting =
    webcamStatus === "idle" ||
    webcamStatus === "requesting" ||
    (isCameraReady && trackerStatus === "loading");
  const isCameraFailed =
    webcamStatus === "denied" ||
    webcamStatus === "unavailable" ||
    webcamStatus === "error";

  let statusLabel = "Starting camera…";
  let statusDotClass = "bg-[#f0c674]";
  if (isCameraFailed) {
    statusLabel = "Camera unavailable";
    statusDotClass = "bg-rose-400";
  } else if (trackerStatus === "error") {
    statusLabel = "Tracker error";
    statusDotClass = "bg-rose-400";
  } else if (isCameraReady && trackerStatus === "loading") {
    statusLabel = "Loading face model…";
    statusDotClass = "bg-[#f0c674]";
  } else if (isCameraReady && trackerStatus === "ready" && faceDetected) {
    statusLabel = glassesVisible ? "Tracking face" : "Glasses hidden";
    statusDotClass = glassesVisible ? "bg-emerald-400" : "bg-[#b5c0d4]";
  } else if (isCameraReady && trackerStatus === "ready" && !faceDetected) {
    statusLabel = "Center your face in view";
    statusDotClass = "bg-[#f0c674]";
  }

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0b0d12] select-none">
      {/* Subtle studio ambient backdrop behind camera stream */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 38% 46%, rgba(38, 49, 72, 0.36) 0%, rgba(11, 13, 18, 0.96) 72%)",
        }}
      />

      {/* Live selfie-mirrored webcam stream */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        aria-label="Live webcam mirror feed"
        className={`absolute inset-0 h-full w-full object-cover -scale-x-100 transition-opacity duration-300 ${
          isCameraReady ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Synchronized 3D WebGL eyewear overlay */}
      {isCameraReady && (
        <div className="pointer-events-none absolute inset-0 z-10">
          <Canvas
            dpr={[1, 2]}
            camera={{
              fov: MEDIAPIPE_CAMERA_FOV_DEG,
              near: 1,
              far: 1000,
              position: [0, 0, 0],
            }}
            gl={{
              alpha: true,
              antialias: true,
              powerPreference: "high-performance",
            }}
          >
            <GlassesScene
              poseRef={poseRef}
              config={config}
              videoDimensions={videoDimensions}
              visible={glassesVisible}
            />
          </Canvas>
        </div>
      )}

      {/* Top-left floating glass HUD */}
      <header className="pointer-events-none absolute top-4 left-4 right-4 z-20 flex flex-wrap items-center gap-2.5 sm:top-5 sm:left-5 lg:right-[404px]">
        <div
          role="status"
          aria-live="polite"
          className="glass-pill pointer-events-auto flex items-center gap-2.5 rounded-full px-3.5 py-2"
        >
          <Sunglasses
            size={20}
            weight="duotone"
            className="shrink-0 text-[#f0c674]"
            aria-hidden="true"
          />
          <span className="text-sm font-semibold tracking-tight text-[#f4f6fb]">
            Glasses Tester
          </span>
          <span
            aria-hidden="true"
            className="h-3.5 w-px bg-white/16"
          />
          <span className="flex items-center gap-2 text-xs font-medium text-[#b5c0d4]">
            {isStarting && !reducedMotion ? (
              <Icon
                icon="svg-spinners:ring-resize"
                width={13}
                height={13}
                className="text-[#f0c674]"
                aria-hidden="true"
              />
            ) : (
              <span
                aria-hidden="true"
                className={`h-2 w-2 rounded-full ${statusDotClass}`}
              />
            )}
            <span>{statusLabel}</span>
          </span>
        </div>

        {isCameraReady && trackerStatus === "ready" && (
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleGlassesVisible}
              aria-pressed={!glassesVisible}
              className="glass-pill pressable flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[#f4f6fb] hover:bg-white/12"
            >
              {reducedMotion ? (
                glassesVisible ? (
                  <EyeOff size={15} aria-hidden="true" />
                ) : (
                  <Eye size={15} aria-hidden="true" />
                )
              ) : glassesVisible ? (
                <EyeOffIcon size={15} animateOnHover className="flex items-center" />
              ) : (
                <EyeIcon size={15} animateOnHover className="flex items-center" />
              )}
              <span>{glassesVisible ? "Hide glasses" : "Show glasses"}</span>
            </button>

            <button
              type="button"
              onClick={onRecenter}
              onMouseEnter={() => {
                if (!reducedMotion) recenterIconRef.current?.startAnimation();
              }}
              onMouseLeave={() => {
                recenterIconRef.current?.stopAnimation();
              }}
              className="glass-pill pressable flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-medium text-[#f4f6fb] hover:bg-white/12"
            >
              {reducedMotion ? (
                <RotateCcw size={15} aria-hidden="true" />
              ) : (
                <RotateCcwIcon ref={recenterIconRef} size={15} />
              )}
              <span>Recenter fit</span>
            </button>
          </div>
        )}
      </header>

      {/* Open-stage inline loading & error states (centered in visible mirror area) */}
      {(webcamStatus === "idle" ||
        webcamStatus === "requesting" ||
        isCameraFailed ||
        trackerStatus === "error") && (
        <div className="pointer-events-none absolute inset-0 z-15 flex items-center justify-center p-6 pb-[44dvh] lg:pr-[396px] lg:pb-6">
          {webcamStatus === "idle" || webcamStatus === "requesting" ? (
            <div className="glass-panel pointer-events-auto flex max-w-sm flex-col items-center rounded-2xl px-7 py-6 text-center">
              <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-full border border-white/14 bg-white/6">
                {reducedMotion ? (
                  <Sunglasses size={24} weight="duotone" className="text-[#f0c674]" />
                ) : (
                  <Icon
                    icon="svg-spinners:ring-resize"
                    width={22}
                    height={22}
                    className="text-[#f0c674]"
                  />
                )}
              </div>
              <h1 className="text-base font-semibold tracking-tight text-[#f4f6fb]">
                Waiting for webcam access
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#b5c0d4]">
                Approve camera permission in your browser to start the live 3D
                fitting mirror. Video stays strictly on your device.
              </p>
            </div>
          ) : (
            <div
              role="alert"
              className="glass-panel pointer-events-auto flex max-w-md flex-col items-center rounded-2xl px-7 py-6 text-center"
            >
              <div className="mb-3.5 flex h-12 w-12 items-center justify-center rounded-full border border-rose-400/25 bg-rose-400/10 text-rose-300">
                <VideoCameraSlash size={24} weight="duotone" aria-hidden="true" />
              </div>
              <h1 className="text-base font-semibold tracking-tight text-[#f4f6fb]">
                {trackerStatus === "error"
                  ? "Face tracking failed to start"
                  : "Camera could not be opened"}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#b5c0d4]">
                {trackerError ??
                  webcamError ??
                  "Check that a webcam is connected and allowed for this site."}
              </p>
              {isCameraFailed && (
                <button
                  type="button"
                  onClick={onRetryCamera}
                  onMouseEnter={() => {
                    if (!reducedMotion) retryIconRef.current?.startAnimation();
                  }}
                  onMouseLeave={() => {
                    retryIconRef.current?.stopAnimation();
                  }}
                  className="pressable mt-5 inline-flex cursor-pointer items-center gap-2 rounded-full bg-[#f4f6fb] px-4 py-2 text-xs font-semibold text-[#0b0d12] hover:bg-white"
                >
                  {reducedMotion ? (
                    <RefreshCw size={14} aria-hidden="true" />
                  ) : (
                    <RefreshCwIcon ref={retryIconRef} size={14} />
                  )}
                  <span>Retry camera</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
