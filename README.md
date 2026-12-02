# Glasses Tester

A single-page, real-time **3D Augmented Reality (AR) eyewear try-on** web application built with Next.js, MediaPipe Vision, and Three.js.

Glasses Tester opens your webcam directly in the browser, tracks your 3D head pose and facial landmarks in real time, and renders customizable 3D glasses that fit and move naturally with your face—complete with a glassmorphic control panel on the right to switch styles, frame colors, and lens tints instantaneously.

---

## Features

- **Real-Time 6-DoF AR Face Tracking** — Tracks head position (`X, Y, Z`), 3D rotation (`pitch, yaw, roll`), and facial width so glasses stay anchored as you turn, nod, tilt, or lean closer.
- **3D Head & Nose Occlusion** — Depth-buffer occlusion hides far temple arms naturally behind your face and nose bridge during head turns.
- **Customizable Eyewear**
  - **Glasses Styles**: Switch between multiple 3D silhouettes (Wayfarer, Aviator, Round Classic, Cat-Eye, Rimless Geometric).
  - **Frame Colors & Finishes**: Matte acetate, polished metals (Gold, Silver, Rose Gold), tortoiseshell, translucent frames, and custom hex colors.
  - **Lens Colors & Tint**: Clear optical glass, Charcoal Smoke, Warm Amber, G-15 Green, Ocean Blue, Rose Quartz, and adjustable tint opacity.
- **Single-Page Glassmorphic UI** — Mirrored live webcam viewport on the main/left stage paired with a floating frosted-glass control sidebar on the right (adapting to a compact bottom sheet on mobile viewports).
- **100% Client-Side & Privacy-First** — No backend, no database, and no data persistence. Camera frames are processed strictly in local browser memory/WebGL.

---

## Tech Stack

