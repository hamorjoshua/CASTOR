# CASTOR

**Two Consuls** is the working title for this single-player campaign game. Two consuls share one army on alternate days. Secure four alliances before the season ends. Every supply you leave in camp fuels your colleague’s march.

Choose **Co-consuls** to start a campaign with Titus Vellor, Lucan Maro, Aulus Cavor or Gaius Orlen. Vellor remains the default. The four colleagues share the same map, army, supply rules and victory conditions. Only their orders change. The [design spec](DESIGN.md) describes the original campaign and the experiment in section 8.4.

Draft a march or garrison and watch the orders change. The arrow shows where your colleague will stop. A flag marks a more distant objective. His words explain the choice, and the forecast shows the route, supplies spent and consequences. Undo is available until you hand over command or confirm the result.

## Local development

Use Node.js 22.12+ on the 22.x line, or Node.js 24+.

- `npm ci` installs the locked dependencies.
- `npm run dev` starts Vite.
- `npm test` runs the engine, presentation and solver tests.
- `npm run build` creates the installable game in `dist/`.
- `npm run preview` serves the build. For offline play, first load it over HTTPS or localhost and let the service worker finish installing.

Starting a new campaign replaces the current one. Handover and confirmed results save the army, co-consul and dispatches in `castor.run` (version 3). Older saves resume with Vellor. Version 1 keeps the army and starts a fresh journal. Version 2 also keeps the dispatches. Reloading discards unconfirmed orders.

## Campaign solver

The solver runs in Node and is excluded from the browser build. The text reports keep solutions hidden.

- `npm run solve` runs the original campaign.
- `npm run solve -- --personality greedy` selects one campaign. The other IDs are `glory`, `coward` and `vain`.
- `npm run solve -- --all --openings` measures all four campaigns and checks which day-one handovers can still lead to victory.
- `npm run --silent solve -- --all --openings --json` includes a winning line for each consul and every opening with its earliest achievable victory day. A single campaign retains the original JSON report shape when `--openings` is omitted.

| Co-consul | Reachable states | Winning states | Earliest win | Viable day-one handovers |
| --- | ---: | ---: | ---: | ---: |
| Vellor · The Glory-Seeker (original) | 94,627 | 225 | Day 7 | 95 of 399 |
| Maro · The Greedy | 111,471 | 475 | Day 5 | 207 of 399 |
| Cavor · The Coward | 53,055 | 83 | Day 9 | 106 of 399 |
| Orlen · The Vain | 82,039 | 117 | Day 7 | 90 of 399 |

See the [campaign comparison](CAMPAIGNS.md) for the decision rules, victory counts by day and testing method. Its final sections reveal openings and complete solutions.

The search includes the starting position, intermediate orders and terminal results. Each handover is one engine action that resolves the co-consul’s entire day. Different sequences reaching the same state count once. The search ignores only the cosmetic `note` field. These counts do not measure the probability of winning.

Use `solve()` from [tools/solver.js](tools/solver.js) for automated checks. Pass `solve({start})` for a particular engine state or `solve({rules, start, actions})` for a different board or rule set. The rules supply `initialState()` when no start is provided, `legal(state, action)` and `simulateAction(state, action)`. The default candidate generator uses `rules.neighbors(state.p)` for marches and garrisons and always offers handover. Supply an iterable of candidates via `actions(state, rules)` for variants with different orders.

Use deterministic, JSON-serializable states with stable field order, `turn` for the day and `status` for the outcome. The solver compares days across all wins and returns a shortest action sequence for the earliest winning day. For an unwinnable position, both `earliestWinDay` and `winningLine` are `null`.

## Credits

- The campaign illustrations, parchment map, player’s portrait and paired portraits of Vellor, Maro, Cavor and Orlen were generated for this game with OpenAI image generation. The installation icons use the army standard from the campaign sheet. The illustrations, original SVG seal, terrain and interface symbols are included for use and redistribution with the game.
- Cinzel by the Cinzel Project Authors and Source Serif 4 by Adobe are bundled locally via Fontsource under the SIL Open Font License 1.1. See the [Cinzel license](src/fonts/cinzel-OFL.txt) and [Source Serif 4 license](src/fonts/source-serif-4-OFL.txt).
- The shared shell includes Space Grotesk by the Space Grotesk Project Authors under the [SIL Open Font License 1.1](src/fonts/OFL.txt).
