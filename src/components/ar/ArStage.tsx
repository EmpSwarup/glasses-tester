"use client";

import { Canvas } from "@react-three/fiber";
import {
  Camera,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  Sparkles,
  VideoOff,
} from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { GlassesBlueprintFallback } from "@/components/ar/GlassesBlueprintFallback";
import {
  GlassesScene,
  StudioGlassesScene,
  type StudioRotationTarget,
} from "@/components/ar/GlassesScene";
import { MEDIAPIPE_CAMERA_FOV_DEG } from "@/lib/poseMath";
import type {
  GlassesConfig,
  HeadPose,
  TrackerStatus,
  VideoDimensions,
  WebcamStatus,
} from "@/types/glasses";

export type StageMode = "studio" | "ar";
type AnglePresetId = "front" | "three-quarter" | "side";

const ANGLE_PRESETS: readonly {
  id: AnglePresetId;
  label: string;
  yaw: number;
  pitch: number;
}[] = [
  { id: "front", label: "Front", yaw: 0, pitch: 0.04 },
  { id: "three-quarter", label: "3/4 view", yaw: 0.42, pitch: 0.08 },
  { id: "side", label: "Profile", yaw: 1.12, pitch: 0.05 },
];

export interface ArStageProps {
  mode: StageMode;
  onModeChange: (next: StageMode) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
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
  mode,
  onModeChange,
  isFullscreen,
  onToggleFullscreen,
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
  const [webglReady, setWebglReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const [activeAngle, setActiveAngle] = useState<AnglePresetId>("three-quarter");

  const rotationTargetRef = useRef<StudioRotationTarget>({
    yaw: 0.42,
    pitch: 0.08,
  });
  const dragStateRef = useRef<{
    pointerId: number | null;
    lastX: number;
    lastY: number;
  }>({ pointerId: null, lastX: 0, lastY: 0 });

  const isArMode = mode === "ar";
  const isCameraReady = isArMode && webcamStatus === "ready";
  const isCameraFailed =
    isArMode &&
    (webcamStatus === "denied" ||
      webcamStatus === "unavailable" ||
      webcamStatus === "error");
  const isArLoading =
    isArMode &&
    !isCameraFailed &&
    trackerStatus !== "error" &&
    (webcamStatus === "idle" ||
      webcamStatus === "requesting" ||
      (isCameraReady && trackerStatus === "loading"));
  const showStudioCanvas = !isCameraReady;

  const selectAngle = useCallback((presetId: AnglePresetId) => {
    const preset = ANGLE_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setActiveAngle(presetId);
    rotationTargetRef.current = { yaw: preset.yaw, pitch: preset.pitch };
  }, []);

  // Close fullscreen on Escape key
  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onToggleFullscreen();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFullscreen, onToggleFullscreen]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!showStudioCanvas) return;
      if ((e.target as HTMLElement).closest("button")) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      dragStateRef.current = {
        pointerId: e.pointerId,
        lastX: e.clientX,
        lastY: e.clientY,
      };
    },
    [showStudioCanvas],
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const drag = dragStateRef.current;
      if (drag.pointerId !== e.pointerId || !showStudioCanvas) return;
      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;

      const nextYaw = rotationTargetRef.current.yaw + dx * 0.01;
      const nextPitch = Math.max(
        -0.52,
        Math.min(0.52, rotationTargetRef.current.pitch + dy * 0.008),
      );
      rotationTargetRef.current = { yaw: nextYaw, pitch: nextPitch };
    },
    [showStudioCanvas],
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (dragStateRef.current.pointerId === e.pointerId) {
        dragStateRef.current.pointerId = null;
      }
    },
    [],
  );

  return (
    <div
      data-visual="eyewear-stage"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className={`stage-frame select-none ${
        isFullscreen ? "stage-frame--fullscreen" : "h-full w-full"
      } ${showStudioCanvas ? "cursor-grab active:cursor-grabbing" : ""}`}
      style={{
        touchAction: showStudioCanvas ? "none" : "auto",
      }}
    >
      {/* Subtle optical studio radial illumination */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "radial-gradient(circle at 50% 42%, rgba(159, 199, 184, 0.14) 0%, rgba(22, 28, 26, 0.92) 68%)",
        }}
      />

      {/* Parametric SVG fallback when WebGL is initializing or unavailable */}
      {(!webglReady || webglFailed) && !isCameraReady && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-8">
          <GlassesBlueprintFallback config={config} />
        </div>
      )}

      {/* Live selfie-mirrored webcam stream (visible in Live AR mode) */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        aria-label="Live webcam mirror feed"
        className={`absolute inset-0 h-full w-full object-cover -scale-x-100 transition-opacity duration-300 ${
          isCameraReady ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
      />

      {/* Shared WebGL 3D Eyewear Canvas (Studio 3D preview OR Live 6-DoF AR overlay) */}
      {!webglFailed && (
        <div className="pointer-events-none absolute inset-0 z-10">
          <Canvas
            dpr={[1, 2]}
            camera={{
              fov: isCameraReady ? MEDIAPIPE_CAMERA_FOV_DEG : 32,
              near: 0.5,
              far: 1000,
              position: isCameraReady ? [0, 0, 0] : [0, 1.4, 25],
            }}
            gl={{
              alpha: true,
              antialias: true,
              powerPreference: "high-performance",
            }}
            onCreated={({ gl }) => {
              setWebglReady(true);
              gl.domElement.addEventListener("webglcontextlost", () => {
                setWebglFailed(true);
              });
            }}
            onError={() => {
              setWebglFailed(true);
            }}
          >
            {isCameraReady ? (
              <GlassesScene
                poseRef={poseRef}
                config={config}
                videoDimensions={videoDimensions}
                visible={glassesVisible}
              />
            ) : (
              <StudioGlassesScene
                config={config}
                rotationTargetRef={rotationTargetRef}
                reducedMotion={reducedMotion}
              />
            )}
          </Canvas>
        </div>
      )}

      {/* Subtle optical framing guide when camera is live but face is not centered */}
      {isCameraReady && trackerStatus === "ready" && !faceDetected && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-15 flex items-center justify-center"
        >
          <div className="h-44 w-36 rounded-3xl border border-dashed border-[var(--p-accent-border)] sm:h-56 sm:w-44" />
        </div>
      )}

      {/* Non-blocking AR loading / permission overlay */}
      {isArLoading && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[var(--p-bg)]/70 p-4">
          <div className="workbench-card flex max-w-sm flex-col items-center p-6 text-center">
            <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border border-[var(--p-border-strong)] bg-[var(--p-surface-raised)] text-[var(--p-accent)]">
              <Camera size={20} strokeWidth={1.75} aria-hidden="true" />
            </div>
            <h2 className="text-base font-medium text-[var(--p-ink)]">
              {isCameraReady
                ? "Loading face tracking model"
                : "Approve camera access"}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--p-muted)]">
              {isCameraReady
                ? "Initializing local MediaPipe 6-DoF face tracking on your device."
                : "Allow camera permission in your browser to start the live mirror."}
            </p>
            <button
              type="button"
              onClick={() => onModeChange("studio")}
              className="btn btn--secondary mt-4"
            >
              Use 3D studio
            </button>
          </div>
        </div>
      )}

      {/* Inline AR error / camera unavailable recovery overlay */}
      {(isCameraFailed || (isArMode && trackerStatus === "error")) && (
        <div className="absolute inset-0 z-20 flex items-center justify-center bg-[var(--p-bg)]/78 p-4">
          <div
            role="alert"
            className="workbench-card flex max-w-md flex-col items-center p-6 text-center"
          >
            <div
              className="mb-3 flex h-11 w-11 items-center justify-center rounded-full border"
              style={{
                background: "var(--status-err-bg)",
                borderColor: "var(--status-err-border)",
                color: "var(--status-err)",
              }}
            >
              <VideoOff size={20} strokeWidth={1.75} aria-hidden="true" />
            </div>
            <h2 className="text-base font-medium text-[var(--p-ink)]">
              {trackerStatus === "error"
                ? "Face tracking could not start"
                : "Camera could not be opened"}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--p-muted)]">
              {trackerError ??
                webcamError ??
                "Check that a camera is connected and allowed for this site."}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              {isCameraFailed && (
                <button
                  type="button"
                  onClick={onRetryCamera}
                  className="btn btn--primary"
                >
                  <RefreshCw size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Try camera again</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => onModeChange("studio")}
                className="btn btn--secondary"
              >
                <Sparkles size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Use 3D studio</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Stage Controls Dock */}
      <div className="pointer-events-none absolute inset-x-3 bottom-3 z-20 flex flex-wrap items-center justify-between gap-2 sm:inset-x-4 sm:bottom-4">
        {showStudioCanvas ? (
          <div
            role="group"
            aria-label="3D preview viewing angles"
            className="stage-dock pointer-events-auto flex items-center gap-1 p-1"
          >
            {ANGLE_PRESETS.map((preset) => {
              const isSelected = activeAngle === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => selectAngle(preset.id)}
                  aria-pressed={isSelected}
                  className={`min-h-[44px] cursor-pointer rounded-lg px-3 text-sm font-medium transition-colors ${
                    isSelected
                      ? "bg-[var(--p-accent)] text-[var(--p-accent-ink)]"
                      : "text-[var(--p-ink)] hover:bg-[var(--p-surface-hover)]"
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="stage-dock pointer-events-auto flex flex-wrap items-center gap-1.5 p-1">
            <button
              type="button"
              onClick={onToggleGlassesVisible}
              aria-pressed={!glassesVisible}
              className="btn btn--secondary btn--compact"
            >
              {glassesVisible ? (
                <EyeOff size={16} strokeWidth={1.75} aria-hidden="true" />
              ) : (
                <Eye size={16} strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>{glassesVisible ? "Hide glasses" : "Show glasses"}</span>
            </button>
            <button
              type="button"
              onClick={onRecenter}
              className="btn btn--secondary btn--compact"
            >
              <RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Recenter fit</span>
            </button>
          </div>
        )}

        <div className="stage-dock pointer-events-auto flex items-center gap-1 p-1">
          {isFullscreen && (
            <button
              type="button"
              onClick={() => onModeChange(isArMode ? "studio" : "ar")}
              className="btn btn--primary btn--compact"
            >
              <Camera size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>{isArMode ? "Use 3D studio" : "Start camera"}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? "Exit full screen stage" : "Expand stage full screen"}
            className="flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg px-2.5 text-[var(--p-ink)] transition-colors hover:bg-[var(--p-surface-hover)]"
          >
            {isFullscreen ? (
              <Minimize2 size={18} strokeWidth={1.75} aria-hidden="true" />
            ) : (
              <Maximize2 size={18} strokeWidth={1.75} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
