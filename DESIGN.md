# CASTOR (Adversarial Symbiosis): design notes

Living brainstorm doc.

## Pitch
You share one vessel with a hostile automaton. On your turn you steer it toward the score nodes. On its turn it drives the same vessel toward the nearest scar, and any score node it touches is corrupted.

## Theme (working): two consuls, one army
You are the cautious consul of a Roman-style republic. You share one army with a glory-hungry co-consul, and you take turns commanding it, day by day.

**Historical basis:**
- The Roman Republic elected two consuls with equal authority, so neither could become a king. When both were with the same army, command had to be shared.
- **Cannae (216 BC):** Polybius and Livy report that the consuls Paullus (cautious) and Varro (aggressive) commanded on alternate days, and that Varro, on his day, chose to fight Hannibal, with disastrous results. Modern historians suspect the story was simplified to blame Varro, but the alternation is in the ancient sources.
- **The year before (217 BC):** the cautious dictator Fabius Maximus and his aggressive second-in-command Minucius were given equal authority. Minucius proposed alternating days. Fabius refused and split the army instead. Minucius led his half into a trap, and Fabius had to rescue him.
- Castor and Pollux were Roman patron gods with a temple in the Forum, so the repo name fits.

| Mechanic | Fiction |
|---|---|
| The vessel | The army you share |
| You | The cautious consul |
| The automaton | Your co-consul. On his days he marches toward the nearest enemy stronghold |
| Your turn / its turn | Alternating days of command |
| Energy | **Supplies.** Whatever you leave in the camp, he uses to march further |
| Step | Marching a day |
| Lock | Garrisoning a pass or burning a bridge, so his route has to go around |
| Score nodes | Towns to win over as allies |
| Corruption | He marches through a town and sacks it, turning it hostile |
| Scars | Enemy strongholds. Marching into one bleeds the army (integrity) |
| Chargers | Allied granaries and depots |
| 12 turns | One campaign season |

**Why it fits:** it explains the strangest rule, that your unspent energy fuels the enemy. Lock reads as plain generalship. The board stays small, but the frame is grand strategy.

**Where it points:**
- A sacked town is a lost ally, not the end of the war. That argues for making corruption a cost rather than an instant loss.
- "His character" is the natural home for an automaton with a personality: he chases glory, raids depots when supplies run low, avoids a fight he can't win.
- **Splitting the army** (Fabius's choice): a possible mechanic. At some cost, split the vessel in two, one half under each consul, with consequences when his half walks into a trap.
- The theme leans toward the replayable strategy version rather than a pure puzzle.
- **Setting: quasi-Roman.** A fictional republic with a strong Roman flavour (consuls, senate, legions, allied towns), free to invent names, enemies and events while staying recognisable.

**Quasi-Roman ideas:**
- **A new colleague every year.** Consuls are elected annually, so each campaign pairs you with a different co-consul with his own traits (reckless, greedy, cowardly, vain). That gives the automaton a personality and the game variety between runs.
- **The Senate between campaigns.** A light meta layer: report your results, gain or lose standing, and influence who you get paired with next year (or who stands against you).
- **The cursus honorum as progression.** Climb the offices of a Roman career across a run of campaigns.

**Series tone:** CASTOR and HERMES share a tone worth keeping as a signature for the themed games: grand strategy seen from an odd, slightly absurd angle, played straight. In HERMES you don't fight the war, you sell ale to the raiders and collect their weapons. In CASTOR you don't command the army, you share it with an idiot and take turns. The humour comes from the system, which is true to how power actually works, not from jokes. And the player is the one sane person inside a ridiculous arrangement.

## Core loop
- 5×5 grid with walls, 4 score nodes, chargers and scars.
- On your turn, spend energy: **Step** (1) to a neighbour, or **Lock** (2) a cell so the automaton can't path through it this turn.
- **Hand off:** the automaton gains energy and walks the shortest path to the nearest scar, corrupting any score node it enters (it becomes a scar). Entering a scar costs 2 integrity.
- Win by collecting all 4 score nodes (12) by turn 12. Lose if integrity hits 0, any score node is corrupted (it becomes a scar), or turn 12 ends first.

## What's interesting
- **Shared control** is a strong hook: the board state you leave behind is the automaton's starting point. You are always setting up its turn.
- Its path is fully forecast, so the puzzle is "arrange the world so its greed helps me".
- **Lock** is a good tool: spending energy to reroute the enemy instead of moving yourself.
- Winnable but tight: 225 winning states out of ~95k, earliest win on turn 7.

## What isn't working yet
- Single fixed layout and fully deterministic, so once solved, it's solved.
- The automaton has a single, simple rule (nearest scar). There's not much to learn about it beyond that.

## Ideas
- More layouts (generated and solver-checked, as with MÖBIUS) or a small random component (where the chargers sit).
- Give the automaton a second drive to play against, e.g. it also wants chargers when low on energy, or it hunts *you* when integrity is high.
- Let the automaton leave scars behind it, so the board degrades over the run.
- Lock variants: a one-way door, or a decoy scar.

## Open questions
- Puzzle (fixed levels) or roguelite (random boards, longer run)? The core works for either.
