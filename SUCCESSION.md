# Two Consuls · The Change of Command

In **Campaigns → Succession**, select a region to see its two appointments. You can also use **Custom campaign** to set both names. Choosing the current successor as first consul swaps their names. A check beside a successor marks a campaign you have won. Only **Begin campaign** replaces a run. The six featured appointments are part of the 72 combinations and share their victory records with the corresponding custom games.

| Your command | Colleague’s command | Whose orders the map shows |
| --- | --- | --- |
| Days 1 and 3 | Days 2 and 4 | First appointee |
| Day 5 | Day 6 | Successor, with a read-only comparison against the outgoing consul |
| Days 7, 9 and 11 | Days 8, 10 and 12 | Successor |

The forecast always describes the next handover. The first appointee still holds office if you win on day 5. If you hand over, the successor receives your exact position, strength, stores, garrison, town allegiances and depot counters. Normal forage, movement, resupply, combat, cooldowns and garrison withdrawal apply once. The fourth alliance wins immediately. The season still ends on day 12.

## What changed strategically

**Every schedule has a win after the transfer.** Of the 72, **71** change which opening handovers leave a win possible. **22** both rescue openings and invalidate others. Another 25 only rescue openings, and 24 only invalidate them. The [24 Classic campaigns](REGIONS.md) are unchanged. The original Vellor campaign still has 94,627 reachable states, 225 wins and a first victory on day 7.

The study counts distinct armies handed over on day 1. Two sequences that reach the same game state count once. A viable opening permits at least one set of later orders that secures all four towns. A rescue means an opening fails with the original colleague throughout but can win under the appointment. An invalidated opening makes the reverse change.

| Featured region | Appointment | All openings | Viable in Classic | Viable in Succession | Rescued | Invalidated | First win |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Heartland | Cavor → Orlen | 399 | 106 | 101 | 39 | 44 | Day 9 |
| Mountain Pass | Vellor → Cavor | 319 | 40 | 12 | 9 | 37 | Day 7 |
| Granaries | Orlen → Maro | 1,707 | 121 | 322 | 252 | 51 | Day 7 |
| Frontier | Maro → Vellor | 368 | 58 | 124 | 66 | 0 | Day 7 |
| Peninsula | Orlen → Vellor | 187 | 42 | 59 | 36 | 19 | Day 7 |
| Crossroads | Orlen → Vellor | 314 | 189 | 179 | 47 | 57 | Day 7 |

- **Start in the Heartland.** The net change is only five fewer viable openings. In fact, 83 change sides. Cavor still survives all 399 opening handovers. With Orlen due, 298 of those surviving armies have already lost their last chance.
- **The Mountain Pass is the hardest featured opening.** Only 12 of 319 handovers work, and nine of those fail without Cavor. The transfer can bring victory forward by four days even though fewer openings work overall.
- **The Granaries and the Frontier reward leaving supplies.** In the Granaries, Maro can turn the same stores into a much longer approach to a depot. On the Frontier, Vellor can take the army into a camp Maro refuses to enter. All 58 of Maro’s viable openings there become faster with Vellor, and another 66 open up.
- **The Peninsula and the Crossroads use the same two men.** On the coast the appointment increases the number of viable openings from 42 to 59. At the junctions the count drops from 189 to 179, yet Vellor accelerates 111 openings that already worked.
- **Custom extremes.** On the Crossroads, all 314 of Cavor’s openings permit victory when Maro follows him. On the Frontier the same pair has just three distinct winning states, all on day 11. In the Granaries, Vellor followed by Orlen has the smallest share of viable openings at 31 of 1,707.

Across the 72 schedules there are **4,033,383** reachable positions and **7,953** winning positions. Of the wins, 7,896 come after succession. Nine schedules also allow victory on day 5, accounting for 57 winning positions. The earliest win that uses the successor falls on day 7 for 57 schedules, day 9 for 14 and day 11 for one.

Across 39,528 matched opening handovers, 10,789 are viable, 3,666 are rescued and 2,282 are invalidated. Among handovers that work under both arrangements, 1,740 can win sooner with succession and 1,016 take longer. The 8,145 immediate defeats are the same on both sides of the comparison. These totals count a position once per schedule. Regions have different numbers of openings, so these figures do not estimate a human player’s chance of winning.

## How to reproduce the study

