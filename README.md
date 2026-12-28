# Patang Clash 3D

A single-kite flight prototype for ChatGPT Sites. Serve `dist/` over HTTP using any static web server. No build step or server runtime is required. Run the tests with `node --test tests/flight.test.mjs` on Node 24.

## Controls

- Steer with WASD, the arrow keys, the mouse, or a touch drag. Mouse input eases back to hover when movement stops.
- Hold Space, the left mouse button, or Kheench to tighten the line. Pull has precedence if both actions are held.
- Hold Shift, the right mouse button, or Dheel to pay out line. Steer during the initial burst for the quickest turn.

## Source guide

- `game/flight.js` owns flight state, bounded motion and the 60 Hz fixed step. Each Kite accepts setSteer(dx, dy), setPull(active) and setSlack(active). Positive axes are right and up. The input vector is limited to unit length. Call step() once per tick and sample(alpha) for interpolated display state.
- `game/input.js` maps browser events to those three methods. `game/main.js` coordinates the clock, camera and live readouts.
- `game/builders.js`, `city.js`, `sky.js` and `patang.js` generate the environment, sail and rigging. The tether projects seven world-space points onto a transparent canvas so its six spans keep a consistent width.
- `game/renderer.js` sets up Three.js, a static soft shadow map and atmospheric lighting. `game/software.js` rasterizes the same mesh buffers with approximate shading when WebGL 2 is disabled.
- `game/start.js` requests the Three.js r170 ES module from jsDelivr. The local copy supports restricted networks. Three.js and Barlow license files are in `vendor/`.
