# Architecture and numerical model

## Modules

| Module | Responsibility |
| --- | --- |
| engine, config | Lifecycles, frame schedule, object handles, schema, bounds, checkpoint orchestration |
| shape | Rasterized occupancy, ordered boundary field, signed distances and coordinate queries |
| fluid, fluid-shader | GPU carrier and reagent model, initialization, transfer between grids, conservation diagnostics |
| renderer, render-shaders, gl | Liquid and solid shading, scene targets, bloom, tone mapping and resource handles |
| particles | GPU tracers advected by momentum and independent solid spark drawing |
| lighting | Source estimates, attenuation, temperature and approximate receiver illumination |
| fallback | Canvas 2D with a coarser deterministic mass-and-momentum solver |
| performance | Cadence metrics, frame cap, adaptive simulation and canvas resolution, pixel budget |
| sensors, interaction, integration | Device input, multitouch, DOM adapter and opt-in glass bridge |
| presets | Named material and physical configurations |
| studio | Optional control surface and demos, consuming the library through public methods |

## Carrier and reagents

A cell carries depth h, in-plane momentum h·u, and an estimate of curl. A second texture stores masses of species A, species B, the light-emitting reaction product, and tracers. At each shared cell face a local Lax–Friedrichs/Rusanov flux transports the shallow-water state under a normal restoring pressure. Upwind mass flux transports concentration separately. With blocked neighbors, a reflected ghost momentum makes the normal mass flux zero. The same flux enters a pair of adjacent cells with opposite sign, up to float rounding. Available time and bounded velocities determine the substep count.

Viscosity damps local velocity differences. Drag and its inertia coefficient control how quickly velocity decays. A surface-gradient term approximates capillary smoothing. Curl confinement and bounded multi-scale force noise maintain irregular vortices during stirring. Tangential gravity drives a height gradient and can drain one chamber into its neighbor through a channel. Normal gravity rescales restoring pressure. The layered mixture is represented by two concentrations sharing one local transport velocity. Differential buoyancy and phase separation approximate immiscibility within that model.

Dye concentration is mass divided by local depth. Reaction consumes both species, builds an independent product field and decays exponentially. The optional feed adds small amounts of reagents, allowing a sustained interactive sample. Suspension travels independently of product decay. Direct touches can add positive or negative chemical quantities. Dry surfaces remain dry until a fluid flux reaches them. The connected vessel API merges two masks into one grid and applies axis-aligned conservative remapping weighted by each reservoir's original area.

## Method choice

Stable Fluids offers inexpensive velocity advection and pressure projection for a filled Eulerian domain. Its usual dye advection introduces numerical diffusion and it needs separate free-surface tracking for partially filled reservoirs. SPH and PBF build free surfaces around moving neighbors, with density stability or iteration costs that affect mobile budgets. PIC/FLIP improves detail in more complete free-surface solvers, while requiring particle-grid transfers and a pressure solve. NeonEngine uses an Eulerian depth field for the shallow overhead reference. Fixed textures and conservative face transport make walls, holes, dynamic masks and mobile budgets tractable.

## Optics and emission

The liquid renderer integrates a bounded set of samples along a short optical path through the estimated thickness field. Each sample computes pigment color, reaction emission and approximate Beer–Lambert attenuation. Velocity can raise emission locally. Wall distance provides a wet edge and rim highlight. Suspended points sample transported material and move over the same flow field. Solid rendering combines the distance field and boundary arc coordinates to control a bright core, wider soft lobes and traveling signals. Stroked shapes use a centerline approximation. Solid sparks detach from an estimated boundary.

The shared renderer composites premultiplied linear radiance into RGBA16F. Soft threshold bloom uses two spatial scales. The last pass applies exposure, color-temperature grading, tone mapping and output encoding. Approximate scene lighting estimates up to 16 sources, with distance attenuation. Canvas receivers can reflect or transmit their illumination. The DOM adapter exports an approximate CSS color for a host-defined visual treatment.

## Boundaries and precision

Height integrates volume over a normalized plane. There is one fluid velocity per horizontal cell. The optical integration represents depth approximately. There are no independent free-moving 3D droplets or vertical overturning, and light does not bounce through arbitrary scene geometry. Wall rastering limits very thin channels and tiny details. Vessel connections are axis-aligned before connection. The Canvas 2D fallback retains basic fluid transport, reaction, forces, glowing outlines and receiver color with reduced spatial and optical detail. Use the HDR backend to assess particles, fine optical layers and electrical effects.

Source references are listed in the [implementation plan](implementation.md).
