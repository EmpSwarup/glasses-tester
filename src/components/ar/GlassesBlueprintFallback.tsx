"use client";

import type { GlassesConfig } from "@/types/glasses";

export interface GlassesBlueprintFallbackProps {
  config: GlassesConfig;
}

/**
 * Parametric vector elevation of the active eyewear configuration.
 * Renders cleanly before WebGL initializes or when WebGL is unavailable.
 */
export function GlassesBlueprintFallback({
  config,
}: GlassesBlueprintFallbackProps) {
  const { style, frameColor, lensColor, lensOpacity } = config;
  const strokeWidth = style === "aviator" || style === "rimless" ? 4.5 : 8;
  const clampedOpacity = Math.max(0.12, Math.min(0.88, lensOpacity));

  return (
    <svg
      viewBox="0 0 360 150"
      className="h-auto w-[72%] max-w-[380px] select-none"
      role="img"
      aria-label={`${style} eyewear preview`}
    >
      {style === "wayfarer" && (
        <g>
          <path
            d="M28 42 L156 48 L145 106 C140 118 122 122 90 122 C58 122 42 112 36 92 Z"
            fill={lensColor}
            fillOpacity={clampedOpacity}
            stroke={frameColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <path
            d="M332 42 L204 48 L215 106 C220 118 238 122 270 122 C302 122 318 112 324 92 Z"
            fill={lensColor}
            fillOpacity={clampedOpacity}
            stroke={frameColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <path
            d="M156 54 Q180 42 204 54"
            fill="none"
            stroke={frameColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        </g>
      )}

      {style === "aviator" && (
        <g>
          <path
            d="M32 40 C66 34 128 38 158 48 C160 88 138 126 98 126 C58 126 34 94 32 40 Z"
            fill={lensColor}
            fillOpacity={clampedOpacity}
            stroke={frameColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <path
            d="M328 40 C294 34 232 38 202 48 C200 88 222 126 262 126 C302 126 326 94 328 40 Z"
            fill={lensColor}
            fillOpacity={clampedOpacity}
            stroke={frameColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <line
            x1="142"
            y1="38"
            x2="218"
            y2="38"
            stroke={frameColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
          <path
            d="M158 56 Q180 48 202 56"
            fill="none"
            stroke={frameColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        </g>
      )}

      {style === "round" && (
        <g>
          <circle
            cx="102"
            cy="78"
            r="48"
            fill={lensColor}
            fillOpacity={clampedOpacity}
            stroke={frameColor}
            strokeWidth={strokeWidth}
          />
          <circle
            cx="258"
            cy="78"
            r="48"
            fill={lensColor}
            fillOpacity={clampedOpacity}
            stroke={frameColor}
            strokeWidth={strokeWidth}
          />
          <path
            d="M150 70 Q180 50 210 70 M24 72 H54 M306 72 H336"
            fill="none"
            stroke={frameColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        </g>
      )}

      {style === "cateye" && (
        <g>
          <path
            d="M24 28 L156 54 L144 104 C136 118 110 122 84 120 C52 116 36 96 24 28 Z"
            fill={lensColor}
            fillOpacity={clampedOpacity}
            stroke={frameColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <path
            d="M336 28 L204 54 L216 104 C224 118 250 122 276 120 C308 116 324 96 336 28 Z"
            fill={lensColor}
            fillOpacity={clampedOpacity}
            stroke={frameColor}
            strokeWidth={strokeWidth}
            strokeLinejoin="round"
          />
          <path
            d="M156 58 Q180 46 204 58"
            fill="none"
            stroke={frameColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        </g>
      )}

      {style === "rimless" && (
        <g>
          <polygon
            points="40,56 72,36 132,36 156,58 156,96 130,118 70,118 40,96"
            fill={lensColor}
            fillOpacity={clampedOpacity}
            stroke={frameColor}
            strokeWidth="2.5"
          />
          <polygon
            points="320,56 288,36 228,36 204,58 204,96 230,118 290,118 320,96"
            fill={lensColor}
            fillOpacity={clampedOpacity}
            stroke={frameColor}
            strokeWidth="2.5"
          />
          <path
            d="M156 72 Q180 60 204 72 M22 72 H42 M318 72 H338"
            fill="none"
            stroke={frameColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
          />
        </g>
      )}
    </svg>
  );
}