Run these from a checkout with the Node version described in the [README](README.md).

~~~sh
npm ci
npm test
npm run build
node tools/solve.js --succession
node tools/solve.js --succession --json > succession-results.json
node tools/solve.js --succession --openings --json > succession-openings.json
node tools/solve.js --region heartland --personality coward --successor vain --openings
~~~

The compact JSON includes the 24 Classic baselines and the 72 schedules. For each schedule, `winningLine` is a shortest order sequence on its earliest winning day. `afterTransfer.winningLine` requires a win after day 6, even if day 5 is possible. With `--openings` each handover includes its canonical draft, immediate defeat flag and earliest attainable win, or `null` when none exists. A draft’s final handover is implicit in this list.

1. The [solver](tools/solver.js) traverses all legal positions breadth first and counts each state once, omitting only cosmetic prose. The [opening study](tools/openings.js) records every incoming edge and traces wins backwards in day order. It matches drafts by the orders that reach them and checks that both appointments produce the same immediate result on day 2.
2. The [inquiry](src/inquiry.js) searches forward from an arbitrary army. Its cache key includes region, both appointments, exact day, square, garrison, stores, strength, depot counters and unsecured towns. Score follows from those towns. Enemy camps are fixed for live positions because any new camp ends the game. Each inquiry owns its cache.
3. The [exhaustive tests](test/succession-atlas.test.js) compare both answers at every reachable position. At every handover they independently select the expected Classic consul by day, then check the whole path, objectives, supply ledger and resulting army against that forecast. They play both reported winning lines. [Focused tests](test/succession.test.js) exercise the four opening reversals, calendar-dependent answers, saving, reloading and corrected replays.
4. A separate check against the unchanged engine at `62a54ab` explicitly selected the first policy on player days 1 and 3 and the second thereafter. A forward traversal independently matched the position counts, winning days and the answers to all 39,528 opening handovers. It examined 3,418,953 handovers in all.

## Inquiry after defeat

The inquiry runs only on request after a confirmed defeat. **Last chance** identifies the last viable position, the order that left no winning continuation and every other legal choice. **Consuls** compares the same army at that day’s handover. Before day 5, changing the first appointee still leaves the scheduled successor on day 6. From day 5, the comparison is for the remainder of the season.

**Succession** answers a different question. It tests keeping the original colleague from the beginning. The inquiry compares prospects just after the decisive order or the day 5 handover, whichever came first. Until that decision, the two armies have followed identical orders and routes. After day 6 the armies may stand on different squares. The report also follows the actual recorded player orders under retention, stopping at the first impossible order or terminal result. This distinguishes a chance to recover with better play from the result of repeating the same orders.

**Replay this decision** restores the earlier sealed days and the editable draft immediately before the mistake. It preserves both appointments. An inquiry before the transfer can play through it again. A replay after the transfer retains the original day 6 dispatch.

## Complete results

An asterisk marks a featured appointment. The two opening columns use the same day-one armies in each row. **First** and **After** are the earliest winning day overall and after taking the successor’s march. **Wins** and **Later wins** count distinct terminal positions. The latter excludes victories before the transfer.

### The Heartland

399 day-one handovers per appointment.

| Appointment | States | Wins | Later wins | First | After | Classic viable | New viable | Rescued | Invalidated |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Vellor → Maro | 100,609 | 280 | 280 | 7 | 7 | 95 | 141 | 46 | 0 |
| Vellor → Cavor | 60,793 | 56 | 56 | 9 | 9 | 95 | 95 | 0 | 0 |
| Vellor → Orlen | 71,144 | 50 | 50 | 7 | 7 | 95 | 67 | 0 | 28 |
| Maro → Vellor | 102,903 | 408 | 406 | 5 | 7 | 207 | 176 | 0 | 31 |
| Maro → Cavor | 75,227 | 234 | 232 | 5 | 7 | 207 | 140 | 0 | 67 |
| Maro → Orlen | 92,922 | 237 | 235 | 5 | 7 | 207 | 108 | 0 | 99 |
| Cavor → Vellor | 87,781 | 242 | 242 | 7 | 7 | 106 | 184 | 78 | 0 |
| Cavor → Maro | 87,963 | 257 | 257 | 7 | 7 | 106 | 331 | 225 | 0 |
| Cavor → Orlen ∗ | 63,434 | 44 | 44 | 9 | 9 | 106 | 101 | 39 | 44 |
| Orlen → Vellor | 97,163 | 328 | 328 | 7 | 7 | 90 | 199 | 109 | 0 |
| Orlen → Maro | 102,722 | 374 | 374 | 7 | 7 | 90 | 289 | 199 | 0 |
| Orlen → Cavor | 67,234 | 109 | 109 | 9 | 9 | 90 | 113 | 23 | 0 |

