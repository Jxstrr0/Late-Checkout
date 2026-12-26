# Late Checkout: Design Doc

Dec 4, 2026 · Kelbo

## Pitch

Late Checkout is a tap-to-queue hotel time-management game in the Hotel Dash mould, built phone-first for the browser under Longlight Interactive. You play Maggie Hale, a burnt-out office worker in her late 20s who cashes out, buys the run-down Starlite Motel on impulse and runs it single-handed, rooming the guests, hauling their luggage, answering their requests and turning the rooms over before patience runs out.

It keeps the genre's mechanics, not its assets. The cutaway hotel, the elevator, the cart with limited slots, colour matching and renovation all carry over. The lead character, art, names and world are original.

The twist is systems over content. Hotel Dash shipped dozens of hand-built levels. Here, every shift is generated from rules: fourteen guest types, eleven stations and an arrival curve. The same generator builds the 50 campaign shifts (picked and play-checked), a seeded Daily Shift and an endless mode.

## One shift

A shift is one day at the hotel: parties arrive, stay and leave, and the score at closing must reach the goal.

1. **Arrive.** A party of one to four guests enters the lobby with a colour and five hearts of patience.
2. **Room them.** Drag the party to a free, clean room. Matching the party's colour to the room's colour tag pays a bonus.
3. **Luggage.** Load their bags on the cart at the lobby rack and deliver them to the door.
4. **Stay.** The party rests, then makes one to three requests: room service, towels, a pillow, a repair. Fetch each item and deliver it.
5. **Check out.** The party rings for checkout and you collect payment at the door. The tip scales with the hearts they have left.
6. **Turn the room.** The room stays dirty until you clean it, and only then can it take a new party.

Arrivals stop when the clock runs out, and the shift ends when the last party leaves.

