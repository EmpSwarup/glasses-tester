import type { GlassesConfig, GlassesStyleId } from "../types/glasses.ts";

export interface GlassesStyleOption {
  id: GlassesStyleId;
  label: string;
  tagline: string;
}

export interface FrameFinishPreset {
  id: string;
  label: string;
  shortLabel: string;
  color: string;
  metalness: number;
  roughness: number;
}

export interface LensTintPreset {
  id: string;
  label: string;
  shortLabel: string;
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
    shortLabel: "Black",
    color: "#16181d",
    metalness: 0.08,
    roughness: 0.36,
  },
  {
    id: "gold",
    label: "Champagne Gold",
    shortLabel: "Gold",
    color: "#d4af37",
    metalness: 0.9,
    roughness: 0.2,
  },
  {
    id: "silver",
    label: "Brushed Silver",
    shortLabel: "Silver",
    color: "#c8d0da",
    metalness: 0.86,
    roughness: 0.28,
  },
  {
    id: "tortoise",
    label: "Amber Tortoise",
    shortLabel: "Tortoise",
    color: "#7c3f16",
    metalness: 0.06,
    roughness: 0.22,
  },
  {
    id: "rosegold",
    label: "Rose Gold",
    shortLabel: "Rose",
    color: "#dca08a",
    metalness: 0.88,
    roughness: 0.22,
  },
  {
    id: "cobalt",
    label: "Cobalt Navy",
    shortLabel: "Cobalt",
    color: "#1e3a8a",
    metalness: 0.12,
    roughness: 0.28,
  },
  {
    id: "crimson",
    label: "Crimson",
    shortLabel: "Crimson",
    color: "#991b1b",
    metalness: 0.1,
    roughness: 0.26,
  },
  {
    id: "slate",
    label: "Titanium Slate",
    shortLabel: "Slate",
    color: "#64748b",
    metalness: 0.68,
    roughness: 0.32,
  },
] as const;

export const LENS_TINT_PRESETS: readonly LensTintPreset[] = [
  {
    id: "smoke",
    label: "Charcoal Smoke",
    shortLabel: "Smoke",
    color: "#181d26",
    opacity: 0.68,
  },
  {
    id: "clear",
    label: "Clear Optical",
    shortLabel: "Clear",
    color: "#dceeff",
    opacity: 0.14,
  },
  {
    id: "amber",
    label: "Warm Amber",
    shortLabel: "Amber",
    color: "#6b3e16",
    opacity: 0.62,
  },
  {
    id: "g15",
    label: "Forest G-15",
    shortLabel: "G-15",
    color: "#213a2c",
    opacity: 0.66,
  },
  {
    id: "ocean",
    label: "Ocean Blue",
    shortLabel: "Ocean",
    color: "#154c88",
    opacity: 0.58,
  },
  {
    id: "rose",
    label: "Rose Quartz",
    shortLabel: "Rose",
    color: "#9e425c",
    opacity: 0.52,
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
