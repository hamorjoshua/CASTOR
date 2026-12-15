# CASTOR (Adversarial Symbiosis): design notes

Living brainstorm doc.

## Pitch
You share one vessel with a hostile automaton. On your turn you steer it toward the score nodes. On its turn it drives the same vessel toward the nearest scar, and any score node it touches is corrupted.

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
