# CASTOR

**Two Consuls** is the working title for this single-player campaign game. Two consuls share one army on alternate days. Secure four alliances before the season ends. Every supply you leave in camp fuels your colleague’s march.

Open **Campaigns** to choose a mode. All 96 campaigns are available immediately. Each of the six regions has its own towns, camps, depots and barriers on a 5 × 5 board.

- **Classic** keeps one colleague for twelve days. Appoint Titus Vellor, Lucan Maro, Aulus Cavor or Gaius Orlen in any region. Vellor in the Heartland remains the default, as in the [original design](DESIGN.md).
- **Succession** announces both colleagues before the first order. Pick a region for its featured appointment, or use **Custom campaign** to choose any of the 72 schedules. Your first colleague commands on days 2 and 4. Handing over on day 5 gives the successor days 6, 8, 10 and 12. The same army carries on with its losses, supplies, depot counters, allegiances and garrison. You can win before the transfer.

The two leaves of the appointment tablet show both terms. The red leaf identifies whose orders are on the map. On day 5, **Compare routes** shows how both men would use the army you have assembled. Close the comparison to change your draft. Only the successor can take the day 6 march. The six featured campaigns also offer an optional **Field guide → Field exercise** with two opening drafts to compare before committing. Use **Skip march** or Escape to finish an animation immediately.

Draft a march or garrison and watch the orders change. The arrow shows where your colleague will stop. A flag marks a more distant objective. His words explain the choice, and the forecast shows the route, supplies spent and consequences. Undo is available until you hand over command or confirm the result.

After a confirmed defeat, open **Military inquiry**. **Last chance** identifies the first order after which no winning continuation existed. It lists the other legal orders and the earliest win each still allowed. **Consuls** (or **Compare consuls** in Classic) shows what each colleague would have done with the same army. The **Succession** tab compares the campaign with keeping the first colleague. It also replays your recorded orders up to any point at which they become illegal. **Replay this decision** restores the scheduled appointments and the editable draft just before the decisive order. Later orders and dispatches are discarded. During normal play the only prediction is the usual forecast of the next handover.

## Local development

Use Node.js 22.12+ on the 22.x line, or Node.js 24+.

- `npm ci` installs the locked dependencies.
- `npm run dev` starts Vite.
- `npm test` runs the engine, presentation and solver tests.
- `npm run build` creates the installable game in `dist/`.
- `npm run preview` serves the build. For offline play, first load it over HTTPS or localhost and let the service worker finish installing.

Choosing **Begin campaign** replaces the current run. Handover and confirmed results save the region, army, appointments, exact order history and dispatches in `castor.run` (version 5). On day 5 of Succession, the last playable draft also survives reopening, including Undo. Elsewhere reloading discards unconfirmed changes or returns to the inquiry checkpoint. At handover the game saves the forecast result before it animates the march. Confirmed victories record your fastest day on this browser in `castor.victories`, separately for each region and ordered pair of appointments. Records never change the rules.

Version 4 campaigns keep their region, colleague, dispatches, sealed orders, inquiry checkpoint and any import anchor. Versions 1–3 resume in the Heartland. Versions 1 and 2 use Vellor. Version 3 keeps the selected colleague. Existing dispatches survive. Versions 1–3 lack an exact order history, so inquiries can only reconstruct decisions recorded from the point of import. If the last chance was already gone, the inquiry offers a fresh campaign with the same colleague.

## Campaign solver

The exhaustive solver runs in Node. An independent search runs locally on demand for a military inquiry. Both use the same engine. The test suite checks their answers against one another for every reachable state. The text reports omit solution lines.

- `npm run solve` runs the original campaign.
- `npm run solve -- --region granaries --personality greedy` selects one pairing. The other colleague IDs are `glory`, `coward` and `vain`.
- `npm run solve -- --region pass --all --openings` measures one region with all four consuls. The region IDs are `heartland` (default), `pass`, `granaries`, `frontier`, `peninsula` and `crossroads`.
- `npm run solve -- --atlas --openings` solves all 24 campaigns and compares viable day-one handovers within each region.
- `npm run --silent solve -- --atlas --openings --json` includes an earliest winning line and every opening with its earliest achievable victory day, grouped by region and colleague. The single-campaign and `--all` JSON formats remain compatible.
- `npm run solve -- --region heartland --personality coward --successor vain --openings` studies a single appointment.
- `npm run solve -- --succession` compares all 72 schedules to their Classic counterparts. Add `--region pass` to study just the Mountain Pass.
- `npm run --silent solve -- --succession --json` includes the 24 baselines, opening comparisons, earliest winning lines and lines that continue past the transfer. Add `--openings` for all individual day-one handovers.

The [Succession study](SUCCESSION.md) covers the 72 schedules, the curated appointments, balance, inquiry method and example victories. The [geographical study](REGIONS.md) gives results for all 24 Classic campaigns and details of the military inquiry. The original Heartland benchmarks follow.

| Co-consul | Reachable states | Winning states | Earliest win | Viable day-one handovers |
| --- | ---: | ---: | ---: | ---: |
| Vellor · The Glory-Seeker (original) | 94,627 | 225 | Day 7 | 95 of 399 |
| Maro · The Greedy | 111,471 | 475 | Day 5 | 207 of 399 |
| Cavor · The Coward | 53,055 | 83 | Day 9 | 106 of 399 |
| Orlen · The Vain | 82,039 | 117 | Day 7 | 90 of 399 |

See the [Heartland comparison](CAMPAIGNS.md) for the decision rules, victory counts by day and testing method. Its final sections reveal openings and complete solutions.

The search includes the starting position, intermediate orders and terminal results. Each handover is one engine action that resolves the co-consul’s entire day. Different sequences reaching the same state count once. The search ignores only the cosmetic `note` field. These counts do not measure the probability of winning.

Use `solve()` from [tools/solver.js](tools/solver.js) for automated checks. Pass `solve({start})` for a particular engine state or `solve({rules, start, actions})` for a different board or rule set. The rules supply `initialState()` when no start is provided, `legal(state, action)` and `simulateAction(state, action)`. The default candidate generator uses `rules.neighbors(state.p, state)` for marches and garrisons and always offers handover. Supply an iterable of candidates via `actions(state, rules)` for variants with different orders.

Use deterministic, JSON-serializable states with stable field order, `turn` for the day and `status` for the outcome. The solver compares days across all wins and returns a shortest action sequence for the earliest winning day. For an unwinnable position, both `earliestWinDay` and `winningLine` are `null`.

## Credits

- The regional panoramas, ceremonial illustrations, six decorations, parchment map, field art, player’s portrait and appointment, command and dismissal portraits of Vellor, Maro, Cavor and Orlen were generated for this game with OpenAI image generation. The installation icons use the army standard from the campaign sheet. The illustrations, original SVG seal, terrain and interface symbols are included for use and redistribution with the game.
- Cinzel by the Cinzel Project Authors and Source Serif 4 by Adobe are bundled locally via Fontsource under the SIL Open Font License 1.1. See the [Cinzel license](src/fonts/cinzel-OFL.txt) and [Source Serif 4 license](src/fonts/source-serif-4-OFL.txt).
- The shared shell includes Space Grotesk by the Space Grotesk Project Authors under the [SIL Open Font License 1.1](src/fonts/OFL.txt).
