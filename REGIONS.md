# Two Consuls · Six regions, four colleagues

This study covers **Classic**, with one colleague throughout the season. The [Succession study](SUCCESSION.md) adds the change of command on the same six maps.

**All 24 Classic campaigns are winnable.** The exhaustive search found 1,324,308 distinct positions across them, including 2,365 winning positions. On each map, every colleague has at least one opening handover from which only he can still deliver a victory. No single opening on any map permits all four colleagues to achieve their individual fastest victories.

In the game, open **Campaigns → Classic** to see the six regions. Pick a region to read its briefing, choose a colleague and see your personal records there. Only **Begin campaign** replaces your current run. There are no unlocks or changes to the army between campaigns.

## Six different decisions

| Campaign | What changes | What the solver found |
| --- | --- | --- |
| The Heartland | The original roads, corner camps and mountain squares remain intact. | Cavor survives all 399 opening handovers. Of these, 293 already rule out victory. |
| The Mountain Pass | C3 is the only crossing between the two valleys. | Without garrisons Vellor cannot win. With them he can take the last town on day 11. |
| The Granaries | All four depots form a chain in the northwest. | If neither consul uses a depot, only Vellor can still win. His earliest victory slips from day 7 to day 11. |
| The Frontier | Every town borders a camp. Each northern town borders two. | All four campaigns require losses. Cavor and Orlen also require at least one garrison. |
| The Peninsula | Inlets cut three towns off from all but one approach. | Vellor needs at least one handover at a dead end. No opening handover can be won with all four colleagues. |
| The Crossroads | Eight junctions offer competing destinations. | Orlen can win from 189 of the 314 opening handovers. For 34 of those he is the only colleague who can. |

The [surveys](src/geography.js) use five rows of five squares, read from A1 to E5. Each has four towns, four depots, four camps and an open starting square at C3. Sea on the Peninsula blocks movement exactly like a mountain. The same roads drive the map, movement, forecast and solver. Every campaign starts with 4 supplies and 6 strength. The costs, replenishment, alternating command, 12-day season and four-alliance victory are unchanged.

## Results by campaign

**States** includes the initial army, intermediate orders and terminal outcomes. **Wins** counts distinct winning positions. **Day** is the earliest possible victory. The last four columns concern only day-one handovers.

- **Viable** means some sequence of later orders still wins.
- **Exclusive** is the subset of viable openings that fail with all three other colleagues on the same map.
- **Stranded** means the army returns to your command with no winning continuation.
- **Defeat** means the handover immediately ends the campaign.

| Region | Consul | States | Wins | Day | Viable | Exclusive | Stranded | Defeat |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| The Heartland | Vellor | 94,627 | 225 | 7 | 95 | 7 | 183 | 121 |
| The Heartland | Maro | 111,471 | 475 | 5 | 207 | 88 | 66 | 126 |
| The Heartland | Cavor | 53,055 | 83 | 9 | 106 | 18 | 293 | 0 |
| The Heartland | Orlen | 82,039 | 117 | 7 | 90 | 28 | 281 | 28 |
| The Mountain Pass | Vellor | 32,390 | 2 | 11 | 40 | 19 | 163 | 116 |
| The Mountain Pass | Maro | 47,072 | 137 | 7 | 171 | 115 | 34 | 114 |
| The Mountain Pass | Cavor | 30,378 | 44 | 9 | 48 | 10 | 271 | 0 |
| The Mountain Pass | Orlen | 35,139 | 50 | 9 | 22 | 2 | 269 | 28 |
| The Granaries | Vellor | 117,181 | 70 | 7 | 213 | 17 | 745 | 749 |
| The Granaries | Maro | 177,329 | 288 | 7 | 481 | 139 | 687 | 539 |
| The Granaries | Cavor | 143,606 | 65 | 7 | 460 | 74 | 1,247 | 0 |
| The Granaries | Orlen | 125,446 | 133 | 7 | 121 | 2 | 1,306 | 280 |
| The Frontier | Vellor | 15,844 | 28 | 5 | 75 | 22 | 221 | 72 |
| The Frontier | Maro | 19,256 | 7 | 9 | 58 | 8 | 175 | 135 |
| The Frontier | Cavor | 20,227 | 3 | 9 | 81 | 13 | 287 | 0 |
| The Frontier | Orlen | 19,719 | 14 | 7 | 111 | 26 | 230 | 27 |
| The Peninsula | Vellor | 15,997 | 42 | 7 | 21 | 2 | 105 | 61 |
| The Peninsula | Maro | 19,095 | 78 | 7 | 54 | 20 | 54 | 79 |
| The Peninsula | Cavor | 12,666 | 15 | 9 | 27 | 7 | 160 | 0 |
| The Peninsula | Orlen | 12,270 | 29 | 7 | 42 | 7 | 135 | 10 |
| The Crossroads | Vellor | 31,290 | 90 | 7 | 100 | 8 | 161 | 53 |
| The Crossroads | Maro | 44,566 | 268 | 5 | 156 | 29 | 14 | 144 |
| The Crossroads | Cavor | 32,883 | 71 | 7 | 167 | 24 | 147 | 0 |
| The Crossroads | Orlen | 30,762 | 31 | 9 | 189 | 34 | 92 | 33 |

