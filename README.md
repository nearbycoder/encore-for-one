# Encore for One

[**Play in your browser**](https://nearbycoder.github.io/encore-for-one/play/) · [Open the playbill](https://nearbycoder.github.io/encore-for-one/) · [Watch the trailer](https://nearbycoder.github.io/encore-for-one/media/encore-720.mp4) · [Read the transcript](docs/media/transcript.txt)

![Bobbin, a stagehand in a pointed hat, performs beside a paper moon on the closing-night stage.](docs/media/moon.jpg)

The last person in the audience has been waiting a very long time. Take the stage, pull the moon into place, open the trapdoor and bow. A wind-up understudy called Bobbin learns your best take down to the millisecond. Now your hands are free to play the storm.

A single-player incremental comedy in six acts. No account, ads, analytics, paid upgrades or daily timers. The game runs locally in a browser with WebAssembly, Canvas 2D and JavaScript. Sound is optional. Use the [playbill](https://nearbycoder.github.io/encore-for-one/) to meet the cast and find three hidden footlights.

## Your first show

1. Press **Moon** to start recording. Follow the three colored marks over nine beats. On take one, open **Trapdoor** on beat 4 and **Bow** on beat 7. Any performance with all three different actions teaches a part.
2. Try **Plan** for untimed play. Select a beat and press a cue. The pencil moves to the next empty mark. **Audition** previews the performance for free. **Stage it** earns the quoted fee. You can mend an incomplete live take in Plan. After a false start, the audience adds 21 applause to your first complete performance before any skip cut.
3. Spend 72 applause on the **Brass Key** in **Workshop**. A learned part earns every nine beats while you write or shop. The Player Piano adds Auto-direct later on. It rests during the finale and can take the baton again in Encore. On stage, recorded supporting actors play with you. The blue pins show the lead reel when you leave the desk in Live.
4. Follow the goal beside the cue desk. The act title opens the prompt book. Complete the required shows and earn the act total, then send the company on tour. Spending never reduces your act total.

**Live** rewards precise timing. Catch a rose to recover an entrance or add points. **Plan** trades timing bonuses for precise control over duets and slapstick. A grand production can earn from the sets, the house and the touring companies. An early skip keeps the percentage printed on its button. The box office explains every fee.

## Controls

Every essential operation has a button. Touch or click a cue to perform it. In Company, choose a recorded cue and then its new position to move or swap it. You can pin a favorite performance and restore your best recording later. No dragging is required.

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Three cues, left to right | 1 2 3 or J K L | A X Y |
| Live or Plan | P | LB |
| Catch the rose | G or Space during the prompt | RB |
| Stage a plan or skip a running take | Enter when the desk has focus, S to skip | RT |
| Cycle speed | F | LT |
| Pause or resume | Space when the desk has focus | B during a take |
| Select a beat | Left or Right | D-pad or left stick, then A |
| Undo or redo in Plan | U | B at the desk |
| Audition, edit tools, erase | V, E, Delete or Backspace | Focus the corresponding desk control, then A |
| Rewind after unlocking Borrowed Second | R | Focus Rewind, then A |
| Workshop, Company, prompt book | W, C, B | View, left stick click, right stick click |
| Workshop offer | B, or Tab then Enter | X to use the offer, Y to suggest, LB or RB to change trade |
| Menu or back | Escape | Menu or B |
| Help and mute | H or /, M | Focus the control or use Menu |

Tab and Shift+Tab move focus. Enter and Space activate a focused button. In a dialog, use the D-pad to move, A to choose and B to return. Outside a dialog, B exits focus navigation and restores the cue buttons. A standard gamepad becomes visible to the browser after a button press. Disconnecting it pauses a running take. Browser audio permissions can require a click, key or tap.

**Menu → Settings** offers independent music, effects and voice levels, mute, dialogue captions, beat clacks, generous timing, reduced motion, softer lighting, larger text, high contrast and battery saver. Slow the transport to 0.5× or use Plan to remove the timing requirement.

## Make the company yours

- There are **80 distinct inventions in eight trades**, plus eight supplies with 20 ranks each. Workshop previews use the same simulator as performances. See [the generated catalogue](docs/upgrades.json).
- Unlock the Banana Skin and line up the Baron's Fall with Bobbin's Trapdoor. Move a supporting entrance in Company or give the whole troupe a different temperament. Every gel and costume changes the scoring choices.
- Workshop → Bundles can buy several inventions for a style. From Act II, Stock up lists an order of affordable supply ranks. Returns refunds the entire kit except the Brass Key, keeping your recordings and tour.
- Bring your reels together in the playable finale. After the credits, revisit all six parts, answer house requests, complete 108 score marks, fill the gag book, earn six handwritten tour postcards and a gilded crest, replay the best show, change the ending or open a disposable sandbox. There are three endings.

## Saves and touring income

The game stores a local score, a previous copy, a safety slot and settings in this browser on this origin. **Menu → Saves** exports and imports a small JSON file. Export before clearing browser data, using another device or changing hosts. An imported file must pass the envelope checks and Blood's state validation. The check word is for accidental damage. A save is user-controlled data.

Returning from the playbill resumes the production. Start over asks before replacing it and normally moves the old score to the safety slot. A second active tab yields to the more recent save. If storage is unavailable, you can play and use file exports. Sandbox changes are discarded.

A hidden tab suspends the stage and audio. Only acts already on tour earn during an absence. They earn at the displayed rate for up to two hours, extendable to six and then eight. The recap shows elapsed time, paid duration, rate, limit and the amount that fit in the box office. No live cues are played for you while away.

## Run and build

The complete static release is checked into [docs](docs). It has no runtime package dependencies or external asset hosts, apart from a counter on the front page. The website counts visitors, page views and play clicks anonymously. Serve it over HTTP. Opening files directly bypasses the origin the game needs for modules, WebAssembly and saves.

```sh
npm run serve
```

Open [the local playbill](http://127.0.0.1:47931/encore-for-one/) or [the stage](http://127.0.0.1:47931/encore-for-one/play/). Set `PORT` for another local port. GitHub Pages serves the `/docs` directory of `main` at the project subpath.

To rebuild the simulation, use Node.js 22 or newer, a POSIX shell and [Blood](https://blood-lang.org/) **0.0.24** with its freestanding WebAssembly target. The wrapper looks in `~/.blood/toolchains/v0.0.24/`, then on PATH. Set `BLOOD_BIN` to override the executable. The compiler may also need `BLOOD_CC` and `BLOOD_WASM_LD` set to compatible Clang and wasm-ld executables.

```sh
npm run build
node tools/bindings.mjs --check
sh tools/blood.sh check sim
sh tools/blood.sh lint sim
npm test
npm run check:balance
```

[Blood sources](sim) implement the clock, cue grades, editor, replay reels, score, market, acts, requests, endings, touring, save validation and every upgrade effect. The build emits a freestanding module with no imports. The same command prints the JavaScript constants and workshop catalogue from Blood and exports the 80 named inventions for the public guide. The compiler uses a temporary database outside this checkout. For repeat builds, set `ENCORE_CACHE` to a private absolute directory outside the repository.

[The browser code](docs/play) handles the rendering, controls, audio, menus and persistence. The game, shop previews, balance runs and camera rehearsals all execute the same module. [Verification](VERIFY.md) covers the browser suites and timing assumptions. [Production notes](PRODUCTION.md) cover artwork, audio, screenshots and both films. See the [spoiler-light integration guide](INTEGRATION.md) for embedding or writing about the game.

## Credits and licenses

By nearbycoder with Codex, OpenAI ImageGen and Sound. Read the [credits, source notes and attribution](CREDITS.md). [MIT](LICENSE) covers the code. [CC BY 4.0](MEDIA-LICENSE.txt) covers original media to the extent rights are held. The typefaces retain their SIL Open Font License 1.1 notices.

[Support nearbycoder](https://buymeacoffee.com/nearbycoder)
