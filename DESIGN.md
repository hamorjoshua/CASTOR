# Design spec: two consuls, one army (code name CASTOR)

> **The name is a provisional code name.** "CASTOR" (the repository) and "Symbiosis" (the current in-game title) are placeholders. Do **not** derive design, theme, mechanics, art, in-game names or the final title from either name, or from any mythology the code name suggests (e.g. Castor and Pollux). The theme is defined in this document, not by the name. The final title is undecided.

This document is written for an agent developing the prototype into a full game. Read it in full before changing anything.

## 0. How to read this spec

Every design statement carries a status:

- **[DECIDED]**: settled by the owner. Implement as written.
- **[DIRECTION]**: the intended direction. Implement it, but keep it easy to adjust.
- **[EXPERIMENT]**: a mechanic to try. Implement it behind a switch (a named constant or setting) with the current behaviour still available, so the owner can playtest both.
- **[OPEN]**: an unresolved question for the owner to settle by playtesting. **Do not decide it.** Keep the current behaviour, or make it switchable, and list it in your summary.

When something isn't covered here, choose the option that changes the rules least, and flag it.

## 1. Pitch

**[DECIDED]** You are the cautious consul of a quasi-Roman republic. The Senate has given you and your co-consul joint command of one army, and you take turns commanding it, day by day. Your colleague is glory-hungry: on his days he marches the army at the nearest enemy war camp, sacking any allied town in his way. On your days you march to win towns over as allies, and you arrange the board, garrisoning passes, burning bridges and rationing supplies, so that his recklessness does the least harm. Every supply you leave in camp is a supply he marches on.

## 2. Series tone (shared with the code-name-HERMES game)

**[DECIDED]** The themed games in this series share a signature tone: **grand strategy seen from an odd, slightly absurd angle, played completely straight.**

- The player is the one sane person inside a ridiculous arrangement. Here: the republic really did hand one army to two men on alternate days.
- The humour comes from the *system*, which is true to how power actually worked. **Never write jokes, puns or winks.** The co-consul is never a cartoon; he is a serious man who is confident, popular and wrong. Write it dry and let the arrangement be funny.
- Grand-strategy flavour (consuls, Senate, legions, allies, campaign seasons), seen through a small, readable board.

## 3. Historical basis (inspiration, not content)

**[DECIDED]** The setting is a **fictional republic with a strong Roman flavour**, not historical Rome. Invent names, places, enemies and events. Don't depict real historical persons. These facts are background for the designer and can inspire in-game writing:

- The Roman Republic elected **two consuls each year with equal authority**, so that neither could become a king. When both were with the same army, command had to be shared.
- **Cannae (216 BC):** the ancient historians Polybius and Livy report that the consuls Paullus (cautious) and Varro (aggressive) commanded on alternate days, and that Varro, on his day, chose to fight Hannibal, with disastrous results. Modern historians suspect the story was simplified to put the blame on Varro, but the alternation is in the ancient sources.
- **217 BC:** the cautious dictator Fabius Maximus and his aggressive second-in-command Minucius were given equal authority. Minucius proposed alternating days. Fabius refused and split the army instead. Minucius led his half into a trap, and Fabius had to rescue him.

## 4. Theme and mapping

| Mechanic (engine term) | Fiction |
|---|---|
| The vessel (`s.p`) | **The army** you share |
| You | The cautious consul |
| The automaton | Your co-consul |
| `turn` | A **day** of the campaign. Odd days are yours, even days his (see 5) |
| Energy | **Supplies** |
| Your +2 at the start of your day | Supplies arriving from the rear |
| His +1, then he marches until supplies run out | He takes command with whatever you left in camp, plus a day's forage, and marches on it. **Unspent supplies fuel his march** |
| Step (1) | March one stage |
| Lock (2) | **Garrison a pass or burn a bridge** next to the army, so his route must go around it. Lasts for his day only |
| Walls | Impassable terrain: mountains, marsh, sea |
| Score nodes (+3) | **Towns** to win over as allies |
| Corruption | He marches through a town and **sacks it**. It is burned and goes over to the enemy, who raise a camp in its ruins (it becomes a stronghold) |
| Scars (corners) | **Enemy war camps** (player-facing name; engine name unchanged). Marching into one costs the army 2 strength. When he does it, his day ends there (the assault is repulsed). See 6.1a |
| Chargers | **Depots and granaries**: +3 supplies on your day, +2 on his, then 2 days to restock |
| Integrity (hp 6) | The army's strength |
| 12 days | One **campaign season** |
| Score 12 (all four towns) | The campaign's objective: four allies secured |