**Fast finish** (added December 2026, at Kelbo's request). The shift closes as soon as the last guest is on the way out, even with time left on the clock. Once every guest has arrived and nobody needs the owner (the lobby and rack are empty, no room is dusty or broken, the queue is clear and each remaining guest is resting), time runs four times as fast, with a fast-forward mark in the clock, until someone needs her again. The rules and score are the same; only the waiting is shorter. Shifts run 2 to 3 minutes in the first hotel and build to 4 to 5 minutes by the fifth.

Three rules create the pressure:

- **Queue.** Every tap adds a job to a queue of up to six. The owner walks them in order, so route planning is the skill. A tap on a clean, empty room is turned away, since there is nothing to do there.
- **Cart.** The cart carries two items at first. A wrong pickup costs a trip to the discard bin. The bin refuses a guest's bag while they are still waiting for it.
- **Floors.** The elevator takes time, so grouping jobs by floor beats bouncing between them.

## Guests

Fourteen guest types, each a small bundle of numbers plus at most one quirk. Patience is the seconds of waiting it takes to lose one heart, and a party at zero hearts walks out.

| Guest | Patience (sec per heart) | Tip | Script (asks for, in order) | Quirk |
| --- | --- | --- | --- | --- |
| Tourist | 12 | x1.0 | Towel, then maybe a pillow (50%) | None; the tutorial guest |
| Backpacker | 18 | x0.6 | Maybe a towel (50%) | No luggage |
| Business traveller | 7 | x1.5 | Wake-up call (a pillow before the front desk opens) | Short stay |
| Family | 10 | x1.3 | Meal, meal, then maybe a pillow (50%); towel, towel where there is no kitchen | Two bags |
| Honeymooners | 14 | x1.6 | Meal (a pillow where there is no kitchen), then a late checkout | Tip doubles if they never drop below 4 hearts |
| Retirees | 16 | x1.0 | Pillow, then maybe a wake-up call (50%) | None |
| Tour group | 10 | x0.8 each | Towel, each party | Four parties arrive at once; noisy, so adjacent rooms drain faster |
| Light sleeper | 9 | x1.4 | Pillow | Loses hearts twice as fast beside a noisy room |
| Critic | 8 | x1.0 | Towel, pillow (a Tourist's longest script) | Looks like a Tourist until checkout; final hearts move the shift score up or down by up to 10% |
| VIP | 5 | x3.0 | Meal, towel, late checkout | Wants the top floor; at 5 hearts, every party on that floor gains a heart |
| Anglers | 13 | x1.2 | Wake-up call, meal | Always three, so always a large room (Hotel 3 on) |
| Stickler | 8 | x1.4 | Repair, pillow | Something in their room always breaks early in the stay (Hotel 4, shift 3 on); never part of the random breakdown roll |
| Gala couple | 9 | x1.8 | Pressing, meal | The laundry service's guest (Hotel 5, shift 2 on) |
| Novelist | 15 | x1.1 | Coffee, coffee, late checkout | A long stay (26 to 34 s); the coffee is carried up to the door (Hotel 5, shift 3 on) |
| Sunburnt tourist | 9 | x1.2 | Aloe (a towel where there is no beach shack), then maybe a towel (50%) | No bags, and asks for the aloe 1.5 seconds after reaching the room (Hotel 6, shift 1 on) |
| Sandcastle family | 11 | x1.4 | Bucket, towel, bucket (towel and pillow where there is no beach shack) | Three or four, so a large room; the tip doubles if every ask comes within the fast window (Hotel 6, shift 2 on) |
| Surfers | 12 | x1.3 | Towel, meal | Always two; they leave the room sandy, and a sandy room needs the beach shack's broom before it can be cleaned (Hotel 6, shift 3 on) |
| Road trippers | 10 | x1.3 | Ice (a towel where there is no patio cooler), wake-up call (a pillow without the front desk) | Always two, two bags, short stays (Hotel 7, shift 1 on) |
| Stargazers | 13 | x1.4 | Star blanket (a pillow where there is no patio cooler), late checkout | Always two; on a split level they only take a room on the high half (Hotel 7, shift 2 on) |
| Prospector | 16 | x1.2 | Meal, coffee (a towel and a pillow without kitchen and coffee bar) | Alone, two bags, a long stay; leaving at five hearts he adds a gold nugget, $150 (Hotel 7, shift 3 on) |
| Ghost hunters | 12 | x1.4 | Candle (a towel where there is no crypt cupboard), late checkout | Always two, one bag; with a crypt they only take a room down in it (Hotel 8, shift 1 on) |
| Night owl | 14 | x1.3 | Hot-water bottle, coffee (a pillow and a towel without crypt cupboard and coffee bar) | Alone; plays the organ at 3 a.m., so noisy like a Tour group (Hotel 8, shift 2 on) |
| Knight reenactors | 11 | x1.5 | Meal, meal, towel (towels without the kitchen) | Three or four, three bags of armour (Hotel 8, shift 3 on) |

**Laundry service** (added December 2026, from the Hotel Dash comparison). The Grand Tamarack's station, from shift 2, and the game's first two-trip request. The press stands on the lobby's back wall: in the Grand the front desk and coffee bar move left over the street door, every back-wall station 44 px wide, to make room (Kelbo picked this over a laundry room in place of 103). A Gala couple's bubble shows a jacket on a hanger in their colour. Tap their door and Maggie collects it: it takes a cart slot and belongs to that party, like a bag, and pays $20. Tap the press to put it in: it presses for 8 seconds, one garment at a time, and finished garments wait on a rail that holds two (a third waits in the press until there is room). Tap the press again to take one off the rail, then tap the door to bring it back: $40, as a request. The guests stop losing hearts from the collection until it is pressed, then lose them again until it is back (and once the clock has run out, a garment kept on the cart no longer holds them). Fast service is judged on the collection; the collection and the return each count as a request for chains. A garment at the wrong door is turned away, the bin refuses one, and a party that walks out takes theirs from the cart, the press or the rail. A tap on the press while one presses waits for it, like the kitchen pass. A one-time coach card walks through it the first time.

**The Sandpiper's beach shack** (added December 2026, Hotel 6, Kelbo picked the sun deck layout and the names). The Sandpiper is the first hotel with a layout of its own: three guest floors under an open-air sun deck, reached by the lift like any floor. The deck holds two striped beach huts (401 and 402, so the top floor for a VIP) and the beach shack, three pick-up spots side by side, each 44 px wide: aloe, sand buckets and the broom. The lobby is the Grand's, every earlier station included, which is why the shack lives upstairs. Aloe and buckets are picked up like linen and delivered like any request. The broom is for sandy rooms: Surfers leave their room sandy at checkout (or when they walk out), drawn as a drift of sand across the doorway with a broom in the status bubble. A tap on a sandy room with no broom on the cart or on its way is turned away with a broom sign over the door; with the broom, Maggie sweeps (1 s) and cleans (3 s) in one job, pays $20 for the sweep plus the usual $20 clean, counts one link of a cleaning chain, and the broom goes back. Sand only comes where there is a beach shack. Two one-time coach cards introduce the shack (on the first Sunburnt tourist) and the broom (on the first sandy room).

**The Red Mesa's split level** (added December 2026, Hotel 7, Kelbo picked the split-level layout and OK'd the names). Each of the four levels is two half floors: a low half on the left (one large room) and a high half on the right, half a level up (two rooms), joined by four steps between them (0.5 s a half level, drawn, unlike the hidden back stairs). Rooms are numbered by level (101 low, 102 and 103 high). The lift opens only onto the high halves and the roof patio above the top one, so a low-half room is a lift ride and a few steps; the lift and back stairs take half as long per half floor. The patio cooler stands on the roof patio: ice and star blankets, each picked up like linen. VIPs take the top level (401 and the high half under it). Stargazers take only high-half rooms. Under the hood the half floors are sim floors with gaps and step links (`split` in `buildLayout`, routed by `planPath`). Three one-time coach cards introduce the split level, the cooler and the Stargazers.

**Ravenmoor's crypt** (added December 2026, Hotel 8, Kelbo picked the crypt under the lobby and OK'd the names). The street door opens into a lobby halfway up the castle: two tower floors above it (101 to 103, 201 to 203) and two crypt floors below it (B11 and B12 on B1, B21 to B23 on B2). The lift goes down as well as up, and travel is counted in levels, so B1 is as far from the lobby as floor 1. The crypt cupboard stands on B1, right of its two rooms: candles and hot-water bottles, each picked up like linen. VIPs take the top tower floor. Ghost hunters take only crypt rooms. Under the hood the crypt floors are sim floors with signed levels (`crypt` in `buildLayout`, `levels`, `levelOf`, `levelY`). Three one-time coach cards introduce the crypt, the cupboard and the Ghost hunters.

