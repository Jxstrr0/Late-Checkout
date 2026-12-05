# Credits

Late Checkout by Kelbo / Longlight Interactive.

## Audio

Music and ambience in `audio/` were generated with ElevenLabs on Longlight's
paid Creator plan (December 2026), which allows commercial use. Each file was
loudness-matched with ffmpeg (music to -16 LUFS, ambience to -30 LUFS) and the
Stillwater and Larch Ridge music had their fade-outs trimmed so they loop.
No voices.

| File | Model | Prompt (short) |
| --- | --- | --- |
| `music-starlite.mp3` | Eleven Music v2.5 | Easy-going roadside Americana: tremolo guitar, upright bass, brushed shuffle, 96 BPM |
| `music-marlow.mp3` | Eleven Music v2.5 | Jazzy lounge: Rhodes, walking bass, swung brushes, muted trumpet, 104 BPM |
| `music-stillwater.mp3` | Eleven Music v2.5 | Calm acoustic folk: fingerpicked guitar, felt piano, glockenspiel, 80 BPM |
| `music-larch.mp3` | Eleven Music v2.5 | Cozy folk-pop: mandolin, strummed guitar, soft strings, shaker, 90 BPM |
| `music-grand.mp3` | Eleven Music v2.5 | Light swing for a small hotel orchestra: strings, clarinet, piano, 100 BPM |
| `amb-starlite.mp3` | Eleven Sound Effects v3 (looping) | Roadside motel at dusk: crickets, distant highway, neon hum |
| `amb-marlow.mp3` | Eleven Sound Effects v3 (looping) | City street heard from a lobby: muffled traffic, soft horns, murmur |
| `amb-stillwater.mp3` | Eleven Sound Effects v3 (looping) | Lakeshore: lapping water, distant loons, breeze in the pines |
| `amb-larch.mp3` | Eleven Sound Effects v3 (looping) | Fireplace in a mountain lodge, wind outside |
| `amb-grand.mp3` | Eleven Sound Effects v3 (looping) | Grand marble lobby: quiet murmur, footsteps, clinking glasses |

Sound effects are synthesised in code (`js/audio.js`).
