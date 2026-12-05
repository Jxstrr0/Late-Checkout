# Late Checkout: notes for Claude Code

- Design source of truth: `docs/design-doc.md`. Every design decision there is settled; follow it.
- Build in the doc's seven stages, each ending in something playable. Art waits until stage 7: use flat grey-box shapes before then.
- Plain HTML, canvas and SVG with ES modules. No game engine, no bundler, no runtime dependencies.
- Keep game rules in `js/sim.js` free of DOM so they run under Node. Put tunable numbers in `js/config.js`.
- Run `node test/sim.test.js` before every commit. `node test/balance.js` reports how a bot scores against goal and expert.
- Portrait, one thumb, tap targets at least 44 px, icons only during a shift.
- Canadian spelling in player-facing text and docs (colour, traveller, centre).
- Merge PRs with squash.
- After changing any game file, run `node tools/make-sw.cjs` so `sw.js` gets a new cache name and installed copies show "New version ready". The sim test fails if you forget.