**The Novelist's coffee** is carried to the door like linen; pouring for a party in the lobby is unchanged. **The Stickler's repair** comes as a breakdown (tap, TV or heater) early in the stay, 5% to 15% of the way through, fixed with the toolbox as usual.

**Welcome baskets** (added December 2026, from the Hotel Dash comparison; Hotels 2 to 5 at Kelbo's request). A wall shelf above the luggage rack (the floor under the linen closet is the hotel dog's bed) holds two baskets and restocks one every 30 seconds. Tap it to put a basket on the cart, then tap a free, clean room to leave it by the door, one per room. The next party roomed there pays $40 with its own pop, and the basket is used up; undoing the rooming puts it back. Placing one neither builds nor breaks a chain and earns no fast bonus, and an unwanted basket can go in the bin. They are worth doing in a quiet moment and never worth leaving a waiting guest for: about 4% to 5% of a good player's score. A one-time coach card introduces them.

**Room size** (added December 2026, from the Hotel Dash comparison). In Hotels 3 to 5, a party of three or more (a Family or the Anglers) needs a large room; a party of one or two may take any room. Large rooms have a wider tile and double doors, so size reads without colour: Stillwater 101, 201 and 301; Larch Ridge's two wide top floors (301, 401, and the boarded 302 and 402); the Grand's 101, 201, 301 and the boarded 403 (its starting top floor stays small, so a Family can't take a VIP's room). Dragging a big party lights only the large free rooms; a drop on a small room shakes the door and flashes a "3+" plaque, with no penalty, and a big party waiting in the lobby carries the same plaque. About one arrival in five is a big party in each of these hotels. A one-time coach card explains it the first time. Hotels 1 and 2, the Daily and the Holiday Shift have no size rule. The "Try every guest and station" hotel has one large room a floor.

**Guest scripts** (added December 2026, from the Hotel Dash comparison). Every guest type asks for the same things in the same order, every time, so a player who recognizes a guest can load the cart before the request bubble appears. A step can name a fallback for shifts where its station isn't open yet, and a last "maybe" step is asked for on half of stays. Breakdowns stay random hotel faults. A star guest keeps their own type's script. The guest book shows each guest's script as pictures and in words. The short first wait (`firstRest`, 1.5 to 2 seconds) only counts when no bag is still to come as the party reaches the room. That is always so for the Sunburnt tourist, who has no bags. Polar plungers, Canoe trippers and Night-train travellers bring a bag, so they get the short wait only when it got there first. Otherwise they take the usual rest after it arrives, about 5 seconds, before they first ask. That timing is kept on purpose (Kelbo, 26 December 2026): changing it moves goals and Dailies, so the words were corrected instead.

Quirks interact through adjacency. A Tour group drains the Light sleeper next door, and a delighted VIP lifts the whole floor. Room assignment becomes a puzzle as well as a race.