| Category | Technology |
| :--- | :--- |
| **Frontend Framework** | [Next.js](https://nextjs.org/) (Latest Stable, App Router, TypeScript) |
| **UI & Motion** | [React 19](https://react.dev/), [Tailwind CSS v4](https://tailwindcss.com/), [Motion](https://motion.dev/) (`motion/react`) |
| **Animated & Modern Icons** | [`lucide-animated`](https://lucide-animated.com/), [`@animateicons/react`](https://animateicons.in/), [`@iconify/react`](https://iconify.design/) (`line-md`, `svg-spinners`), [`@phosphor-icons/react`](https://phosphoricons.com/), [`lucide-react`](https://lucide.dev/) |
| **AR Face Tracking** | [`@mediapipe/tasks-vision`](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) (`FaceLandmarker` WebGL/WASM) |
| **3D Rendering** | [Three.js](https://threejs.org/), [`@react-three/fiber`](https://r3f.docs.pmnd.rs/), [`@react-three/drei`](https://drei.docs.pmnd.rs/) |

---

## Modern & Animated Icon Libraries

All installed icon libraries are **100% free and open-source** (MIT / ISC) and compatible with React 19:

| Package | License | Type | Best Use in Glasses Tester |
| :--- | :--- | :--- | :--- |
| **`lucide-animated`** (+ `motion`) | MIT | Hover & imperative animated Lucide icons | Primary action buttons (hide/show glasses `EyeIcon`, recenter `RotateCCWIcon`, sliders `SlidersHorizontalIcon`); also compatible with copy-paste icons from [lucide-animated.com](https://lucide-animated.com/) |
| **`@animateicons/react`** | MIT | 1,100+ animated Lucide & Hugeicons (`motion/react`) | Button-level hover/click micro-interactions via `useIconHover` (`@animateicons/react/lucide`, `@animateicons/react/huge`) |
| **`@iconify/react`** + **`@iconify-json/line-md`** + **`@iconify-json/svg-spinners`** | MIT | Offline-bundled stroke-drawn & spinner SVG icons + 200k+ universal icons | Camera/AR model loading spinners (`svg-spinners`) and smooth state transitions (`line-md`) |
| **`@phosphor-icons/react`** | MIT | Modern 6-weight icons (`thin`, `light`, `regular`, `bold`, `fill`, `duotone`) | Eyewear silhouettes & active tab indicators (`Sunglasses`, `Eyeglasses`, `VideoCamera` with `weight="duotone"` on glass surfaces) |
| **`lucide-react`** | ISC | Crisp static baseline SVG icons | Passive labels, dense chrome, and `prefers-reduced-motion` static fallbacks |

### Quick Usage Reference

```tsx
// 1. Lucide Animated (hover or ref-triggered via Motion)
import { EyeIcon, RotateCCWIcon } from "lucide-animated";
<RotateCCWIcon size={20} animateOnHover />

// 2. AnimateIcons (button-wide hover/click trigger across Lucide & Hugeicons)
import { useIconHover } from "@animateicons/react";
import { SparklesIcon } from "@animateicons/react/lucide";
const { ref, triggerProps } = useIconHover({ trigger: "hover" });
<button {...triggerProps}><SparklesIcon ref={ref} size={20} /></button>

// 3. Iconify Animated Spinners & Line-MD (offline JSON collections)
import { Icon, addCollection } from "@iconify/react";
import svgSpinners from "@iconify-json/svg-spinners/icons.json";
import lineMd from "@iconify-json/line-md/icons.json";
addCollection(svgSpinners);
addCollection(lineMd);
<Icon icon="svg-spinners:ring-resize" width={20} />

// 4. Phosphor Icons (multi-weight & duotone for glassmorphism)
import { Sunglasses, Eyeglasses } from "@phosphor-icons/react";
<Sunglasses size={22} weight="duotone" />
```

> **Accessibility Note:** Respect `prefers-reduced-motion: reduce` by disabling continuous/hover icon animations or falling back to static state changes when reduced motion is active.

---

## How the AR Pipeline Works

1. **Camera Stream (`getUserMedia`)**: Captures a selfie-mirrored video stream (`1280×720` ideal) and synchronizes `<video>` and WebGL `<canvas>` aspect crops so 3D coordinates align pixel-for-pixel across window resizes.
2. **MediaPipe `FaceLandmarker`**: Extracts 478 3D facial landmarks and a rigid 4×4 `facialTransformationMatrix` per video frame on the GPU delegate.
3. **Pose Calibration & Smoothing**: Mirrors camera-space pose coordinates, scales frame width using temple-to-temple landmark distance, and applies velocity-adaptive `lerp`/`slerp` smoothing to remove jitter without adding motion lag.
4. **PBR 3D Rendering & Occlusion**: Renders an invisible depth-only head/nose occluder (`colorWrite: false`) first, followed by physically based (`MeshPhysicalMaterial`) 3D frames and tinted glass lenses lit via Three.js `RoomEnvironment`.

See [plan.md](./plan.md) for the complete architecture specification and phased implementation roadmap.

---

## Prerequisites

- **Node.js** `>= 20.9` (Node `22+` / `26+` supported)
- **npm** `>= 10`
- A modern browser with **WebGL2** and **WebRTC (`getUserMedia`)** support (Chrome, Edge, Safari, Firefox)
- Connected webcam

> **Camera Access Note:** Browsers restrict `navigator.mediaDevices.getUserMedia` to **secure contexts** (`http://localhost` during local development, or `https://` in production).

---

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Run the development server**

   ```bash
   npm run dev
   ```

3. **Open in browser**

   Visit `http://localhost:3000` and grant webcam permission when prompted.

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Next.js development server at `http://localhost:3000` |
| `npm run build` | Build optimized production bundle and run TypeScript checks |
| `npm run start` | Serve the production build locally |
| `npm run lint` | Run ESLint across the codebase |

---

## Privacy

All webcam video capture, facial landmark detection, and 3D rendering happen **entirely on your device** inside the browser. No images, video streams, biometric landmarks, or user preferences are uploaded to or stored on any server.
