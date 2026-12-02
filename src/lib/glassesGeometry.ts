import {
  BoxGeometry,
  BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  ExtrudeGeometry,
  Path,
  Shape,
  SphereGeometry,
  SplineCurve,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import type { GlassesStyleId } from "../types/glasses.ts";

/** Canonical eyewear anchor [x, y, z] in MediaPipe head-space centimeters. */
export const GLASSES_ANCHOR_CM: readonly [number, number, number] = [
  0, 2.32, 6.35,
];

/** Proportion multiplier fitting canonical 14cm frames naturally onto real faces. */
export const GLASSES_FIT_SCALE = 0.88;

/** Natural downward pantoscopic tilt (radians) of eyeglasses on the face. */
export const GLASSES_PANTOSCOPIC_TILT_RAD = -0.06;

const HINGE_X = 6.95;

export interface GlassesGeometrySet {
  frame: BufferGeometry;
  lenses: BufferGeometry;
  hardware: BufferGeometry;
}

function normalizeForMerge(geo: BufferGeometry): BufferGeometry {
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo;
  if (nonIndexed !== geo) {
    geo.dispose();
  }
  nonIndexed.computeVertexNormals();
  for (const attr of Object.keys(nonIndexed.attributes)) {
    if (attr !== "position" && attr !== "normal") {
      nonIndexed.deleteAttribute(attr);
    }
  }
  return nonIndexed;
}

function mergeAndDispose(parts: BufferGeometry[]): BufferGeometry {
  const normalized = parts.map(normalizeForMerge);
  const merged = mergeGeometries(normalized, false);
  for (const part of normalized) {
    part.dispose();
  }
  if (!merged) {
    throw new Error("Failed to merge eyewear BufferGeometry parts.");
  }
  merged.computeBoundingBox();
  merged.computeBoundingSphere();
  return merged;
}

/**
 * Samples a closed smooth 2D contour defined in right-eye coordinates (+u = temple,
 * -u = nasal) and reflects properly for left (`side = -1`) or right (`side = 1`) eye
 * while preserving counter-clockwise winding.
 */
function sampleClosedSpline(
  controlPoints: readonly [number, number][],
  centerX: number,
  centerY: number,
  side: -1 | 1,
  divisions: number = 64,
): Vector2[] {
  const curve = new SplineCurve(
    controlPoints.map(([u, v]) => new Vector2(u, v)),
  );
  const raw = curve.getPoints(divisions);
  // Drop duplicate closing endpoint from getPoints.
  raw.pop();

  const mapped = raw.map(
    (p) => new Vector2(side * (centerX + p.x), centerY + p.y),
  );
  if (side === -1) {
    mapped.reverse();
  }
  return mapped;
}

function mapPolygonContour(
  points: readonly [number, number][],
  centerX: number,
  centerY: number,
  side: -1 | 1,
): Vector2[] {
  const mapped = points.map(
    ([u, v]) => new Vector2(side * (centerX + u), centerY + v),
  );
  if (side === -1) {
    mapped.reverse();
  }
  return mapped;
}

function buildRimPairAndLenses(options: {
  outerPoints: readonly [number, number][];
  innerPoints: readonly [number, number][];
  centerX: number;
  centerY: number;
  rimDepth: number;
  rimBevel: number;
  polygonal?: boolean;
}): { rims: BufferGeometry[]; lenses: BufferGeometry[] } {
  const {
    outerPoints,
    innerPoints,
    centerX,
    centerY,
    rimDepth,
    rimBevel,
    polygonal = false,
  } = options;

  const rims: BufferGeometry[] = [];
  const lenses: BufferGeometry[] = [];

  for (const side of [-1, 1] as const) {
    const outerPts = polygonal
      ? mapPolygonContour(outerPoints, centerX, centerY, side)
      : sampleClosedSpline(outerPoints, centerX, centerY, side, 64);
    const innerPts = polygonal
      ? mapPolygonContour(innerPoints, centerX, centerY, side)
      : sampleClosedSpline(innerPoints, centerX, centerY, side, 64);

    const rimShape = new Shape(outerPts);
    const holePath = new Path([...innerPts].reverse());
    rimShape.holes.push(holePath);

    const rimGeo = new ExtrudeGeometry(rimShape, {
      depth: rimDepth,
      bevelEnabled: true,
      bevelThickness: rimBevel,
      bevelSize: rimBevel * 0.85,
      bevelSegments: 3,
      curveSegments: 24,
    });
    rimGeo.translate(0, 0, -rimDepth * 0.5);
    rims.push(rimGeo);

    const lensShape = new Shape(innerPts);
    const lensDepth = 0.1;
    const lensGeo = new ExtrudeGeometry(lensShape, {
      depth: lensDepth,
      bevelEnabled: true,
      bevelThickness: 0.025,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 24,
    });
    lensGeo.translate(0, 0, -lensDepth * 0.4);
    lenses.push(lensGeo);
  }

  return { rims, lenses };
}

function buildBridgeTube(
  halfSpanX: number,
  yStart: number,
  yPeak: number,
  zBulge: number,
  radius: number,
): BufferGeometry {
  const curve = new CatmullRomCurve3([
    new Vector3(-halfSpanX, yStart, 0),
    new Vector3(-halfSpanX * 0.48, yPeak, zBulge),
    new Vector3(0, yPeak + 0.05, zBulge * 1.15),
    new Vector3(halfSpanX * 0.48, yPeak, zBulge),
    new Vector3(halfSpanX, yStart, 0),
  ]);
  return new TubeGeometry(curve, 24, radius, 12, false);
}

function buildTempleArms(options: {
  hingeY: number;
  radius: number;
  verticalFlatten?: number;
}): BufferGeometry[] {
  const { hingeY, radius, verticalFlatten = 1.6 } = options;
  const arms: BufferGeometry[] = [];

  for (const side of [-1, 1] as const) {
    const sx = 0.62;
    const curve = new CatmullRomCurve3([
      new Vector3(side * HINGE_X, hingeY, -0.05),
      new Vector3(side * (HINGE_X + 0.18 / sx), hingeY + 0.02 / verticalFlatten, -3.2),
      new Vector3(side * (HINGE_X + 0.22 / sx), hingeY - 0.08 / verticalFlatten, -6.7),
      new Vector3(side * (HINGE_X + 0.05 / sx), hingeY - 0.68 / verticalFlatten, -8.4),
      new Vector3(side * (HINGE_X - 0.15 / sx), hingeY - 1.35 / verticalFlatten, -9.5),
    ]);
    const tube = new TubeGeometry(curve, 32, radius, 10, false);
    // Flatten cross-section into an oval/acetateside temple profile while keeping path exact.
    tube.scale(sx, verticalFlatten, 1);
    tube.translate(side * HINGE_X * (1 - sx), hingeY * (1 - verticalFlatten), 0);
    arms.push(tube);
  }

  return arms;
}

function buildEndpieceLugs(
  innerX: number,
  outerX: number,
  y: number,
  height: number,
  depth: number,
): BufferGeometry[] {
  const width = outerX - innerX;
  return ([-1, 1] as const).map((side) => {
    const box = new BoxGeometry(width, height, depth);
    box.translate(side * (innerX + width * 0.5), y, -depth * 0.15);
    return box;
  });
}

function buildHingesAndNosePads(hingeY: number): BufferGeometry[] {
  const parts: BufferGeometry[] = [];

  for (const side of [-1, 1] as const) {
    // Inner barrel hinge hardware
    const barrel = new CylinderGeometry(0.14, 0.14, 0.34, 10);
    barrel.translate(side * (HINGE_X - 0.08), hingeY, -0.22);
    parts.push(barrel);

    // Nose pad + delicate pad arm
    const pad = new SphereGeometry(0.24, 12, 10);
    pad.scale(0.55, 1.35, 0.85);
    pad.rotateZ(side * 0.28);
    pad.rotateY(side * -0.22);
    pad.translate(side * 0.88, -0.25, -0.32);
    parts.push(pad);

    const padArm = new CylinderGeometry(0.045, 0.045, 0.42, 8);
    padArm.rotateX(Math.PI * 0.42);
    padArm.rotateZ(side * -0.35);
    padArm.translate(side * 0.96, -0.05, -0.16);
    parts.push(padArm);
  }

  return parts;
}

function buildWayfarer(): GlassesGeometrySet {
  // CCW points in right-eye space (+u = outer temple, -u = inner nose).
  const outer: [number, number][] = [
    [-2.42, 0.72],
    [-2.25, -1.25],
    [-0.95, -2.02],
    [1.15, -1.98],
    [2.52, -1.08],
    [3.48, 1.18],
    [3.55, 1.72],
    [1.45, 1.86],
    [-1.25, 1.68],
  ];
  const inner: [number, number][] = [
    [-2.02, 0.62],
    [-1.88, -1.02],
    [-0.82, -1.64],
    [1.02, -1.6],
    [2.12, -0.86],
    [2.52, 0.96],
    [2.32, 1.36],
    [1.1, 1.44],
    [-1.08, 1.3],
  ];

  const { rims, lenses } = buildRimPairAndLenses({
    outerPoints: outer,
    innerPoints: inner,
    centerX: 3.4,
    centerY: -0.15,
    rimDepth: 0.34,
    rimBevel: 0.075,
  });

  const bridge = buildBridgeTube(1.18, 0.78, 1.15, 0.2, 0.24);
  const temples = buildTempleArms({
    hingeY: 1.25,
    radius: 0.22,
    verticalFlatten: 1.75,
  });

  const hardware = buildHingesAndNosePads(1.25);
  // Signature dual metallic corner rivets on outer brow front
  for (const side of [-1, 1] as const) {
    for (const dx of [-0.18, 0.14]) {
      const pin = new CylinderGeometry(0.065, 0.065, 0.08, 10);
      pin.rotateX(Math.PI * 0.5);
      pin.translate(side * (6.42 + dx), 1.32, 0.24);
      hardware.push(pin);
    }
  }

  return {
    frame: mergeAndDispose([...rims, bridge, ...temples]),
    lenses: mergeAndDispose(lenses),
    hardware: mergeAndDispose(hardware),
  };
}

function buildAviator(): GlassesGeometrySet {
  const outer: [number, number][] = [
    [-2.35, 0.85],
    [-2.18, -0.95],
    [-0.85, -2.18],
    [0.95, -2.35],
    [2.38, -1.42],
    [2.78, 0.35],
    [2.62, 1.58],
    [0.85, 1.78],
    [-1.45, 1.65],
  ];
  const inner: [number, number][] = outer.map(([u, v]) => [
    u * 0.925,
    v * 0.925,
  ]);

  const { rims, lenses } = buildRimPairAndLenses({
    outerPoints: outer,
    innerPoints: inner,
    centerX: 3.42,
    centerY: -0.25,
    rimDepth: 0.16,
    rimBevel: 0.04,
  });

  // Double bridge: arched lower nasal bridge + signature straight top brow bar
  const lowerBridge = buildBridgeTube(1.22, 0.65, 0.92, 0.16, 0.085);
  const upperBar = new CylinderGeometry(0.075, 0.075, 3.6, 12);
  upperBar.rotateZ(Math.PI * 0.5);
  upperBar.translate(0, 1.42, 0.08);

  const lugs = buildEndpieceLugs(6.12, HINGE_X + 0.05, 0.85, 0.18, 0.18);
  const temples = buildTempleArms({
    hingeY: 0.85,
    radius: 0.095,
    verticalFlatten: 1.15,
  });

  return {
    frame: mergeAndDispose([...rims, lowerBridge, upperBar, ...lugs, ...temples]),
    lenses: mergeAndDispose(lenses),
    hardware: mergeAndDispose(buildHingesAndNosePads(0.85)),
  };
}

function buildRound(): GlassesGeometrySet {
  const steps = 12;
  const rOuter = 2.26;
  const rInner = 1.94;
  const outer: [number, number][] = [];
  const inner: [number, number][] = [];
  for (let i = 0; i < steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    outer.push([Math.cos(theta) * rOuter, Math.sin(theta) * rOuter * 0.96]);
    inner.push([Math.cos(theta) * rInner, Math.sin(theta) * rInner * 0.96]);
  }

  const { rims, lenses } = buildRimPairAndLenses({
    outerPoints: outer,
    innerPoints: inner,
    centerX: 3.22,
    centerY: -0.1,
    rimDepth: 0.28,
    rimBevel: 0.065,
  });

  const bridge = buildBridgeTube(1.12, 0.42, 0.86, 0.2, 0.17);
  const lugs = buildEndpieceLugs(5.38, HINGE_X + 0.05, 0.45, 0.34, 0.28);
  const temples = buildTempleArms({
    hingeY: 0.45,
    radius: 0.15,
    verticalFlatten: 1.4,
  });

  const hardware = buildHingesAndNosePads(0.45);
  for (const side of [-1, 1] as const) {
    const rivet = new CylinderGeometry(0.065, 0.065, 0.07, 10);
    rivet.rotateX(Math.PI * 0.5);
    rivet.translate(side * 6.15, 0.45, 0.16);
    hardware.push(rivet);
  }

  return {
    frame: mergeAndDispose([...rims, bridge, ...lugs, ...temples]),
    lenses: mergeAndDispose(lenses),
    hardware: mergeAndDispose(hardware),
  };
}

function buildCatEye(): GlassesGeometrySet {
  const outer: [number, number][] = [
    [-2.32, 0.58],
    [-2.05, -1.08],
    [-0.78, -1.78],
    [1.05, -1.62],
    [2.45, -0.58],
    [3.58, 1.85],
    [3.42, 2.28],
    [1.25, 1.72],
    [-1.18, 1.32],
  ];
  const inner: [number, number][] = [
    [-1.92, 0.48],
    [-1.7, -0.82],
    [-0.65, -1.42],
    [0.92, -1.28],
    [2.02, -0.42],
    [2.68, 1.32],
    [2.42, 1.58],
    [0.98, 1.3],
    [-0.98, 1.0],
  ];

  const { rims, lenses } = buildRimPairAndLenses({
    outerPoints: outer,
    innerPoints: inner,
    centerX: 3.38,
    centerY: -0.1,
    rimDepth: 0.32,
    rimBevel: 0.075,
  });

  const bridge = buildBridgeTube(1.16, 0.58, 0.96, 0.2, 0.2);
  const temples = buildTempleArms({
    hingeY: 1.42,
    radius: 0.19,
    verticalFlatten: 1.65,
  });

  const hardware = buildHingesAndNosePads(1.42);
  for (const side of [-1, 1] as const) {
    const accent = new BoxGeometry(0.42, 0.12, 0.08);
    accent.rotateZ(side * 0.42);
    accent.translate(side * 6.45, 1.72, 0.22);
    hardware.push(accent);
  }

  return {
    frame: mergeAndDispose([...rims, bridge, ...temples]),
    lenses: mergeAndDispose(lenses),
    hardware: mergeAndDispose(hardware),
  };
}

function buildRimless(): GlassesGeometrySet {
  // Crisp chamfered octagonal/hexagonal lens silhouette (CCW in right-eye coords).
  const hexPoints: [number, number][] = [
    [-2.35, 0.78],
    [-2.35, -0.72],
    [-1.35, -1.72],
    [1.38, -1.72],
    [2.48, -0.68],
    [2.48, 0.85],
    [1.48, 1.65],
    [-1.32, 1.6],
  ];

  const lenses: BufferGeometry[] = [];
  for (const side of [-1, 1] as const) {
    const pts = mapPolygonContour(hexPoints, 3.35, -0.05, side);
    const lensShape = new Shape(pts);
    const lensGeo = new ExtrudeGeometry(lensShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.035,
      bevelSegments: 2,
    });
    lensGeo.translate(0, 0, -0.08);
    lenses.push(lensGeo);
  }

  // Minimalist titanium bridge + outer endpiece wires + ultra-slim temples
  const bridge = buildBridgeTube(1.12, 0.42, 0.72, 0.16, 0.085);
  const lugs = buildEndpieceLugs(5.78, HINGE_X + 0.05, 0.55, 0.14, 0.14);
  const temples = buildTempleArms({
    hingeY: 0.55,
    radius: 0.09,
    verticalFlatten: 1.15,
  });

  // Drill-mount lens clasps gripping inner & outer edges of floating glass
  const hardware = buildHingesAndNosePads(0.55);
  for (const side of [-1, 1] as const) {
    for (const xPos of [1.18, 5.65]) {
      const clasp = new BoxGeometry(0.32, 0.16, 0.28);
      clasp.translate(side * xPos, xPos < 3 ? 0.42 : 0.55, 0.02);
      hardware.push(clasp);

      const bolt = new CylinderGeometry(0.055, 0.055, 0.32, 10);
      bolt.rotateX(Math.PI * 0.5);
      bolt.translate(
        side * (xPos + (xPos < 3 ? 0.12 : -0.12)),
        xPos < 3 ? 0.42 : 0.55,
        0.02,
      );
      hardware.push(bolt);
    }
  }

  return {
    frame: mergeAndDispose([bridge, ...lugs, ...temples]),
    lenses: mergeAndDispose(lenses),
    hardware: mergeAndDispose(hardware),
  };
}

/**
 * Builds merged `{ frame, lenses, hardware }` BufferGeometries for any eyewear style
 * in MediaPipe metric centimeters (3 total draw calls per glasses instance).
 */
export function buildGlassesStyleGeometries(
  style: GlassesStyleId,
): GlassesGeometrySet {
  switch (style) {
    case "wayfarer":
      return buildWayfarer();
    case "aviator":
      return buildAviator();
    case "round":
      return buildRound();
    case "cateye":
      return buildCatEye();
    case "rimless":
      return buildRimless();
  }
}

/**
 * Builds the invisible depth-only 3D head & nasal bridge occluder in MediaPipe
 * canonical head-space centimeters so far temple arms tuck naturally behind the
 * user's face during yaw turns without clipping front lenses.
 */
export function buildHeadOccluderGeometry(): BufferGeometry {
  const cranium = new SphereGeometry(1, 32, 24);
  cranium.scale(6.55, 8.7, 6.9);
  cranium.translate(0, 1.0, -1.3);

  const nasalBridge = new CapsuleGeometry(0.68, 1.9, 8, 16);
  nasalBridge.rotateX(-0.22);
  nasalBridge.translate(0, 1.65, 5.05);

  return mergeAndDispose([cranium, nasalBridge]);
}
