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

**[DECIDED]** You are the cautious consul of a quasi-Roman republic, and the first woman ever to hold the office. The Senate has given you and your co-consul joint command of one army, and you take turns commanding it, day by day. Your colleague is glory-hungry: on his days he marches the army at the nearest enemy stronghold, sacking any allied town in his way. On your days you march to win towns over as allies, and you arrange the board, garrisoning passes, burning bridges and rationing supplies, so that his recklessness does the least harm. Every supply you leave in camp is a supply he marches on.

### 1.1 The appointment [DECIDED]

The war calls for a single commander with sole authority, and you are the obvious choice. The Senate does not give you that office. It elects you **consul**, the highest honour the republic has, and an office that by its constitution is always held with a colleague of equal authority. Officially this is tradition and the proper form. In practice, the Senate has given you a minder, and the minder is the one who marches the army into walls.

- **The condescension is in the choice of office, never in anything anyone says.** No senator refuses you anything, explains the decision or remarks on your being a woman. The Senate is courteous, proper and constitutionally correct throughout. The arrangement makes the point; the writing never does.
- **The republic works exactly as designed.** Two consuls with equal authority is the normal constitution (section 3). Nothing about the institution is invented or bent for this story. What is unusual is that the Senate chose the consulship over sole command for this war.
- **Your co-consul is not a villain and not in on it.** He is a serious, decorated, popular man who believes he is the senior partner and acts on it. He is courteous to you. He is also wrong (section 2).
- The game's introduction can state the appointment in the Senate's own neutral, official words, for example (tone, not final copy): *"The Senate, mindful of tradition, has entrusted the conduct of the war to the consuls."* Players will read the rest themselves.

## 2. Series tone (shared with the code-name-HERMES game)

**[DECIDED]** The themed games in this series share a signature tone: **grand strategy seen from an odd, slightly absurd angle, played completely straight.**

- The player is the one sane person inside a ridiculous arrangement. Here: the republic hands one army to two consuls on alternate days (as Rome really did), and it chose that arrangement over sole command for the first woman to earn the command.
- The humour comes from the *system*, which is true to how power actually worked. **Never write jokes, puns or winks.** The co-consul is never a cartoon; he is a serious man who is confident, popular and wrong. Write it dry and let the arrangement be funny.
- Grand-strategy flavour (consuls, Senate, legions, allies, campaign seasons), seen through a small, readable board.

## 3. Historical basis (inspiration, not content)

**[DECIDED]** The setting is a **fictional republic with a strong Roman flavour**, not historical Rome. Invent names, places, enemies and events. Don't depict real historical persons. These facts are background for the designer and can inspire in-game writing:

- The Roman Republic elected **two consuls each year with equal authority**, so that neither could become a king. When both were with the same army, command had to be shared.
- **Cannae (216 BC):** the ancient historians Polybius and Livy report that the consuls Paullus (cautious) and Varro (aggressive) commanded on alternate days, and that Varro, on his day, chose to fight Hannibal, with disastrous results. Modern historians suspect the story was simplified to put the blame on Varro, but the alternation is in the ancient sources.
- **The dictatorship:** in a grave crisis Rome could appoint a single **dictator** with sole command and no colleague, for a limited term. This is the office the war in this game calls for, and the one the Senate does not give you (section 1.1). The in-game equivalent may take an invented name.
- **217 BC:** the cautious dictator Fabius Maximus and his aggressive second-in-command Minucius were given equal authority. Minucius proposed alternating days. Fabius refused and split the army instead. Minucius led his half into a trap, and Fabius had to rescue him.

## 4. Theme and mapping

| Mechanic (engine term) | Fiction |
|---|---|
| The vessel (`s.p`) | **The army** you share |
| You | The cautious consul, the first woman to hold the office |
| The automaton | Your co-consul |
| `turn` | A **day** of the campaign. Odd days are yours, even days his (see 5) |
| Energy | **Supplies** |
| Your +2 at the start of your day | Supplies arriving from the rear |
| His +1, then he marches until supplies run out | He takes command with whatever you left in camp, plus a day's forage, and marches on it. **Unspent supplies fuel his march** |
| Step (1) | March one stage |
| Lock (2) | **Garrison a pass or burn a bridge** next to the army, so his route must go around it. Lasts for his day only |
| Walls | Impassable terrain: mountains, marsh, sea |
| Score nodes (+3) | **Towns** to win over as allies |
| Corruption | He marches through a town and **sacks it**. It turns hostile (becomes a stronghold) |
| Scars (corners) | **Enemy strongholds**. Marching into one costs the army 2 strength. When he does it, his day ends there (the assault is repulsed) |
| Chargers | **Depots and granaries**: +3 supplies on your day, +2 on his, then 2 days to restock |
| Integrity (hp 6) | The army's strength |
| 12 days | One **campaign season** |
| Score 12 (all four towns) | The campaign's objective: four allies secured |