An opening is a distinct army position just before the first handover. If several order sequences reach it, they count once. A region has the same set of possible first-day positions under all four colleagues. Counts describe possible positions, not the odds of victory.

| Region | Openings | Viable with exactly one | Viable with all four | Fastest possible with all four |
| --- | ---: | ---: | ---: | ---: |
| The Heartland | 399 | 141 | 35 | 0 |
| The Mountain Pass | 319 | 146 | 1 | 0 |
| The Granaries | 1,707 | 232 | 87 | 0 |
| The Frontier | 368 | 69 | 13 | 0 |
| The Peninsula | 187 | 36 | 0 | 0 |
| The Crossroads | 314 | 95 | 45 | 0 |

The solver returned one shortest line for each campaign’s earliest winning day. Replaying each line under the other three colleagues on its map yielded **0 wins in 72 attempts**. Other lines may work with multiple colleagues.

## How the military inquiry works

The usual forecast projects the next handover. It never evaluates your chance of winning. After a confirmed defeat, **Military inquiry** opens a separate analysis on the device. It works offline.

1. The [record](src/record.js) contains each confirmed march, garrison and handover in order. A handover includes the entire deterministic response. Undo removes draft orders before they enter this record.
2. The [inquiry](src/inquiry.js) reconstructs the position before each order. It works backwards to the most recent position with any winning continuation. From an unwinnable position, no legal successor can be winnable. This identifies the first order that eliminated every win, even if defeat came many days later.
3. **Last chance** shows the day and order within that day. If the army survived, the inquiry also calculates the most towns it could still secure in total. It ranks all winning alternatives by earliest possible victory. Expand **Other legal orders** to see which would have ended in defeat immediately or left no way to win.
4. **Compare consuls** starts each colleague with the army actually handed over that day, including any later orders before handover. If the player’s own march ended the campaign, the comparison instead asks what would have happened at an immediate handover before the decisive order. Each alternative consul commands every subsequent even day. The comparison leaves the past intact.
5. **Replay this decision** restores the original pairing, earlier dispatches and all orders earlier that day as an editable draft. The checkpoint survives reload. Later orders are discarded. There is no change to the army or season.

Saves from before version 4 contain no exact order history. They keep the imported army and any dispatches. The first newly recorded day establishes a starting point for inquiries. When victory was already impossible at import or the original record is missing, the game explains the gap and offers a restart on day one.

## Reproduction and checks

Run `npm test` and `npm run solve -- --atlas --openings` with the Node version in the [setup guide](README.md). To export every opening and all 24 winning lines, run the following command.

```sh
npm run --silent solve -- --atlas --openings --json > results.json
```

The [exhaustive solver](tools/solver.js) follows every legal order breadth first. The [opening study](tools/openings.js) propagates victory days backwards along every incoming edge, including converging routes. The separate inquiry search follows legal continuations forward and memoizes the earliest possible win. A day cannot cycle because every player order spends supplies and each depot can replenish the army only once per day.

- [Campaign regressions](test/atlas.test.js) compare the two answers on every reachable position, check forecasts at every handover, replay each earliest win and test all transfers.
- [Geography tests](test/geography.test.js) check connectivity, costs, actual roads and the restricted searches above. The restrictions apply only in tests.
- [Inquiry tests](test/inquiry.test.js) cover delayed defeat, a fatal march, a garrison followed by more orders, missing history, reload and a corrected replay through victory.

<details>
<summary>Opening examples and a recovery exercise · spoilers</summary>

Each example starts at C3 on day one and ends with a handover.

| Region and colleague | Orders | Consequence |
| --- | --- | --- |
| Heartland · Cavor | Hand over without marching. | He holds at C3. No victory remains, even though the army can survive to day 12. The same handover with Orlen still permits a day-11 victory. |
| Mountain Pass · Vellor | Garrison B3, leaving the eastern road open. | He attacks D1. A day-11 win remains. Garrison D3 instead and he marches west through B1 to A1, leaving no way to win. |
| Granaries · Maro | March to C2. Compare it with C2 → C3 → C2. | With 3 supplies he sacks A4. With 1 he seeks grain at A3 but runs out at C4. A day-11 victory remains. |
| Frontier · Cavor | Hand over without marching. | Holding C3 still allows a day-11 victory. This is the same order that strands him in the Heartland. |
| Peninsula · Vellor | March C4 → C5, then garrison C4. | He is forced to hold at the tip. You can win on day 9. Garrison C2 before those same marches and victory becomes impossible. |
| Crossroads · Orlen | March to C2 and garrison C3. | He parades at B2. You can still win on day 11. A garrison at B2 sends him to C3 and removes every win. |

To try a late recovery with Cavor in the Heartland, march **C2 → C1 → D1 → C1 → B1 → A1 → A2 → A3 → A4** on day 1. Hand over. Pass immediately on day 3. On day 5 march **D3 → E3** and hand over. On day 7 march **E3 → D3**, then keep passing until defeat.

