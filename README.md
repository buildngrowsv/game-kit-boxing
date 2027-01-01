# Pier 9 Boxing

Did Nico slip Teo’s cross in time to counter, or was the punch already short?

[Read the Genflick study](https://genflick.com/blog/research/pier-9-first-person-boxing-animation) · [Try the experiment](world/study/README.md) · [Open the 3D source](world/game-worlds/boxing/index.ts) · [Standalone starter](#standalone-starter)

## Play the 3D world

Use Node.js 24.12 or later and a browser with WebGL 2. From the repository root run

~~~sh
cd world
npm ci --ignore-scripts
npm start
~~~

Open the local URL printed in the terminal. Click the game to focus it. Use V to choose the view and Enter to start. Hold Space to guard, tap S to slip, J to jab, K for a cross and L for a body shot. R opens replay.

This edition builds [replacement textures](world/materials/boxing.mjs) locally. The world is silent. You can inspect cue events in the browser console. The article describes other builds, so art, mechanics and timings can differ.

## Try one edit

Give the cross four more ticks. Check whether the same slip now ends too early and whether the camera still reveals the shoulder.

After playing once with the defaults, stop the server with Ctrl+C. Save the following in [`world/settings.json`](world/settings.json) and run `npm start` again from `world/`. Open the new URL.

~~~json
{"seed":9017,"locale":"en","config":{"crossFrames":20}}
~~~

Keep the seed fixed. Set `config` back to `{}` to use the [defaults and allowed values](world/game-worlds/boxing/world.json). Check the active settings in the browser console with `study.sample().config`.

## Follow the action in code

- [`bout/exchange.ts`](world/game-worlds/boxing/bout/exchange.ts) Compare the buffered action and the contact decision. Record range and recovery before labelling a miss as a slip.
- [`direction.ts`](world/game-worlds/boxing/direction.ts) Follow the captured exchange into replay. Compare camera placement with what the fighter could see behind the guard.
- [`fighters/index.ts`](world/game-worlds/boxing/fighters/index.ts) Inspect the arm chain when the glove reaches the lens. Check the elbow and wrist under both guard and extension.

The [player](world/player.mjs) connects the game to the renderer and the study tools. For a static copy, run `npm run build` from `world/`. The [builder](world/build.mjs) prints file hashes and writes `out/<sha256>/`. Serve that folder over HTTP with its assets and notices intact.

## Check the published calculation

From the repository root, with Node alone, run

~~~sh
node world/study/recount.mjs
~~~

The [walkthrough](world/study/README.md) explains the observations, the calculation and how to compare a run of your own.

[MIT license](LICENSE) · [Third-party notices](world/THIRD_PARTY_NOTICES.txt)

## Standalone starter

**Pier 9 Boxing** has its own controls and build. Run the starter commands below from the repository root. Its `game.json` and `out/` are separate from the 3D world in `world/`.

Three rivals stand between you and the harbor belt. Draw the guard, slip a cross and win on points or two knockdowns.

### Play locally

Run the following command with Node 24. Open out/index.html in a browser.

~~~sh
node assemble.mjs --verify
~~~

Move ← → · J jab · K cross · L body · F feint · S slip · Space guard · P pause. Touch the matching buttons. Hold to move or guard.

This standalone edition draws its own demo art in art.mjs. The artwork differs from the Genflick edition.
It includes the local game and its rules. Hosted room services require a compatible host.

### Edit the game

For a first change, open game.json and set ringName in config to "Alex".
Run node assemble.mjs and reopen out/index.html to try the change.
The game logic lives in src/kits/boxing/game.js.

### Source

Genflick Game Studio game boxing 1.0.0.
The player runs the ordered scripts in an isolated browser frame. The build uses local files only.
The verification command checks the pinned inputs and script syntax before writing the playable.

Shared mechanics used by this game
- Glasshouse Dojo 1.0.0 in src/kits/combat/

Code license MIT. See LICENSE.
