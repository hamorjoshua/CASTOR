# Two Consuls · The Heartland

This study covers the original map in Classic. The [Succession study](SUCCESSION.md) measures what changes when a second colleague takes command. See [the geographical study](REGIONS.md) for all six regions and the post-defeat military inquiry.

The same 399 positions can be handed over on day one in all four campaigns. **141 keep a victory possible with exactly one colleague.** Only 35 keep a victory possible with all four. No opening achieves the earliest possible victory in every campaign.

The player still starts at C3 with 4 supplies, 6 strength and no allies. The four towns, camps, mountains, depots, movement costs, supply cap, garrison, damage, twelve-day season and immediate victory and defeat rules are unchanged. A campaign fixes one colleague for the whole season. Only his choice of march varies.

## How to read his orders

The map and written route show exactly where the army will go if you hand over now. The last coordinate is where the army will stop. A flag marks an objective it will fall short of. Even a repeated visit to the same square costs another stage.

| Co-consul | How he decides | What you can influence |
| --- | --- | --- |
| Titus Vellor · The Glory-Seeker | March to the nearest enemy camp. Already there, renew the assault. | Leave him just enough to approach a camp, or close the direct road. Check for depots that could extend his reach. |
| Lucan Maro · The Greedy | With 3 or more supplies left, head for the nearest unsecured town. With 1 or 2, prefer the nearest ready depot elsewhere, then seek plunder. With none, move only for an adjacent prize, grain first. Avoid enemy camps. | A depot you empty changes his target. A ready depot can turn one remaining stage into three, even if he has to double back. |
| Aulus Cavor · The Coward | Avoid all camps and unsecured towns. At full strength seek the nearest allied town. After any casualties prefer C3. If his preferred refuge is cut off, try the other. Hold if already safe or stranded. | The allies you secure become potential destinations. Blocking the road home can keep him at the front. |
| Gaius Orlen · The Vain | Choose a fresh crossroads from C1, A3, C3, E3 and C5. Prefer a junction beside an ally, then more open approaches, then a shorter march. | A garrison can lower a junction’s prestige even when it leaves the direct route open. |

Each consul takes a shortest permitted route. Equally ranked destinations at the same distance go by row, then column, starting at A1. Equal routes break ties north, west, east, south. Maro’s thresholds use the amount **before** forage. If no depot is accessible he pursues plunder directly, subject to his empty-store rule.

Every colleague forages 1 up to the cap of 6, spends 1 per stage and takes up to 2 at a ready depot. The army consumes the balance in battle or in camp. A sacked town immediately becomes a camp. If the army still has supplies, it assaults that camp as well. On a surviving handover you always receive 2 supplies and the garrison withdraws.

## Exhaustive results

| Campaign | Reachable states | Winning states | Day 5 | Day 7 | Day 9 | Day 11 | Earliest |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Vellor · Original | 94,627 | 225 | 0 | 7 | 77 | 141 | 7 |
| Maro | 111,471 | 475 | 2 | 24 | 146 | 303 | 5 |
| Cavor | 53,055 | 83 | 0 | 0 | 22 | 61 | 9 |
| Orlen | 82,039 | 117 | 0 | 3 | 31 | 83 | 7 |

Vellor matches the original baseline, including the distribution of victories by day. Maro allows the earliest finish but also loses the most openings immediately. Cavor keeps every opening alive through day two, yet 293 of those positions have no winning continuation.

| After day-one orders | Can still win | Can win only with him | Can match his fastest finish | Immediate defeats | Survives but cannot win |
| --- | ---: | ---: | ---: | ---: | ---: |
| Vellor | 95 | 7 | 7 | 121 | 183 |
| Maro | 207 | 88 | 2 | 126 | 66 |
| Cavor | 106 | 18 | 10 | 0 | 293 |
| Orlen | 90 | 28 | 3 | 28 | 281 |

Each row covers 399 distinct legal handover positions. Exclusive and fastest openings are subsets of the winning openings. These counts describe possibilities. Measuring win probabilities would require a model of player decisions.

### Reproducing the results

Run `npm test` and `npm run solve -- --all --openings`. For the complete action sequences run `npm run --silent solve -- --all --openings --json`. In that output, `line` contains the orders **before** the first handover, `immediateDefeat` records the handover result, and `earliestWinDay` is null if no continuation can win.

