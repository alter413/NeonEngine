# Implementation and acceptance plan

## 1. Reference and previous project

FFprobe reported 43.700 s, 576×1024, 30 fps. FFmpeg decoded all 1,311 video frames. Contact sheets covered 0.00–43.67 s at 2 fps, with 7.5 fps inspection around setup, both activation passages, and fade. No frames or audio are distributed.

| Source time | Observed behavior | Acceptance target |
| --- | --- | --- |
| 0.00–0.13 | A preview of the late blue vortex cuts to a clear shallow dish | Use a shallow optical path and thin glass rim |
| 0.13–4.7 | Pale carrier remains transparent; dark reagent is localized on the right, with a second addition | Separate the carrier, reactants and finite-lived emission |
| 4.7–12.2 | Dark surroundings and a quiet, asymmetric narrow blue front beside the dark reagent | Support quiet concentration gradients and unlit regions |
| 12.2–16.4 | Handling triggers a short near-white cyan/green front; it moves around the walls and stretches past dark lobes | Local motion-driven brightness, directional wave and glow falloff |
| 16.4–20.4 | The vessel steadies; the bright lobe rolls into a cyan spiral and dims to blue; exposure also changes | Flow and reaction have distinct time constants; avoid scripted bright-band motion |
| 20.4–28.0 | A second quiet interval, small gradually expanding blue patches | Permit sparse localized sources |
| 28.0–35.9 | Broader blue wash, hot cyan arcs move back and forth during repeated agitation | Hold a visible blue body and asymmetric bright streaks |
| 36.0–43.67 | Blue disc flattens, dark central swirl persists, brightness gradually falls | Calm velocity without emptying the vessel, preserve contrast during fade |

The clip shows transmitted detail through shallow solution, rim reflections and spill onto the printed surface. Exposure changes are visible independently of chemical light. The laboratory targets the handling/settling behavior and its optics, with controls that cause these changes interactively.

LiquidGlassEngine was read at commit `1c7fd9935dd6a95f178f50e76a25b812b8be6ea1`. Its independent canvas engine accepts media backgrounds, external lights and manual render scheduling. Share a composited canvas and sampled light descriptions at the public API boundary. Source textures belong to their own GL context.

## 2. Numerical and optical model

Compare Eulerian split-step Stable Fluids with neighboring-particle SPH/PBF and particle/grid PIC/FLIP. For a shallow front-facing vessel choose a bounded fixed grid. Finite-volume shallow-water transport gives a free-surface height and conserved face fluxes. Independent pigment masses, finite reaction and light emission are transported by that flow. Use reflected solid-boundary ghosts, viscosity, a capillary approximation and momentum forcing. Use screen-relative 3-axis acceleration: tangential acceleration drives transport and normal gravity changes restoring pressure. Limit the timestep and test numerical drift.

Use a 2.5D optical integration through the height field, signed shape distance for glass and contours, premultiplied linear HDR buffers with soft-threshold multiscale bloom, then tone-map. Independently define approximate light sampling for DOM and compositing with glass.

Primary sources: [Stam](https://www.dgp.toronto.edu/~stam/reality/Research/pub.html), [Harris](https://developer.nvidia.com/gpugems/gpugems/part-vi-beyond-triangles/chapter-38-fast-fluid-dynamics-simulation-gpu), [shallow-water numerical background](https://www.math.umd.edu/~tadmor/centpack/publications/files/KT%20positive%20SW%20CMS2007-centpack.pdf), [SPH](https://matthias-research.github.io/pages/publications/sca03.pdf), [PBF](https://mmacklin.com/pbf_sig_preprint.pdf), [PIC/FLIP and fluid course notes](https://www.cs.ubc.ca/~rbridson/fluidsimulation/), [optical integration](https://developer.nvidia.com/gpugems/gpugems/part-vi-beyond-triangles/chapter-39-volume-rendering-techniques), [browser sensors](https://www.w3.org/TR/orientation-event/), [HDR target support](https://registry.khronos.org/webgl/extensions/EXT_color_buffer_float/).

## 3. Delivery and validation matrix

| Brief | Work | Evidence required |
| --- | --- | --- |
| 1–3 | Timeline, optical reaction and liquid controls | Compare contact sheets at rest, agitation and fade; isolated emission modes |
| 4 | Independent solid contour, tube, pulses, sparks and sections | Arbitrary and open path, typography, transition on/off |
| 5 | Physics, forces, obstacles, connecting domain | Measured volume error, wall and finite-state tests |
| 6–8 | Sensor adapter, emulator, external sources and pointer devices | Axes, permission, synthetic samples, landscape and multitouch |
| 9–10 | Color-managed light, HDR/Bloom, optical response and shapes | Light on registered surfaces, wall and mask cases |
| 11–13 | Responsive lab, object editing, settings, storage, 20+ presets | Live changes, history and JSON roundtrip, behavior distinctions |
| 14–16 | Independent core, public API/package, glass integration | HTML/IIFE/ESM usage, framework examples, real glass demo |
| 17–18 | Resource lifecycle, adaptive quality and twelve scenes | Numeric diagnostics, context loss, offscreen behavior and benchmark |
| 19–21 | Iterative verification | Chrome captures, browser and unit tests, explicit gaps |
| 22–25 | Documentation, local/private HTML and running Chrome session | Package dry-run, launch instructions, private files ignored |

Build order: schema and shapes → GPU integration and optics → independent controls and presets → studio and examples → Chrome tests, visual revisions and release audit.