### The Mountain Pass

319 day-one handovers per appointment.

| Appointment | States | Wins | Later wins | First | After | Classic viable | New viable | Rescued | Invalidated |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Vellor → Maro | 41,883 | 42 | 42 | 7 | 7 | 40 | 183 | 143 | 0 |
| Vellor → Cavor ∗ | 33,416 | 19 | 19 | 7 | 7 | 40 | 12 | 9 | 37 |
| Vellor → Orlen | 34,625 | 32 | 32 | 7 | 7 | 40 | 17 | 12 | 35 |
| Maro → Vellor | 40,921 | 101 | 101 | 9 | 9 | 171 | 59 | 0 | 112 |
| Maro → Cavor | 38,972 | 38 | 38 | 7 | 7 | 171 | 64 | 0 | 107 |
| Maro → Orlen | 41,469 | 88 | 88 | 7 | 7 | 171 | 64 | 0 | 107 |
| Cavor → Vellor | 37,469 | 108 | 108 | 9 | 9 | 48 | 92 | 63 | 19 |
| Cavor → Maro | 43,288 | 109 | 109 | 7 | 7 | 48 | 287 | 239 | 0 |
| Cavor → Orlen | 33,554 | 26 | 26 | 9 | 9 | 48 | 48 | 4 | 4 |
| Orlen → Vellor | 43,259 | 228 | 228 | 7 | 7 | 22 | 72 | 56 | 6 |
| Orlen → Maro | 50,507 | 267 | 267 | 7 | 7 | 22 | 286 | 264 | 0 |
| Orlen → Cavor | 35,066 | 104 | 104 | 9 | 9 | 22 | 44 | 22 | 0 |

### The Granaries

1,707 day-one handovers per appointment.

| Appointment | States | Wins | Later wins | First | After | Classic viable | New viable | Rescued | Invalidated |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Vellor → Maro | 146,722 | 199 | 199 | 7 | 7 | 213 | 228 | 15 | 0 |
| Vellor → Cavor | 132,789 | 68 | 68 | 7 | 7 | 213 | 205 | 0 | 8 |
| Vellor → Orlen | 121,233 | 47 | 47 | 7 | 7 | 213 | 31 | 0 | 182 |
| Maro → Vellor | 136,886 | 145 | 145 | 7 | 7 | 481 | 479 | 0 | 2 |
| Maro → Cavor | 160,851 | 224 | 224 | 7 | 7 | 481 | 479 | 1 | 3 |
| Maro → Orlen | 139,370 | 142 | 142 | 7 | 7 | 481 | 169 | 1 | 313 |
| Cavor → Vellor | 123,171 | 74 | 74 | 7 | 7 | 460 | 456 | 2 | 6 |
| Cavor → Maro | 163,780 | 225 | 225 | 7 | 7 | 460 | 466 | 12 | 6 |
| Cavor → Orlen | 126,833 | 42 | 42 | 7 | 7 | 460 | 157 | 2 | 305 |
| Orlen → Vellor | 121,864 | 144 | 144 | 7 | 7 | 121 | 306 | 236 | 51 |
| Orlen → Maro ∗ | 162,854 | 275 | 275 | 7 | 7 | 121 | 322 | 252 | 51 |
| Orlen → Cavor | 145,422 | 214 | 214 | 7 | 7 | 121 | 353 | 236 | 4 |

### The Frontier

368 day-one handovers per appointment.

