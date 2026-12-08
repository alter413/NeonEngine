# Third-party components

The library has no runtime npm dependencies. Browser-provided WebGL 2, Canvas 2D, SVG path geometry and motion APIs are used directly.

| Component | Role | License |
| --- | --- | --- |
| LiquidGlassEngine at 1c7fd9935dd6a95f178f50e76a25b812b8be6ea1 | Standalone, optional demo-only ES-module bundle | [MIT copy](../studio/vendor/liquid-glass.LICENSE.txt) |
| Vite 7 | Local server and optional laboratory build | MIT |
| esbuild | Library bundling and optional upstream demo preparation | MIT |
| TypeScript | Type checking and declarations | Apache-2.0 |
| tsx | Runs the TypeScript node tests | MIT |
| Playwright | Browser automation | Apache-2.0 |
| Node.js type definitions | Development-time type information | MIT |

Resolved development versions and transitive components are listed in package-lock.json. The solver and shader source are original implementations informed by the published algorithms in [the implementation plan](implementation.md). The reference videos were inspected locally and are outside the project deliverables.
