# Late Checkout

A phone-first, tap-to-queue hotel time-management game for the browser, by Longlight Interactive. You play Maggie Hale, who buys the run-down Starlite Motel on impulse and runs it single-handed.

The full design is in [docs/design-doc.md](docs/design-doc.md).

## Play

Plain HTML, canvas and ES modules, with no engine and no build step. Live at https://latecheckout.longlight.games (listed on longlight.games).

- Locally: `npx http-server -p 8123 .` then open http://localhost:8123. Add `#demo` to the URL to watch a bot play.
- Tests: `node test/sim.test.js`. Balance check: `node test/balance.js`.

## Code

| File | What it does |
| --- | --- |
| `js/sim.js` | Shift rules. Pure logic with no DOM, so it runs under Node |
| `js/config.js` | Every tunable number |
| `js/layout.js` | Positions on the 390 x 844 portrait screen |
| `js/render.js` | Canvas drawing |
| `js/input.js` | Tap to queue, drag to room, tap a badge to cancel |
| `js/keys.js`, `js/nearest.js` | The keyboard: arrows or WASD move, Enter does it, X cancels the last job, Z undoes, P pauses, M sound, F full screen, Esc goes back |
| `js/stage.js` | The hotel's road at dusk either side of the game on a wide window |
| `js/bot.js` | A greedy player for tests and goal estimates |
| `js/generator.js` | Builds each shift's plan: seed, guest mix, arrival curve, length, special shift; Daily Shift and endless mode |
| `js/shift.js` | Starts a shift; goal and expert are shares of the bot's best score on the same seed (the shares are in `SHIFT`, `js/config.js`) |
| `js/resume.js` | Keeps a shift under way on this phone, so the start screen can offer it back if the phone closes the game |
| `js/upgrades.js`, `js/save.js` | Upgrade prices and effects; saved progress, checked field by field on load (`tidySave`) |
| `js/style.js` | Styles (cosmetic looks): the catalogue, prices, unlocks, buying and wearing, and their save check |
| `js/style-draw.js` | The styles' art: Maggie's outfits, wallpaper, doors and decor, lobby pieces, wall art, signs, lights and seasons |
| `js/hotel-art.js` | The buildings of hotels 2 to 5: the Marlow's brick and brass Art Deco hotel downtown, Stillwater's log lodge on the lake, Larch Ridge's snowy chalet and the Grand Tamarack's mansard roof, marble and brass lift cage |
| `js/shop.js` | The renovate shop sheet: upgrades and styles, tile thumbnails, and the camera zoom onto what is being bought |
| `js/analytics.js` | Anonymous play counts: short cookieless notes to PostHog from latecheckout.longlight.games only (off on itch.io and when Settings › Play counts is Off) |
| `js/passport.js`, `js/passport-stamp.js`, `passport-stamp.html` | The Longlight Passport stamp, the studio kit and its bridge page |
| `js/preview.js` | The brief card's "Checking in" row: who is coming this shift, from its schedule (pure, tested) |
| `js/seeds.js`, `tools/pick-seeds.js` | The 50 campaign seeds and the tool that picks them |
| `js/trophies.js`, `js/trophy-art.js` | Trophies: the list, when each is earned (pure, tested) and the rosettes drawn for the shelf |
| `js/bo.js` | Bo Berry, the hotel dog: his art, his bed in each lobby, what he does when left alone and when patted |
| `js/scenes.js` | SVG for the world map and the owner's suite |
| `js/story.js`, `js/tutorial.js` | Comic panels; first-shift coaching |
| `js/keepsakes.js` | The guests of honour's keepsakes, drawn for the suite's shelf and the closing panels |
| `js/audio.js` | Three music and three ambience versions per hotel (files in `audio/`), taking turns; Gala night's own music; the Larch's gondola and lobby fire layers; recorded lift and guest-of-honour effects; the rest synthesised |
| `js/main.js` | Screens and the frame loop |

## Status