| Appointment | States | Wins | Later wins | First | After | Classic viable | New viable | Rescued | Invalidated |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Vellor → Maro | 18,121 | 14 | 13 | 5 | 7 | 75 | 14 | 0 | 61 |
| Vellor → Cavor | 17,617 | 42 | 41 | 5 | 7 | 75 | 14 | 0 | 61 |
| Vellor → Orlen | 17,209 | 16 | 15 | 5 | 7 | 75 | 30 | 0 | 45 |
| Maro → Vellor ∗ | 19,852 | 26 | 26 | 7 | 7 | 58 | 124 | 66 | 0 |
| Maro → Cavor | 19,338 | 38 | 38 | 7 | 7 | 58 | 82 | 24 | 0 |
| Maro → Orlen | 19,634 | 14 | 14 | 7 | 7 | 58 | 124 | 66 | 0 |
| Cavor → Vellor | 20,495 | 23 | 23 | 7 | 7 | 81 | 205 | 124 | 0 |
| Cavor → Maro | 21,060 | 3 | 3 | 11 | 11 | 81 | 43 | 0 | 38 |
| Cavor → Orlen | 20,112 | 9 | 9 | 9 | 9 | 81 | 85 | 4 | 0 |
| Orlen → Vellor | 20,447 | 26 | 26 | 7 | 7 | 111 | 183 | 72 | 0 |
| Orlen → Maro | 19,846 | 7 | 7 | 9 | 9 | 111 | 66 | 0 | 45 |
| Orlen → Cavor | 20,078 | 38 | 38 | 7 | 7 | 111 | 67 | 0 | 44 |

### The Peninsula

187 day-one handovers per appointment.

| Appointment | States | Wins | Later wins | First | After | Classic viable | New viable | Rescued | Invalidated |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Vellor → Maro | 18,404 | 66 | 66 | 7 | 7 | 21 | 45 | 24 | 0 |
| Vellor → Cavor | 17,274 | 44 | 44 | 7 | 7 | 21 | 29 | 21 | 13 |
| Vellor → Orlen | 14,390 | 48 | 48 | 7 | 7 | 21 | 47 | 30 | 4 |
| Maro → Vellor | 17,995 | 86 | 86 | 7 | 7 | 54 | 50 | 0 | 4 |
| Maro → Cavor | 18,184 | 40 | 40 | 7 | 7 | 54 | 25 | 0 | 29 |
| Maro → Orlen | 15,178 | 43 | 43 | 7 | 7 | 54 | 40 | 0 | 14 |
| Cavor → Vellor | 15,700 | 25 | 25 | 9 | 9 | 27 | 91 | 70 | 6 |
| Cavor → Maro | 15,688 | 31 | 31 | 9 | 9 | 27 | 96 | 69 | 0 |
| Cavor → Orlen | 11,995 | 17 | 17 | 9 | 9 | 27 | 58 | 31 | 0 |
| Orlen → Vellor ∗ | 16,917 | 64 | 64 | 7 | 7 | 42 | 59 | 36 | 19 |
| Orlen → Maro | 17,199 | 77 | 77 | 7 | 7 | 42 | 91 | 49 | 0 |
| Orlen → Cavor | 14,071 | 34 | 34 | 7 | 7 | 42 | 25 | 0 | 17 |

### The Crossroads

314 day-one handovers per appointment.

| Appointment | States | Wins | Later wins | First | After | Classic viable | New viable | Rescued | Invalidated |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Vellor → Maro | 43,096 | 183 | 183 | 7 | 7 | 100 | 260 | 160 | 0 |
| Vellor → Cavor | 40,112 | 95 | 95 | 7 | 7 | 100 | 191 | 93 | 2 |
| Vellor → Orlen | 36,305 | 64 | 64 | 7 | 7 | 100 | 130 | 68 | 38 |
| Maro → Vellor | 37,716 | 237 | 221 | 5 | 7 | 156 | 109 | 0 | 47 |
| Maro → Cavor | 43,604 | 240 | 224 | 5 | 7 | 156 | 134 | 0 | 22 |
| Maro → Orlen | 41,806 | 207 | 191 | 5 | 7 | 156 | 122 | 0 | 34 |
| Cavor → Vellor | 30,378 | 90 | 90 | 7 | 7 | 167 | 196 | 45 | 16 |
| Cavor → Maro | 34,907 | 123 | 123 | 7 | 7 | 167 | 314 | 147 | 0 |
| Cavor → Orlen | 28,931 | 39 | 39 | 9 | 9 | 167 | 128 | 0 | 39 |
| Orlen → Vellor ∗ | 30,809 | 85 | 85 | 7 | 7 | 189 | 179 | 47 | 57 |
| Orlen → Maro | 38,585 | 125 | 125 | 7 | 7 | 189 | 281 | 92 | 0 |
| Orlen → Cavor | 34,231 | 54 | 54 | 9 | 9 | 189 | 229 | 40 | 0 |

