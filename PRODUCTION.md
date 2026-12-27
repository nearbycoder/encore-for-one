# Rebuilding the production

The release in [docs](docs) is ready to serve. Rebuilding the simulator or the films requires no model access. Regenerating an illustration or a voice from a prompt can yield a different result. The exact original plates and selected lossless stems are included so edits can start with the released material.

## Game

From the repository root, with Node.js 22 or later and [Blood](https://blood-lang.org/) 0.0.24 installed, use `npm run build`. The shell wrapper creates an isolated compiler store outside the checkout. It calls the binding generator and runs the following in `sim/`.

```sh
blood build sim --emit cdylib --target wasm32-unknown-unknown -o ../docs/play/game.wasm
```

The package allows the `game_*` exports and requests zero capabilities. Blood owns 512 signed 32-bit words per score. [layout.blood](sim/layout.blood) defines the offsets. The engine allocates an active score and two scratch buffers. Quotes, try-ons and validation operate on copies. The six entry points are `game_init`, `game_step`, `game_read`, `game_valid`, `game_quote` and `game_trial`. The module has no host imports. A cue word stores the action, performance grade and millisecond offset within its beat.

[The generator](tools/bindings.mjs) produces the layout constants, shop text and deployed upgrade guide. Edit the prices and catalogue comments in [workshop.blood](sim/workshop.blood), and the player-facing trade names in [trades.js](docs/play/trades.js). Rebuild before testing.

## Artwork and game sound

Use ImageMagick 7 with WebP support, Python 3.10+ and FFmpeg with libmp3lame. The original build used ImageMagick 7.1.2, Python 3.14 and FFmpeg 9.0.2. Production scripts use Python's standard library.

```sh
sh production/art/pack.sh
python3 production/audio/cut.py
```

[ImageGen source plates](production/art) contain the playbill key art, a proscenium with a transparent aperture, scenery and individual prop and character pieces. [stage.js](docs/play/stage.js) and [puppets.js](docs/play/puppets.js) define the moving stage, shadows, pose rigs and effects. The scenery cache is rebuilt on set or canvas size changes. The first act waits only for its opening plates.

[Audio direction](production/audio/direction.json) describes the Sound sessions. [cut.py](production/audio/cut.py) trims the source FLACs, measures RMS and peaks, applies level corrections and short edge fades, writes the MP3s and prints the in-game caption table. [sound.js](docs/play/sound.js) sends music, effects and dialogue to separate buses, ducks the accompaniment during speech and suspends on page hide. All paths resolve to local files. The historic internal recording key for Bobbin remains stable across the sound, sprite and caption libraries.

## Trailer, stills and press shot

Install the locked development dependencies with `npm ci`, and Chromium with `npx playwright install chromium`. Set `PLAYWRIGHT_BROWSERS_PATH` to a private cache if desired. FFmpeg needs libx264, AAC, PNG, perspective, overlay, scaling and audio filters. Keep several hundred megabytes free for intermediate takes under the ignored `.local/rushes/` directory.

```sh
node production/trailer/record.mjs
python3 production/trailer/sound.py
python3 production/trailer/edit.py
node production/trailer/photos.mjs
sh production/trailer/plates.sh
node production/trailer/record.mjs press
npm run check:media
```

- [scenes.mjs](tests/scenes.mjs) performs legal campaigns through the actual WASM module. It generates importable saves with the needed sets, cast, purchases and arrangements. [camera.mjs](production/trailer/camera.mjs) opens the production game with a controlled browser clock and a 1280 × 720 viewport at 1.5 device scale. The camera clicks the normal controls at the times in [shots.mjs](production/trailer/shots.mjs). CSS animation time advances with the camera.
- [record.mjs](production/trailer/record.mjs) pipes each moving frame to FFmpeg at 30 fps. To redo one shot, pass its name, for example `node production/trailer/record.mjs villain`. The separate `press` take goes directly to the silent MP4 in the repository.
- [sound.py](production/trailer/sound.py) places the selected opening and narration, original score and individual foley on a 48 kHz stereo timeline. It automates gain around speech and limits peaks. The same mix serves both resolutions.
- [edit.py](production/trailer/edit.py) assembles 1,560 frames from nine takes, reframes moving shots, overlays the [transparent end title](production/trailer/title.html) in the final seconds, and encodes the two fast-start H.264/AAC files. Pass `--proof` for a lower resolution check. Rebuild both deliverables after changing the edit. The [WebVTT](docs/media/encore.en.vtt) and [transcript](docs/media/transcript.txt) are hand-timed editorial sources.
- [photos.mjs](production/trailer/photos.mjs) captures the stills with the same camera. [plates.sh](production/trailer/plates.sh) prepares the gallery thumbnails and takes the poster at 38.48 seconds from the full film.

The recipes are reproducible from the checked-in sources. Browser font rasterization, color management, drawing timing and codec versions can change the exact media bytes. Release verification inspects the actual files and plays them in browsers.
