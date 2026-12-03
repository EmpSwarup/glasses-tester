"use client";

import { Check, Palette, RotateCcw, ShieldCheck } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useCallback, useRef, useState } from "react";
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

type WorkbenchTabId = "style" | "frame" | "lens";

const WORKBENCH_TABS: readonly { id: WorkbenchTabId; label: string }[] = [
  { id: "style", label: "Style" },
  { id: "frame", label: "Frame" },
  { id: "lens", label: "Lens" },
];

function StyleSilhouette({ style }: { style: GlassesStyleId }) {
  switch (style) {
    case "wayfarer":
      return (
        <svg viewBox="0 0 48 18" className="h-4 w-10 shrink-0" fill="none" aria-hidden="true">
          <path
            d="M2 5.5L20 6.2L18.5 14.2C17.8 15.6 15.5 16 11 16C6.5 16 4.4 14.8 3.6 12.2L2 5.5ZM46 5.5L28 6.2L29.5 14.2C30.2 15.6 32.5 16 37 16C41.5 16 43.6 14.8 44.4 12.2L46 5.5ZM20 7.2Q24 5.6 28 7.2"
            stroke="currentColor"
            strokeWidth="1.9"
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
          <circle cx="13" cy="9.5" r="6.5" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="35" cy="9.5" r="6.5" stroke="currentColor" strokeWidth="1.8" />
          <path d="M19.5 8.5Q24 5.8 28.5 8.5M2 9H6.5M41.5 9H46" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case "cateye":
      return (
        <svg viewBox="0 0 48 18" className="h-4 w-10 shrink-0" fill="none" aria-hidden="true">
          <path
            d="M2 3.2L19.8 6.8L18.4 13.6C17.4 15.6 14 16.2 10.5 15.8C6.5 15.2 4.2 12.4 2 3.2ZM46 3.2L28.2 6.8L29.6 13.6C30.6 15.6 34 16.2 37.5 15.8C41.5 15.2 43.8 12.4 46 3.2ZM19.8 7.6Q24 6 28.2 7.6"
            stroke="currentColor"
            strokeWidth="1.8"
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
            strokeWidth="1.5"
          />
          <polygon
            points="43,6 39,3.8 31,3.8 28,6.5 28,12 31.5,15 39.5,15 43,12"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path d="M20 8.5Q24 6.8 28 8.5M2 8.5H5M43 8.5H46" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
  }
}

function isDefaultConfig(config: GlassesConfig): boolean {
  return (
    config.style === DEFAULT_GLASSES_CONFIG.style &&
    config.frameColor.toLowerCase() ===
      DEFAULT_GLASSES_CONFIG.frameColor.toLowerCase() &&
    config.lensColor.toLowerCase() ===
      DEFAULT_GLASSES_CONFIG.lensColor.toLowerCase() &&
    Math.abs(config.lensOpacity - DEFAULT_GLASSES_CONFIG.lensOpacity) < 0.005
  );
}

export function ControlPanel({ config, onChange, onReset }: ControlPanelProps) {
  const reducedMotion = Boolean(useReducedMotion());
  const [activeTab, setActiveTab] = useState<WorkbenchTabId>("style");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const activeStyle = GLASSES_STYLES.find((s) => s.id === config.style);
  const activeFramePreset = FRAME_FINISH_PRESETS.find(
    (p) => p.color.toLowerCase() === config.frameColor.toLowerCase(),
  );
  const activeLensPreset = LENS_TINT_PRESETS.find(
    (p) => p.color.toLowerCase() === config.lensColor.toLowerCase(),
  );

  const tintPercent = Math.round(config.lensOpacity * 100);
  const sliderFillPct = Math.round(((tintPercent - 8) / (92 - 8)) * 100);
  const atDefault = isDefaultConfig(config);

  const handleTabKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLButtonElement>, idx: number) => {
      let nextIdx = idx;
      if (e.key === "ArrowRight") nextIdx = (idx + 1) % WORKBENCH_TABS.length;
      else if (e.key === "ArrowLeft")
        nextIdx = (idx - 1 + WORKBENCH_TABS.length) % WORKBENCH_TABS.length;
      else if (e.key === "Home") nextIdx = 0;
      else if (e.key === "End") nextIdx = WORKBENCH_TABS.length - 1;
      else return;

      e.preventDefault();
      setActiveTab(WORKBENCH_TABS[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    },
    [],
  );

  return (
    <div
      aria-label="Eyewear customization workbench"
      className="workbench-card flex h-full flex-col justify-between p-4 sm:p-5"
    >
      <div>
        {/* Workbench Header + Active Spec Summary */}
        <div className="flex items-center justify-between gap-3 border-b border-[var(--p-border)] pb-3.5">
          <div className="min-w-0">
            <p className="font-[family-name:var(--font-display)] text-lg font-medium tracking-[-0.02em] text-[var(--p-ink)]">
              Eyewear configuration
            </p>
            <p className="mt-0.5 truncate text-sm text-[var(--p-muted)] tabular-nums">
              {activeStyle?.label} —{" "}
              {activeFramePreset
                ? activeFramePreset.shortLabel
                : config.frameColor.toUpperCase()}{" "}
              /{" "}
              {activeLensPreset
                ? activeLensPreset.shortLabel
                : config.lensColor.toUpperCase()}{" "}
              {tintPercent}%
            </p>
          </div>
          <button
            type="button"
            onClick={onReset}
            disabled={atDefault}
            className="btn btn--secondary btn--compact shrink-0"
          >
            <RotateCcw size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>

        {/* Accessible 3-Tab Segmented Switcher */}
        <div
          role="tablist"
          aria-label="Customization category"
          className="mt-3.5 grid grid-cols-3 gap-1 rounded-[var(--r-md)] border border-[var(--p-border)] bg-[var(--p-bg)] p-1"
        >
          {WORKBENCH_TABS.map((tab, idx) => {
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                id={`tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls={`panel-${tab.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`relative flex min-h-[44px] cursor-pointer items-center justify-center rounded-[var(--r-sm)] px-3 text-sm font-medium transition-colors ${
                  selected
                    ? "text-[var(--p-accent-ink)]"
                    : "text-[var(--p-muted)] hover:text-[var(--p-ink)]"
                }`}
              >
                {selected && (
                  <motion.span
                    layoutId={reducedMotion ? undefined : "workbench-tab-pill"}
                    transition={{ type: "spring", bounce: 0, duration: 0.24 }}
                    className="pointer-events-none absolute inset-0 rounded-[var(--r-sm)] bg-[var(--p-accent)]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab 1: Frame Style */}
        {activeTab === "style" && (
          <div
            id="panel-style"
            role="tabpanel"
            aria-labelledby="tab-style"
            className="mt-3.5"
          >
            <div
              role="radiogroup"
              aria-label="Frame style"
              className="grid grid-cols-2 gap-2 lg:grid-cols-1"
            >
              {GLASSES_STYLES.map((styleOption) => {
                const selected = config.style === styleOption.id;
                return (
                  <button
                    key={styleOption.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() =>
                      onChange({ ...config, style: styleOption.id })
                    }
                    className={`option-tile flex min-h-[52px] w-full items-center gap-3 px-3 py-2.5 text-left ${
                      styleOption.id === "rimless" ? "col-span-2 lg:col-span-1" : ""
                    }`}
                  >
                    <span
                      className={
                        selected
                          ? "text-[var(--p-accent)]"
                          : "text-[var(--p-muted)]"
                      }
                    >
                      <StyleSilhouette style={styleOption.id} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-medium leading-tight text-[var(--p-ink)]">
                        {styleOption.label}
                      </span>
                      <span className="mt-0.5 hidden truncate text-[13px] leading-snug text-[var(--p-muted)] lg:block">
                        {styleOption.tagline}
                      </span>
                    </span>
                    {selected && (
                      <Check
                        size={16}
                        strokeWidth={2}
                        className="shrink-0 text-[var(--p-accent)]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 2: Frame Finish & Custom Color */}
        {activeTab === "frame" && (
          <div
            id="panel-frame"
            role="tabpanel"
            aria-labelledby="tab-frame"
            className="mt-3.5 space-y-2.5"
          >
            <div
              role="radiogroup"
              aria-label="Frame color presets"
              className="grid grid-cols-4 gap-2"
            >
              {FRAME_FINISH_PRESETS.map((preset) => {
                const selected =
                  config.frameColor.toLowerCase() ===
                  preset.color.toLowerCase();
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
                    className="option-tile flex min-h-[60px] flex-col items-center justify-center gap-1.5 px-2 py-2"
                  >
                    <span
                      className="flex h-6 w-6 items-center justify-center rounded-full border border-white/25"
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
                          className={
                            isLightSwatch
                              ? "text-[var(--p-accent-ink)]"
                              : "text-white"
                          }
                          aria-hidden="true"
                        />
                      )}
                    </span>
                    <span className="text-[13px] font-medium leading-tight text-[var(--p-ink)]">
                      {preset.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            <label
              htmlFor="custom-frame-color"
              className="option-tile flex min-h-[48px] items-center justify-between px-3.5 py-2"
            >
              <span className="flex items-center gap-2 text-sm font-medium text-[var(--p-ink)]">
                <Palette
                  size={16}
                  strokeWidth={1.75}
                  className="text-[var(--p-accent)]"
                  aria-hidden="true"
                />
                <span>Custom frame color</span>
              </span>
              <span className="flex items-center gap-2.5">
                <span className="text-sm text-[var(--p-muted)] tabular-nums">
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
                  className="h-7 w-7 cursor-pointer rounded-md border border-[var(--p-border-strong)] bg-transparent p-0"
                />
              </span>
            </label>
          </div>
        )}

        {/* Tab 3: Lens Tint & Density */}
        {activeTab === "lens" && (
          <div
            id="panel-lens"
            role="tabpanel"
            aria-labelledby="tab-lens"
            className="mt-3.5 space-y-2.5"
          >
            <div
              role="radiogroup"
              aria-label="Lens color presets"
              className="grid grid-cols-2 gap-2 sm:grid-cols-3"
            >
              {LENS_TINT_PRESETS.map((preset) => {
                const selected =
                  config.lensColor.toLowerCase() ===
                  preset.color.toLowerCase();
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
                    className="option-tile flex min-h-[48px] items-center gap-2.5 px-3 py-2 text-left"
                  >
                    <span
                      className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-white/30"
                      style={{
                        background: isClear
                          ? "linear-gradient(135deg, rgba(230,242,255,0.7), rgba(255,255,255,0.14))"
                          : `linear-gradient(135deg, rgba(255,255,255,0.34), ${preset.color} 68%)`,
                      }}
                    >
                      {selected && (
                        <Check
                          size={11}
                          strokeWidth={2.75}
                          className={
                            isClear
                              ? "text-[var(--p-accent-ink)]"
                              : "text-white"
                          }
                          aria-hidden="true"
                        />
                      )}
                    </span>
                    <span className="text-sm font-medium text-[var(--p-ink)]">
                      {preset.shortLabel}
                    </span>
                  </button>
                );
              })}
            </div>

            <label
              htmlFor="custom-lens-color"
              className="option-tile flex min-h-[48px] items-center justify-between px-3.5 py-2"
            >
              <span className="flex items-center gap-2 text-sm font-medium text-[var(--p-ink)]">
                <Palette
                  size={16}
                  strokeWidth={1.75}
                  className="text-[var(--p-accent)]"
                  aria-hidden="true"
                />
                <span>Custom lens tint</span>
              </span>
              <span className="flex items-center gap-2.5">
                <span className="text-sm text-[var(--p-muted)] tabular-nums">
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
                  className="h-7 w-7 cursor-pointer rounded-md border border-[var(--p-border-strong)] bg-transparent p-0"
                />
              </span>
            </label>

            <div className="rounded-[var(--r-md)] border border-[var(--p-border)] bg-[var(--p-surface-raised)] px-3.5 py-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="lens-tint-slider"
                  className="text-sm font-medium text-[var(--p-ink)]"
                >
                  Tint density
                </label>
                <span className="text-sm font-medium text-[var(--p-accent)] tabular-nums">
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
                className="optical-slider"
                style={
                  {
                    "--slider-track": `linear-gradient(to right, var(--p-accent) 0%, var(--p-accent) ${sliderFillPct}%, rgba(227, 226, 218, 0.18) ${sliderFillPct}%, rgba(227, 226, 218, 0.18) 100%)`,
                  } as React.CSSProperties
                }
              />
            </div>
          </div>
        )}
      </div>

      {/* Local-Only Privacy Note (div, not page footer) */}
      <div className="mt-4 flex items-center gap-2 border-t border-[var(--p-border)] pt-3 text-[13px] text-[var(--p-muted)]">
        <ShieldCheck
          size={16}
          strokeWidth={1.75}
          className="shrink-0 text-[var(--status-ok)]"
          aria-hidden="true"
        />
        <span>Camera runs locally in your browser. Zero video data saved.</span>
      </div>
    </div>
  );
}
