import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { BufferGeometry } from "three";
import {
  DEFAULT_GLASSES_CONFIG,
  FRAME_FINISH_PRESETS,
  GLASSES_STYLES,
  LENS_TINT_PRESETS,
} from "./catalog.ts";
import {
  buildGlassesStyleGeometries,
  buildHeadOccluderGeometry,
  GLASSES_ANCHOR_CM,
} from "./glassesGeometry.ts";

function assertValidBuffer(geo: BufferGeometry, label: string) {
  const pos = geo.getAttribute("position");
  const norm = geo.getAttribute("normal");
  assert.ok(pos && pos.count > 0, `${label}: missing vertices`);
  assert.ok(norm && norm.count === pos.count, `${label}: normal count mismatch`);

  for (let i = 0; i < pos.array.length; i++) {
    assert.ok(Number.isFinite(pos.array[i]), `${label}: non-finite position`);
    assert.ok(Number.isFinite(norm.array[i]), `${label}: non-finite normal`);
  }
}

describe("glassesGeometry & catalog", () => {
  it("builds bilaterally symmetric, finite, metric-sized 3D meshes for all 5 styles", () => {
    assert.equal(GLASSES_STYLES.length, 5);

    for (const { id } of GLASSES_STYLES) {
      const set = buildGlassesStyleGeometries(id);
      assertValidBuffer(set.frame, `${id}.frame`);
      assertValidBuffer(set.lenses, `${id}.lenses`);
      assertValidBuffer(set.hardware, `${id}.hardware`);

      const frameBox = set.frame.boundingBox!;
      const lensBox = set.lenses.boundingBox!;
      assert.ok(frameBox && lensBox);

      // Bilateral symmetry across X=0 (within 0.01 cm)
      assert.ok(
        Math.abs(frameBox.min.x + frameBox.max.x) < 0.01,
        `${id}: frame asymmetric (${frameBox.min.x} vs ${frameBox.max.x})`,
      );
      assert.ok(
        Math.abs(lensBox.min.x + lensBox.max.x) < 0.01,
        `${id}: lenses asymmetric`,
      );

      // Adult eyewear metric width (~13.8 - 15.2 cm) and temple arm depth (< -8.5 cm)
      const totalWidthCm = frameBox.max.x - frameBox.min.x;
      assert.ok(
        totalWidthCm >= 13.5 && totalWidthCm <= 15.5,
        `${id}: unexpected frame width ${totalWidthCm} cm`,
      );
      assert.ok(
        frameBox.min.z < -8.5,
        `${id}: temple arms too short (${frameBox.min.z} cm)`,
      );

      set.frame.dispose();
      set.lenses.dispose();
      set.hardware.dispose();
    }
  });

  it("keeps HeadOccluder wide enough for temple occlusion without clipping front lenses", () => {
    const occluder = buildHeadOccluderGeometry();
    assertValidBuffer(occluder, "headOccluder");

    const box = occluder.boundingBox!;
    assert.ok(box);
    // Lateral cranium radius > 6.4 cm so rotated head occludes far temple arm
    assert.ok(box.max.x > 6.4 && Math.abs(box.min.x + box.max.x) < 0.01);
    // Frontmost nasal dorsum point stays strictly behind glasses lens plane
    assert.ok(
      box.max.z < GLASSES_ANCHOR_CM[2] - 0.1,
      `Occluder max.z (${box.max.z}) approaches lens anchor (${GLASSES_ANCHOR_CM[2]})`,
    );

    occluder.dispose();
  });

  it("exposes valid hex colors and bounded PBR parameters in catalog presets", () => {
    assert.ok(FRAME_FINISH_PRESETS.length >= 6);
    assert.ok(LENS_TINT_PRESETS.length >= 5);
    assert.match(DEFAULT_GLASSES_CONFIG.frameColor, /^#[0-9a-fA-F]{6}$/);
    assert.match(DEFAULT_GLASSES_CONFIG.lensColor, /^#[0-9a-fA-F]{6}$/);

    for (const preset of FRAME_FINISH_PRESETS) {
      assert.match(preset.color, /^#[0-9a-fA-F]{6}$/);
      assert.ok(preset.metalness >= 0 && preset.metalness <= 1);
      assert.ok(preset.roughness >= 0 && preset.roughness <= 1);
    }
    for (const preset of LENS_TINT_PRESETS) {
      assert.match(preset.color, /^#[0-9a-fA-F]{6}$/);
      assert.ok(preset.opacity > 0 && preset.opacity <= 1);
    }
  });
});
