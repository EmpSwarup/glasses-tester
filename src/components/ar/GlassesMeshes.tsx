"use client";

import { useEffect, useMemo } from "react";
import { DoubleSide, FrontSide } from "three";
import {
  buildGlassesStyleGeometries,
  GLASSES_ANCHOR_CM,
  GLASSES_FIT_SCALE,
  GLASSES_PANTOSCOPIC_TILT_RAD,
} from "@/lib/glassesGeometry";
import type { GlassesConfig } from "@/types/glasses";

export interface GlassesMeshesProps {
  config: GlassesConfig;
}

export function GlassesMeshes({ config }: GlassesMeshesProps) {
  const geometries = useMemo(
    () => buildGlassesStyleGeometries(config.style),
    [config.style],
  );

  useEffect(() => {
    return () => {
      geometries.frame.dispose();
      geometries.lenses.dispose();
      geometries.hardware.dispose();
    };
  }, [geometries]);

  const isMetallicFrame = config.frameMetalness >= 0.5;
  const frameClearcoat = isMetallicFrame ? 0.2 : 0.35;
  const frameEnvIntensity = isMetallicFrame ? 0.88 : 0.32;
  const hardwareColor = config.frameMetalness >= 0.6 ? config.frameColor : "#cfd5df";

  return (
    <group
      position={GLASSES_ANCHOR_CM}
      rotation={[GLASSES_PANTOSCOPIC_TILT_RAD, 0, 0]}
      scale={GLASSES_FIT_SCALE}
    >
      {/* Primary Frame & Temple Arms */}
      <mesh geometry={geometries.frame} renderOrder={1}>
        <meshPhysicalMaterial
          color={config.frameColor}
          metalness={config.frameMetalness}
          roughness={config.frameRoughness}
          clearcoat={frameClearcoat}
          clearcoatRoughness={0.22}
          envMapIntensity={frameEnvIntensity}
          side={FrontSide}
        />
      </mesh>

      {/* Metallic Hinges, Rivets, Clasps & Nose Pads */}
      <mesh geometry={geometries.hardware} renderOrder={1}>
        <meshPhysicalMaterial
          color={hardwareColor}
          metalness={0.88}
          roughness={0.24}
          envMapIntensity={0.9}
          side={FrontSide}
        />
      </mesh>

      {/* Tinted / Optical PBR Glass Lenses */}
      <mesh geometry={geometries.lenses} renderOrder={2}>
        <meshPhysicalMaterial
          color={config.lensColor}
          transparent
          opacity={config.lensOpacity}
          metalness={0.04}
          roughness={0.12}
          ior={1.5}
          reflectivity={0.42}
          clearcoat={0.35}
          clearcoatRoughness={0.1}
          envMapIntensity={0.28}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
}
