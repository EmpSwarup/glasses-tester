"use client";

import { Camera, Glasses, Maximize2, Sparkles } from "lucide-react";
import { useCallback, useState } from "react";
import { ArStage, type StageMode } from "@/components/ar/ArStage";
import { ControlPanel } from "@/components/ui/ControlPanel";
import { useFaceTracker } from "@/hooks/useFaceTracker";
import { useWebcam } from "@/hooks/useWebcam";
import { DEFAULT_GLASSES_CONFIG } from "@/lib/catalog";
import type { GlassesConfig } from "@/types/glasses";

export default function HomePage() {
  const [mode, setMode] = useState<StageMode>("studio");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [config, setConfig] = useState<GlassesConfig>(DEFAULT_GLASSES_CONFIG);
  const [glassesVisible, setGlassesVisible] = useState(true);

  const isArMode = mode === "ar";

  const {
    videoRef,
    status: webcamStatus,
    errorMessage: webcamError,
    dimensions: videoDimensions,
    retry: retryCamera,
  } = useWebcam({ enabled: isArMode });

  const {
    poseRef,
    faceDetected,
    status: trackerStatus,
    errorMessage: trackerError,
    recenter,
  } = useFaceTracker({
    videoRef,
    enabled: isArMode && webcamStatus === "ready",
    mirrored: true,
  });

  const handleReset = useCallback(() => {
    setConfig(DEFAULT_GLASSES_CONFIG);
    setGlassesVisible(true);
  }, []);

  const handleToggleVisible = useCallback(() => {
    setGlassesVisible((prev) => !prev);
  }, []);

  const handleToggleMode = useCallback(() => {
    setMode((prev) => (prev === "studio" ? "ar" : "studio"));
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    setIsFullscreen((prev) => !prev);
  }, []);

  const isCameraFailed =
    isArMode &&
    (webcamStatus === "denied" ||
      webcamStatus === "unavailable" ||
      webcamStatus === "error");

  let statusLabel = "3D studio ready";
  let statusColor = "var(--status-ok)";
  if (isArMode) {
    if (isCameraFailed) {
      statusLabel = "Camera unavailable";
      statusColor = "var(--status-err)";
    } else if (trackerStatus === "error") {
      statusLabel = "Tracker error";
      statusColor = "var(--status-err)";
    } else if (webcamStatus === "requesting" || webcamStatus === "idle") {
      statusLabel = "Waiting for camera";
      statusColor = "var(--status-warn)";
    } else if (trackerStatus === "loading") {
      statusLabel = "Loading face model";
      statusColor = "var(--status-warn)";
    } else if (faceDetected) {
      statusLabel = glassesVisible ? "Tracking face" : "Glasses hidden";
      statusColor = glassesVisible ? "var(--status-ok)" : "var(--p-muted)";
    } else {
      statusLabel = "Center face in view";
      statusColor = "var(--status-warn)";
    }
  }

  return (
    <>
      <header className="studio-nav">
        <div className="wrap studio-nav__inner">
          <a href="#studio-main" className="skip-link">
            Skip to content
          </a>

          <a href="#studio-main" className="brand-link">
            <Glasses
              size={22}
              strokeWidth={1.75}
              className="text-[var(--p-accent)]"
              aria-hidden="true"
            />
            <span>Glasses Tester</span>
          </a>

          <div
            role="status"
            aria-live="polite"
            className="nav-status"
          >
            <span
              aria-hidden="true"
              className="status-dot"
              style={{ backgroundColor: statusColor }}
            />
            <span>{statusLabel}</span>
          </div>

          <button
            type="button"
            onClick={handleToggleMode}
            className="btn btn--primary"
          >
            {isArMode ? (
              <>
                <Sparkles size={16} strokeWidth={1.75} aria-hidden="true" />
                <span className="label-desktop">Use 3D studio</span>
                <span className="label-mobile">3D studio</span>
              </>
            ) : (
              <>
                <Camera size={16} strokeWidth={1.75} aria-hidden="true" />
                <span className="label-desktop">Try on with camera</span>
                <span className="label-mobile">Try live AR</span>
              </>
            )}
          </button>
        </div>
      </header>

      <main id="studio-main">
        <section
          className="studio-hero"
          aria-labelledby="studio-heading"
          data-enter
        >
          <div className="wrap studio-wrap">
            <div className="studio-heading-row studio-enter">
              <div className="min-w-0">
                <h1 id="studio-heading" className="studio-h1">
                  3D eyewear virtual try-on
                </h1>
                <p className="studio-lead">
                  5 sculpted silhouettes, 8 finishes, and 6 optical tints in
                  local 60&nbsp;fps WebGL.
                </p>
              </div>

              <button
                type="button"
                onClick={handleToggleFullscreen}
                className="btn btn--secondary hero-expand-btn"
              >
                <Maximize2 size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Open full screen</span>
              </button>
            </div>

            <div className="studio-grid">
              <ArStage
                mode={mode}
                onModeChange={setMode}
                isFullscreen={isFullscreen}
                onToggleFullscreen={handleToggleFullscreen}
                videoRef={videoRef}
                webcamStatus={webcamStatus}
                webcamError={webcamError}
                videoDimensions={videoDimensions}
                onRetryCamera={retryCamera}
                poseRef={poseRef}
                faceDetected={faceDetected}
                trackerStatus={trackerStatus}
                trackerError={trackerError}
                onRecenter={recenter}
                config={config}
                glassesVisible={glassesVisible}
                onToggleGlassesVisible={handleToggleVisible}
              />

              <ControlPanel
                config={config}
                onChange={setConfig}
                onReset={handleReset}
              />
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
