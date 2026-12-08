# Public API

## Coordinates and units

Object x and y are normalized scene coordinates at the object's center. X grows right and Y grows down. Width and height are fractions of the scene axes. Rotation is clockwise in degrees. Pointer and impulse locations are normalized local object coordinates. Gravity is a three-component vector, with Z into the vessel, in relative units; [0,0,1] represents a flat upward-facing vessel at rest.

## Engine and object handles

| Entry point | Behavior |
| --- | --- |
| `new NeonEngine(canvas, options?)` | Initializes an independent engine. Options include initial scene, autoStart, observe, inputs, prefer, powerPreference and preserveDrawingBuffer |
| `add(patch)`, `get(id)`, `remove(id)`, `all` | Create, retrieve or remove objects, and enumerate handles. A scene supports up to 64 objects |
| `object.update(patch)` | Patch shape, geometry, material, physics, sections or visibility. Surviving grid state is remapped after a shape change |
| `object.impulse(spec)` | Apply force, radial wave, and/or positive or negative input to reagent A, reagent B, emission and suspension |
| `object.inject(x,y,amount,channel,radius)` | Add or remove one transported material component |
| `object.pulse(x,y,strength)` | Activate a local solid wave or a liquid disturbance |
| `object.diagnostics()` | Explicit GPU readback of finite state, height range, volume, kinetic energy, reaction and solute totals |
| `connect(a,b,radius?)` | Join two axis-aligned liquid vessels through a straight channel. Returns the first handle and uses its optical/physical settings |
| `setGravity(v)`, `setExternalGravity(v?)` | Persistent gravity and a higher-priority override |
| `addForceSource(callback)` | Feed transient gravity, acceleration, angular velocity or shake. Returns an unsubscribe function |
| `configure({lighting,quality,interaction,background})` | Apply partial scene settings live |
| `addSurface()`, `updateSurface()`, `removeSurface()` | Manage up to 16 receiving surfaces |
| `lights()`, `sampleLight(x,y)` | Obtain estimated source metadata or linearly summed irradiance |
| `hitTest(x,y)` | Find the topmost visible filled silhouette and return local coordinates |
| `start()`, `stop()` | Own or release the automatic playback loop |
| `pause()`, `pause(false)`, `step(frames?)` | Pause, resume, or explicitly advance fixed 1/60 s steps |
| `resize(width?,height?)`, `render()`, `time`, `stats` | Manual rendering and viewport control. stats.cpuMs measures submission on the CPU |
| `reset(id?)`, `dispose()` | Restore seeded physics or release listeners, textures and shaders |

NeonEngine extends EventTarget. Event names are objectadd, objectchange, objectremove, scenechange, pulse, load, pause, render, stats, contextlost, contextrestored, error and dispose. Read detail from CustomEvent.detail. The rendering callback is dispatched while the default framebuffer is still valid, which lets a host copy it without persistent drawing buffers.

## Configuration and state

`serialize()` returns versioned JSON-compatible settings. `load(configOrJSONString)` validates, recreates objects and resets to their configured seeds. Invalid typed options normalize to a safe default or supported bound. `capture()` records configuration, elapsed simulation time, and binary Float32Array liquid fields. `restore(checkpoint)` restores that state. Copy the typed arrays using structured clone or your own binary format. JSON.stringify is suitable for the scene config. Capture is an explicit synchronous GPU readback. The last explicit checkpoint can be reused after context loss; without a checkpoint, grids are re-seeded. A paused or offscreen object remains available for config changes.

Presets, getPreset(id) and physicalPresets expose the shipped presets. getPreset returns a copy. To make a preset, save selected shape, material, physics, and sections alongside a seed. Apply to a newly added object or use update on an existing handle. For repeatable motion, control time with step and use the same seed, display size and quality.

## Material

| Settings | Effect |
| --- | --- |
| color, secondary, accent | Primary pigment, hotter/secondary pigment, and suspension/arc tint |
| opacity, density, depth | Visual opacity, optical absorption coefficient and path depth |
| concentration, emission, variation, saturation | Relative chemical gain, output gain, fine contrast and color saturation |
| mode | reaction, whole, solute, particles, or motion |
| reaction, decay, feed, spread | Reaction rate, product decay, reagent replenishment, diffusivity multiplier and wave highlight visibility |
| fill, rim, motionGlow | Carrier amount, wet-wall highlights and strength of motion-driven emission |
| distribution | Deterministic initialization profile for the transported fields. Options are vortex, interface, plumes, laminar, grains and cells. A changed profile re-seeds the fluid |
| particles, particleSize, particleGlow | Liquid tracers, radius and amount of light from the points |
| on, switchSpeed | Emission target and smoothing speed |
| width, core, edge, interior | Solid contour thickness in CSS px, core, edge and fill emission |
| pulse, pulseSpeed, flicker | Solid packet intensity, signed cycles per second, flicker amount |
| arcs, sparks, direction, taper | Solid discharge intensity, detached points, directional modulation and uneven thickness |
| sections (on object) | Up to eight contour intervals, each with start, end, color and intensity |

## Physics

Gravity scales the external vector, density sets response to body acceleration, pressure scales restoring wave speed, tension controls surface-gradient smoothing, viscosity smooths local momentum, drag dissipates energy, and inertia controls momentum retention. Turbulence controls the multi-scale forcing and vorticity controls curl recovery. Diffusion controls concentration smoothing and miscibility regulates phase mixing and reaction. Segregation controls differential phase buoyancy. Speed scales simulated time, and force modulates impulses.

## Lighting, interaction and quality

| Group | Parameters |
| --- | --- |
| Lighting | brightness, exposure, temperature in kelvins, bloom, radius, softness, inner, outer, scattering, range, influence, reflections, ambient, lightScene |
| Interaction | touch, cursor, drag, hover, velocity, inject, pulse, quench, strength, radius |
| Quality | simulation (nominal grid side), renderScale, iterations (minimum substeps), maxFPS, particles, lightQuality, bloomQuality, adaptive, economy, maxPixels |
| Sensors | orientation, motion, smoothing, sensitivity, inertia, shake, invertX, invertY, invertZ. See [sensor integration](integration.md) |

Exported ranges and defaults mirror the schema. Zero Bloom quality bypasses blur. Zero lighting quality uses ambient-only receiving surfaces and reduced optical sampling. Economy enables the smaller buffers and lower FPS target. gpuBytes estimates allocated texture storage. Driver overhead and Canvas memory lie outside the counter.

## Shapes

Circle uses the smaller of the two rendered dimensions. Ellipse follows both axes. Rectangle accepts normalized corner radius. Polygon uses normalized vertices. Curve accepts one start point, then groups of three cubic Bézier points; trailing points become line segments. Path accepts SVG path data, its view box, an optional stroke width and a fill rule. Text uses Canvas font metrics. Mask accepts a row-major 8-bit alpha array. Compound applies local boxes and optional rotations to nested forms. A part with hole set to true subtracts geometry at that position. shapeFromSVG reads inert path geometry and a root view box. Flatten SVG transforms and convert non-path shapes before importing. Very narrow channels can disappear if sampled by a coarse grid.