The inquiry identifies the second order on day 7. Replay it and march to **E2** instead of D3. Hand over, then take **E4 → E5 → D5** on day 9 to win.

</details>

## Winning orders · spoilers

Open a region and read down one colleague’s column. Each coordinate is one march, and `#` means garrison that square instead. **Pass** means hand over immediately. Hand over after each day except the winning day, when you confirm the result. A dash means you have already won.

<details>
<summary>The Heartland · four earliest wins</summary>

| Your day | Vellor | Maro | Cavor | Orlen |
| ---: | --- | --- | --- | --- |
| 1 | `B3 A3 A2 A3 A4 A5 B5 C5 D5` | `D3 E3 E4 E3 E2 E1 D1 C1 B1` | `C2 C1 D1 C1 B1 A1 A2 A3 A4` | `B3 A3 A2 A3 A4 A3` |
| 3 | `E4 E3 E2 E3 D3` | Pass | Pass | `#B3` |
| 5 | `D3 C3` | `A2 A3 A4 A5 B5 C5 D5` | `D3 E3` | `C1 B1` |
| 7 | `C1 B1` | — | `E3 E2` | `D1 E1 E2 E3 E4 E5 D5` |
| 9 | — | — | `E4 E5 D5` | — |

</details>

<details>
<summary>The Mountain Pass · four earliest wins</summary>

| Your day | Vellor | Maro | Cavor | Orlen |
| ---: | --- | --- | --- | --- |
| 1 | Pass | `D3 D2 E2 E1 E2 E3 D3` | `B3 B2 B1 A1 A2 #B2` | `B3 A3 A4 A5` |
| 3 | `E1 E2 E3 D3 C3` | Pass | `A4 A5` | `A3 A2` |
| 5 | `C3 B3` | `A2 A3` | Pass | `B1 B2 B3 C3 D3` |
| 7 | `A2` | `A4 A5` | `D3 D2` | `#B3` |
| 9 | `B1 B2 B3 #B2` | — | `E3 E2 E1` | `E3 E2 E1` |
| 11 | `A4 A5` | — | — | — |

</details>

<details>
<summary>The Granaries · four earliest wins</summary>

| Your day | Vellor | Maro | Cavor | Orlen |
| ---: | --- | --- | --- | --- |
| 1 | `C4 C5 D5 E5` | `C4 C5 D5 E5` | `C2 B2 A2 A3 A4 B4 C4 C5 D5 E5` | `C4 C5 D5 E5` |
| 3 | Pass | Pass | Pass | `C5` |
| 5 | `A4 A3 A2 A3 A4 B4 C4` | `B4 A4` | `D3 E3` | `B4 A4` |
| 7 | `D2 D1` | `A2 B2 C2 D2 D1` | `D2 D1` | `A4 A3 A2 B2 C2 D2 D1` |

</details>

<details>
<summary>The Frontier · four earliest wins</summary>

| Your day | Vellor | Maro | Cavor | Orlen |
| ---: | --- | --- | --- | --- |
| 1 | `C4 C5 B5 A5 B5 C5 D5` | `C4 B4 B5 A5` | `C4 B4 B5 A5` | `C4 B4 B5 A5` |
| 3 | Pass | `B5 C5 C4 C3 C2` | `B5 C5 #B5` | `C5 #B5 C4` |
| 5 | `E2 E1 D1 C1 B1` | `C1 B1` | `#C4` | `C1 B1` |
| 7 | — | `B1` | `D2 E2` | `D1 E1 E2` |
| 9 | — | `A1 B1 C1 D1 E1 E2` | `E1 D1 C1 B1` | — |

</details>

<details>
<summary>The Peninsula · four earliest wins</summary>

| Your day | Vellor | Maro | Cavor | Orlen |
| ---: | --- | --- | --- | --- |
| 1 | `C4 C5 C4 C3` | `C2 C1 B1 A1 A2 A1 B1 C1` | `C2 C1 B1 A1 A2 A1 B1 C1` | `C2 C1 B1 A1 A2 A1 B1 C1 C2 C3` |
| 3 | `C1 B1 A1 B1 A1 B1 A1 A2` | `E3 E4 E5` | `D3 E3` | `C5 C4` |
| 5 | `A2` | `E3` | `#C3` | `D3 E3` |
| 7 | `A1 B1 C1 C2 C3 D3 E3 E4 E5` | `C4 C5` | `E4 E5` | `E3 E4 E5` |
| 9 | — | — | `C4 C5` | — |

</details>

<details>
<summary>The Crossroads · four earliest wins</summary>

| Your day | Vellor | Maro | Cavor | Orlen |
| ---: | --- | --- | --- | --- |
| 1 | `B3 B4 B5 A5 B5 B4 B3` | `C2 C1 B1 A1` | `D3 D4 E4` | `C2 C1 B1` |
| 3 | Pass | `B5` | `B4 B5` | `B3 B4` |
| 5 | `A1 B1 C1 C2 C3` | `D4 E4` | `B3 B2` | `B4 B5` |
| 7 | `D4 E4` | — | `C1 B1` | `#B3` |
| 9 | — | — | — | `D4 E4` |

</details>
