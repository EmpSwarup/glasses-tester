"use client";

import { useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import { type Group, PerspectiveCamera, PMREMGenerator } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GlassesMeshes } from "@/components/ar/GlassesMeshes";
import { buildHeadOccluderGeometry } from "@/lib/glassesGeometry";
import { computeCoverCameraFov, MEDIAPIPE_CAMERA_FOV_DEG } from "@/lib/poseMath";
import type { GlassesConfig, HeadPose, VideoDimensions } from "@/types/glasses";

export interface StudioRotationTarget {
  yaw: number;
  pitch: number;
}

function RoomEnvironmentLighting() {
  const gl = useThree((s) => s.gl);
  const get = useThree((s) => s.get);

  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    pmrem.compileEquirectangularShader();
    const roomEnv = new RoomEnvironment();
    const envRenderTarget = pmrem.fromScene(roomEnv, 0.04);

    const scene = get().scene;
    scene.environment = envRenderTarget.texture;

    roomEnv.dispose();
    pmrem.dispose();

    return () => {
      if (scene.environment === envRenderTarget.texture) {
        scene.environment = null;
      }
      envRenderTarget.dispose();
    };
  }, [get, gl]);

  return null;
}

function CoverCameraSync({
  videoDimensions,
}: {
  videoDimensions: VideoDimensions;
}) {
  const size = useThree((s) => s.size);
  const get = useThree((s) => s.get);

  useEffect(() => {
    const cam = get().camera;
    if (!(cam instanceof PerspectiveCamera)) return;

    const videoAspect = videoDimensions.width / videoDimensions.height;
    const viewportAspect =
      size.height > 0 ? size.width / size.height : videoAspect;

    cam.fov = computeCoverCameraFov(
      videoAspect,
      viewportAspect,
      MEDIAPIPE_CAMERA_FOV_DEG,
    );
    cam.near = 1;
    cam.far = 1000;
    cam.position.set(0, 0, 0);
    cam.lookAt(0, 0, -1);
    cam.updateProjectionMatrix();
  }, [get, size.height, size.width, videoDimensions.height, videoDimensions.width]);

  return null;
}

function StudioCameraSync() {
  const size = useThree((s) => s.size);
  const get = useThree((s) => s.get);

  useEffect(() => {
    const cam = get().camera;
    if (!(cam instanceof PerspectiveCamera)) return;

    const aspect = size.height > 0 ? size.width / size.height : 1.5;
    cam.fov = aspect < 1.2 ? 38 : 32;
    cam.near = 0.5;
    cam.far = 200;
    cam.position.set(0, 1.3, aspect < 1.45 ? 31 : 27);
    cam.lookAt(0, 1.0, 0);
    cam.updateProjectionMatrix();
  }, [get, size.height, size.width]);

  return null;
}

function HeadOccluder() {
  const geometry = useMemo(() => buildHeadOccluderGeometry(), []);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <mesh geometry={geometry} renderOrder={0}>
      <meshBasicMaterial colorWrite={false} depthWrite />
    </mesh>
  );
}

interface TrackedGlassesRigProps {
  poseRef: React.RefObject<HeadPose>;
  config: GlassesConfig;
  visible: boolean;
}

function TrackedGlassesRig({
  poseRef,
  config,
  visible,
}: TrackedGlassesRigProps) {
  const groupRef = useRef<Group>(null);

  useFrame(() => {
    const group = groupRef.current;
    if (!group) return;

    const pose = poseRef.current;
    if (!visible || !pose.detected) {
      group.visible = false;
      return;
    }

    group.visible = true;
    group.matrix.fromArray(pose.matrix);
    group.matrixWorldNeedsUpdate = true;
  });

  return (
    <group ref={groupRef} matrixAutoUpdate={false} visible={false}>
      <HeadOccluder />
      <GlassesMeshes config={config} />
    </group>
  );
}

interface StudioGlassesRigProps {
  config: GlassesConfig;
  rotationTargetRef: React.RefObject<StudioRotationTarget>;
  reducedMotion: boolean;
}

function StudioGlassesRig({
  config,
  rotationTargetRef,
  reducedMotion,
}: StudioGlassesRigProps) {
  const groupRef = useRef<Group>(null);

  useFrame((_, delta) => {
    const group = groupRef.current;
    if (!group) return;

    const target = rotationTargetRef.current;
    if (reducedMotion) {
      group.rotation.y = target.yaw;
      group.rotation.x = target.pitch;
      return;
    }

    const alpha = 1 - Math.exp(-12 * Math.min(delta, 0.05));
    group.rotation.y += (target.yaw - group.rotation.y) * alpha;
    group.rotation.x += (target.pitch - group.rotation.x) * alpha;
  });

  return (
    <group ref={groupRef} position={[0, -0.4, 0]}>
      <GlassesMeshes config={config} />
    </group>
  );
}

export interface GlassesSceneProps {
  poseRef: React.RefObject<HeadPose>;
  config: GlassesConfig;
  videoDimensions: VideoDimensions;
  visible?: boolean;
}

export function GlassesScene({
  poseRef,
  config,
  videoDimensions,
  visible = true,
}: GlassesSceneProps) {
  return (
    <>
      <RoomEnvironmentLighting />
      <CoverCameraSync videoDimensions={videoDimensions} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[14, 24, 32]} intensity={0.8} />
      <directionalLight position={[-18, -6, 18]} intensity={0.35} />
      <TrackedGlassesRig poseRef={poseRef} config={config} visible={visible} />
    </>
  );
}

export interface StudioGlassesSceneProps {
  config: GlassesConfig;
  rotationTargetRef: React.RefObject<StudioRotationTarget>;
  reducedMotion: boolean;
}

export function StudioGlassesScene({
  config,
  rotationTargetRef,
  reducedMotion,
}: StudioGlassesSceneProps) {
  return (
    <>
      <RoomEnvironmentLighting />
      <StudioCameraSync />
      <ambientLight intensity={0.7} />
      <directionalLight position={[16, 22, 28]} intensity={1.1} />
      <directionalLight position={[-18, -4, 16]} intensity={0.45} />
      <directionalLight position={[0, -14, -18]} intensity={0.3} />
      <StudioGlassesRig
        config={config}
        rotationTargetRef={rotationTargetRef}
        reducedMotion={reducedMotion}
      />
    </>
  );
}
