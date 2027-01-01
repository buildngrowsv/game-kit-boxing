# Pier 9 Boxing · Development study

Did Nico slip Teo’s cross in time to counter, or was the punch already short?

[Read the Genflick study](https://genflick.com/blog/research/pier-9-first-person-boxing-animation) · [Run the 3D world](../../README.md#play-the-3d-world) · [Source tour](../../README.md#follow-the-action-in-code)

## Recount the published sample

**Pier 9 Boxing · build 9, first round**

From each opening exchange keep the opponent’s first cross cue through the first score. Event columns are simulation tick, side (0 for Nico and 1 for Teo), ruling and points. Compare dry and wet keyboard play with early and late portrait taps.

From the repository root run

~~~sh
node world/study/recount.mjs
~~~

The [recount](recount.mjs) applies [the calculation](measure.mjs) to `observations` in [sample.json](sample.json). It checks every result against `expected` before printing `reference`. This works offline with Node alone. It verifies the arithmetic on the recorded values without launching the game.

**Reading the result** · The first ringside exchange took 37 ticks from cue to contact. Nico scored 19 ticks after the slip. In the late tap trial Teo scored at contact.

These counts are elapsed game ticks from observed events. They establish the order of cue, contact and score. They do not measure a player’s reaction time or a device’s input delay.

## Run your own comparison

Use the [local player](../player.mjs). It uses replacement artwork and silent cues. Gameplay rules and pacing can also vary by revision. Treat this run as a new observation.

Append `?fresh=1&seed=9017&locale=en&quality=balanced` to the local URL. Reload it for each fresh attempt. This skips reading and writing progress. For a save check, omit `fresh=1` and reload the same browser history entry after a checkpoint. Keep the viewport and [settings](../settings.json) fixed unless a step calls for a change.

Use V to choose the view and Enter to start. Hold Space to guard, tap S to slip, J to jab, K for a cross and L for a body shot. R opens replay.

### Set up the scene

1. Use a fresh first round against Teo at pro pressure and normal speed. Choose the rising shoulder tell, a 16-tick cross and the default two-point counter bonus. Use seed 9017 if available.
2. Select the boxer’s view with V during warm-up. Start with Enter. For the first exchange leave the movement keys and Space alone.

### Establish a baseline

1. Let the opening cross arrive without defending. Identify the moment the rear shoulder starts forward, then the instant the glove fills the view. Note the score, hit reaction and any change of range.
2. Start a fresh bout and tap S much earlier, as Teo first starts to raise the shoulder. See whether Nico is already upright again when the cross arrives.

### Change the action

1. Restart and wait until the shoulder comes forward before tapping S. On a successful slip, tap K to return the cross. Try again with a deliberate pause before K.
2. Press R to review a completed exchange and V to change the angle. Compare the same motion from outside the ring and from behind the gloves.

### What to watch

- A clean slip, a miss for lack of reach and a scored counter are three separate outcomes. Check the call and the score before judging from the glove silhouette.
- Follow Nico’s head off the line. Watch the step back into range as the counter starts. A visible overlap in the boxer’s view can disappear from the side.

### What to measure

- Record the slip input, Teo’s contact, the counter input and Nico’s contact independently. If stepping the simulation, inspect slip age at Teo’s contact. The active interval includes ages 5 through 18.

### Limits of the comparison

- The active interval is counted in simulation ticks. A screen recording may show several ticks together. A legal slip earns an opportunity, and the return punch still has to reach.
- The cross reaches 1.02 metres while the slip can earn credit through 1.18 metres. Check the undefended run to see whether the punch would have landed.

### Inspect the game

Once the game is running, type `study.snapshot()` in the browser console. Compare `match.tick`, `match.buffer`, `match.current.points` and `match.current.counters`. During replay, use `review.tick` to locate the image on the tape.

~~~js
console.log(study.sample())
console.log(study.stats())
console.table(study.stats().audio.recent)
console.table(await study.record(5))
~~~

- `study.sample()` combines settings, current game state, renderer statistics and recent game events. Read `study.stats()` alone for the camera, frame count, quality and dropped ticks.
- The [silent cue monitor](../src/lib/game-studio/worlds/audio/index.ts) retains the last 32 cue calls. Match each `key` and `timeMs` to the action. You can map a key in `cue()` to your own licensed sound, respecting pause and stop requests.
- Start `study.record(5)` and return focus to the game. It samples distinct active frames for five seconds at a target of ten samples per second. Gaps can hide events. For exact tick measurements, log the relevant update in the linked game source and restart the server.
- Use `study.pause(true)` to hold the picture and `study.pause(false)` to release it. Pausing resets input, so keep pauses out of timed runs.

### Compare with your own data

Copy [sample.json](sample.json) to `my-data.json` in the repository root. Replace only `observations`, preserving its structure, units and order. The console probes supply context. Transcribe the required fields and measure any missing ones before running

~~~sh
node world/study/recount.mjs my-data.json
~~~

Read `comparison` beside `reference`. Keep a separate note of the build hash printed at startup, settings, browser, viewport and input times. The revision in the report identifies the published sample.
