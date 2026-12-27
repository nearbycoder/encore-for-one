# Encore for One in the arcade

[Playbill](https://nearbycoder.github.io/encore-for-one/) · [Play or resume](https://nearbycoder.github.io/encore-for-one/play/) · [Source](https://github.com/nearbycoder/encore-for-one) · [Support nearbycoder](https://buymeacoffee.com/nearbycoder)

**Raise the moon, record your best take and teach a wind-up theatre to play itself.**

On closing night, the last stagehand has a moon, a trapdoor and one person in the audience. Perform three cues and take a bow. Bobbin, a little clockwork understudy, can learn your best take. While Bobbin works the moon, you can bring on the storm. The company grows one recording at a time.

For a short feature, show the first moon pull, the Brass Key and the storm. Leave the cause of the time loop, the last stage transformation and the ending choices for the player. A good first hint is to listen for the footlights on the playbill. The story is complete without finding them.

## Public data

[release.json](https://nearbycoder.github.io/encore-for-one/release.json) is the public asset index. Resolve relative values against the **manifest URL**, including its project directory. The repo value is already absolute. For example, in a site build using Node.js 22 or newer, fetch the two small JSON files once.

```js
const manifest = new URL('https://nearbycoder.github.io/encore-for-one/release.json')
const release = await (await fetch(manifest)).json()
const asset = path => new URL(path, manifest).href
const play = asset(release.play)
const cover = asset(release.cover)
const gallery = release.screenshots.map(asset)
const guide = await (await fetch(asset(release.upgrades))).json()
if (guide.upgrades.length !== release.upgradeCount) throw Error('Mismatched guide')
```

The [upgrade guide](https://nearbycoder.github.io/encore-for-one/upgrades.json) is generated directly from the workshop at build time. Each of its 80 entries has a stable numeric `id` (including zero), `branch`, `name` and `description`. The eight repeatable supplies, with 20 ranks each, are counted separately. Keep the original order or group by branch.

The game is single-player, free, playable on desktop, phone and tablet, and supports mouse-only, touch, keyboard-only and standard gamepad controls. Timing is optional. A first run with reading time can take around 25 minutes. Players can leave between takes. Open the stage as a top-level page so the playbill and game share local saves, audio preferences and found footlights. Use the regular play link for both new and returning players. The reset link on the playbill asks for confirmation.

## Media

| Manifest field | Use |
| --- | --- |
| [cover](https://nearbycoder.github.io/encore-for-one/art/curtain-call.webp) | 1672 × 941 key illustration without type. Suggested alt text is “A paper stagehand swings from a rope beside a brass moon.” |
| [trailer](https://nearbycoder.github.io/encore-for-one/media/encore-720.mp4) | Default 1280 × 720 H.264/AAC, fast start, 30 fps, 52 seconds |
| [trailerHD](https://nearbycoder.github.io/encore-for-one/media/encore.mp4) | 1920 × 1080, same edit and soundtrack |
| [poster](https://nearbycoder.github.io/encore-for-one/media/poster.jpg) | 1920 × 1080 frame of the Moon Lens |
| [captions](https://nearbycoder.github.io/encore-for-one/media/encore.en.vtt) and [transcript](https://nearbycoder.github.io/encore-for-one/media/transcript.txt) | English WebVTT with sound cues, plus plain text with descriptions |
| [voice](https://nearbycoder.github.io/encore-for-one/audio/pip1.mp3) | Bobbin, the wind-up understudy. “Wind me up! I know every move you made.” Use the manifest's voiceName and voiceText. |
| [wasm](https://nearbycoder.github.io/encore-for-one/play/game.wasm) | The freestanding Blood simulator used by the game |

Start media only after an explicit action. A dark background without a blur filter keeps video playback smooth on software renderers. If serving the video across origins, host a copy of its captions alongside your page or use an appropriate cross-origin track setup. Keep a visible transcript link.

The nine full-resolution gameplay stills are unaltered 1920 × 1080 browser captures. For short articles, the first three and the writing desk tell the mechanic without revealing the ending.

| Index | Still | Suggested description |
| --- | --- | --- |
| 0 | [moon](docs/media/moon.jpg) | Bobbin pulls the moon over a blue paper city. |
| 1 | [storm](docs/media/storm.jpg) | Odo plays the storm alongside the recorded moon cues. |
| 2 | [villain](docs/media/villain.jpg) | The Baron meets his laughing double. |
| 3 | [plan](docs/media/plan.jpg) | A three-cue plan shows a projected fee before the performance. |
| 4 | [street](docs/media/street.jpg) | Lark makes a house dance beneath an amber sky. |
| 5 | [light](docs/media/light.jpg) | Vesper lights the moon as the company performs together. |
| 6 | [company](docs/media/company.jpg) | A late ensemble shot. Save this one for features that show the climax. |
| 7 | [bobbin](docs/media/bobbin.jpg) | Blue pins show which entrances the understudy remembers. |
| 8 | [workshop](docs/media/workshop.jpg) | The first purchase opens the clockwork branch. |

For an editor, [press/gameplay.mp4](press/gameplay.mp4) is a separate **silent seven-second** continuous shot outside the Pages directory. [Download the H.264 file](https://raw.githubusercontent.com/nearbycoder/encore-for-one/main/press/gameplay.mp4). It is 1920 × 1080 at 30 fps, 210 frames, 9,188,547 bytes. The gather, unfolding, bow and rose catch are played at 0.20, 2.00, 3.80 and 4.58 seconds. The first 5.9 seconds include the applause payoff. The normal game interface is visible throughout. The self-hosted [ding](docs/audio/ding.mp3), [curtain](docs/audio/velvet.mp3) and [ovation](docs/audio/ovation.mp3) are available for an edit.

For asset use and attribution, see [credits and licenses](CREDITS.md).
