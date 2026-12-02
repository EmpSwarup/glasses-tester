# Glasses Tester — Architecture & Implementation Plan

## 1. Overview & Scope

**Glasses Tester** is a single-page, real-time 3D Augmented Reality (AR) virtual eyewear try-on web application. It opens the user's webcam locally in the browser, tracks 3D facial pose and landmarks at interactive frame rates, and fits customizable 3D glasses onto the user's face so they move, rotate, and scale naturally with head movement.

### Core Constraints
- **Single-page experience**: Live mirrored AR webcam viewport on the main/left area; floating **glassmorphic** customization controls on the right.
- **Zero backend / zero persistence**: 100% client-side execution. No database, no API routes storing user data, and no video frames ever leave browser memory.
- **Real-time 6-DoF tracking**: Glasses track head translation (`X, Y, Z`), 3D rotation (`pitch, yaw, roll`), facial width scaling, and depth occlusion.
- **Live customization**: Instant switching across **glasses styles**, **frame colors/finishes**, and **lens colors/tints**.

---

## 2. Technology Stack

| Layer | Package / Tool | Role |
| :--- | :--- | :--- |
| **Framework** | `next` (v16, App Router) + `react` (v19) | Single-page client shell, static asset serving, TypeScript build pipeline |
| **Styling & Motion** | `tailwindcss` (v4) + `motion` | Layout, glassmorphic backdrop layers, spring transitions, responsive sheet/sidebar, a11y media variants |
| **AR Face Tracking** | `@mediapipe/tasks-vision` | `FaceLandmarker` (478 3D landmarks + 4×4 rigid `facialTransformationMatrixes` on WebGL/WASM GPU delegate) |
| **3D Engine** | `three` + `@types/three` | WebGL PBR rendering (`MeshPhysicalMaterial`), camera projection, depth-buffer head occlusion, `RoomEnvironment` IBL |
| **React 3D Bindings** | `@react-three/fiber` + `@react-three/drei` | Declarative 3D scene graph, 60fps `useFrame` matrix sync without React re-render overhead |
| **Animated & Modern Icons** | `lucide-animated`, `@animateicons/react`, `@iconify/react` (`@iconify-json/line-md`, `@iconify-json/svg-spinners`), `@phosphor-icons/react`, `lucide-react` | Free MIT/ISC animated micro-interaction icons, stroke transitions, loading spinners, and multi-weight duotone eyewear icons |

---

## 3. AR Face Tracking & 3D Fitting Pipeline

Accurate virtual try-on requires matching the WebGL perspective camera frustum to the webcam feed and stabilizing landmarks without introducing lag.

### 3.1 Webcam & Viewport Alignment
1. Request stream via `navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false })`.
2. Render `<video playsInline muted>` mirrored horizontally (`scaleX(-1)`) so it behaves like a real mirror.
3. Compute identical cover/contain viewport scaling for both the `<video>` element and the overlaying WebGL `<canvas>` using actual `video.videoWidth` / `video.videoHeight` so landmarks stay locked to the face across any window aspect ratio.

### 3.2 MediaPipe `FaceLandmarker` Configuration
- Initialize `FilesetResolver.forVisionTasks("/wasm")` (with WASM binaries and `face_landmarker.task` served locally from `public/` to avoid runtime CDN failures).
- Configure options:
  - `runningMode: "VIDEO"`
  - `numFaces: 1`
  - `outputFacialTransformationMatrixes: true`
  - `delegate: "GPU"` (with automatic CPU fallback if WebGL2 delegate fails)
- Run `detectForVideo(video, performance.now())` only when `video.currentTime !== lastVideoTime`.

### 3.3 6-DoF Pose, Mirroring & Per-Face Scale Calibration
- **Rigid Head Pose**: Extract the 4×4 column-major `facialTransformationMatrix` from MediaPipe and decompose into camera-space `position`, `quaternion`, and `scale`.
- **Selfie Mirror Transform**: Reflect X-axis translation and yaw/roll quaternion components to match the mirrored webcam video.
- **Anatomical Anchor & Width Fit**:
  - Anchor frame bridge offset to nose-bridge landmarks (`#168` nasion / `#6` sellion) relative to MediaPipe's canonical face origin.
  - Measure temple-to-temple width (`#127` ↔ `#356`) normalized against canonical face mesh width to auto-fit glasses proportions to narrow or wide faces.
