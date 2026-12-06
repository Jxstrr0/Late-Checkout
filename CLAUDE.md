# Late Checkout: notes for Claude Code

- Design source of truth: `docs/design-doc.md`. Every design decision there is settled; follow it.
- Build in the doc's seven stages, each ending in something playable. Art waits until stage 7: use flat grey-box shapes before then.
- Plain HTML, canvas and SVG with ES modules. No game engine, no bundler, no runtime dependencies.
- Keep game rules in `js/sim.js` free of DOM so they run under Node. Put tunable numbers in `js/config.js`.
- Run `node test/sim.test.js` before every commit. `node test/balance.js` reports how a bot scores against goal and expert. After any change to rules, tuning numbers, goals or seeds, run `node tools/campaign-check.js --runs 6`: it plays every campaign shift (ten a hotel) with human-like casual, decent and good players (`tools/human-bot.js`), buying upgrades and round-tripping the save, then the Holiday Shift, Daily and endless. Target: casual clears every shift within about two tries.
- Portrait, one thumb, tap targets at least 44 px, icons only during a shift.
- Canadian spelling in player-facing text and docs (colour, traveller, centre).
- Merge PRs with squash.
- Bo Berry, the hotel dog (`js/bo.js`), sleeps on his bed in front of the corner under the linen closet in every lobby, drawn after Maggie and the guests so he is always in view. He is scenery only (no rules, no score). Keep new lobby furniture, stations and tap targets clear of his bed, and give a new hotel a bed in `BED_OF`.
- Hotel 1 (Starlite) is the learner hotel and keeps the plain building in `js/render.js`. Hotels 2 to 6 each have their own building in `js/hotel-art.js` (Art Deco hotel downtown, log lodge on a lake, snowy alpine chalet, grand hotel, and the Sandpiper: a boardwalk hotel with an open sun deck, two beach huts and a lighthouse that carries the lift), drawn through the `house...` hooks in `render.js`, all inside the Crisp Gouache style. Their roof, walls, shaft, floors and backdrop sit in the cached still layer; only small things move per frame (airship, pigeons, gondola, gulls, loon, pendulum, lift lamps and dial, and the Sandpiper's sea, sailboat and lighthouse beam, painted behind and in front of the still layer). The hooks read door and floor positions from the layout, so keep it that way, and keep renovate shop looks applying on top.
- The world map is the Coast Road (`js/coastmap.js`): one patch of land per hotel in HOTEL_KEYS, south to north, the road turning inland after the boardwalk. A new hotel needs an entry in its `REGIONS` (ground colour and scenery; the sim test checks every hotel has one) and a branch in `hotelIcon` (`js/scenes.js`). Picking a hotel plays the road trip (`js/travel.js`): the wagon drives, a circle closes in the hotel's roof colour, the game switches over behind it. Tap skips; Motion off just swaps.
- After changing any game file, run `node tools/make-sw.cjs` so `sw.js` gets a new cache name and installed copies show "New version ready". The sim test fails if you forget.

## Longlight studio setup (added 5 December 2026)

- **Listed on longlight.games** (Kelbo, 5 December 2026), with a "GF's pick" label. Search engines may index the page (no `noindex`; `passport-stamp.html` keeps its own). The studio Passport opens `passport-stamp.html` as its bridge.
- **Privacy:** the repo is public. Use the name Kelbo only, never a real name, initials or email, in files, commits or PR text. Commits are authored as `Jxstrr0 <322161611+Jxstrr0@users.noreply.github.com>`. No keys or tokens.
- **Branches:** work on a branch, open a PR into `main`, squash-merge once the **Tests** check is green. Never push straight to `main`.
- **Version:** `VERSION` in `js/version.js`, four numbers (Major.Minor.Patch.Build). Bump it in any PR players will notice. A changed version on `main` publishes a GitHub Release (`.github/workflows/publish-release.yml`), which the studio site reads.
- **Storage:** every localStorage key starts `late-checkout-` (`late-checkout-save-v1`, and `late-checkout-passport`, the Longlight Passport stamp). Wrap every access in try/catch; never `localStorage.clear()` or touch another prefix.
- **Save safety:** a save can come from anyone, so `loadSave` passes it through `tidySave` (`js/save.js`), which rebuilds it field by field. A new field in the save needs a line there and in its test.
- **Page policy:** `index.html` has a Content-Security-Policy meta tag. It allows the game's own files, Google Fonts and Cloudflare's cookieless visit counter (the last script in the page). A new outside address must be added there in the same PR.
- **Longlight Passport:** `js/passport.js` builds the stamp from the save on every save; the "Add to Longlight Passport" button is in the studio block at the foot of Settings. `js/passport-stamp.js` and `passport-stamp.html` are the studio kit: change nothing in them but the page's key.
- **Workflows:** every action pinned to a full commit hash, `permissions: contents: read`, `persist-credentials: false`. Dependabot proposes action updates monthly (`.github/dependabot.yml`).
- **Studio catalogue:** `LONGLIGHT-STUDIO.md` covers every Longlight game. Don't edit the copy here; the master is `.github/LONGLIGHT-STUDIO.md` in `Jxstrr0/Kelbo.Website`.
- **Studio pieces** (the credit line, the Passport button, any link back to https://longlight.games/) follow the Longlight brand: "Longlight Interactive" in full, "© year Kelbo / Longlight Interactive". The game keeps its own look everywhere else.