**[DECIDED]** The co-consul's route rule (march to the nearest stronghold) is *his character*: he seeks battle and glory. Present it that way, never as a machine.

## 5. Current implementation (as of this spec)

Plain JavaScript, Vite, installable offline PWA, portrait mobile. No framework.

| File | Role |
|---|---|
| `src/engine.js` | Pure game rules. `createRules(map, consul)` builds `initialState`, `neighbors`, `legal`, `forecast`, `simulateAction` for any map and co-consul; the module's own exports (and `goals`, `chargers`, `corners`, `walls`) are the default campaign |
| `src/maps.js` | Maps as data (`width`, `height`, `walls`, `towns`, `strongholds`, `depots`, `start`, `supplies`, `strength`, `days`) and `mapProblems` to validate one. `plains` is the original board |
| `src/consuls.js` | Co-consuls as route rules, plus the shared helpers `routesFrom` and `nearest`. `glory` is Titus Vellor |
| `tools/solver.js`, `tools/solve.js` | Exhaustive solver over any rules (`npm run solve -- --map <id> --consul <id>`) |
| `src/main.js` | Board rendering, input, the forecast path, save/load (`localStorage` key `castor.run`) |
| `src/shell.js` | Shared page shell (header, stats, dialogs, buttons, save helpers). The same shell is used by sibling prototypes via `body` class |
| `src/style.css` | Shared styles; `body.castor` holds this game's palette |
| `src/pwa.js`, `vite.config.js`, `public/` | Offline service worker, manifest, icons |
| `test/` | Rules, campaign presentation, solver, and map/co-consul tests (`npm test`, Node's built-in runner) |
| `.github/workflows/deploy.yml` | Builds, tests and publishes to GitHub Pages on push to `main` |

### Exact current rules
- **Board:** 5 × 5, cells 0–24 row-major, orthogonal movement. Walls at 6, 8, 16, 18. Towns (score nodes) at 1, 9, 15, 23. Strongholds (scars) at the corners 0, 4, 20, 24. Depots (chargers) at 3, 5, 19, 21.
- **Start:** army at 12 (centre), supplies 4, strength 6, score 0, day 1.
- **Your day:** any number of actions:
  - **Step** (1 supply) to an orthogonal neighbour that isn't a wall or the locked cell. Entering a town: +3 score, the town is secured. Entering a stronghold: −2 strength. Entering a ready depot: +3 supplies (cap 6), then 2 days to restock.
  - **Lock** (2 supplies, once per day) a neighbouring cell that isn't a town, stronghold or depot.
  - **End your day** (hand over).
- **His day (`forecast`):** day + 1, supplies + 1 (cap 6). While he has supplies, he follows the shortest route to the nearest reachable stronghold, avoiding walls and the locked cell (ties: shorter route, then lower cell id; the route is the first shortest path found by `neighbors` order). Each stage costs 1 supply. Entering a town **sacks it**: it becomes a stronghold. Entering a stronghold: −2 strength and his supplies drop to 0. Entering a ready depot: +2 supplies.
- **End of his day:** depots count down. If score + 3 × remaining towns < 12 (any town sacked), **the campaign is lost**. If it is day 12, lost. Otherwise day + 1, supplies + 2, the lock is cleared, and you command again.
- **Win:** securing the fourth town wins immediately. You command on days 1, 3, 5, 7, 9 and 11; the earliest possible win is day 7.
- **UI:** your actions are drafted (undo) and committed with the handover. **His full route for the coming day is always drawn** as a dashed line from the current state, with a warning if it will sack a town or break the army.

### Known balance facts
An exhaustive search of the current board found about 95,000 reachable states, 225 of them winning, with the earliest win on day 7. It is a tight, fully deterministic puzzle: once solved, it's solved.

## 6. Presentation

### 6.1 Visual identity [DIRECTION]
- Quasi-Roman campaign map. Candidates: a bronze-and-wax-tablet look, painted terracotta, or a field map drawn on parchment with legion standards. Pick one and hold it everywhere. Avoid marble-and-gold cliché.
- The army is one standard (one piece), shared, and its look should show **whose day it is** (e.g. your standard vs. his standard on the same army).
- Towns, strongholds, depots and terrain must be readable at phone size and distinguishable without colour.
- His planned route is drawn as *his* orders, e.g. his marching column or his written orders. It is the most important element on the board, and it must stay visible and exact.

### 6.1a Enemy camps, not forts [DECIDED]
Playtest finding: drawn as forts, the strongholds read as objectives to conquer. Nothing on the board is capturable except towns.
- Show strongholds as **improvised enemy war camps**: rows of sharpened stakes pointing outward, a ditch, piled branches, tents and smoke behind. They must look **hostile, temporary and painful to charge**, never like property you could take and hold.
- Charging one should read literally as running the army onto spikes (an assault animation, if any, should show it).
- Keep them visually as far from towns as possible (towns: buildings and roofs; camps: stakes, tents, fire).
- Your own **garrison** must not be confused with them: orderly, squared Roman work with a standard, against the enemy's jagged outward hedge of spikes.
- Label with the cost, not a goal: e.g. "Enemy camp · −2 strength". The goal line and the board must make the four towns the obvious targets.
- A sacked town becomes a camp: burned, with enemy banners and stakes in the ruins.
- **[DIRECTION]** The enemy are the **Morvenni** (invented name), a **migrating host**: a whole people on the move, with families, wagons and herds, who crossed the river into the Republic's plains this season. They don't build forts; each night they ring their tents with sharpened stakes and wagons, which is why the camps look temporary and are never worth taking. Local towns are deciding whose side to take; a sacked town goes over to them and they camp in its ruins. Vellor wants the triumph of driving them out. Senate dispatches may call them barbarians, in the Roman voice; the game itself treats them as a serious, capable people, never a caricature.

### 6.2 Readability [DECIDED]
- Keep his exact route visible before every handover. Planning around it is the game.
- Show supplies-in-camp as fuel for his march, e.g. "If you hand over now, he marches 3 stages."
- Keep draft-and-undo for your day.

### 6.3 Audio [DIRECTION]
Optional and off by default. Sparse: marching feet, a horn at handover, a gate at a secured town.

## 7. Terminology, voice and copy

**[DIRECTION]**
- Rename all player-facing text to the fiction: army, days, supplies, march, garrison/burn, towns, allies, enemy camps, depots, campaign season, co-consul. Engine identifiers may stay.
- **Voice:** official and dry, like dispatches or the consular record. The co-consul is reported with the same dignified straight face as everything else. Example lines (tone, not final copy):
  - "Day 4. Command passed to the consul [name]. The army marched three stages toward the hill fort. The town of Velia was sacked in passing."
  - "Day 5. Command resumed. The bridge at the ford was burned on our instructions."
- Rewrite the guide in this voice, keeping every rule it currently explains.
- Name the co-consul (fictional, Latin-sounding) and give him a one-line description that matches his rule.

## 8. Mechanics roadmap

### 8.1 Keep as is [DECIDED]
- Alternating days of command over a single shared army.
- **Unspent supplies fuel his march.** This is the core trade-off: spend supplies to march and build defences, or keep some and let him march further. It must stay central.
- Garrison/burn (lock) as the way to steer his route rather than fight him.
- His route is fully forecast before every handover.

### 8.2 Narrow puzzles, replayable through many of them [DECIDED]
- **[DECIDED]** Each campaign is a **narrow, deterministic puzzle**: few winning lines, little slack. The owner likes the narrowness; protect it. Replay value comes from playing **many different puzzles**, not from loosening each one.
- **[DECIDED]** **Strength is never recovered.** The army's strength is a fixed budget for the season; nothing restores it. Don't add healing.
- Every map and co-consul must be checked with the solver before it ships (winnable, and narrow; see 8.6a).

### 8.2a The career: a curated sequence of years [DIRECTION]
- The game is a **consular career**: a sequence of years, each one campaign = **one map + one co-consul**. Consuls were elected annually, so a new colleague each year is historically true.
- **Win to go on; lose and retry the same year.** Retrying a narrow puzzle is the game, not a punishment.
- **Nothing carries between years**: no strength, supplies or upgrades. Each year was verified as a standalone puzzle, and carry-over would let one year loosen or break another.
- **Teaching order:** early years pair simple maps with the glory-seeker and each teach one technique (garrison, starving his march, depots, a deliberate stronghold entry, securing a town on his route). New co-consuls are introduced one at a time on familiar terrain. Later years combine harder maps and any colleague.
- **Linear first.** No branching between regions until the sequence is tuned.
- The dispatches journal becomes the record of the career; the Senate's verdict closes each year. This is where the cursus honorum (8.7) lives.
- **[OPEN]** Number of years (suggested 15–20 for a first full version, e.g. about 5 maps × 4 colleagues, curated rather than every combination); whether there are optional per-year marks (e.g. an early win, full strength) and an ending; whether completed years can be replayed freely; which co-consuls.

### 8.3 A sacked town is a cost, not a defeat [EXPERIMENT, low priority]
**Note:** this loosens the puzzle (you can give up a town and still win), which works against 8.2. Build it last, if at all, and report how much it widens the winning lines.

In the fiction, a sacked town is a lost ally, not the end of the war. Variant: sacking costs the town (it becomes a stronghold), the campaign continues, and the season is scored by allies secured (with thresholds for victory). This lets you sacrifice a town to save strength or supplies. Keep the current instant-loss rule available.

### 8.4 A new colleague every year [EXPERIMENT]
Consuls were elected annually, so each campaign pairs you with a different co-consul with one defining flaw, expressed as a route rule. Candidates:
- **The glory-seeker** (current): nearest stronghold.
- **The greedy:** heads for depots when supplies are low, and sacks towns for plunder.
- **The coward:** avoids strongholds, retreats toward friendly ground, wastes days.
- **The vain:** marches to wherever is most visible, e.g. the centre of the map.
Every co-consul must stay fully deterministic and forecastable: the player must always see his exact route. Co-consuls are interchangeable route rules in `src/consuls.js` (the interface is documented there), each with tests. Only the glory-seeker exists so far.

### 8.5 Splitting the army [EXPERIMENT]
Fabius's choice. At a cost (e.g. strength or supplies, or once per campaign), split the army: one half under you, one under him, each moving separately. His half follows his rule and can be destroyed or trapped. Possibly rejoin later. Design details are open; prototype the simplest version first.

### 8.6 Maps [DIRECTION]
- Maps are data (`src/maps.js`). The original board is `plains`, year 1.
- **Source:** generate candidate layouts offline, filter and rank them with the solver (8.6a), and let the owner curate the shipped set. Don't generate boards at runtime: one exhaustive solve takes seconds, too slow on a phone.
- **Board size:** vary **terrain and shape** more than size. Walls, sea and marsh can make a 5 × 5 a corridor, an island chain or two valleys. A bigger grid adds slack (longer marches, more routes), which works against narrowness unless supplies and days are rescaled; around 7 × 7 the squares get cramped on a phone. A portrait shape (5 × 6 or 5 × 7, with a longer season) is the one size change worth trying, for later years.
- Each map has one clear idea ("you must give up strength to cross the pass"). That's judged by the owner, not measured.
- The interface still assumes the 5 × 5 `plains` board (layout, coordinates, town names); it has to read the map before a second map can be played.

### 8.6a What makes a map good [DIRECTION]
Measure with the solver, for every map and co-consul pairing:
- **Winnable**, with **few winning states** and the **earliest win late** in the season, but not a single accidental line.
- **Required techniques:** solve again with a technique disabled (no garrison; no stronghold entry; no depot); if the map becomes unwinnable, it requires that technique. A good map requires at least one, and the set of required techniques varies across the career.
- **The obvious play fails:** a simple greedy player (head for the nearest town, spend everything) must not win.

### 8.7 Meta layer [OPEN, later]
Ideas only; don't build without owner sign-off:
- **The Senate between campaigns:** report your results, gain or lose standing, and influence who you're paired with next year.
- **The cursus honorum as progression:** a career of offices across a run of campaigns.
- A possible shared world with the code-name-ARCHIMEDES game (a provincial governor in the same republic).

### 8.8 Smaller ideas [OPEN]
- He leaves scorched ground behind him, so the board degrades over the season.
- Lock variants: a one-way pass, or a decoy that lures him toward a false target.
- Final title.

## 9. Development phases

Do them in order. Each phase ends with tests passing, a production build, and a short summary for the owner listing anything flagged [OPEN].

### Phase 1: Theme pass (no rule changes)
- Visual identity, map, army standard, towns, strongholds, depots, terrain; copy, guide and dispatch log in the consular voice; the co-consul named and characterised.
- His route shown as his orders; supplies-as-fuel made explicit (6.2).
- **Acceptance:** `engine.js` behaviour unchanged (existing tests pass untouched); every rule in section 5 is still visible and explained in fiction; works offline, in portrait, and with reduced motion.

### Phase 2: Measurement tooling
- A solver over `engine.js` (the state space is small enough for exhaustive search) that reports winnability, number of winning states and earliest win. It is reused to validate every later variant and generated board.

### Phase 3: Maps and colleagues
1. Maps as data and co-consuls as route rules, with the current board and Vellor as the defaults. **Done**: `createRules`, `src/maps.js`, `src/consuls.js`; game behaviour and saves unchanged.
2. Solver metrics from 8.6a (required techniques, greedy baseline).
3. New co-consuls from 8.4, each with tests and solver results.
4. A map generator that scores candidates for the owner to curate.
5. The interface reads the map (any size within 8.6), so a second map is playable.
- 8.5 (splitting the army) and 8.3 behind switches, later, with solver results.

### Phase 4: The career
- The sequence of years (8.2a), career screens and Senate verdicts; whatever the owner picks from 8.7–8.8.

## 10. Engineering constraints

- Keep `engine.js` **pure and deterministic**: no DOM, no time, no unseeded randomness. If randomness is added (e.g. generated boards), seed it and store the seed in the state.
- The forecast must stay exact: whatever `forecast` draws is exactly what the handover does. Test this for every co-consul and variant.
- Every new rule gets a test in `test/`. Existing tests must keep passing; change a test only when a rule deliberately changes, and say so.
- **Saves:** the save format is versioned (see `shell.js`). If the state shape changes, bump the version and either migrate old saves or reset them cleanly. Never crash on an old save.
- Offline PWA: all fonts and art bundled locally and licensed, with credits added to the repo. No external network requests at runtime.
- Portrait mobile first (narrow screens and short heights). Touch targets at least 44 px. Respect `prefers-reduced-motion`. Keep ARIA labels meaningful in fiction.
- `shell.js` and `style.css` are shared with sibling prototypes in other repositories. Changes here won't propagate, so keep this game's styling scoped under `body.castor` (or rename the scope as part of the theme pass).
- Publishing: pushing to `main` runs `.github/workflows/deploy.yml`.

## 11. Non-goals

- No fighting your co-consul directly, and no way to remove him. You can only shape his days.
- No real historical persons as characters.
- No multiplayer.
- No jokes in the writing (see section 2).