The [solver](tools/solver.js) visits the full graph, merging equal states while ignoring only the cosmetic note. The [opening analysis](tools/openings.js) records every incoming move, including moves to already visited states. It works backward from victories in ascending day order. The earliest day that reaches an opening’s **post-handover** state is the best result still possible after giving up command there. This prevents an unplayed extra order on day one from counting as a rescue.

The [regression tests](test/expansion.test.js) check **292,289** reachable handovers. For each they compare the forecast with the committed result, walk the route and independently account for forage, march costs, depots, cooldowns and the remaining stores. They also replay an earliest win per campaign. None of the 12 attempts to play those exact lines unchanged with a different consul won.

## Spoilers · Openings that reverse the result

Start at C3. Each coordinate is a march. A `#` means post a garrison instead. Hand over after the last order. Numbers give the earliest remaining victory day. **Defeat** means immediate loss on day two. **Dead end** means the army returns to you but no continuation can win.

| Day-one orders | Vellor | Maro | Cavor | Orlen |
| --- | ---: | ---: | ---: | ---: |
| Hand over immediately | Defeat | Defeat | Dead end | 11 |
| `D3 #C3` | Defeat | Defeat | Dead end | 9 |
| `C2 C1 #C2` | Defeat | Defeat | 11 | Defeat |
| `C2 C3 #B3` | 11 | Dead end | Dead end | Dead end |
| `C4 C5 B5 C5 C4` | Dead end | 9 | Dead end | Dead end |
| `B3 A3 A2 A3 A4 A5 B5 C5 #C4` | 9 | Defeat | 11 | 11 |
| `B3 A3 A2 A3 A4 A5 B5 C5 D5 E5` | Defeat | Defeat | 9 | Dead end |

**Leave the army in an enemy camp.** The last line puts the army at E5 with 2 strength, no supplies and two allies. It is one of Cavor’s fastest openings.

- Vellor attacks at E5. The army falls.
- Maro spends his forage to reach E4, collects 2, marches north through E3 and sacks Nerium at E2.
- Cavor also takes the grain at E4. At E3 he turns west toward C3, stopping at D3 with 2 strength intact. You can still win on day 9.
- Orlen wants the allied spectators beside C5. He reaches D5. The army survives, but the remaining days cannot deliver victory.

**Change which depot is tempting.** In `C4 C5 B5 C5 C4`, you drain B5 and leave 2 in camp. Maro turns north toward D1. He spends three stages getting to C1, leaving you one march from Velora. Vellor instead crosses the empty depot and assaults A5. Cavor and Orlen stop at C3.

**Close a road behind you.** In `C2 C1 #C2`, Cavor cannot retreat and will not cross an unsecured town. The other three all sack Velora. Maro even takes a detour to D1 and back first. In `D3 #C3` the stranded Cavor costs you the campaign, while Orlen’s desire to be seen at E3 leaves you in position to win.

## Spoilers · Complete earliest wins

Read down one column. Hand over after each day except the winning day. **Pass** means hand over without issuing an order. A dash means the campaign is already won.

| Your day | Vellor | Maro | Cavor | Orlen |
| --- | --- | --- | --- | --- |
| 1 | `B3 A3 A2 A3 A4 A5 B5 C5 D5` | `D3 E3 E4 E3 E2 E1 D1 C1 B1` | `C2 C1 D1 C1 B1 A1 A2 A3 A4` | `B3 A3 A2 A3 A4 A3` |
| 3 | `E4 E3 E2 E3 D3` | Pass | Pass | `#B3` |
| 5 | `D3 C3` | `A2 A3 A4 A5 B5 C5 D5` | `D3 E3` | `C1 B1` |
| 7 | `C1 B1` | — | `E3 E2` | `D1 E1 E2 E3 E4 E5 D5` |
| 9 | — | — | `E4 E5 D5` | — |

Maro’s day-three pass lets him march toward A2 a second time. He stops on A3, one step short of the grain. You take the full player yield on day five. Orlen’s day-three garrison at B3 forces him to take the long road toward his audience at A3. His one stage of forage carries the army north to C2, exactly where you need it.
