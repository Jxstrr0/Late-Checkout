# Late Checkout

A phone-first, tap-to-queue hotel time-management game for the browser, by Longlight Interactive. You play Maggie Hale, who buys the run-down Starlite Motel on impulse and runs it single-handed.

The full design is in [docs/design-doc.md](docs/design-doc.md).

## Play

Plain HTML, canvas and ES modules, with no engine and no build step. Live at https://latecheckout.longlight.games once its DNS record exists.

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
| `js/bot.js` | A greedy player for tests and goal estimates |
| `js/shift.js` | Starts a shift; goal and expert are 60% and 85% of the bot's score on the same seed |
| `js/main.js` | Screens and the frame loop |

## Status

- Stage 1 (grey-box shift): rooming, luggage, checkout, cleaning, patience and the job queue.
- Stage 2 (building): two guest floors of two rooms, the elevator, the two-slot service cart, the discard bin, and towel and pillow requests from the linen closet.
- Stage 3 (scoring): chains for the same job back to back, fast service, goal and expert shown before each shift, and a results screen with the five-part breakdown against goal and expert lines.

Next is stage 4 (guests): all ten guest types, party sizes, noise and adjacency quirks.
