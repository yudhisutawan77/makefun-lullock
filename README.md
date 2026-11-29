[![Lullock](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/c/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/yudhisutawan77/makefun-lullock/rank.svg)](https://make.fun/c/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/yudhisutawan77/makefun-lullock/reward.svg)](https://make.fun/c/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

# Lullock — the bedtime puzzle that dims you to sleep

A complete, original, playable web app. One slow rotating puzzle: turn a
wooden lantern wheel over a pond so each of its eight paper lanterns drifts
onto its firefly. Every lantern that settles deepens the night a little —
the sky dims, the stars come out, the hum quiets — until all eight are at
rest and the session closes on a short breathing cue: three slow breaths,
in for four seconds, out for six, then good night.

There is no score, no timer, no fail state and no fast action. The wheel
cannot turn faster than 26 degrees a second, however hard you drag; the
whole point is a calm wind-down for an adult who plays to switch off.

## How to open it

Serve `game/` with any static HTTP server and open `index.html` in desktop
Chrome. No install, no network — every file the app loads lives under
`game/`, and all sound is synthesised in the browser with WebAudio.

```sh
node serve.ts
# open http://localhost:8080
```

Play with mouse (drag the wheel) or keyboard (← / → nudge it slowly).
`?shot=start`, `?shot=play` and `?shot=end` pose the three screenshot
moments of one session: the bright opening, the dimmed middle, and the
closing breathing cue.

## How it is built

- `game/index.html` — page shell and the calm overlays (title, hint,
  breathing cue, good night).
- `game/src/main.js` — session flow: title → playing → breathing → rest,
  and the dusk that deepens as lanterns settle.
- `game/src/wheel.js` — the puzzle: eight lanterns, eight fireflies, the
  gentle speed cap, settling.
- `game/src/render.js` — the whole scene drawn on one canvas: dusk sky,
  stars, moon, pond, wheel, lanterns.
- `game/src/audio.js` — WebAudio hum and breeze that quiet with the night,
  one soft chime per settled lantern.
- `game/src/breathing.js` — the closing cue: three breaths, 4s in / 6s out.
- `game/src/input.js` — pointer drag and arrow keys, both kept slow.
- `game/src/config.js` — every tuning number in one place.
- `main.ts` — hands the app in: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `screenshots/` — three real renders of the app's own code in a browser.

Built for the [Lullock bounty on make.fun](https://make.fun/c/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95).
