# NeonEngine Laboratory

## Product

A material laboratory for inspecting and composing interactive neon in a common browser scene. The canvas is the primary surface. The two deliverables share one laboratory interface, and scene examples open at tested starting configurations.

## Audience and voice

Web and game developers, visual designers, and the project's owner. Use concrete optical and physical language. Keep short UI labels and show units or normalized values where they inform a setting.

## Mood

Quiet instrument panel with a large optical bench. The selected material supplies the bright color.

## Brand

Assumed workspace palette: neutral blue-gray graphite, cool text, one muted acid-green control accent. Use system sans and a monospace numeric face. Panels have thin borders, small radii, and no shadows. Spacing increments: 4, 8, 12, 16, 24 and 32 px. Focus uses a clear offset outline. Active items keep the same weight and dimensions as idle items. The stage can use dark or light backgrounds independently of the editor.

## References

The supplied clip guides optical appearance and fluid behavior. LiquidGlassEngine Studio establishes the precedent of a live scene and adjustable material controls. No shared brand library is required by the brief.

## Constraints

Responsive controls, real canvas output, native live form inputs, keyboard operation and readable errors. On compact widths, the stage stays above the editor controls. Preserve viewport area in presentation mode. The local-only entry lives outside the public package.

## States

Initial reference liquid, solid workspace, presets, multi-object selection and transforms, empty scene and create action, simulation paused and single-step, image/SVG import errors, sensor disabled/permission refused/unavailable, active/emulated sensors, simplified graphics and restored WebGL. Right-hand inspector scrolls independently on desktop; tools and inspector remain in document flow on mobile.

## Decisions log

Use canvas pixels exclusively for materials. Keep chrome static and use stage motion for real material behavior. Use one inspector with tabs and one scene list.

## Open questions

The neutral studio palette and English lab labels are assumptions. Library parameters and examples use the same terminology.