- **Velocity-Adaptive Smoothing**:
  - Apply frame-rate-independent adaptive smoothing (`Vector3.lerp` + `Quaternion.slerp` with higher responsiveness at high angular/linear velocity and stronger damping near rest) to eliminate micro-jitter while keeping fast head turns tight.

### 3.4 Head & Nose Depth Occlusion
- Render an invisible 3D head/nose occluder mesh (`colorWrite = false`, `depthWrite = true`, `renderOrder = 0`) driven by the same head pose matrix prior to drawing the glasses (`renderOrder = 1`).
- Ensures temple arms and nose pads are occluded behind the user's face and nose bridge when turning left or right.

---

## 4. 3D Glasses Catalog & Material Architecture

To support arbitrary frame colors and lens colors cleanly with zero external asset dependency (while remaining `.glb`-extensible), glasses are structured with distinct material slots (`frame`, `bridge/hinges`, `lenses`):

### 4.1 Glasses Styles
1. **Wayfarer** — Sculpted acetate trapezoidal silhouette with thick temples.
2. **Aviator** — Thin metallic teardrop rims with double brow bar.
3. **Round Classic** — Circular optical/sun silhouette with keyhole bridge.
4. **Cat-Eye** — Angular upswept outer brow corners.
5. **Rimless Geometric** — Hexagonal floating tinted lenses with minimalist bridge and temple arms.

### 4.2 Frame Colors & Finishes
- Powered by `MeshPhysicalMaterial` illuminated by Three.js `RoomEnvironment` (offline IBL reflections so metallics shine realistically):
  - **Obsidian Black** (matte acetate)
  - **Champagne Gold** (polished metal, high metalness, low roughness)
  - **Brushed Silver** (satin titanium finish)
  - **Amber Tortoise** (warm glossy acetate with clearcoat)
  - **Rose Gold** (warm metallic)
  - **Cobalt Navy** / **Crimson** / **Crystal Clear** (translucent acetate)
  - **Custom Color Picker** for freeform hex selection.

### 4.3 Lens Colors & Tint Opacity
- Powered by `MeshPhysicalMaterial` (`transparent: true`, `ior: 1.5`, specular clearcoat reflection):
  - **Clear Optical** (untinted glass with subtle anti-reflective edge sheen)
  - **Charcoal Smoke** (classic dark sunglasses tint)
  - **Warm Amber** (vintage brown tint)
  - **Forest G-15** (classic aviator green-gray tint)
  - **Ocean Blue** (cool blue tint)
  - **Rose Quartz** (fashion warm pink tint)
  - **Tint Intensity Slider** (`10%` – `90%`) so any lens color works as light indoor tint or dark sunglasses.

---

## 5. Single-Page UI & Glassmorphism Specification