- Stage 1 (grey-box shift): rooming, luggage, checkout, cleaning, patience and the job queue.
- Stage 2 (building): two guest floors of two rooms, the elevator, the two-slot service cart, the discard bin, and towel and pillow requests from the linen closet.
- Stage 3 (scoring): chains for the same job back to back, fast service, goal and expert shown before each shift, and a results screen with the five-part breakdown against goal and expert lines.
- Stage 4 (guests): all ten guest types with party sizes and quirks (no-luggage backpackers, short-stay business travellers, two-bag families, honeymoon tips, noisy tour groups, light sleepers, the critic's swing, top-floor VIPs). Starlite shift 1 is Tourists only, later shifts mix in Backpackers and Business travellers, and "Try all ten guests" opens a three-floor test hotel. Add `#demo-all` to watch the bot there.
- Stage 5 (upgrades): the Starlite Motel has three rooms a floor with two boarded up. Shift score becomes cash, which you spend on the renovate screen: tap a room for its stars (or to open a boarded room), the lobby for slower waiting, the elevator for a quicker ride, and Maggie for shoes and a bigger cart. Progress (cash, gold keys, best scores, unlocked shifts and upgrades) saves in the browser. Goals ignore upgrades, so upgrades make them easier.
- Stage 6 (generator): every shift is generated from a seed, the hotel, the shift number and an arrival curve (steady, two rushes, late surge or tour bus). Starlite guests unlock one a shift, shifts grow from 2:00 to 3:00, and shift 5 (Convention) and shift 8 (Full house) are special shifts. Goals come from the best of three bot runs with different habits. Clearing shift 10 opens the Daily Shift (the same shift for everyone that day, seeded by the date) and endless mode (arrivals speed up every minute until the third walkout). Add `#all-modes` to the address to try both without clearing the Starlite.
- Endless boards (December 2026): every hotel has an endless board, opened by clearing its shift 10, in Off-season, High season and Peak week (`ENDLESS.levels` in `js/config.js`: starting pace, how much faster each minute, top pace, and walkouts that end the run). Guests left outside a full lobby lose hearts (`RULES.outsideDrain`, endless only). Each board keeps its own best score and longest time in `save.endless[hotel][level]`. Map, then Endless, opens the picker. `node test/balance.js` reports how long the human-like bots last on all fifteen boards.
- Stage 7, part 1 (stations): the front desk (wake-up calls and late checkouts, answered with a short hold; from Starlite shift 4), the kitchen (a meal cooks for 6 seconds, then waits at the pass), the coffee bar (a coffee restores a waiting party's heart), the maintenance closet (a tap, TV or heater breaks and drains the room until you bring the toolbox), and the porter, who carries luggage for you once bought. "Try every guest and station" opens a test hotel with all of them; add `#demo-all` to watch the bot there.

- Stage 7, part 2 (campaign): all five hotels on the Tamarack Coast world map, each with its own layout, boarded rooms, upgrades (the kitchen in Hotel 2 on, the porter in Hotels 4 and 5) and two special shifts. Clearing shift 10 opens the next hotel; cash carries over and upgrades stay with their hotel. The 50 campaign seeds come from `node tools/pick-seeds.js`, which play-checks candidates with bots that react every 1 s and 2 s. Gold keys furnish the owner's suite, 14 items in all.

- Stage 7, part 3 (story and tutorial): comic panels open the game and each hotel, following Maggie from the Starlite to The Grand Tamarack, with an ending panel after the last hotel. The first Starlite shift coaches each new thing as it first happens, with a short card (the shift pauses) and then a pointing hand until it's done. The card can skip the tutorial.

- Stage 7, part 4 (art): Crisp Gouache characters to the art board (big heads, dot eyes, rosy cheeks, soft shadows), Maggie to sketch M1, a faint paper grain, a colour scheme for each hotel, and renovation you can see: room stars fix peeling doors and crooked numbers and add a kick plate and wall lamp, lobby tiers add a rug, plant and pendant lamp, and elevator tiers add brass.
- Stage 7, part 5 (audio): a looping music track for each hotel and sound effects for the shift's events, all synthesised with the Web Audio API (no sound files, no voices). Music and sounds can each be switched off on the title and pause screens.

All seven stages are built. The 50 campaign seeds are bot-checked; they still want a play-check by hand.

- Studio setup (1.2.0.0): a four-number version, a page policy, cookieless visit counts, a save check on load and on restore, the Longlight Passport stamp and button in Settings, pinned workflows with Dependabot, and the release workflow the studio site reads.
- Renovate shop (1.9): small "+" badges replace the price tags on the renovate screen, and a shop sheet slides up with an Upgrades tab and five style tabs (Maggie, Rooms, Walls, Lobby, Outside), 124 looks in all. Tap a look to try it on the hotel before buying it. Maggie's outfit follows her everywhere; each hotel keeps its own look, and a look bought once works in every hotel.
- Hotel Dash comparison (1.21 to 1.28): every guest type asks for the same things in the same order, a "Checking in" row on the brief card, fast service that pays more in Hotels 2 to 5, room size and the Anglers in Hotels 3 to 5, welcome baskets in Hotels 2 to 5, the Stickler at Larch Ridge, and at the Grand the laundry press (collect a jacket, press it, bring it back), the Gala couple, the Novelist and Gala night (1.27); a guest of honour on every hotel's shift 10, with five keepsakes for the suite (1.28).
- Quality of life (1.4 to 1.7): auto-pause on app switches, Control Centre and phone calls, with a 3-2-1 count-in on Resume; quick Retry and Restart; tap a comic to turn the page, read any seen comic again, and replay the tutorial from Settings. Comfort settings: Motion (off follows the phone's reduced-motion setting), Larger text and Colour shapes (◆ ▲ ● ■ on doors, guests and bags). Undo for a guest dropped in the wrong room or an item binned by mistake (4 seconds). A Guest book on the map with lifetime stats and a page per guest type, a Daily Shift nudge with a streak, and an optional app icon badge while today's Daily Shift waits.

- Continue your shift (1.47): a shift the phone closed waits on the start screen, exactly where it stopped. Expert climbs across each hotel, three Experts in a row bring one offer of Hard mode, and a missed goal's card has Renovate too.
- Daily Shift (1.48): a different hotel each day, from the ones reached so far, and a Share button on its results.
- Gold Key looks (1.49): eight shop looks priced in gold keys instead of cash.
- Anonymous play counts (1.46): no cookies, nothing that says who you are; switch them off in Settings › Help and about › Play counts. Since 1.53.1 a finished shift and leaving the game also say how smoothly it ran, as one word (smooth, okay or slow). The studio's privacy page (https://longlight.games/privacy.html) explains them.

## Backup codes

Settings > Backup code makes the whole save into one line of text, to copy into a note or keep as a file (`late-checkout-backup-YYYY-MM-DD.txt`). Since 1.30 a code looks like `LC2:z<squashed save>.<7 check letters>` (`js/save.js`): the save is squashed with the browser's own deflate, so codes are much shorter (a full five-hotel career went from about 1,900 characters to about 350), and the check letters turn away a code that was cut off or changed instead of loading the wrong progress. Older `LC1:` codes still load. Codes are only ever read on the player's own phone, and every restored code goes through the save check (`tidySave`). A backup code never carries the cloud code (since 1.31.2): it is made to be copied about, and whoever holds a cloud code can read and replace that cloud copy. Only "cloud backup is on" travels with it; a restore keeps the device's own cloud code, or makes a new one with the next copy. A cloud code inside an older backup code is left behind when it is read.

## Cloud backup

Cloud backup is opt-in since 1.30: it stays off until the player switches on "Back up automatically" in Settings. Saves that already had a cloud code before 1.30 keep backing up as before. Once it is on and a shift is banked, the game makes a private 16-character cloud code and keeps a copy of the save online a few seconds after each change. Settings shows the code, and Restore on any device brings the copy back.

Since 1.46.0.1 (Kelbo, 11 December 2026) copies go to the shared Longlight saves service at `https://saves.longlight.games/v1/latecheckout/<cloud code>`, the same one every other Longlight game uses (its code is `.github/worker/saves.js` in `Jxstrr0/Kelbo.Website`). A copy is the save's backup code (`LC2:`, the plain form when the page is being put away) and the time it was made, so it never holds the cloud code. Restore asks the shared service first and, only when it has no copy, the game's own older Worker below, which is now read only; the next copy then moves the save over, and a save last backed up to the older Worker sends one copy over when the game opens. The older Worker and its database stay up while players move; turning them off is a separate decision for Kelbo.

The game only sends a copy when the progress changed since the last one that went through (`saveFingerprint` in `js/cloud.js`, kept as `save.cloud.sent`); "Back up now" always sends. It looks at the copy online first: when another phone on the same code has played on (`copyIsAhead`), nothing is sent over it, and Settings says so and leaves the choice to the player. The copy holds the progress and settings only: the save's cloud section, which holds the cloud code itself, never leaves the device (`cloudBody`, since 1.31.1), and what comes back is checked before it is shown (`cloudCopy`, then the save check).

The older server is `cloud/worker.js`, a Cloudflare Worker named `late-checkout-saves`, served at `https://late-checkout-saves.jxstrr0.workers.dev`. It keeps saves in the D1 database `late-checkout-saves` (bound as `DB`, free tier, about 100,000 writes a day), with the tables in `cloud/schema.sql`: `saves` (the latest copy per player), `snapshots` (one per player per day, 30 days), `usage` (how many brand-new codes each day took in) and `labels` (private notes added by hand in the Cloudflare dashboard, never read by the Worker and never put in this repo). Rows are filed under a SHA-256 hash of the code, the save's cloud section (which holds the code) is taken out before anything is stored, and a save identical to the stored one is not written again.

Anyone can call the Worker, so it defends itself (security test, 5 December 2026; the numbers are constants at the top of `cloud/worker.js`): a copy may be 48 KB at most, counted in bytes (the largest save the game can make is about 13 KB, so raise `MAX_BYTES` if the save ever grows near it); one address gets 60 writes and 30 reads every ten minutes (a write turned away is tried again by the game); only 100 brand-new codes are taken in a day, so the database cannot be filled, and a code that already has a copy is never turned away for that; it answers only over HTTPS; and a database error says "try again later" and nothing else. `test/sim.test.js` runs the Worker against a real SQLite database with the same tables.

Before 1.30.1 saves lived in a KV namespace; they were all copied into D1 and checked, and the namespace was removed on 7 December 2026, so D1 is the only store. To change the Worker, edit `cloud/worker.js` and upload it again with the Cloudflare API (`PUT /accounts/{id}/workers/scripts/late-checkout-saves`, keeping the `DB` binding, its only binding); a new table in `cloud/schema.sql` has to be made in the database first.
