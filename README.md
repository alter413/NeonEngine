# NeonEngine

NeonEngine is a framework-independent TypeScript library for interactive emissive materials. Liquid Neon transports colored solutes and transient emission through a shallow fluid. Solid Neon renders emissive contours, tubes and typography. Both use a shared lighting and HDR bloom pipeline when WebGL 2 floating-point targets are available.

## Material gallery

| Chemical Blue | Electric Arc |
| --- | --- |
| ![Chemical Blue liquid material](docs/gallery/chemical-blue.webp) | ![Electric Arc solid material](docs/gallery/electric-arc.webp) |

## Library preview

```sh
npm ci
npm run dev
```

Open [the laboratory](http://127.0.0.1:4180/) or [the demonstrations](http://127.0.0.1:4180/scenes/). The laboratory uses the same public API as host applications. The two video-inspired presets are **Chemical Blue** and **Violet Reaction**. Click for a pressure wave, drag to stir, and Shift-drag to dim local emission. The sensor tab includes a desktop emulator. Focus the stage to use arrow keys and Space.

## Install from a local build

Download the package from the [GitHub release](https://github.com/alter413/NeonEngine/releases/tag/v1.0.2) or build it locally with npm pack. Install the archive from your application.

```sh
npm pack
npm install /path/to/neonengine-1.0.2.tgz
```

For plain HTML, run `npm run build` and use the relative ES-module or global bundle path under `dist/`. Examples include [HTML ESM](examples/module.html), [browser script](examples/global.html), [React](examples/react.tsx), [Vue](examples/VueMaterial.vue) and [LiquidGlassEngine](examples/glass.html).

## Quick start

```html
<canvas id="neon" style="display:block;width:100%;height:420px;touch-action:none"></canvas>
```

```ts
import { NeonEngine, getPreset } from 'neonengine';

const canvas = document.querySelector<HTMLCanvasElement>('#neon')!;
const neon = new NeonEngine(canvas);
const preset = getPreset('chem-blue')!;
const sample = neon.add(preset.object);
neon.configure({ lighting: preset.lighting });

// Place solute in local coordinates; y increases downwards.
sample.inject(0.55, 0.39, 0.8, 'emission', 0.11);
neon.setGravity([0.24, 0.12, 0.95]);

// When the host unmounts the canvas:
neon.dispose();
```

For Solid Neon, start with `getPreset('classic')` or `getPreset('text')`. Add independently illuminated areas with `sections`, or send a local wave with `object.pulse()`.

## Features

- A two-momentum finite-volume solver with conserved fluid height, separate reagent mass, reaction products, suspension and fixed simulation timesteps.
- Configurable radiation from the whole solution, dissolved species, suspended particles, motion, or the reaction between two species.
- Arbitrary paths, ellipses, rectangles, polygons, Bézier strokes, text, alpha masks, interior walls and connected vessels.
- Path-ordered solid emission, local pulse response, electrical modulation, sparks, per-section color and intensity, and gradual on/off.
- Signed-distance shading, approximate emission and absorption through depth, color controls, temperature, exposure, shared scene lighting and multiscale bloom.
- Sensor input, screen-angle compensation, calibration, software emulation, multitouch and independent host-provided force sources.
- 24 material presets, eight physical presets, 12 demo scenes, scene JSON, in-memory simulation checkpoints and a resource/physics inspector.

## Documentation

- [Public API and settings](docs/api.md)
- [Architecture, fluid physics and optics](docs/architecture.md)
- [Sensors, host integration and LiquidGlassEngine](docs/integration.md)
- [Visual comparisons, validation and hardware results](docs/validation.md)
- [Implementation plan and references](docs/implementation.md)
- [Component licenses](docs/third-party.md)

## Build and verify

Use Node.js 22 or newer and installed Google Chrome.

```sh
npm ci
npm run typecheck
npm run build
npm run build:studio
npm test
```

`dist/` contains the ES module, browser IIFE and declarations. `dist-studio/` contains the public laboratory and scene routes. Chrome tests exercise the engine and studio with a reproducible SwiftShader configuration. The benchmark separately uses available hardware through ANGLE D3D11. See [validation](docs/validation.md) for run parameters.

## License

Release terms for the NeonEngine source are reserved for the project owner. The optional LiquidGlassEngine demo bundle carries its upstream MIT license.