### 5.1 Spatial Layout
- **Desktop (`>= 1024px`)**: Full-screen (`100dvh`, `overflow-hidden`) live AR mirror canvas filling the viewport, with a floating glassmorphic control panel (`~360px` wide) inset `20px` from the top, right, and bottom edges (`grid` / overlay layout keeping the user's face centered in the open viewport area to the left).
- **Mobile / Tablet (`< 1024px`)**: Compact collapsible glassmorphic drawer docked at the bottom so the upper 65–75% of the screen keeps the user's face completely clear.

### 5.2 Glassmorphic Craft & Accessibility
- **Material Hierarchy**:
  - Primary panel: dark smoked translucent surface (`rgba(16, 18, 24, 0.62)`, `backdrop-filter: blur(24px) saturate(180%)`) with a subtle `1px` top/left specular rim (`rgba(255, 255, 255, 0.16)`) and soft ambient shadow so text remains legible against bright windows or dark rooms alike.
  - Interactive swatches & style cards: elevated solid/high-contrast pills inside the panel (avoiding unreadable light-glass-on-light-glass stacking).
- **Fluid Interaction & Iconography**:
  - Instant `:active` tactile press feedback (`scale(0.97)` on pointer-down) and spring transitions via `motion/react`.
  - Purposeful icon roles: `lucide-animated` and `@animateicons/react` (`useIconHover`) for interactive action controls (hide/compare glasses, recenter fit, reset), `@iconify/react` (`svg-spinners` + `line-md`) for camera/AR initialization states, `@phosphor-icons/react` (`duotone` / `regular`) for eyewear style selectors on glass surfaces, and `lucide-react` for calm static chrome.
  - Keyboard-navigable `radiogroup` swatches with visible focus rings and color names (never relying on color alone).
  - Full support for `@media (prefers-reduced-motion: reduce)` (disabling non-essential icon animations), `@media (prefers-reduced-transparency: reduce)`, and `@media (prefers-contrast: more)`.

### 5.3 Essential Runtime States
1. **Initializing**: Loading camera & local MediaPipe model indicator over dark frosted stage.
2. **Permission Denied / No Camera**: Clear inline guidance explaining how to enable camera permissions in the browser address bar + retry button.
3. **No Face Detected**: Subtle non-blocking glass pill at top-left (`"Position your face in view"`), hiding detached glasses smoothly when face confidence drops.
4. **Active Try-On**: Real-time 60fps tracking with optional toggle to temporarily hide glasses (before/after comparison) or recenter fit.

---

## 6. Planned Directory Structure

```text
glassess-tester/
├── public/
│   ├── models/
│   │   └── face_landmarker.task       # Local MediaPipe FaceLandmarker model
│   └── wasm/                          # Local MediaPipe Vision WASM runtime files
├── src/
│   ├── app/
│   │   ├── globals.css                # Tailwind v4 + glassmorphic tokens & a11y fallbacks
│   │   ├── layout.tsx                 # Metadata, viewport lock, system/clean typography
│   │   └── page.tsx                   # Single-page AR studio container
│   ├── components/
│   │   ├── ar/
│   │   │   ├── ArStage.tsx            # Mirrored <video> + synced R3F <Canvas> + status HUD
│   │   │   ├── GlassesScene.tsx       # Lighting (RoomEnvironment), HeadOccluder, tracked GlassesRig
│   │   │   └── GlassesMeshes.tsx      # Parametric 3D geometries for all 5 eyewear styles
│   │   └── ui/
│   │       └── ControlPanel.tsx       # Right-side glassmorphic selector (style, frame, lens, tint)
│   ├── hooks/
│   │   ├── useWebcam.ts               # Camera lifecycle, stream cleanup, error/permission states
│   │   └── useFaceTracker.ts          # MediaPipe FaceLandmarker loop & smoothed 6-DoF pose ref
│   ├── lib/
│   │   ├── catalog.ts                 # Glasses styles, frame color presets, lens tint presets
│   │   └── poseMath.ts                # Matrix decomposition, mirror flip, adaptive pose smoothing
│   └── types/
│       └── glasses.ts                 # TypeScript interfaces for eyewear config & tracking state
├── next.config.ts
├── package.json
├── plan.md
└── README.md
```

---

## 7. Implementation Roadmap

1. **Phase 1 — Documentation & Project Initialization *(Completed)***
   - Write `plan.md` and `README.md`.
   - Initialize Next.js (latest stable) with TypeScript and Tailwind CSS.
   - Install `@mediapipe/tasks-vision`, `three`, `@types/three`, `@react-three/fiber`, `@react-three/drei`, `motion`, `lucide-animated`, `@animateicons/react`, `@iconify/react` (`@iconify-json/line-md`, `@iconify-json/svg-spinners`), `@phosphor-icons/react`, and `lucide-react`.
   - Configure `next.config.ts` (`transpilePackages: ["three"]`) and verify clean production build.
2. **Phase 2 — Webcam & Local MediaPipe Face Tracking *(Completed)***
   - Stage MediaPipe WASM runtime and `face_landmarker.task` into `public/`.
   - Implement `useWebcam` and `useFaceTracker` with mirrored 6-DoF matrix decomposition and adaptive smoothing, plus unit check on `poseMath`.
3. **Phase 3 — 3D Glasses Models, PBR Materials & Head Occlusion *(Completed)***
   - Build `GlassesScene`, invisible depth `HeadOccluder`, `RoomEnvironment` lighting, and the 5 customizable 3D eyewear silhouettes with independent frame & lens PBR materials.
4. **Phase 4 — Single-Page Glassmorphic UI & Controls *(Completed)***
   - Build the single-page studio layout (`ArStage` + right-side `ControlPanel`) with style picker, frame finish swatches, lens color/tint controls, compare toggle, and permission/empty states.
5. **Phase 5 — Visual & Accessibility Verification *(Completed)***
   - Test responsive desktop/mobile layouts, reduced-transparency/motion preferences, frame rate stability, and edge cases (head rotation occlusion, face exit/re-entry, camera denial).
