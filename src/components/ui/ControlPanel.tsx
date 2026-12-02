"use client";

import type { IconHandle } from "@animateicons/react";
import { RotateCcwIcon } from "@animateicons/react/lucide";
import { Palette, ShieldCheck } from "@phosphor-icons/react";
import { Check, RotateCcw } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useRef } from "react";
import {
  DEFAULT_GLASSES_CONFIG,
  FRAME_FINISH_PRESETS,
  GLASSES_STYLES,
  LENS_TINT_PRESETS,
} from "@/lib/catalog";
import type { GlassesConfig, GlassesStyleId } from "@/types/glasses";

export interface ControlPanelProps {
  config: GlassesConfig;
  onChange: (next: GlassesConfig) => void;
  onReset: () => void;
}

function StyleSilhouette({ style }: { style: GlassesStyleId }) {
  switch (style) {
    case "wayfarer":
      return (
        <svg viewBox="0 0 48 18" className="h-4 w-10 shrink-0" fill="none" aria-hidden="true">
          <path
            d="M2 5.5L20 6.2L18.5 14.2C17.8 15.6 15.5 16 11 16C6.5 16 4.4 14.8 3.6 12.2L2 5.5ZM46 5.5L28 6.2L29.5 14.2C30.2 15.6 32.5 16 37 16C41.5 16 43.6 14.8 44.4 12.2L46 5.5ZM20 7.2Q24 5.6 28 7.2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "aviator":
      return (
        <svg viewBox="0 0 48 18" className="h-4 w-10 shrink-0" fill="none" aria-hidden="true">
          <path
            d="M3 5.2C7 4.4 16 4.8 20.2 6.2C20.5 11.2 17.5 16.4 12.2 16.4C6.8 16.4 3.2 12.2 3 5.2ZM45 5.2C41 4.4 32 4.8 27.8 6.2C27.5 11.2 30.5 16.4 35.8 16.4C41.2 16.4 44.8 12.2 45 5.2ZM18.5 4.8H29.5M20.2 7.4Q24 6.2 27.8 7.4"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "round":
      return (
        <svg viewBox="0 0 48 18" className="h-4 w-10 shrink-0" fill="none" aria-hidden="true">
          <circle cx="13" cy="9.5" r="6.5" stroke="currentColor" strokeWidth="1.9" />
          <circle cx="35" cy="9.5" r="6.5" stroke="currentColor" strokeWidth="1.9" />
          <path d="M19.5 8.5Q24 5.8 28.5 8.5M2 9H6.5M41.5 9H46" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        </svg>
      );
    case "cateye":
      return (
        <svg viewBox="0 0 48 18" className="h-4 w-10 shrink-0" fill="none" aria-hidden="true">
          <path
            d="M2 3.2L19.8 6.8L18.4 13.6C17.4 15.6 14 16.2 10.5 15.8C6.5 15.2 4.2 12.4 2 3.2ZM46 3.2L28.2 6.8L29.6 13.6C30.6 15.6 34 16.2 37.5 15.8C41.5 15.2 43.8 12.4 46 3.2ZM19.8 7.6Q24 6 28.2 7.6"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "rimless":
      return (
        <svg viewBox="0 0 48 18" className="h-4 w-10 shrink-0" fill="none" aria-hidden="true">
          <polygon
            points="5,6 9,3.8 17,3.8 20,6.5 20,12 16.5,15 8.5,15 5,12"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeDasharray="18 2"
          />
          <polygon
            points="43,6 39,3.8 31,3.8 28,6.5 28,12 31.5,15 39.5,15 43,12"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeDasharray="18 2"
          />
          <path d="M20 8.5Q24 6.8 28 8.5M2 8.5H5M43 8.5H46" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
}

function isDefaultConfig(config: GlassesConfig): boolean {
  return (
    config.style === DEFAULT_GLASSES_CONFIG.style &&
    config.frameColor.toLowerCase() === DEFAULT_GLASSES_CONFIG.frameColor.toLowerCase() &&
    config.lensColor.toLowerCase() === DEFAULT_GLASSES_CONFIG.lensColor.toLowerCase() &&
    Math.abs(config.lensOpacity - DEFAULT_GLASSES_CONFIG.lensOpacity) < 0.005
  );
}

export function ControlPanel({ config, onChange, onReset }: ControlPanelProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const resetIconRef = useRef<IconHandle>(null);

  const activeFramePreset = FRAME_FINISH_PRESETS.find(
    (p) => p.color.toLowerCase() === config.frameColor.toLowerCase(),
  );
  const activeLensPreset = LENS_TINT_PRESETS.find(
    (p) => p.color.toLowerCase() === config.lensColor.toLowerCase(),
  );

  const tintPercent = Math.round(config.lensOpacity * 100);
  const atDefault = isDefaultConfig(config);

  return (
    <aside
      aria-label="Eyewear customization controls"
      className="glass-panel panel-scroll fixed inset-x-3 bottom-3 z-30 flex max-h-[43dvh] flex-col overflow-y-auto rounded-2xl p-4 lg:top-5 lg:right-5 lg:bottom-5 lg:left-auto lg:max-h-none lg:w-[376px] lg:p-4.5"
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-3">
        <h2 className="text-base font-semibold tracking-tight text-[#f4f6fb]">
          Customize Eyewear
        </h2>
        <button
          type="button"
          onClick={onReset}
          disabled={atDefault}
          onMouseEnter={() => {
            if (!reducedMotion) resetIconRef.current?.startAnimation();
          }}
          onMouseLeave={() => {
            resetIconRef.current?.stopAnimation();
          }}
          className="pressable inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/12 bg-white/6 px-3 py-1.5 text-xs font-medium text-[#f4f6fb] hover:bg-white/12 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {reducedMotion ? (
            <RotateCcw size={13} aria-hidden="true" />
          ) : (
            <RotateCcwIcon ref={resetIconRef} size={13} />
          )}
          <span>Reset</span>
        </button>
      </div>

      {/* 1. Frame Style */}
      <section className="mt-3.5">
        <div className="mb-2 flex items-baseline justify-between">
          <h3 className="text-sm font-semibold text-[#f4f6fb]">Frame Style</h3>
          <span className="text-xs font-medium text-[#b5c0d4]">
            {GLASSES_STYLES.find((s) => s.id === config.style)?.label}
          </span>
        </div>

        <div
          role="radiogroup"
          aria-label="Frame style"
          className="grid grid-cols-1 gap-1"
        >
          {GLASSES_STYLES.map((styleOption) => {
            const selected = config.style === styleOption.id;
            return (
              <button
                key={styleOption.id}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => onChange({ ...config, style: styleOption.id })}
                className={`pressable relative flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors ${
                  selected
                    ? "text-[#f4f6fb]"
                    : "bg-white/[0.04] text-[#b5c0d4] hover:bg-white/[0.08] hover:text-[#f4f6fb]"
                }`}
              >
                {selected && (
                  <motion.span
                    layoutId={reducedMotion ? undefined : "active-style-pill"}
                    transition={{ type: "spring", bounce: 0, duration: 0.3 }}
                    className="pointer-events-none absolute inset-0 rounded-xl border border-[#f0c674]/55 bg-white/[0.12]"
                  />
                )}
                <span
                  className={`relative z-10 ${
                    selected ? "text-[#f0c674]" : "text-[#b5c0d4]"
                  }`}
                >
                  <StyleSilhouette style={styleOption.id} />
                </span>
                <span className="relative z-10 min-w-0 flex-1">
                  <span className="block text-sm font-medium leading-tight">
                    {styleOption.label}
                  </span>
                  <span className="block truncate text-[11px] leading-snug text-[#b5c0d4]">
                    {styleOption.tagline}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 2. Frame Color & Finish */}
      <section className="mt-4.5">
        <div className="mb-2 flex items-baseline justify-between">
          <h3 className="text-sm font-semibold text-[#f4f6fb]">Frame Color</h3>
          <span className="text-xs font-medium text-[#b5c0d4]">
            {activeFramePreset ? activeFramePreset.label : config.frameColor.toUpperCase()}
          </span>
        </div>

        <div
          role="radiogroup"
          aria-label="Frame color presets"
          className="grid grid-cols-4 gap-1.5"
        >
          {FRAME_FINISH_PRESETS.map((preset) => {
            const selected =
              config.frameColor.toLowerCase() === preset.color.toLowerCase();
            const isLightSwatch =
              preset.id === "silver" ||
              preset.id === "gold" ||
              preset.id === "rosegold";

            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={preset.label}
                title={preset.label}
                onClick={() =>
                  onChange({
                    ...config,
                    frameColor: preset.color,
                    frameMetalness: preset.metalness,
                    frameRoughness: preset.roughness,
                  })
                }
                className={`pressable group flex cursor-pointer flex-col items-center gap-1 rounded-xl border px-1.5 py-1.5 transition-colors ${
                  selected
                    ? "border-[#f0c674]/70 bg-white/[0.13]"
                    : "border-white/10 bg-white/[0.04] hover:bg-white/[0.08]"
                }`}
              >
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full border border-white/25 shadow-sm"
                  style={{
                    background:
                      preset.metalness > 0.6
                        ? `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.65), ${preset.color} 58%, rgba(0,0,0,0.45) 100%)`
                        : preset.color,
                  }}
                >
                  {selected && (
                    <Check
                      size={12}
                      strokeWidth={2.75}
                      className={isLightSwatch ? "text-[#0b0d12]" : "text-white"}
                      aria-hidden="true"
                    />
                  )}
                </span>
                <span className="w-full text-center text-[11px] font-medium leading-tight text-[#d8e0ef]">
                  {preset.shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Custom Frame Color Picker */}
        <label
          htmlFor="custom-frame-color"
          className="pressable mt-1.5 flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 hover:bg-white/[0.08]"
        >
          <span className="flex items-center gap-2 text-xs font-medium text-[#d8e0ef]">
            <Palette size={15} weight="duotone" className="text-[#f0c674]" aria-hidden="true" />
            <span>Custom frame color</span>
          </span>
          <span className="flex items-center gap-2">
            <span className="font-mono text-xs text-[#b5c0d4] tabular-nums">
              {config.frameColor.toUpperCase()}
            </span>
            <input
              id="custom-frame-color"
              type="color"
              value={config.frameColor}
              onChange={(e) =>
                onChange({
                  ...config,
                  frameColor: e.target.value,
                })
              }
              className="h-5 w-5 cursor-pointer rounded-full border border-white/25 bg-transparent p-0"
            />
          </span>
        </label>
      </section>

      {/* 3. Lens Color & Tint Intensity */}
      <section className="mt-4.5">
        <div className="mb-2 flex items-baseline justify-between">
          <h3 className="text-sm font-semibold text-[#f4f6fb]">Lens Color</h3>
          <span className="text-xs font-medium text-[#b5c0d4]">
            {activeLensPreset ? activeLensPreset.label : config.lensColor.toUpperCase()}
          </span>
        </div>

        <div
          role="radiogroup"
          aria-label="Lens color presets"
          className="grid grid-cols-3 gap-1.5"
        >
          {LENS_TINT_PRESETS.map((preset) => {
            const selected =
              config.lensColor.toLowerCase() === preset.color.toLowerCase();
            const isClear = preset.id === "clear";

            return (
              <button
                key={preset.id}
                type="button"
                role="radio"
                aria-checked={selected}
                aria-label={preset.label}
                title={preset.label}
                onClick={() =>
                  onChange({
                    ...config,
                    lensColor: preset.color,
                    lensOpacity: preset.opacity,
                  })
                }
                className={`pressable flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-colors ${
                  selected
                    ? "border-[#f0c674]/70 bg-white/[0.13]"
                    : "border-white/10 bg-white/[0.04] hover:bg-white/[0.08]"
                }`}
              >
                <span
                  className="flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-full border border-white/30"
                  style={{
                    background: isClear
                      ? "linear-gradient(135deg, rgba(230,242,255,0.65), rgba(255,255,255,0.12))"
                      : `linear-gradient(135deg, rgba(255,255,255,0.32), ${preset.color} 68%)`,
                  }}
                >
                  {selected && (
                    <Check
                      size={10}
                      strokeWidth={2.75}
                      className={isClear ? "text-[#0b0d12]" : "text-white"}
                      aria-hidden="true"
                    />
                  )}
                </span>
                <span className="text-xs font-medium text-[#d8e0ef]">
                  {preset.shortLabel}
                </span>
              </button>
            );
          })}
        </div>

        {/* Custom Lens Color Picker */}
        <label
          htmlFor="custom-lens-color"
          className="pressable mt-1.5 flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 hover:bg-white/[0.08]"
        >
          <span className="flex items-center gap-2 text-xs font-medium text-[#d8e0ef]">
            <Palette size={15} weight="duotone" className="text-[#f0c674]" aria-hidden="true" />
            <span>Custom lens tint</span>
          </span>
          <span className="flex items-center gap-2">
            <span className="font-mono text-xs text-[#b5c0d4] tabular-nums">
              {config.lensColor.toUpperCase()}
            </span>
            <input
              id="custom-lens-color"
              type="color"
              value={config.lensColor}
              onChange={(e) =>
                onChange({
                  ...config,
                  lensColor: e.target.value,
                })
              }
              className="h-5 w-5 cursor-pointer rounded-full border border-white/25 bg-transparent p-0"
            />
          </span>
        </label>

        {/* Tint Opacity Slider */}
        <div className="mt-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2">
          <div className="mb-1.5 flex items-center justify-between">
            <label
              htmlFor="lens-tint-slider"
              className="text-xs font-medium text-[#d8e0ef]"
            >
              Tint Density
            </label>
            <span className="font-mono text-xs font-medium text-[#f4f6fb] tabular-nums">
              {tintPercent}%
            </span>
          </div>
          <input
            id="lens-tint-slider"
            type="range"
            min={8}
            max={92}
            step={1}
            value={tintPercent}
            aria-valuetext={`${tintPercent}% lens tint density`}
            onChange={(e) =>
              onChange({
                ...config,
                lensOpacity: Number(e.target.value) / 100,
              })
            }
            className="tint-slider w-full"
          />
        </div>
      </section>

      {/* Local-Only Privacy Footer */}
      <footer className="mt-auto pt-3">
        <div className="flex items-center gap-2 border-t border-white/10 pt-2.5 text-xs text-[#b5c0d4]">
          <ShieldCheck
            size={15}
            weight="duotone"
            className="shrink-0 text-emerald-400"
            aria-hidden="true"
          />
          <span>Camera runs locally in your browser. Zero data saved.</span>
        </div>
      </footer>
    </aside>
  );
}
