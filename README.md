# Patang Clash 3D

A single-player rooftop kite fight against seven AI rivals. Serve `dist/` over HTTP using any static web server. No build step or server runtime is required. Run the tests with `node --test tests/*.test.mjs` on Node 24.

## Controls

- Steer with WASD, the arrow keys, the mouse, or a touch drag. Mouse input eases back to hover when movement stops.
- Hold Space, the left mouse button, or Kheench to tighten the line. Pull has precedence if both actions are held.
- Hold Shift, the right mouse button, or Dheel to pay out line. Steer during the initial burst for the quickest turn.

## Pench Clash

Bring your string across another line to enter a 1.2-second Pench Lock. Watch the gold sparks and the lead indicator. Hold Kheench to build tension and steer upward for a small height advantage. Dheel can help you reach a crossing, but holding it through the end of the lock leaves your line slack.

- Chacha Kheench and Vikram chase nearby strings and pull early.
- Meera Drift and Ananya circle high, then dive across a rival line.
- Raju Bait, Kabir and Zoya give slack before a late pull.

All eight kites compete under the same rules. Each consecutive cut earns another 100 points over the previous award (100, 200, 300…). Losing resets your multiplier and relaunches your kite after three seconds. Your score stays with you until you reload.

## Source guide

- `game/flight.js` owns flight state, bounded motion and the 60 Hz fixed step. Each Kite accepts setSteer(dx, dy), setPull(active) and setSlack(active). Positive axes are right and up. The input vector is limited to unit length. Call step() once per tick and sample(alpha) for interpolated display state.
- `game/bots.js` sends the same steering, pull and slack commands as the player. `game/combat.js` checks six spans per string in 3D within 0.78 m, tracks locks and scores, and handles cut flight and respawns.
- `game/effects.js` draws strings, sparks, confetti and combat readouts. A player cut slows the scene for 0.35 seconds. Bot duels slow only the two participants so distant fights leave player controls responsive.
- `game/input.js` maps browser events to those three methods. `game/main.js` coordinates the clock, camera and live readouts.
- `game/builders.js`, `city.js`, `sky.js` and `patang.js` generate the environment, sail and rigging. The tether projects seven world-space points onto a transparent canvas so its six spans keep a consistent width.
- `game/renderer.js` sets up Three.js, a static soft shadow map and atmospheric lighting. `game/software.js` rasterizes the same mesh buffers with approximate shading when WebGL 2 is disabled.
- `game/start.js` requests the Three.js r170 ES module from jsDelivr. The local copy supports restricted networks. Three.js and Barlow license files are in `vendor/`.
