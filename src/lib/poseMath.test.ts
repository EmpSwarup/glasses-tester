import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Euler, Matrix4, Quaternion, Vector3 } from "three";
import {
  computeCoverCameraFov,
  decomposeFacialMatrix,
  estimateFrontalTempleFactor,
   FACE_LANDMARK_INDEX,
  MEDIAPIPE_CAMERA_FOV_DEG,
  PoseSmoother,
} from "./poseMath.ts";

describe("poseMath", () => {
  it("preserves base vertical FOV when viewport is narrower than video (side crop)", () => {
    const fov = computeCoverCameraFov(16 / 9, 9 / 16, MEDIAPIPE_CAMERA_FOV_DEG);
    assert.equal(fov, MEDIAPIPE_CAMERA_FOV_DEG);
  });

  it("narrows vertical FOV accurately when viewport is wider than video (top/bottom crop)", () => {
    const videoAspect = 16 / 9;
    const viewportAspect = 21 / 9;
    const fov = computeCoverCameraFov(videoAspect, viewportAspect, 63);
    assert.ok(fov < 63 && fov > 45);

    // Horizontal FOV must remain identical to uncropped video horizontal FOV.
    const origHorizTan = videoAspect * Math.tan((63 * Math.PI) / 360);
    const newHorizTan = viewportAspect * Math.tan((fov * Math.PI) / 360);
    assert.ok(Math.abs(origHorizTan - newHorizTan) < 1e-9);
  });

  it("mirrors X translation, yaw, and roll while preserving pitch and positive determinant", () => {
    const euler = new Euler(0.2, 0.35, -0.15, "XYZ"); // pitch, yaw, roll
    const quat = new Quaternion().setFromEuler(euler);
    const rawMat = new Matrix4().compose(
      new Vector3(4.5, -1.2, -48),
      quat,
      new Vector3(1.05, 1.05, 1.05),
    );

    const mirrored = decomposeFacialMatrix(rawMat.elements, true);
    assert.ok(mirrored);
    assert.ok(Math.abs(mirrored.position[0] - -4.5) < 1e-6);
    assert.ok(Math.abs(mirrored.position[1] - -1.2) < 1e-6);
    assert.ok(Math.abs(mirrored.position[2] - -48) < 1e-6);
    assert.ok(Math.abs(mirrored.scale - 1.05) < 1e-6);

    const mirroredQuat = new Quaternion(...mirrored.quaternion);
    const mirroredEuler = new Euler().setFromQuaternion(mirroredQuat, "XYZ");
    // Pitch stays identical; yaw and roll invert sign.
    assert.ok(Math.abs(mirroredEuler.x - euler.x) < 1e-6);
    assert.ok(Math.abs(mirroredEuler.y - -euler.y) < 1e-6);
    assert.ok(Math.abs(mirroredEuler.z - -euler.z) < 1e-6);

    // Recomposed matrix must have positive determinant (no inverted normals).
    const recomposed = new Matrix4().compose(
      new Vector3(...mirrored.position),
      mirroredQuat,
      new Vector3(mirrored.scale, mirrored.scale, mirrored.scale),
    );
    assert.ok(recomposed.determinant() > 0);
  });

  it("rejects malformed or NaN matrix inputs", () => {
    assert.equal(decomposeFacialMatrix([1, 2, 3]), null);
    const bad = new Array(16).fill(0);
    bad[0] = Number.NaN;
    assert.equal(decomposeFacialMatrix(bad), null);
  });

  it("skips temple width recalibration during strong head yaw to avoid foreshortening", () => {
    const landmarks = Array.from({ length: 478 }, () => ({ x: 0.5, y: 0.5, z: 0 }));
    landmarks[FACE_LANDMARK_INDEX.LEFT_TEMPLE] = { x: 0.4, y: 0.5, z: 0.05 };
    landmarks[FACE_LANDMARK_INDEX.RIGHT_TEMPLE] = { x: 0.6, y: 0.5, z: -0.05 };
    landmarks[FACE_LANDMARK_INDEX.LEFT_EYE_OUTER] = { x: 0.44, y: 0.48, z: 0.02 };
    landmarks[FACE_LANDMARK_INDEX.RIGHT_EYE_OUTER] = { x: 0.56, y: 0.48, z: -0.02 };
    // Nose shifted far toward right temple due to yaw rotation:
    landmarks[FACE_LANDMARK_INDEX.NOSE_BRIDGE] = { x: 0.56, y: 0.49, z: -0.06 };

    assert.equal(estimateFrontalTempleFactor(landmarks), null);
  });

  it("damps micro-jitter near rest and tracks fast movements tightly in PoseSmoother", () => {
    const smoother = new PoseSmoother();
    const basePose = {
      position: [0, 0, -50] as [number, number, number],
      quaternion: [0, 0, 0, 1] as [number, number, number, number],
      scale: 1,
    };

    const p0 = smoother.update(basePose, 1000);
    assert.deepEqual(p0.position, [0, 0, -50]);

    // Tiny 0.08 cm stationary jitter over 16ms is strongly damped (< 30% pass-through).
    const jittered = smoother.update(
      { ...basePose, position: [0.08, 0, -50] },
      1016,
    );
    assert.ok(jittered.position[0] > 0 && jittered.position[0] < 0.025);

    // Rapid 8 cm head movement over 16ms passes > 85% immediately (low latency).
    const fastMove = smoother.update(
      { ...basePose, position: [8, 0, -50] },
      1032,
    );
    assert.ok(fastMove.position[0] > 6.8);
  });

  it("snaps cleanly after face exit/re-entry gap and handles antipodal quaternions", () => {
    const smoother = new PoseSmoother();
    smoother.update(
      {
        position: [-6, 2, -45],
        quaternion: [0, 0, 0, 1],
        scale: 1,
      },
      1000,
    );

    // After >300ms tracking loss, re-entering at a new spot snaps immediately without lag/fly-in.
    const reentered = smoother.update(
      {
        position: [5, -1, -52],
        quaternion: [0, 0, 0, -1], // antipodal representation of identity rotation
        scale: 1.04,
      },
      1500,
    );
    assert.deepEqual(reentered.position, [5, -1, -52]);

    // Subsequent frame with +w hemisphere interpolates along shortest 0-radian arc (no 360 flip).
    const nextFrame = smoother.update(
      {
        position: [5, -1, -52],
        quaternion: [0, 0, 0, 1],
        scale: 1.04,
      },
      1516,
    );
    assert.ok(Math.abs(Math.abs(nextFrame.quaternion[3]) - 1) < 1e-6);

    // Manual recenter() resets initialization so next frame snaps cleanly.
    smoother.reset();
    const afterReset = smoother.update(
      {
        position: [0, 0, -48],
        quaternion: [0, 0, 0, 1],
        scale: 1,
      },
      1532,
    );
    assert.deepEqual(afterReset.position, [0, 0, -48]);
  });
});
