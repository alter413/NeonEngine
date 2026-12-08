# Validation

This report covers NeonEngine 0.1.0 in the Windows workspace. Private captures, benchmark JSON and the personal laboratory remain local. The upstream LiquidGlassEngine checkout was read at commit 1c7fd9935dd6a95f178f50e76a25b812b8be6ea1; its sources were left untouched.

## Reference films

The first reference was decoded from 0.00 through 43.70 s. All 1,311 frames were accepted by FFmpeg. Contact sheets covered the full timeline at 2 fps, with 7.5 fps excerpts around activation and movement. For the second clip, the 46.42 s stream contained 1,392 frames. Review used a whole-timeline 2 fps sequence and individually extracted frames around formation and dispersal.

| Timeline and observations | Implemented behavior | Visible difference |
| --- | --- | --- |
| First clip, 5–12 s. Faint blue active edge beside a dark deposit in transparent solution | The Chemical Solution scene starts with a narrow, wavy reaction interface in a low-emission carrier | The surrounding scene is a neutral optical bench rather than a photographed printed surface |
| First clip, 13–17 s. Agitation makes a bright cyan cloud travel along the wall, curl, and leave dark lobes | Mixing injections and forces trigger local brightness, inertia, curling, wall spill and Bloom. The Chemical Blue preset starts in the developed state for immediate interaction | Simulated reaction lobes remain shallower and smoother; sharp sheet folding and exact bright-front speed are approximate |
| First clip, 35–43 s. A quieter blue pool surrounds a central dark swirl | The reacting product decays and the current settles. The solver keeps the carrier volume and the remaining dye in motion | The simulated fade is configurable and has no photographed camera exposure changes or opaque residue |
| Second clip, roughly 15–24 s. A sharp violet seam opens into a magenta/violet swirl | Violet Reaction uses a violet carrier, magenta reaction and explicit suspensions. Its quiet reference state, motion and decay were sampled separately | The simulated transition between reaction fronts is smoother |
| Second clip, roughly 27–46 s. Violet glow alternates between a fine central swirl and scattered bright grains | Tracers advect separately from short-lived product emission and can remain visible as the reaction fades | Particle counts and clusters vary with seeding and interaction; the two filmed shots contain a denser late grain field |

The review captured all 24 material presets and six consistent before, during and after reference-comparison frames. Browser screenshots also covered the desktop inspector, mobile layout, Solid mode and independent refractive glass composition. The shader review removed the jagged simulated wall highlight and softened layered optical banding. Separate concentration distributions made the dense phase split, plumes, grain clusters and laminar presets visually distinct.

## Test coverage

The final run passed six Node tests and fourteen Chrome tests. Type checking, the library builds, the public studio build and the local package audit also passed.

Node tests cover configuration validation, round trips, fallback sensor operations, screen-angle math, all preset types, seeded state, and conservative resizing/obstacles. Browser tests use installed Google Chrome and include:

- Finite GPU fields, volume drift under gravity and impulses, an interior obstacle, recovery from explicit checkpoints, and conservative transfer between connected vessels.
- Real WebGL context loss and restoration, deallocation of object resources, Canvas 2D operation, browser global and ESM builds, synthetic motion/orientation permission and denial.
- Trusted multitouch via Chrome DevTools Protocol, software device rotation, portrait and landscape layouts, sensor calibration math, and single-step playback.
- Real pixel differences for liquid mixing, shading gain, Bloom, seeded replay, solid pulse, section colors, turn-off and registered surfaces.
- Dragging, duplication and removal, slider/toggle editing, preset storage, undo/redo, invalid and valid JSON imports, export, and all 12 scene URLs.
- Rendered HTML, React and Vue integration examples, including mount/unmount through an installed local package. The glass scene renders with the actual independent upstream engine.

The renderer is validated on desktop Chrome with Windows and with Chrome's mobile viewport, touchscreen and synthetic sensor modes. The connected-device check found no Android or iOS device. Physical mobile measurements and native Safari remain outside the observed results.

## Reproduction

Run npm ci, npm run dev, npm test and npm run build:studio. Playwright uses Chrome with SwiftShader for predictable floating-point output across hosts. While the dev server is running, npm run benchmark runs the D3D11 test on the available hardware. The benchmark script also accepts --quick and --software. It reports actual Chrome canvas render cadence, p95 frame interval, resource counters, renderer strings and a long-run fluid checkpoint. CPU submission and texture storage are separate from physical GPU time and driver memory.

The dry-run package audit checks that the npm archive contains built JavaScript, declarations, documentation and examples. The personal HTML and private screenshots/benchmarks are excluded. The public studio build includes the 12 scene links and optional glass bundle, with no publishing step.

## Model limits

The simulation is a 2.5D shallow vessel. Turbulence, pressure, dye transport and collisions operate on the height-and-momentum grid. The solver uses one velocity field for both phases, so it approximates immiscibility, lid behavior and vertical circulation. Lighting and DOM reflection use attenuated virtual emitters and optical approximations. The debug counters cover engine-managed textures. The strongest quality and hardware results apply to the measured Chrome/D3D11 configuration. See the [architecture notes](architecture.md) for additional numerical detail.

## Hardware measurements

The hardware run used Chrome 158.0.8127.91, ANGLE D3D11, NVIDIA GeForce RTX 5060, Intel Core i5-12600K, and a 100 Hz Windows display. Nominal frame cap was 60 FPS. Test viewport sizes below are browser CSS pixels; the actual offscreen target differs from viewport dimensions. The regular scene and the long test used one liquid. The stress case used 36 solid objects and six liquids.

| Scenario | Viewport | Duration | Actual FPS | p95 frame interval | Tracked texture storage |
| --- | ---: | ---: | ---: | ---: | ---: |
| Chemical solution | 1440 × 900 | 12 s | 60.05 | 20.10 ms | 8.83 MiB |
| Stress scene | 1440 × 900 | 12 s | 59.96 | 20.20 ms | 10.44 MiB |
| Compact desktop viewport | 390 × 844 | 12 s | 59.98 | 20.20 ms | 2.98 MiB |

A 100 Hz display yields a mixture of 10 and 20 ms frames under a 60 FPS cap. The measured texture storage stayed constant across all samples. After the frame-scheduling and mask-sharing fixes, the same desktop workload reached the target average and reused mask textures across matching shapes. Run the benchmark again with your own device, scene and resolution when specifying a delivery budget.

The 75-second run advanced 75.017 seconds of simulated time over 4,501 submitted frames. The normalized volume changed from 0.1017893377 to 0.1017893753, a relative drift of about 0.000037%. Every checked numeric field remained finite at the end. Texture storage stayed at 9,253,712 bytes. These figures characterize the tested scene, grid and impulses.

The short software-only run used ANGLE SwiftShader. It measured 11.66 FPS in the desktop reference, 11.61 FPS in the desktop stress scene, and 22.72 FPS in the compact viewport. Adaptive rendering reduced the scale to 0.72 in the short cases and 0.58 during the five-second reference run. This is a desktop CPU renderer, with no mobile performance implication. The final short hardware rerun after optical refinements measured 59.90 FPS in the reference scene and 60.20 FPS in the stress scene.
