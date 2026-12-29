# Patang Clash 3D

An eight-kite rooftop battle with optional Supabase Realtime multiplayer and bots in every vacant seat. Serve `dist/` over HTTP using any static web server. No build step or server runtime is required. Run the tests with `node --test tests/*.test.mjs` on Node 24.

## Quick Arena

Choose one of four kites and enter an optional nickname. A blank name defaults to Player. The bots in the preview run independently of your match. Play Now searches five public arenas for up to two seconds. Joining an existing arena puts you in its current 90-second round. If every room is full, the network fails or configuration is missing, you can play offline with seven bots.

## Multiplayer setup

The game is configured for the Patang Clash 3D project in Mumbai. To use your own Supabase instance, change `SUPABASE_URL` and `SUPABASE_ANON_KEY` at the top of `dist/game/network.js`. Use a publishable browser key. Never put a service-role or secret key in the browser.

1. Use a Supabase project that allows public Realtime channels. Deploy the static `dist/` directory. The browser loads Supabase JS v2 from jsDelivr when a configured game connects. No tables, login or game server are needed.
2. Choose **Create Room** and copy the invite link. Creating or joining a room allows up to 12 seconds for the initial connection. Open it on a second device or type the four letters beside **Join Room**. A green dot identifies human pilots. Check that the room shows two people and that the other kite responds to steering.
3. Close the host tab to check host migration. Disconnect the remaining device to continue the round offline. **Change Kite** leaves the room at the end of a round. **Play Again** requests a shared restart.

The earliest Presence member hosts the simulation, with equal join times ordered by ID. A new pilot takes a bot's next launch. If no bot is already down, an unlocked bot briefly retires without awarding points. A live Pench is never interrupted for a join. A departing pilot's kite returns to AI control.

Rooms use public Broadcast and Presence channels. Anyone who knows a four-letter code can join an open seat. Clients trust each other and the elected browser host. Use this setup for casual play.

## Controls

- Start in **Sky Cam**. Press **C** or use the HUD camera button to switch between following the kite and watching from behind your flyer. The camera choice is local to each player.
- Steer with WASD, the arrow keys, the mouse, the touch thumbstick or a touch drag. Mouse input eases back to hover when movement stops.
- Hold Space, the left mouse button, or the Pull button (Kheench) to tighten the line. Pull has precedence if both actions are held.
- Hold Shift, the right mouse button, or the Slack button (Dheel) to pay out line. Steer during the initial burst for the quickest turn.

## Rooftop festival

Each of the eight slots owns a separate terrace, flyer, wind flag and wooden charkhi. Watch the line run from the reel through both hands to the kite. Kheench tightens the manja as the flyer pulls hand over hand. Dheel pays out line and allows it to sag. After a cut, the winner jumps and the losing flyer ties and tosses a new kite during the existing three-second recovery.

Ustad Noor, Chacha Kheench, Vikram, Meera Drift, Ananya, Raju Bait, Kabir and Zoya each have a distinct outfit. Your terrace determines your flyer. Your nickname still appears on the leaderboard. A comic bubble tracks the speaker when they are in view, and a caption in the lower left repeats the line in both camera modes.

## Sound

Flyers react to Pench locks, wins and losses in Hindi and Hinglish. The browser prefers a Hindi voice, then Indian English. Each flyer has a separate pitch and speaking rate. Speech starts at least four seconds apart and the most relevant recent reaction takes priority. The sound button stops speech immediately. Captions remain available while muted or when speech synthesis is unavailable.

Click, tap or use the keyboard to unlock sound. Use the speaker button in the upper right to mute or unmute. Wind follows your speed and gusts. Dheel spins the reel, Pench raises the pitch of the string buzz, and cuts trigger a snap, bells and drum hits. The last five seconds beep before a short fanfare.

`game/audio.js` reads the existing game state. `game/synth.js` generates the game effects locally with Web Audio oscillators, filters and noise. Dialogue uses the browser’s Web Speech API. The game loads no audio files.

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
- `game/network.js` loads the CDN client, probes rooms, manages Presence and cleans up subscriptions. `game/session.js` coordinates ownership, migration, events, replay and offline continuation.
- `game/sync.js` packs 12 Hz snapshots and interpolates them on display frames. Guests send changed inputs at up to 15 Hz. The host's RemoteNetworkController applies those inputs through the three Kite setters.
- `game/ui.js` handles the start screen, HUD and leaderboard. `game/match.js` counts cuts, orders standings and stops a scored match at zero.
- `game/round.js` manages the timer, thermal layout, boost duration and dusk phase. Timers count 60 Hz steps independently of hit-stop.
- `game/bots.js` sends the same steering, pull and slack commands as the player. `game/combat.js` checks six spans per string in 3D within 0.78 m, tracks locks and scores, and handles cut flight and respawns.
- `game/effects.js` draws strings, sparks, confetti and combat readouts. A player cut slows the scene for 0.35 seconds. Bot duels slow only the two participants so distant fights leave player controls responsive.
- `game/input.js` maps browser events to those three methods. `game/main.js` coordinates the clock, camera and live readouts.
- `game/characters.js` defines costumes and dialogue for all eight slots. `game/dialogue.js` tracks reactions locally from the existing lock and cut events. It sends no extra packets.
- `game/terraces.js` supplies the eight rooftop footprints and moving grip coordinates shared by the simulation and visuals. `game/flyers.js` batches the moving body, charkhi and flag into one mesh per rooftop. `game/shoulder.js` handles the over-the-shoulder camera and respawn presentation.
- `game/builders.js`, `city.js`, `sky.js` and `patang.js` generate the environment, sail and rigging. The tether projects seven world-space points onto a transparent canvas so its six spans keep a consistent width.
- `game/landmarks.js` adds the clock tower, reservoir and instanced skyline. `game/atmosphere.js` projects the rings, lanterns, birds, streaks and boundary wisps. `game/patterns.js` shares four canvas prints across the fleet.
- `game/renderer.js` uses ACES tone mapping, static soft shadows, instanced clouds and a GLSL sky. It adapts scene resolution to frame rate while keeping the HUD and simulation independent. Without WebGL 2, `game/software.js` uses the main city mesh, original vertex-coloured kites and a painted sunset with a dusk variant. GPU-only details such as outer instances and moving flag tips are omitted.
- `game/start.js` requests the Three.js r170 ES module from jsDelivr. The local copy supports restricted networks. Three.js and Barlow license files are in `vendor/`.