**[DECIDED]** The co-consul's route rule (march to the nearest stronghold) is *his character*: he seeks battle and glory. Present it that way, never as a machine.

## 5. Current implementation (as of this spec)

Plain JavaScript, Vite, installable offline PWA, portrait mobile. No framework.

| File | Role |
|---|---|
| `src/engine.js` | Pure game rules: `initialState`, `neighbors`, `legal`, `forecast`, `simulateAction`, constants `goals`, `chargers`, `corners`, `walls` |
| `src/main.js` | Board rendering, input, the forecast path, save/load (`localStorage` key `castor.run`) |
| `src/shell.js` | Shared page shell (header, stats, dialogs, buttons, save helpers). The same shell is used by sibling prototypes via `body` class |
| `src/style.css` | Shared styles; `body.castor` holds this game's palette |
| `src/pwa.js`, `vite.config.js`, `public/` | Offline service worker, manifest, icons |
| `test/game.test.js` | Rules tests (`npm test`, Node's built-in runner) |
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

### 6.2 Readability [DECIDED]
- Keep his exact route visible before every handover. Planning around it is the game.
- Show supplies-in-camp as fuel for his march, e.g. "If you hand over now, he marches 3 stages."
- Keep draft-and-undo for your day.

### 6.3 Audio [DIRECTION]
Optional and off by default. Sparse: marching feet, a horn at handover, a gate at a secured town.

## 7. Terminology, voice and copy

**[DIRECTION]**
- Rename all player-facing text to the fiction: army, days, supplies, march, garrison/burn, towns, allies, strongholds, depots, campaign season, co-consul. Engine identifiers may stay.
- **Voice:** official and dry, like dispatches or the consular record. The co-consul is reported with the same dignified straight face as everything else. Example lines (tone, not final copy):
  - "Day 4. Command passed to the consul [name]. The army marched three stages toward the hill fort. The town of Velia was sacked in passing."
  - "Day 5. Command resumed. The bridge at the ford was burned on our instructions."
- Rewrite the guide in this voice, keeping every rule it currently explains.
- Name the co-consul (fictional, Latin-sounding) and give him a one-line description that matches his rule. (Done in Phase 1: Titus Vellor.)
- **[DECIDED]** The player character is a woman and the first female consul. Refer to her in the third person with she/her in dispatches and records. In the Senate's official voice, prefer her title and name ("the consul [name]") over anything that singles her out.
- **[OPEN]** Her name and portrait. Give her a fictional, Latin-sounding name in the same register as Vellor's; the owner chooses.
- **[DECIDED]** Never state or explain the condescension (section 1.1). Records treat the two consuls with exactly the same formality, which is what lets the player notice who gets credited for what. Example lines (tone, not final copy):
  - "Day 5. Under the command of the consuls, the town of Arvena entered into alliance with the republic."
  - "Day 8. Command passed to the consul Vellor. The army advanced four stages toward the enemy. The town of Velia was lost."
  - "The Senate thanks the consul Vellor for his energy in the field."


## 8. Mechanics roadmap

### 8.1 Keep as is [DECIDED]
- Alternating days of command over a single shared army.
- **Unspent supplies fuel his march.** This is the core trade-off: spend supplies to march and build defences, or keep some and let him march further. It must stay central.
- Garrison/burn (lock) as the way to steer his route rather than fight him.
- His route is fully forecast before every handover.

### 8.2 Puzzle or replayable strategy [OPEN, owner leans replayable]
The theme leans toward a replayable strategy game rather than a fixed puzzle, but this is not decided. Experiments 8.3–8.6 should each be switchable so the owner can compare. Don't remove the current fixed board.

### 8.3 A sacked town is a cost, not a defeat [EXPERIMENT]
In the fiction, a sacked town is a lost ally, not the end of the war. Variant: sacking costs the town (it becomes a stronghold), the campaign continues, and the season is scored by allies secured (with thresholds for victory). This lets you sacrifice a town to save strength or supplies. Keep the current instant-loss rule available.

### 8.4 A new colleague every year [EXPERIMENT]
Consuls were elected annually, so each campaign pairs you with a different co-consul with one defining flaw, expressed as a route rule. Candidates:
- **The glory-seeker** (current): nearest stronghold.
- **The greedy:** heads for depots when supplies are low, and sacks towns for plunder.
- **The coward:** avoids strongholds, retreats toward friendly ground, wastes days.
- **The vain:** marches to wherever is most visible, e.g. the centre of the map.
Every co-consul must stay fully deterministic and forecastable: the player must always see his exact route. Implement co-consuls as interchangeable route functions in `engine.js`, each with tests.

### 8.5 Splitting the army [EXPERIMENT]
Fabius's choice. At a cost (e.g. strength or supplies, or once per campaign), split the army: one half under you, one under him, each moving separately. His half follows his rule and can be destroyed or trapped. Possibly rejoin later. Design details are open; prototype the simplest version first.

### 8.6 Variety between campaigns [OPEN]
The board is identical every time. Candidates: generated layouts checked by a solver (must be winnable, ideally with more than one line), randomised depot or town positions, terrain sets per region. Nothing chosen.

### 8.7 Meta layer [OPEN, later]
Ideas only; don't build without owner sign-off:
- **The Senate between campaigns:** report your results, gain or lose standing, and influence who you're paired with next year.
- **The cursus honorum as progression:** a career of offices across a run of campaigns. Note that she already holds the highest regular office; the natural long arc is the sole command the Senate keeps not giving her (1.1).
- A possible shared world with the code-name-ARCHIMEDES game (a provincial governor in the same republic).

### 8.8 The Senate's credit [EXPERIMENT]
The Senate's record attributes outcomes the way the arrangement predicts. Towns secured on your days are credited to "the consuls" or to the command jointly. Losses on his days are recorded neutrally, without blame on him ("the town was lost"), or are attributed to the command as a whole. End-of-season dispatches thank him by name for energy, daring or zeal.

- Start as **presentation only**: the dispatch log and end-of-season text. It must not change any rule, score or win condition, so the solver results in section 5 stay valid.
- If it works, a later variant could tie it to the meta layer (8.7), e.g. Senate standing that grows from credited results, so that his share of the credit affects who you are paired with next year. Don't build that without owner sign-off.
- Write every line in the official voice of section 7. The text must never point out the unfairness; the player sees it by comparing the board with the record.
- Behind a switch, with the current neutral log still available.

### 8.9 Smaller ideas [OPEN]
- He leaves scorched ground behind him, so the board degrades over the season.
- Lock variants: a one-way pass, or a decoy that lures him toward a false target.
- Final title.

## 9. Development phases

Do them in order. Each phase ends with tests passing, a production build, and a short summary for the owner listing anything flagged [OPEN].

### Phase 1: Theme pass (no rule changes)
- Visual identity, map, army standard, towns, strongholds, depots, terrain; copy, guide and dispatch log in the consular voice; the co-consul named and characterised.
- His route shown as his orders; supplies-as-fuel made explicit (6.2).
- **Acceptance:** `engine.js` behaviour unchanged (existing tests pass untouched); every rule in section 5 is still visible and explained in fiction; works offline, in portrait, and with reduced motion.

### Phase 1b: The appointment (copy only, no rule changes)
Phase 1 shipped before the framing in section 1.1 was decided. Add it to the existing theme:
- An introduction (first launch and guide) that presents the appointment in the Senate's official voice.
- The player's consul given a name and portrait once the owner chooses (section 7), shown alongside Vellor's.
- Dispatches and records reviewed against section 7: she/her for the player's consul, identical formality for both consuls, no commentary.
- **Acceptance:** as Phase 1. `engine.js` unchanged, all tests pass, save format unchanged.

### Phase 2: Measurement tooling
- A solver over `engine.js` (the state space is small enough for exhaustive search) that reports winnability, number of winning states and earliest win. It is reused to validate every later variant and generated board.

### Phase 3: Experiments
- 8.3, 8.4 and 8.5, each behind a switch, with tests, and solver results reported for each.
- 8.8 (the Senate's credit), presentation only, behind a switch.

### Phase 4: Variety and meta [OPEN until the owner chooses]
- Whatever the owner picks from 8.6–8.8.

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
- No commentary on the appointment: no speeches, no characters explaining that it is unfair, no in-game text calling it sexism (section 1.1). The arrangement makes the point.
