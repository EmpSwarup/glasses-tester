"use client";

import { useCallback, useState } from "react";
import { ArStage } from "@/components/ar/ArStage";
import { ControlPanel } from "@/components/ui/ControlPanel";
import { useFaceTracker } from "@/hooks/useFaceTracker";
import { useWebcam } from "@/hooks/useWebcam";
import { DEFAULT_GLASSES_CONFIG } from "@/lib/catalog";
import type { GlassesConfig } from "@/types/glasses";

export default function HomePage() {
  const [config, setConfig] = useState<GlassesConfig>(DEFAULT_GLASSES_CONFIG);
  const [glassesVisible, setGlassesVisible] = useState(true);

  const {
    videoRef,
    status: webcamStatus,
    errorMessage: webcamError,
    dimensions: videoDimensions,
    retry: retryCamera,
  } = useWebcam();

  const {
    poseRef,
    faceDetected,
    status: trackerStatus,
    errorMessage: trackerError,
    recenter,
  } = useFaceTracker({
    videoRef,
    enabled: webcamStatus === "ready",
    mirrored: true,
  });

  const handleReset = useCallback(() => {
    setConfig(DEFAULT_GLASSES_CONFIG);
    setGlassesVisible(true);
  }, []);

  const handleToggleVisible = useCallback(() => {
    setGlassesVisible((prev) => !prev);
  }, []);

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#0b0d12]">
      <ArStage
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
    </main>
  );
}
