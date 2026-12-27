# Verification and tuning notes

The ready-to-serve game and the test drivers execute the same freestanding Blood module. The browser runs use the served HTML, CSS, JavaScript and game data. Tests live outside the published directory. They add no cheat controls to the game.

## Reproduce

Use the toolchain in [the build guide](README.md#run-and-build). Native browser packages, MP4 and MP3 support are required for media playback. On Linux, Playwright WebKit also needs GStreamer audio output, demuxing and decoding plugins. The release checks used Chromium 161, WebKit 27.2 and Firefox 162 on Linux.

```sh
npm ci
npx playwright install chromium firefox webkit
npm run build
sh tools/blood.sh check sim
sh tools/blood.sh lint sim
node tools/bindings.mjs --check
git diff --exit-code -- docs
npm test
npm run check:balance
npm run check:continuity -- --extended
npm run check:browser -- --watch
npm run check:performance
npm run check:playback
npm run check:playback -- --full
npm run check:media
```

`--watch` in the browser suite plays through the complete 52-second 720p film once, then checks paused and playing resolution changes. It exits on completion. The rest of the campaign uses an accelerated browser clock. For one group, use e.g. `npm run check:browser -- --chromium controls mail saves`. Other groups are `layout`, `audio`, `playbill`, `mouse`, `keyboard`, `phone`, `tablet`, `landscape` and `pad`. With no `--chromium` option, the suite also does opening-game and media checks in WebKit and Firefox.

Use `npm run check:browser -- --live` to smoke-test the project URL in new, isolated browser contexts. This fetches both films and the local assets from Pages. It skips the long campaign matrix and tests that replace, corrupt or export saves. Use `npm run check:playback -- --live --full` to measure the public films.

## Scope

- [Rules](tests/engine.test.mjs) cover precise entrances, holds, incomplete performances, three cheers after a false start, rose rescue, plan editing, try-ons, fees and cuts, archive fidelity, act gates and encore requests.
- [Inventions](tests/inventory.test.mjs) test the deployed workshop against its guide. Each of the 80 named items has a behavioral check. The suite buys all 80 plus all 160 supply ranks in regular play and checks an exact refund. It also checks 55 lighting and costume combinations. [Postcards](tests/postcards.test.mjs) test every letter through Live and Plan.
- [Saves](tests/storage.test.mjs) and [browser transfers](tests/persistence.mjs) cover invalid, oversized and damaged files, a valid export and import, backup recovery, restart, stale tabs, hidden time, offline caps, ending choices, replay and sandbox isolation.
- [Continuity](tests/continuity.mjs) plays shuffled sequences of moves starting from real saves in every act and Encore. It validates every resulting score and reloads a sample into a second instance for an exact comparison. The default run issues 84,000 commands. The extended run uses a second seed, 840,000 commands and 67,200 round trips.
- [Input-only campaigns](tests/journey.mjs) start with no save. They play through a live take, planned shows, purchases, all six acts, the ending, the encore and the credits. Chromium uses mouse only, keyboard only, a simulated standard gamepad, plus touch at 390 × 844, 1024 × 768 and 667 × 375. [Interaction tests](tests/interactions.mjs) add axis navigation, disconnect and reconnect, rescue, undo, audition, a held pointer during touring income, bundles, bulk supplies, returns, styling, reel edits and the tour letters.
- [Layout](tests/layout.mjs) checks five views at two progression points and 29 viewport sizes, twice, including larger text, high contrast and battery saver. [The playbill suite](tests/playbill.mjs) checks the same sizes in three states. Both matrices run in Chromium, WebKit and Firefox. Firefox uses touch input at the requested viewport size because its Playwright driver lacks mobile viewport emulation. Axe covers the opening, menus, postcard challenge, playbill and media dialogs, including visible labels in accessible names.
- Audio checks observe actual Web Audio sources and gains after a gesture, sample a non-silent signal, exercise speech ducking, captions, independent volumes, mute, pause and resume, and decode every MP3. Media checks verify H.264, pixel format, frame counts, AAC, fast start, press silence, local range responses, caption order, still dimensions and the voice sample.
- Touch tests use browser emulation. Pad tests supply standard button and axis states plus connection events to the browser polling loop. These checks do not certify physical devices, controller mappings beyond the standard layout, or screen-reader usability.

## Pace

The [balance runner](tests/balance.mjs) prints each act's game time, number of takes, purchases and gross applause. These are deterministic simulations through the shipped rules. They exclude navigation, human decision time and the final replay unless specified. No offline credits or sandbox grants are used.

| Route | Key | Play time to first ending | Takes | Named items bought |
| --- | ---: | ---: | ---: | ---: |
| Precise live with costume and gel | 20.8 s | 11 m 47 s | 68 | 66 |
| Untimed planning | 21.6 s | 12 m 47 s | 71 | 65 |
| Sets, lights and costumes | 21.6 s | 13 m 19 s | 74 | 65 |
| Save for the Player Piano and let it direct | 21.6 s | 16 m 12 s | 87 | 25 |
| Accelerated planning from Act II | 21.6 s | 5 m 51 s | 82 | 65 |
| Brass Key alone | 20.8 s | 46 m 17 s | 267 | 1 |

The live, planning, production and accelerated routes continue through all 80 inventions, 160 supply ranks, 108 score marks, repeated house requests and three endings. Those four routes take about 8–23 minutes of total game time through those goals with instant decisions. The six postcard puzzles have separate handcrafted solutions.

A second pass adds a five-second reading break between takes, random shopping, variable tap delays and a 23% chance of missing each cue after the opener. Across 64 seeds, late live play reached the key in a median 25.8 seconds and the first ending in 25.1 minutes. Using Mend after a miss reached the key in 26.2 seconds and the ending in 24.1 minutes across the same seeds. The 90th percentile for the key was 41.2 and 41.6 seconds respectively. These are scripted scenarios, not player analytics.

## Performance

[The stage benchmark](tests/performance.mjs) uses a cold 5 Mbit/s connection with 90 ms latency for the opening, then measures a real-time ensemble finale on desktop and an emulated high-density phone. [The player benchmark](tests/playback.mjs) samples the browser's own dropped-frame count with hardware acceleration disabled and captions on. Timing varies by machine and load. The playbill uses a dark scrim, pauses decorative animations behind the movie, and only sets the video source after Watch is pressed.
