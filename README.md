# Pier 9 Boxing

Three rivals stand between you and the harbor belt. Draw the guard, slip a cross and win on points or two knockdowns.

## Play locally

Run the following command with Node 24. Open out/index.html in a browser.

~~~sh
node assemble.mjs --verify
~~~

Move ← → · J jab · K cross · L body · F feint · S slip · Space guard · P pause. Touch the matching buttons. Hold to move or guard.

This standalone edition draws its own demo art in art.mjs. The artwork differs from the Genflick edition.
It includes the local game and its rules. Hosted room services require a compatible host.

## Edit the game

For a first change, open game.json and set ringName in config to "Alex".
Run node assemble.mjs and reopen out/index.html to try the change.
The game logic lives in src/kits/boxing/game.js.

## Source

Genflick Game Studio game boxing 1.0.0.
The player runs the ordered scripts in an isolated browser frame. The build uses local files only.
The verification command checks the pinned inputs and script syntax before writing the playable.

Shared mechanics used by this game
- Glasshouse Dojo 1.0.0 in src/kits/combat/

Code license MIT. See LICENSE.
