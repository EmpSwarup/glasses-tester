"use client";

import { useEffect, useMemo } from "react";
import { DoubleSide, FrontSide } from "three";
import {
  buildGlassesStyleGeometries,
  GLASSES_ANCHOR_CM,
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

  const clearcoat = config.frameMetalness < 0.5 ? 0.65 : 0.25;
  const hardwareColor = config.frameMetalness >= 0.6 ? config.frameColor : "#d4d8e0";

  return (
    <group
      position={GLASSES_ANCHOR_CM}
      rotation={[GLASSES_PANTOSCOPIC_TILT_RAD, 0, 0]}
    >
      {/* Primary Frame & Temple Arms */}
      <mesh geometry={geometries.frame} renderOrder={1}>
        <meshPhysicalMaterial
          color={config.frameColor}
          metalness={config.frameMetalness}
          roughness={config.frameRoughness}
          clearcoat={clearcoat}
          clearcoatRoughness={0.14}
          envMapIntensity={1.35}
          side={FrontSide}
        />
      </mesh>

      {/* Metallic Hinges, Rivets, Clasps & Nose Pads */}
      <mesh geometry={geometries.hardware} renderOrder={1}>
        <meshPhysicalMaterial
          color={hardwareColor}
          metalness={0.9}
          roughness={0.2}
          envMapIntensity={1.4}
          side={FrontSide}
        />
      </mesh>

      {/* Tinted / Optical PBR Glass Lenses */}
      <mesh geometry={geometries.lenses} renderOrder={2}>
        <meshPhysicalMaterial
          color={config.lensColor}
          transparent
          opacity={config.lensOpacity}
          metalness={0.08}
          roughness={0.05}
          ior={1.5}
          reflectivity={0.92}
          clearcoat={1}
          clearcoatRoughness={0.04}
          envMapIntensity={1.65}
          depthWrite={false}
          side={DoubleSide}
        />
      </mesh>
    </group>
  );
}
