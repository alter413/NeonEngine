# Integration

## Device orientation and motion

Use localhost during development, and HTTPS on mobile. iOS Safari can require a permission request from a click handler. Call enable in that handler. Embedded pages also need compatible feature policy for accelerometer and gyroscope, and any restrictions imposed by the embedding context. Android Chrome behavior depends on device hardware and browser/site settings. Observe the sensor status event to show off, awaiting-data, active, denied, unavailable or emulated.

```ts
enableButton.addEventListener('click', async () => {
  const status = await neon.sensors.enable();
  statusOutput.textContent = status;
});
calibrateButton.addEventListener('click', () => neon.sensors.calibrate());
neon.sensors.configure({ smoothing: 0.22, sensitivity: 1.15, invertX: false });
```

Device alpha, beta, gamma follow the W3C orientation convention. Pitch and roll determine the relative gravity vector, which is rotated into the screen coordinate frame. Yaw about world vertical leaves the gravity vector unchanged. Angular velocity can still stir the solution through inertial forcing. A flat face-up sample uses its normal gravity component to restore pressure waves. Near vertical, tangential gravity drives a level toward the lower wall. Motion events contribute filtered acceleration and shaking. Difference from a calibrated pose becomes the relative input. The first valid event transitions the status to active. The engine can run on pointer, keyboard, simulated tilt, or arbitrary data if sensors are unavailable. [W3C Device Orientation and Motion](https://www.w3.org/TR/orientation-event/)

Use the desktop emulator with three axes and the screen angle. Supply three-axis acceleration in relative g units. Angular samples from a custom adapter use degrees per second.

```ts
neon.sensors.emulate({ alpha: 30, beta: 20, gamma: -12 }, [0.2, 0.1, 0], 90);
const disconnect = neon.addForceSource((time) => ({
  acceleration: [gamepadAxisX, gamepadAxisY, 0],
  angular: [0, 0, turretSpeed],
  shake: gamepadTriggered ? 0.6 : 0,
}));
// Call disconnect() when removing the game's input.
```

## Manual rendering and DOM

For a host-owned loop, pass autoStart:false, apply input, and call step(numberOfFixedSteps) or render(). A render-only call redraws the current state. bindElement aligns a material to an element's CSS rectangle. Use the returned align method for host-managed position changes and call dispose on teardown. bindSurface writes a color custom property sampled at the element's center. Host CSS determines where to blend it.

```css
.neon-receiver { background: color-mix(in srgb, #243346, var(--neon-light, #000) 24%); }
```

## LiquidGlassEngine

Use independent canvases and a host-owned layer order. To place neon behind refracting glass, create a LiquidGlassEngine instance with background set to mediaBackground(neonCanvas, {dynamic:true}) and autoStart:false. Attach bridgeLiquidGlass(neon, glass) to refresh it during the neon render callback. The bridge issues approximate colored point sources through LiquidGlassEngine's public light API. For a static plate or an HTML button, use separate layers or align both objects with the same DOM rectangle. Keep your interactive element accessible above the canvases.

For a complex background, composite an image and the neon canvas into a source Canvas 2D during the neon render event before syncing the glass engine. The refractive demo uses this approach. Cross-context texture handles remain owned by their originating context. [Upstream integration guide](https://github.com/alter413/LiquidGlassEngine/blob/1c7fd9935dd6a95f178f50e76a25b812b8be6ea1/docs/integration.md)

## Renderer budgets

Start with simulation:96, lightQuality:1, bloomQuality:1, and adapt based on frame interval. Cap visual pixels independently of the velocity grid. Turn on economy for smaller textures and a reduced FPS target, and measure on devices relevant to the host application. Offscreen objects skip simulation; a hidden canvas or hidden tab suspends automatic simulation. Log stats at a low rate. Diagnostics and checkpoints read the GPU synchronously; batch these operations and keep them away from a hot frame loop.
