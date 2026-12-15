# CASTOR

**Two Consuls** is the working title for this single-player campaign game. Two consuls share one army on alternate days. Secure four alliances before the season ends. Every supply you leave in camp fuels your colleague’s march.

[DESIGN.md](DESIGN.md) describes the rules, presentation and development phases. Phase 1 retains the original fixed board and rules.

## Local development

Use Node.js 22.12+ on the 22.x line, or Node.js 24+.

- `npm ci` installs the locked dependencies.
- `npm run dev` starts Vite.
- `npm test` runs the engine, presentation and solver tests.
- `npm run build` creates the installable game in `dist/`.
- `npm run preview` serves the build. For offline play, first load it over HTTPS or localhost and let the service worker finish installing.

Handover and confirmed results save the army and its dispatches in `castor.run`. Version 1 campaigns retain their position and start with an empty journal. Unconfirmed orders can be undone and are discarded on reload.

## Campaign solver

Run `npm run solve` to measure the fixed board without revealing a solution. For a machine-readable report including one winning sequence, use `npm run --silent solve -- --json`. The solver runs in Node and is excluded from the browser build.

The fixed board has **94,627 reachable states** and **225 winning states**. The first possible win is on **day 7**.

| Victory day | Distinct winning states |
| --- | ---: |
| 7 | 7 |
| 9 | 77 |
| 11 | 141 |

The search includes the starting position, intermediate orders and terminal results. Each handover is one engine action that resolves the co-consul’s entire day. Different sequences reaching the same state count once. The search ignores only the cosmetic `note` field. These counts do not measure the probability of winning.

Measure another map or co-consul with `npm run solve -- --map <id> --consul <id>`. Maps are data in [src/maps.js](src/maps.js) and co-consuls are route rules in [src/consuls.js](src/consuls.js); `createRules(map, consul)` in [the engine](src/engine.js) builds the rules for any pairing, and the module's default exports are the original board with Titus Vellor.

Use `solve()` from [tools/solver.js](tools/solver.js) for automated checks. Pass `solve({start})` for a particular engine state or `solve({rules, start, actions})` for a different board or rule set. The rules supply `initialState()` when no start is provided, `legal(state, action)` and `simulateAction(state, action)`. The default candidate generator uses `rules.neighbors(state.p)` for marches and garrisons and always offers handover. Supply an iterable of candidates via `actions(state, rules)` for variants with different orders.

Use deterministic, JSON-serializable states with stable field order, `turn` for the day and `status` for the outcome. The solver compares days across all wins and returns a shortest action sequence for the earliest winning day. For an unwinnable position, both `earliestWinDay` and `winningLine` are `null`.

## Credits

- The campaign illustrations, consul portrait and parchment map were generated for this game with OpenAI image generation. The installation icons use the army standard from the same sheet. The illustrations, original SVG seal, terrain and interface symbols are included for use and redistribution with the game.
- Cinzel by the Cinzel Project Authors and Source Serif 4 by Adobe are bundled locally via Fontsource under the SIL Open Font License 1.1. See the [Cinzel license](src/fonts/cinzel-OFL.txt) and [Source Serif 4 license](src/fonts/source-serif-4-OFL.txt).
- The shared shell includes Space Grotesk by the Space Grotesk Project Authors under the [SIL Open Font License 1.1](src/fonts/OFL.txt).
