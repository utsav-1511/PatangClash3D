# Patang Clash 3D

A single-player rooftop kite fight against seven AI rivals. Serve `dist/` over HTTP using any static web server. No build step or server runtime is required. Run the tests with `node --test tests/*.test.mjs` on Node 24.

## Quick Arena

Choose one of four kites and enter an optional nickname. A blank name defaults to Player. The bots in the preview run independently of your match. Play Now starts a full 90-second round. Create Room and Join Room are disabled.

## Controls

- Steer with WASD, the arrow keys, the mouse, the touch thumbstick or a touch drag. Mouse input eases back to hover when movement stops.
- Hold Space, the left mouse button, or the Pull button (Kheench) to tighten the line. Pull has precedence if both actions are held.
- Hold Shift, the right mouse button, or the Slack button (Dheel) to pay out line. Steer during the initial burst for the quickest turn.

## Sound

Click, tap or use the keyboard to unlock sound. Use the speaker button in the upper right to mute or unmute. Wind follows your speed and gusts. Dheel spins the reel, Pench raises the pitch of the string buzz, and cuts trigger a snap, bells and drum hits. The last five seconds beep before a short fanfare.

`game/audio.js` reads the existing game state. `game/synth.js` generates every sound locally with Web Audio oscillators, filters and noise. There are no audio downloads.

## Pench Clash

Bring your string across another line to enter a 1.2-second Pench Lock. Watch the gold sparks and the lead indicator. Hold Kheench to build tension and steer upward for a small height advantage. Dheel can help you reach a crossing, but holding it through the end of the lock leaves your line slack.

- Chacha Kheench and Vikram chase nearby strings and pull early.
- Meera Drift and Ananya circle high, then dive across a rival line.
- Raju Bait, Kabir and Zoya give slack before a late pull.

All eight kites compete under the same rules. Each consecutive cut earns another 100 points over the previous award (100, 200, 300…). Losing resets your multiplier and relaunches your kite after three seconds. Each round lasts 90 seconds. The final leaderboard ranks all eight pilots by score, then cuts, then slot order for exact ties. Play Again resets the match with the same nickname and kite. Change Kite returns to the live preview.

## Wind and thermals

The playable sky spans 64.8 m horizontally and 26.1 m vertically. Follow the cyan chevrons through any of four updrafts to gain height and increase positive line tension by 25% for four seconds. All eight kites can use them. The rings move every 20 seconds. From 0:25 on the clock, gusts intensify and cuts earn double points, including the streak multiplier.

## Source guide

- `game/flight.js` owns flight state, bounded motion and the 60 Hz fixed step. Each Kite accepts setSteer(dx, dy), setPull(active) and setSlack(active). Positive axes are right and up. The input vector is limited to unit length. Call step() once per tick and sample(alpha) for interpolated display state.
- `game/ui.js` handles the start screen, HUD and leaderboard. `game/match.js` counts cuts, orders standings and stops a scored match at zero.
- `game/round.js` manages the timer, thermal layout, boost duration and dusk phase. Timers count 60 Hz steps independently of hit-stop.
- `game/bots.js` sends the same steering, pull and slack commands as the player. `game/combat.js` checks six spans per string in 3D within 0.78 m, tracks locks and scores, and handles cut flight and respawns.
- `game/effects.js` draws strings, sparks, confetti and combat readouts. A player cut slows the scene for 0.35 seconds. Bot duels slow only the two participants so distant fights leave player controls responsive.
- `game/input.js` maps browser events to those three methods. `game/main.js` coordinates the clock, camera and live readouts.
- `game/builders.js`, `city.js`, `sky.js` and `patang.js` generate the environment, sail and rigging. The tether projects seven world-space points onto a transparent canvas so its six spans keep a consistent width.
- `game/landmarks.js` adds the clock tower, reservoir and instanced skyline. `game/atmosphere.js` projects the rings, lanterns, birds, streaks and boundary wisps. `game/patterns.js` shares four canvas prints across the fleet.
- `game/renderer.js` uses ACES tone mapping, static soft shadows, instanced clouds and a GLSL sky. It adapts scene resolution to frame rate while keeping the HUD and simulation independent. Without WebGL 2, `game/software.js` uses the main city mesh, original vertex-coloured kites and a painted sunset with a dusk variant. GPU-only details such as outer instances and moving flag tips are omitted.
- `game/start.js` requests the Three.js r170 ES module from jsDelivr. The local copy supports restricted networks. Three.js and Barlow license files are in `vendor/`.
