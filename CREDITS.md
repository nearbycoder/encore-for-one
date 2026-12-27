# The people and materials behind the curtain

**Encore for One** is an original game by [nearbycoder](https://github.com/nearbycoder) with Codex. The player performs or arranges every part. The game, its cast and its music were created for this production.

## Reuse

The source code, tools, tests and accompanying technical documentation are available under the [MIT license](LICENSE).

To the extent the contributors hold rights in the original images, audio, text of the performance, screenshots, captions and films, those materials are available under [Creative Commons Attribution 4.0 International](MEDIA-LICENSE.txt). This includes the original media under `production/`, the game-ready media under `docs/` and the silent press shot under `press/`. The grant covers the rights the contributors can license. It does not claim exclusive rights in generated output or restrict uses that require no permission.

A credit for unmodified media can read as follows.

> [Encore for One](https://github.com/nearbycoder/encore-for-one) by nearbycoder with Codex. Original art and sound made with OpenAI ImageGen and Sound. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

Indicate changes when adapting material. The typefaces below have their own licenses.

## Original media

The [art direction](production/art/prompts.md) records the ImageGen prompts and reference relationships. The eight PNGs in that folder are the generated sources. The [packing script](production/art/pack.sh) creates the WebP images in the release. The playbill uses the key illustration. On stage the game draws and animates individual prop and head sprites, painted scenery, articulated limbs, costumes, suspension lines, lights, shadows, confetti and effects. See [theatre](docs/play/stage.js) and [puppets](docs/play/puppets.js). The vector controls and marks are drawn in the project.

The [Sound direction](production/audio/direction.json) contains the scripts, music and foley briefs. The [lossless audio masters](production/audio/masters) are the editable inputs. The five fictional cast voices are Bobbin, Odo, Baron Tock, Lark and Vesper. Vesper also narrates the trailer. The three original instrumental pieces are *The Brass Waltz*, *The Upturned Umbrella* and *Dancing Housetops*. The last accompanies the trailer. The [cue sheet](production/audio/cut.py) trims, levels and names 28 spoken cues, 19 effects and three music tracks. The in-game captions use the same scripts.

[Trailer sources](production/trailer) include the shot list, input camera, mix, animated edit, title treatment and stills recipes. The films show the playable build at different stages of a legal run. The trailer adds narration, sound design, reframing, cuts and an end title. The [press clip](press/gameplay.mp4) is one uninterrupted, silent game shot. See [production notes](PRODUCTION.md) to rebuild the media.

## Third-party materials

Four self-hosted Latin WOFF2 files are distributed under the SIL Open Font License 1.1. Each font's license is included beside it.

| Family | Credit | Source package | License |
| --- | --- | --- | --- |
| [Fraunces](https://github.com/undercasetype/Fraunces), upright and italic | © 2018 The Fraunces Project Authors | @fontsource-variable/fraunces 6.0.1 | [OFL](docs/fonts/fraunces-OFL.txt) |
| [DM Sans](https://github.com/googlefonts/dm-fonts) | © 2014 The DM Sans Project Authors | @fontsource-variable/dm-sans 6.0.0 | [OFL](docs/fonts/dm-sans-OFL.txt) |
| [Barlow Condensed](https://github.com/jpt/barlow) | © 2017 The Barlow Project Authors | @fontsource/barlow-condensed 6.0.1 | [OFL](docs/fonts/barlow-OFL.txt) |

The simulator is compiled with [Blood](https://github.com/anomalyco/blood) 0.0.24. The [Blood runtime notice](docs/play/BLOOD-LICENSE.txt) accompanies the module. Playwright and axe-core are development dependencies. FFmpeg, FFprobe and ImageMagick are media production tools. The released pages use native browser APIs. No third-party services are needed during play.