**Guest looks** (added December 2026, at Kelbo's request). Every guest type has a look of its own, so a player can tell guests apart at a glance and load the cart before the bubble appears. The body always stays in the party's colour, the thing matched to a door; a look adds clothes, a hat and something to carry. The guests from Hotels 6 to 8 (in `js/guest-looks.js`): the Sunburnt tourist is pink from the sun, with pale patches where the sunglasses were, sunscreen on the nose, a striped towel over one shoulder, shorts and flip-flops; the Sandcastle family brings a folded beach umbrella and sun visors, and the kids wear floppy sun hats and carry a bucket and spade; Surfers wear wetsuits round a chest panel in their colour, go barefoot with sun-bleached hair, and carry a board each. Road trippers wear denim, one in a trucker cap holding a map that no longer folds, the other in aviators and a bandana carrying a cooler; Stargazers wear knitted toques, one with a telescope case across the back, the other with a thermos; the Prospector has a dented hat, a big grey beard, braces and a gold pan that glints. Ghost hunters carry a satchel, one with a headlamp and a radio whose light blinks, the other with a torch; the Night owl wears a nightcap, a dressing gown over striped pyjamas, fluffy slippers and tired eyes, with a little owl on one shoulder; Knight reenactors wear mail, a tabard with a cream cross and open steel helmets, the first with a red plume, carrying a shield or a sword in turn. Two guests of honour have looks of their own too: Ida Wren (silver bun, white visor, whistle on a red cord, a red rescue float) and Sir Percival, the castle ghost (pale and see-through, floating on a wispy tail, with a ruff, a plumed hat and a lit candlestick).

**Star guests** (added December 2026, at Kelbo's request). Now and then a guest turns up in a wide sun hat with a gold band, dark glasses, a fur collar and a very small dog, with gold twinkles around them and a gold star by their door. They keep their own type's patience and script but tip three times over. About one shift in three has one star, placed by the shift's own seed so a replay has the same star; never in the first two Starlite shifts. Endless mode has a chance of one per wave. Stars are left out of the goal estimate, so a star is always a bonus. The first one to check out adds a Star guest page to the guest book.

**Bo Berry** (added December 2026, at Kelbo's request). Every hotel has the same hotel dog: Bo Berry, a small long-haired chocolate and white Chihuahua, asleep on a dog bed in the corner under the linen closet. Each hotel gives him its own bed in its carpet colour (a plain cushion at the Starlite, buttoned velvet at the Marlow, a wicker basket at Stillwater, a checked lodge bed at Larch Ridge, a fringed pouf at the Grand, a striped beach towel at the Sandpiper). He is scenery, not a rule: he never changes the score, the guests or the shift's seed. Left alone he breathes and dreams, stirs and yawns now and then, and greets every guest: when one comes in or leaves through the lobby he lifts his head, looks their way and wags. He is the hotel's dog, not Maggie's, so he pays her no special attention. A tap is a pat: he sits up and wags, rolls over for a belly rub, or hops, in turn, with a puff of hearts and his name on a bone-shaped tag. He is drawn in front of Maggie and the guests so he is never hidden, and with Motion off he keeps still. The guest book's last page is his (a shadow until the first pat) and counts his pats. In the Holiday Shift he wears a Santa hat. He also sits out in front of the hotel in the title picture, tail wagging.

## Stations and services

Ten stations: seven in the first hotel, then one more in each of Hotels 2 to 4. Cleaning needs no station: tap a dirty room and the owner spends 3 seconds turning it.

| Station | Job | First appears |
| --- | --- | --- |
| Lobby queue | Arriving parties wait here to be roomed | Hotel 1 |
| Luggage rack | Bags wait here for the cart | Hotel 1 |
| Service cart | Carries items; 2 slots, upgradable to 4 | Hotel 1 |
| Elevator | Moves the owner between floors; speed is upgradable | Hotel 1 |
| Linen closet | Towels and pillows, instant pickup | Hotel 1 |
| Front desk | Wake-up calls and late checkouts, handled with a short hold | Hotel 1 |
| Discard bin | Drops a wrong item to free a cart slot | Hotel 1 |
| Kitchen | Room service; a meal cooks for 6 seconds, then waits at the pass | Hotel 2 |
| Coffee bar | Serving a waiting lobby party restores one heart | Hotel 3 |
| Maintenance closet | Toolbox for breakdowns (tap, TV, heating) that drain a room until fixed | Hotel 4 |
| Welcome basket shelf | Holds two baskets, restocking one every 30 seconds; leave one by a free room's door and the next party roomed there pays $40 | Hotel 2, shift 3 |
| Laundry press | Presses a collected garment in 8 seconds, one at a time; the rail holds two finished | Hotel 5, shift 2 |
| Beach shack | Up on the sun deck: aloe and sand buckets (picked up like linen) and the broom for a sandy room | Hotel 6 |
| Patio cooler | Up on the roof patio: ice and star blankets (picked up like linen) | Hotel 7 |
| Crypt cupboard | Down on B1 of the crypt: candles and hot-water bottles (picked up like linen) | Hotel 8 |

## Scoring

Score is cash: every point earned in a shift is a dollar to spend on the hotel afterwards. Each shift shows a goal and an expert score before it starts, and the goal must be met to advance. The same brief card has a "Checking in" row (added December 2026): one head per guest type coming that shift, most common first, with a count from the shift's fixed schedule (endless mode shows who can turn up, without counts). The Critic is counted as a Tourist and star guests are not shown. A guest type not yet checked out carries a "New" tag, and tapping a head opens a small sheet with the guest's name, script and quirk.

| Source | Points |
| --- | --- |
| Room a party | 20 |
| Luggage delivered | 30 |
| Request delivered | 40 |
| Room cleaned | 20 |
| Welcome basket | 40, paid when the next party is roomed where it waits (Hotel 2 on) |
| Garment collected for pressing | 20 (bringing it back pays as a request) |
| Sandy room swept | 20, on top of the clean that follows (Hotel 6) |
| Fast service | +10 for a request delivered within 5 seconds at the Starlite (and in the Holiday Shift); more in the bigger hotels: Marlow +20 within 6 s, Stillwater +35 within 6 s, Larch Ridge +40 within 7 s, the Grand +50 within 7 s |
| Chain | +20 per link when the same job repeats back to back: second +20, third +40, and so on |
| Checkout tip | 100 x guest tip x (hearts / 5) x room multiplier |
| Walkout | -100, and the room multiplier resets |

**Room multiplier.** Each room carries a colour tag and a multiplier that starts at x1. Rooming a party of the same colour raises it by one, up to x4. A different colour re-tags the room and resets it to x1.

**Results screen.** The total breaks down into service, colour matching, fast service, tips and lost guests, set against the goal and expert lines, with Retry, Renovate and Map. A missed goal banks its cash too, so Renovate is there on a miss as well, with Retry leading (December 2026).

**Continue your shift** (December 2026). A shift under way is kept on the phone every five seconds and at every pause. If the phone closes the game, the start screen's big button becomes "Continue your shift" and picks it up exactly where it stopped, after the 3, 2, 1. Playing another shift, leaving, or a game update lets it go. A new field on a shift must be plain data, or be rebuilt in `js/resume.js`.

**Expert.** Beating the expert score earns a gold key for that shift. Keys are a second currency, spent on furnishing the owner's suite.

## Upgrades and renovation

The upgrade screen is the hotel itself: between shifts, tap a room or a station to spend cash on it. The owner does every job, as in the original, with one exception: Hotels 4 and 5 each sell a single optional porter, the priciest upgrade, who carries luggage only.

| Upgrade | Tiers | Effect |
| --- | --- | --- |
| Room stars | 3 per room | Each star slows patience drain in that room and repairs its art |
| Lobby | 3 | Slows patience drain in the arrival queue |
| Shoes | 3 | Faster walking |
| Cart | 2 | Slots rise from 2 to 3, then 4 |
| Elevator | 2 | Faster rides |
| Kitchen | 2 | Shorter cook time (Hotel 2 onward) |
| Laundry press | 2 | 2 seconds off pressing per tier, $700 then $1,400 (the Grand) |
| Boarded-up rooms | Varies by hotel | Opens extra rooms for more capacity |

Each hotel starts run-down with its own set of upgrades, and it visibly improves as they are bought. Upgrades stay with their hotel; leftover cash carries to the next one.

**Renovate shop and styles** (added December 2026, at Kelbo's request). On the renovate screen each room, the lobby, the elevator, the roof and Maggie carry a small round "+" (gold when an upgrade there is affordable). Tapping one, or the Shop button, opens a sheet over the bottom half of the screen while the hotel zooms onto what is being bought. Its Upgrades tab sells the table above; its other tabs sell styles, which are purely cosmetic: Maggie's top, hairstyle, hair colour, hat, glasses, trousers or skirt, shoes and cart, and each hotel's door style and door decor, wall colour, wallpaper, floors, lobby corner piece, wall art, lift doors, roof, sign, string lights and season. A style is tried on by tapping it and bought with cash (150 to 900); a few unlock by reaching a hotel or earning gold keys. Maggie's look is one look everywhere; each hotel keeps its own, and a style bought once can be used in every hotel. Door colours never change, because they matter for matching.

**Owner's suite.** Gold keys from expert scores furnish one showpiece room, item by item: bed, rug, lamps, curtains and about a dozen more at 3 to 5 keys each. It is cosmetic, and it is the reason to replay shifts for expert. Keys have a second use since December 2026: eight Gold Key looks in the renovate shop (midnight blazer, top hat, gold slippers, gold cart, gold key wallpaper, gilt tiles, marble fountain, framed gold key; 62 keys in all, beside the suite's 49), cosmetic too. Under it, a keepsake shelf has one place for each hotel's guest of honour.

**Guests of honour** (added December 2026, from the Hotel Dash comparison). Each hotel's shift 10 is its finale, a special shift called Guest of honour. A named, one-off guest checks in 40% to 50% of the way through (from a draw of their own, so the rest of the shift arrives as it would anyway), keeps to a fixed script and tips double. Sending them home with four hearts or more earns a keepsake for the suite's shelf and, the first time, a closing comic panel (listed under "Read again" in Settings). The shift still passes or fails on score alone, and the keepsake can be earned on any replay, goal met or not. They are more patient than most guests, but their scripts are long and shift 10 is busy, so they need to come first. They wear a gold rosette, with another by their door; the brief card names them and shows them first under "Checking in", and the results card gives their hearts and whether the keepsake was earned. They count in the goal estimate, and the bots serve them first. A shift 10 seed is only picked if the 1 s bot earns the keepsake. One trophy, Guests of honour, is for all five.

| Hotel | Guest of honour | Patience | Tip | Rule | Script | Keepsake |
| --- | --- | --- | --- | --- | --- | --- |
| Starlite Motel | Dolores Finch, who sold Maggie the motel | 30 | x2.0 | None | Towel, pillow, wake-up call | The old neon Vacancy sign |
| Hotel Marlow | Abel Marlow, the retiring owner | 30 | x3.0 | None | Meal, meal, late checkout | A brass desk bell |
| Stillwater Lodge | Walt Pedersen and two grandkids, here every summer since 1974 | 32 | x2.4 | A party of three, so a large room | Wake-up call, meal, pillow | A framed fishing fly |
| Larch Ridge Resort | Greta Lindqvist, a retired ski champion | 26 | x2.8 | A light sleeper, so a quiet room | Repair (the heater), towel, meal | A pair of wooden skis |
| The Grand Tamarack | Cornelius Vane, the critic who never takes their sunglasses off | 32 | x2.0 | Top floor; final hearts swing the score like a Critic's, doubled | Pressing, meal, towel, late checkout | A framed five-star review |
| The Sandpiper | Ida Wren, the lifeguard who has watched this beach for forty summers | 32 | x2.0 | None | Aloe, towel, late checkout | A lifeguard's whistle on a red cord |
| The Red Mesa Motor Lodge | June Castillo, the astronomer who spotted her first comet from this roof (high half only) | 32 | x2.0 | None | Star blanket, meal, late checkout | A sliver of meteorite |
| Ravenmoor Castle Inn | Sir Percival, the castle ghost, who has never once been given a room | 34 | x2.0 | None | Candle, meal, late checkout | A silver candlestick |

**Trophies** (added December 2026, at Kelbo's request). Thirty-one little rosettes for long-term goals sit on a trophy shelf, opened from the world map. Some come from a single shift (no walkouts with eight guests or more, every guest out at five hearts, a room at ×4, a critic sent home at five hearts); the rest from the career (a chain of five, 100 fast deliveries, gold keys, each hotel cleared, every guest met, 100 five-heart stays, 500 checkouts, 25 VIPs, star guests, a seven-day Daily streak, five minutes in endless, endless played in every hotel, three minutes in Peak week, $100,000 earned, the owner's suite, five styles, the Holiday Shift, every guest of honour's keepsake). Three are secret until earned. Trophies earned in a shift show on the results card; others arrive as a small note once the owner is out of a shift, never during one. Unearned trophies show how to earn them and how far along they are. A save from before trophies shelves the ones it has already earned, quietly.

## Shift generator

Every shift is built from a seed and three inputs: the hotel, the shift number and an arrival curve.

1. Pick the guest mix from the types unlocked so far.
2. Lay the arrivals along a curve: steady, two rushes, late surge or tour bus.
3. Estimate the best possible score, then set the goal at 60% of it and expert at 85%.

**Goals in the campaign** (tuned December 2026). The goal rises across each hotel, from 50% of the estimate on shift 1 to 80% on shift 10 (raised from 45% to 65% after playtest feedback that the hotels were too easy). The Starlite, the learner hotel, keeps the gentler 45% to 65%. Expert climbs with it, from 95% to 120% (a flat 95% until December 2026, when strong players were earning nearly every key), and is always at least 15 points above the goal; Rook's line did not move with it. After three Experts in a row the results card offers Hard mode, once.

**Hard mode** (December 2026). A switch in Settings, under Challenge, for players who find the campaign easy. On campaign shifts only (the Daily, Holiday and endless are unchanged), in every hotel including the Starlite: the goal rises from 75% to 100% of the estimate, and guests are 20% less patient. The estimate is played with the same impatient guests, so the goal stays fair. It can be switched between shifts, not during one, and the brief card says "Hard mode" when it is on. Gold keys and progress are the same in either mode.

**Special shifts.** Each hotel has one or two hand-placed set pieces that bend the rules for a single campaign shift.

| Special shift | Effect |
| --- | --- |
| Convention | Mostly Business travellers |
| Wedding party | Honeymooners plus a Tour group; every party adds a meal to the end of its script |
| Long weekend | 30% more parties |
| Blizzard | Stays run long, so rooms turn over slowly |
| Elevator repairs | Rides take twice as long |
| Power flicker | The kitchen stalls for 10 seconds at random |
| Laundry backlog | Cleaning and pressing take twice as long |
| Critic in town | A Critic is guaranteed and their swing doubles |
| Full house | Every room starts occupied and due to check out |
| Guest of honour | Every hotel's shift 10: a named guest of honour checks in partway through (below) |
| Gala night | Gala couples and VIPs dress up for the ballroom (weights 8 and 3; the Grand's shift 8, in place of Full house) |
| Heat wave | Sunburnt tourists all day (weight 16; the Sandpiper's shift 5) |
| Fireworks night | Everyone stays up: every party adds a late checkout to the end of its script (the Sandpiper's shift 8) |
| Car rally | Road trippers all day (weight 24; the Red Mesa's shift 5) |
| Meteor shower | Stargazers all night (weight 18; the Red Mesa's shift 8) |
| Ghost tour | Ghost hunters all night (weight 24; Ravenmoor's shift 5) |
| Jousting tournament | Knight reenactors all day (weight 26; Ravenmoor's shift 8) |

The campaign uses 50 fixed seeds, picked from the generator and play-checked, so a failed shift replays exactly the same. Endless mode and the Daily Shift generate live, without special shifts. The Daily Shift takes the date as its seed, and the date also picks its hotel from the ones the player has reached (since December 2026; it was always the Starlite), so everyone with the same hotels open gets the same shift that day, with every room open and no other upgrades. Its results card has a Share button: the date, hotel, score and the game's address as plain text, through the phone's share sheet or copied.

## Structure

Ten hotels of ten shifts each (the last five opened in December 2026: the Sandpiper, a seaside boardwalk hotel; the Red Mesa, a desert canyon motor lodge; Ravenmoor, a haunted castle inn; Cedar Hollow, a treetop lodge; and the Snowglass, an ice hotel, each with a layout quirk of its own), set on the fictional Tamarack Coast and picked from a world map. Meeting the goal unlocks the next shift, and clearing shift 10 unlocks the next hotel.

| # | Hotel | Guest floors | Rooms (start to renovated) | New station | New guests | Shift length |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Starlite Motel (roadside motor inn) | 2 | 4 to 6 | Core seven | Tourist, Backpacker, Business traveller | 2 to 3 min |
| 2 | Hotel Marlow (downtown boutique) | 3 | 6 to 8 | Kitchen | Family, Honeymooners | 3 min |
| 3 | Stillwater Lodge (lakeside lodge) | 3 | 6 to 9 | Coffee bar | Retirees, Tour group, Anglers | 3 to 4 min |
| 4 | Larch Ridge Resort (mountain resort) | 4 | 8 to 10 | Maintenance closet | Light sleeper, Critic, Stickler | 4 min |
| 5 | The Grand Tamarack (grand hotel) | 4 | 8 to 12 | Laundry press | VIP, Gala couple, Novelist | 4 to 5 min |
| 6 | The Sandpiper (boardwalk hotel) | 3 and a sun deck | 8 to 11 | Beach shack (on the sun deck) | Sunburnt tourist, Sandcastle family, Surfers | 4 to 5 min |
| 7 | The Red Mesa Motor Lodge (canyon motor lodge) | 4 split levels and a roof patio | 8 to 10 | Patio cooler (on the roof patio) | Road trippers, Stargazers, Prospector | 4 to 5 min |
| 8 | Ravenmoor Castle Inn (castle inn) | 2 tower floors over the lobby, a crypt of 2 under it | 8 to 11 | Crypt cupboard (on B1) | Ghost hunters, Night owl, Knight reenactors | 4 to 5 min |
| 9 | Cedar Hollow Treetop Lodge (treetop lodge) | 4: a trunk, then two crowns joined by a rope bridge on floor 3 and a ladder to 401 | 8 to 10 | Canopy post (on the rope bridge) | Birdwatchers, Scout troop, Mushroom forager | 4 to 5 min |
| 10 | The Snowglass Ice Hotel (ice hotel) | 4, a lift up the middle, one-way ice slides from floor 4 to the street | 7 to 8 | Warming hut (on floor 4) | Aurora chasers, Dog sledders, Polar plungers | 4 to 5 min |

**Chapter 2, the River Road** (opened December 2026). After the Snowglass and Chapter 1's ending, a letter from Delphine Rook, eleven-time winner of the Innkeepers' Cup, opens five more hotels of ten shifts each down the River Road (the map's second tab). Shifts 3, 6 and 9 of each are rival shifts: a race bar shows Maggie's score against Rook's line (between goal and expert), Rook's green-coated coach takes any one-heart party left in the lobby for 5 seconds, and each hotel has one trick of Rook's. Beating her earns a ribbon; the Cup Final (the Bellwether's shift 9) needs her beaten to clear, and its shift 10 has Rook as the guest of honour. Each hotel has a one-way shortcut of its own, starts shabby and is fixed up in a theme the player picks on the first night (a step at shifts 3, 6 and 10). The goal ramp is a little steeper than the coast's (`CH2_GOAL`), and the Cup ends with Chapter 2's own ending. One-time coach cards introduce each hotel's shortcut and supply station (the supply chute, the grain spout, the zip line, the two towers, the signal box and the mail tube), the Storm chasers' top-floor rule, Rook's race, her coach, and each of her tricks the first time it happens.

| # | Hotel | Guest floors | Rooms | New station | One-way shortcut | New guests |
| --- | --- | --- | --- | --- | --- | --- |
| 11 | The Marigold Belle (paddle-wheel riverboat) | 4 decks stepping back | 9 | Deck locker | Supply chute (items down) | Canoe trippers, Showboat players, Catfish anglers |
| 12 | The Prairie Rose Elevator Inn (grain elevator) | 4 | 8 | Pie safe | Grain spout (Maggie slides down) | Harvest crew, Curling team, Storm chasers |
| 13 | Kettle Creek Hot Springs (hot springs) | 4 over terraced pools | 8 | Bathhouse | Zip line (Maggie rides down) | Spa weekenders, Trail hikers, Yoga retreat |
| 14 | The Turntable Roundhouse Inn (roundhouse) | 3, rooms in train cars | 8 | Signal box | Mail tube (items up) | Trainspotters, Model railway club, Night-train travellers |
| 15 | The Bellwether (railway hotel) | 4 | 10 | Porter's stand | Zip line across the gap on floor 3 (301, in the left tower, is reached by a ladder from 401) | Commuters, Theatre-goers, Cup fans |

A hotel still being built is hidden from players (HOTELS[k].hidden: off the map, out of saves and the next-hotel unlock) until its art and sounds are in; the balance tools play it with LC_SHOW_HIDDEN=1. The ending follows the last open hotel, its caption counting the hotels. When a new hotel opens, a save that has already cleared the hotel before it gets it at once.

Each hotel includes one or two special shifts, placed after shift 3. Endless mode and the Daily Shift unlock once the Starlite Motel is cleared.

**Endless boards** (added December 2026). Every hotel has its own endless board, opened by clearing that hotel's shift 10, in three difficulties, each board with its own best score and longest time. A board plays the hotel's layout and pace, every guest and station unlocked through that hotel (room size, baskets and laundry where the hotel has them) and the player's own upgrades for that hotel. Star guests can turn up in any wave; there are no special shifts and no guest of honour, and a Critic's hearts don't swing the score, so no +10% or -10% shows over the door. Arrivals come in 60-second waves, each busier, until the pace reaches its top and holds; the run ends at the level's last walkout. Guests who arrive while the lobby is full wait outside and lose hearts twice as fast as normal (endless only), so a pace the owner can't keep up with ends in walkouts rather than a queue on the street. Endless pays no cash.

| | Off-season | High season | Peak week |
| --- | --- | --- | --- |
| Starting arrival intensity | 1.4 | 2.1 | 3.2 |
| Faster every 60 s wave by | 0.25 | 0.4 | 0.65 |
| Top intensity | 3.6 | 5 | 7 |
| Walkouts that end the run | 5 | 3 | 2 |

The handoff's first numbers (0.8 to 1.25 at the start, High season matching the original endless mode) let a decent player last 6 to 26 minutes. Kelbo chose to tighten them, then to loosen them a touch (both 5 December 2026), so a decent player in a renovated hotel now lasts about 7 minutes in Off-season, 3½ in High season and 2½ in Peak week. A save's old endless best moves to the Starlite's High season board. Map, then Endless, opens a picker: every open hotel (a locked one says "Clear shift 10"), then the three levels, each with its best score and longest time. The map's "Endless best" line and the Longlight Passport stamp show the best across all boards.

Story is light: a few comic panels open the game and each hotel, following Maggie from the Starlite Motel to The Grand Tamarack. Maggie's look is sketch M1 on the art style canvas: auburn hair in a top bun, big round glasses, a mustard cardigan over a cream tee, rolled jeans and white sneakers, with a big head on a slim body.

## Controls and screen

The game plays in portrait with one thumb. The hotel is a cutaway building: lobby across the bottom, guest floors stacked above it, the elevator shaft down one side, and two or three rooms per floor.

- **Tap** any room or station to add a job to the queue. Each queued job shows a numbered badge; tapping a badge cancels it.
- **Drag** a party from the lobby to a room. Free rooms highlight and colour matches glow.
- **Top bar:** clock, score and the goal and expert markers.
- **Bottom bar:** cart slots and the job queue.
- **Icons only** during a shift: request bubbles over doors, hearts over parties, no text to read.
- **Tap targets** are at least 44 px, so rooms are drawn as wide tiles.

The art style is Crisp Gouache (board B1 on the art style canvas): a muted storybook palette, soft rounded shapes with no outlines, crisp edges, a faint paper grain and an original cast, drawn as vector art in code (SVG). Room colour tags are plum, terracotta, sage and dusty blue, with mustard kept for Maggie alone so she never blends into a door. Audio is three music tracks and three quiet ambience loops per hotel, taking turns (each can be switched off in Settings), plus sound effects, with no voices. The game is built in plain HTML, canvas and SVG with no game engine. Progress saves on the device. A save that can't be read is put aside, not lost: the game starts fresh, says so once, and its text can be copied out from there or from Settings, under Saves.

## Build stages

Seven stages, each ending in something playable. Art waits until stage 7, so the rules are proven with plain rectangles first.

1. **Grey-box shift.** One floor, four rooms, Tourists only: room, luggage, checkout, clean, with the job queue and patience. The test is whether it is fun with no art.
2. **Building.** Second floor, elevator, cart slots, discard bin, linen requests.
3. **Scoring.** Room multipliers, chains, fast service, goal and expert, results screen.
4. **Guests.** All ten types, party sizes, noise and adjacency quirks.
5. **Upgrades.** In-hotel upgrade screen, room stars, gear, saved progress.
6. **Generator.** Seeds, arrival curves, goal estimation, special shifts, Daily Shift, endless mode.
7. **Campaign and polish.** Five hotels, the remaining three stations, 50 play-checked seeds, art, audio, tutorial, comic panels, owner's suite.

## Open decisions

None. Every design decision in this doc is settled, and stage 1 of the build can start.
