import type { GlassesConfig, GlassesStyleId } from "../types/glasses.ts";

export interface GlassesStyleOption {
  id: GlassesStyleId;
  label: string;
  tagline: string;
}

export interface FrameFinishPreset {
  id: string;
  label: string;
  color: string;
  metalness: number;
  roughness: number;
}

export interface LensTintPreset {
  id: string;
  label: string;
  color: string;
  opacity: number;
}

export const GLASSES_STYLES: readonly GlassesStyleOption[] = [
  {
    id: "wayfarer",
    label: "Wayfarer",
    tagline: "Bold sculpted acetate trapezoid",
  },
  {
    id: "aviator",
    label: "Aviator",
    tagline: "Teardrop wire rim with double bridge",
  },
  {
    id: "round",
    label: "Round Classic",
    tagline: "Vintage circular optical silhouette",
  },
  {
    id: "cateye",
    label: "Cat-Eye",
    tagline: "Upswept browline with tapered wing",
  },
  {
    id: "rimless",
    label: "Rimless Hex",
    tagline: "Floating geometric lenses & titanium arms",
  },
] as const;

export const FRAME_FINISH_PRESETS: readonly FrameFinishPreset[] = [
  {
    id: "obsidian",
    label: "Obsidian Black",
    color: "#16181d",
    metalness: 0.08,
    roughness: 0.32,
  },
  {
    id: "gold",
    label: "Champagne Gold",
    color: "#d4af37",
    metalness: 0.92,
    roughness: 0.16,
  },
  {
    id: "silver",
    label: "Brushed Silver",
    color: "#c8d0da",
    metalness: 0.88,
    roughness: 0.26,
  },
  {
    id: "tortoise",
    label: "Amber Tortoise",
    color: "#7c3f16",
    metalness: 0.06,
    roughness: 0.18,
  },
  {
    id: "rosegold",
    label: "Rose Gold",
    color: "#dca08a",
    metalness: 0.9,
    roughness: 0.2,
  },
  {
    id: "cobalt",
    label: "Cobalt Navy",
    color: "#1e3a8a",
    metalness: 0.12,
    roughness: 0.26,
  },
  {
    id: "crimson",
    label: "Crimson",
    color: "#991b1b",
    metalness: 0.1,
    roughness: 0.24,
  },
  {
    id: "slate",
    label: "Titanium Slate",
    color: "#64748b",
    metalness: 0.72,
    roughness: 0.3,
  },
] as const;

export const LENS_TINT_PRESETS: readonly LensTintPreset[] = [
  {
    id: "smoke",
    label: "Charcoal Smoke",
    color: "#1b2028",
    opacity: 0.72,
  },
  {
    id: "clear",
    label: "Clear Optical",
    color: "#e6f2ff",
    opacity: 0.14,
  },
  {
    id: "amber",
    label: "Warm Amber",
    color: "#6b3e16",
    opacity: 0.64,
  },
  {
    id: "g15",
    label: "Forest G-15",
    color: "#213a2c",
    opacity: 0.68,
  },
  {
    id: "ocean",
    label: "Ocean Blue",
    color: "#154c88",
    opacity: 0.6,
  },
  {
    id: "rose",
    label: "Rose Quartz",
    color: "#9e425c",
    opacity: 0.54,
  },
] as const;

export const DEFAULT_GLASSES_CONFIG: GlassesConfig = {
  style: "wayfarer",
  frameColor: FRAME_FINISH_PRESETS[0].color,
  frameMetalness: FRAME_FINISH_PRESETS[0].metalness,
  frameRoughness: FRAME_FINISH_PRESETS[0].roughness,
  lensColor: LENS_TINT_PRESETS[0].color,
  lensOpacity: LENS_TINT_PRESETS[0].opacity,
};