Two cases show why the study compares individual openings. In the Mountain Pass, Cavor → Orlen replaces four viable openings with four others. The count stays at 48. The Heartland’s Vellor → Cavor is the single schedule preserving the entire viable set. Even there, five of those 95 openings get faster and 17 slower. The earliest possible win moves from day 7 to day 9.

## Worked orders · spoilers

<details>
<summary>Four openings whose value reverses</summary>

Begin at C3. March to each coordinate in sequence. A leading `#` means post a garrison there. Hand over after each day, except when confirming victory.

| Region | Appointment | Day 1 draft | Keep the first consul | Make the change |
| --- | --- | --- | --- | --- |
| Heartland | Cavor → Orlen | B3 #C3 | No win | Day 11 |
| Heartland | Cavor → Orlen | C2 C1 D1 E1 E2 | Day 11 | No win |
| Crossroads | Orlen → Vellor | C4 | No win | Day 11 |
| Crossroads | Orlen → Vellor | C2 D2 | Day 11 | No win |

For each viable version above, the following orders complete the campaign.

| Region and mode | Day 3 | Day 5 | Day 7 | Day 9 | Day 11 |
| --- | --- | --- | --- | --- | --- |
| Heartland · Succession | A3 A4 | A3 | #B3 | C1 B1 | D1 E1 E2 E3 E4 E5 D5 |
| Heartland · Classic | B3 A3 | A3 A4 | A2 A1 B1 | C4 C5 | C5 D5 |
| Crossroads · Succession | #C2 | B4 B5 | B3 | A1 B1 C1 C2 C3 | D4 E4 |
| Crossroads · Classic | C1 B1 | B3 B4 | B4 B5 | #B3 | D4 E4 |

To try an inquiry, play the second Heartland opening with Orlen appointed and keep handing over until the season ends. Day 2 looks survivable. The last chance actually disappeared on the fourth order of day 1, the march from D1 to E1. Reopen that decision and turn back to C1 to keep a day 9 victory available.

</details>

<details>
<summary>Six featured wins and what to look for on day 5</summary>

**Pass** means hand over without giving another order. A dash means the campaign has ended.

| Region | Day 1 | Day 3 | Day 5 | Day 7 | Day 9 |
| --- | --- | --- | --- | --- | --- |
| Heartland | D3 E3 E4 E3 E2 E1 D1 C1 B1 | Pass | C4 C5 | C5 D5 | B5 A5 A4 |
| Mountain Pass | D3 D2 E2 E1 E2 E3 | E5 D5 E5 E4 E3 D3 C3 B3 | B1 B2 A2 #B2 | A4 A5 | — |
| Granaries | C4 C5 D5 | D5 E5 | Pass | A4 A3 A2 B2 C2 D2 D1 | — |
| Frontier | C4 B4 B5 A5 | B5 C5 D5 | Pass | E2 E1 D1 C1 B1 | — |
| Peninsula | D3 E3 E4 E5 | C4 C5 | C3 | B1 A1 A2 | — |
| Crossroads | B3 B4 A4 A5 B5 B4 | B1 C1 | C3 | D4 E4 | — |

- **Heartland.** Both consuls march C5 to C4 on a single day’s forage. Read their intentions. The wounded army draws Cavor toward home at C3. Orlen aims past it toward C1 where Velora can see him.
- **Mountain Pass.** At A2, post the garrison at B2. With just two strength left, Vellor would attack A1 and destroy the army. Cavor’s retreat takes him to A3. The last town at A5 is now two stages away.
- **Granaries.** Leave two supplies at D5. Orlen would parade one stage to C5. Maro takes the road to the grain at A3 and gets as far as B4. The earlier depot chain is now within reach.
- **Frontier.** At D5, Maro would hold and no winning continuation would remain. Vellor spends the same stores reaching the camp at D2. Losing two strength puts the northern towns within a winning march.
- **Peninsula.** Leave one supply at C3. Orlen would double back to C4. Vellor reaches C1 instead, opening the western route through both northern depots.
- **Crossroads.** At C3 with one supply, Orlen would turn toward Calara at C2. Vellor attacks D3. That leaves the fourth ally two stages away at E4.

</details>
