# Bomb Squad — Design Specification

- **Project:** CangsPlayground (ESL Speaking Club)
- **Date:** 2026-12-01
- **Status:** Gameplay decisions agreed; implementation design proposed, pending review
- **Target path:** `docs/superpowers/specs/2026-12-01-bomb-squad-design.md`
- **Scope:** MVP for in-person multiplayer play with individual phones, a host, and a projector.

## 1. Purpose and design principles

Bomb Squad is a cooperative, fictional bomb-themed puzzle game with competition between teams. One Defuser operates a virtual panel; Specialized Experts hold private instructions. Teams must exchange information verbally in English to solve independent puzzles before time or strikes run out.

The game should reward clear descriptions, questions, confirmation, directions, and conditional language rather than English fluency alone. Every Expert has at least one assigned module. Players can volunteer for the Defuser role before every bomb. The app enforces information and action permissions, not physical restrictions on hearing or sight. No equipment, voice recording, speech recognition, chat, ping, automated hints, or real-world bomb/chemical knowledge is required. All mechanics are fictional abstract puzzles.

### Scope boundaries

MVP includes five module types, three difficulty levels, rule variants, independent team progression, partial scoring, host setup and interventions, reconnect, and late join. Excluded: cross-module dependencies, shared manuals, dynamic assistance during normal play, automated branch selection, hint systems, AI-generated live puzzles, and additional module types. Advanced analytics, language proficiency grading, and remote voice infrastructure are not required.

### Status convention

Sections 2–10 consolidate the agreed gameplay and earlier proposed defaults accepted during discussion. Details labeled **Implementation proposal** or listed in section 13 resolve remaining ambiguities for review; they are not additional confirmed user requirements. Numeric puzzle difficulty, time budgets, and complexity weights require playtesting.

## 2. Host configuration

All settings are set before session start and are immutable during normal play. Host interventions are separate from configuration changes.

| Setting | Allowed values / behavior | Default |
|---|---|---|
| Minimum team size | Integer 2–8 | 3 |
| Maximum team size | Integer 2–8; >= minimum | 5 |
| Difficulty mode | Progressive, Easy only, Medium only, Hard only | Progressive |
| Session mode | Fixed bomb count, Fixed session duration, Endless | Fixed bomb count |
| Bomb count | Positive integer; visible for fixed count | 5 |
| Session duration | Positive duration; visible for fixed duration | 30 minutes |
| Failure penalty | Strike only, Strike + reset, Adaptive | Strike only |
| Maximum strikes | Positive integer | 3 |
| Module pool | Nonempty subset of five available types | All enabled |
| Easy base timer | Configurable duration | 360 seconds |
| Medium base timer | Configurable duration | 420 seconds |
| Hard base timer | Configurable duration | 480 seconds |
| Extra module time | Nonnegative duration | 60 seconds |

**Implementation proposal:** use 30-second increments for base timers, range 60–1800 seconds; extra module time 0–300 seconds in 30-second increments. Suggested UI bounds: 1–20 bombs, session 5–120 minutes, 1–10 strikes. Validate on the server; these bounds are not yet approved. Show dependent fields only when relevant. Put penalty and timer overrides in Advanced Settings; offer reset to defaults. Prevent start with invalid team size settings, no enabled module types, or a pool that cannot produce valid puzzles at every reachable difficulty. Explain errors clearly.

## 3. Teams and roles

### 3.1 Team assignment

Host-configurable team size; default 3–5, supported 2–8. Exactly one Defuser per active bomb, all other rostered players Experts. Automatic assignment balances team headcounts; host can override assignments. Preserve the room's existing player identity and team/lobby conventions where possible.

**Implementation proposal:** at session start, partition players into eligible teams with sizes differing by at most one where feasible; if no valid partition exists, show the host the remainder and permit waiting or an explicit minimum-size override (never fewer than two). Do not silently exceed the maximum. Lock Team, Create Team, and reserved destination are optional management features proposed for review, not essential MVP requirements. A newly created team during a session starts at bomb #1 with zero points if enabled; consider disabling mid-session team creation in ranked play to simplify fairness.

### 3.2 Defuser selection

Before every bomb, including the first, open a 10-second volunteer phase. Players can volunteer or withdraw until the deadline. At close, lock the roster, remove ineligible entries, and select server-side: no volunteers -> uniform random eligible roster member; one -> select directly; multiple -> uniform random volunteer. The previous Defuser may volunteer again; no fairness weighting. Then generate the bomb, assign Experts, reveal roles for five seconds, and start automatically. No ready check. Do not expose puzzle data or manuals during role reveal.

### 3.3 Dynamic module count and timers

| Difficulty | Base modules | Base time |
|---|---:|---:|
| Easy | 3 | 360 s |
| Medium | 4 | 420 s |
| Hard | 5 | 480 s |

```
expertCount = rosterSize - 1
moduleCount = max(baseModuleCount[difficulty], expertCount)
extraModules = moduleCount - baseModuleCount[difficulty]
bombDuration = baseTimer[difficulty] + extraModules * extraModuleTime
```

A team of six has five Experts: even with Medium's four base modules, it gets five modules and 480 seconds with defaults. A team of eight has seven modules at every difficulty, 600 seconds with defaults. Multiple instances of a type are allowed, so five types do not cap the module count. Recompute only before a new bomb; do not change timer or count during a bomb. Maximum points stay fixed by difficulty.

### 3.4 Specialized, balanced, fixed assignment

Every Expert receives at least one instance. Module counts per Expert differ by at most one. Among assignments satisfying these constraints, minimize disparity in sum of per-variant `complexityScore`; break equivalent choices randomly. Assignments remain fixed for the entire bomb except explicit host intervention for a departed player. Finished Experts may discuss strategy verbally but cannot gain other manuals during normal play. Reassign at the next bomb. An instance, not a module type, is the unit of ownership.

**Implementation proposal:** enumerate balanced partitions for MVP (at most seven modules/Experts under agreed defaults), minimizing max load minus min load, then sum of squared load deviations. Seeded tie-breaking can aid test reproducibility. Start with ordinal estimated complexity weights based on interaction count, rule branches, information burden and spatial/arithmetic demand; calibrate after playtests. Do not use complexity as a score multiplier.

## 4. Session and bomb lifecycle

Each team progresses independently, with separate timers, results and bomb indices. Progressive difficulty is based on bombs attempted by that team: #1–2 Easy, #3–4 Medium, #5 onward Hard. A failed bomb counts as an attempt. Fixed difficulty overrides progression. New players inherit team progression and cumulative score.

```
CHECK_TEAM_SIZE -> WAITING_FOR_PLAYERS (if needed)
                -> VOLUNTEER (10s)
                -> LOCK_ROSTER / SELECT / GENERATE / ASSIGN
                -> ROLE_REVEAL (5s)
                -> DEFUSING (automatic start)
                -> RESULT (DEFUSED or EXPLODED)
                -> NEXT_BOMB (manual, previous Defuser only)
                -> CHECK_TEAM_SIZE
                -> FINISHED (when session condition is met)
```

The session can terminate from any phase. Host may force continuation from Result. Only the prior Defuser has Next Bomb; Experts see a waiting message. Results remain visible without a timeout. Final bomb has no Next Bomb action; transition to team summary. A solved module stays locked. Timer continues when switching modules or when the app is backgrounded or disconnected.

| Session mode | Completion |
|---|---|
| Fixed bomb count | Every team finishes its configured count, including failures; host can end early. Finished teams wait for other teams. |
| Fixed duration | One shared session timer; it runs during volunteer, reveal, results and waiting. At deadline stop all teams; unfinished bomb becomes INCOMPLETE. |
| Endless | Continue until host ends session. |

**Implementation proposal — termination policy:** an INCOMPLETE bomb caused by session deadline or host ending early contributes zero new points, consistent with the earlier incomplete rule; partial points apply to EXPLODED bombs only. Keep previous results and mark unfinished separately, without counting it as defused or exploded. Disbanded teams retain prior finalized points. This rule needs explicit review because partial scoring was adopted after the original incomplete decision.

**Implementation proposal — atomic timing:** use server time and authoritative deadlines. Reject gameplay actions at or after a deadline. Process a valid pre-deadline final action atomically; exactly one terminal outcome may be committed. If the session and bomb deadlines coincide, session termination takes priority. Avoid starting a new bomb after session end. No bomb time runs during volunteer, reveal or result.

## 5. Shared gameplay rules

- Defuser sees all module previews, current state, step progress and interactive detail; no manuals, internal rule IDs that encode answers, or solution data.
- Parallel modules are open from start and independent. Free Switching preserves all committed progress and local draft state. No timer pause or strike for navigation. Multiple instances have stable visible labels (e.g., Keypad #1, Keypad #2).
- Experts see all their assigned manuals at all times during defusing, even when inactive. They may navigate freely, read ahead, and propose priorities verbally. Only their own module progress (not actual input or puzzle state) is shared, together with bomb timer and global strikes.
- Manual presentation: decision trees by default, with tables, diagrams and supplementary English text when helpful. Useful Phrases are language scaffolding, not solution hints. No automatic branch selection or answer revelation.
- Voice-only means in-person speech. The app provides no inter-player text or ping channel and does not attempt to enforce spoken English electronically.
- A correct action updates state immediately for instant-validation modules. An invalid gameplay choice costs one strike; malformed, unauthorized, stale, duplicate, or out-of-phase requests do not cost strikes.
- At maximum strikes or bomb timeout, the bomb explodes. At all modules solved before the deadline and strike limit, it is defused. Server rejects actions after finalization.

### 5.1 Failure policies

| Policy | First wrong action | Later wrong action |
|---|---|---|
| Strike only | +1 strike; preserve last valid state | Same |
| Strike + reset | +1 strike; regenerate that instance | Same |
| Adaptive | +1 strike; preserve state | From second wrong action on the same instance, +1 strike and regenerate |

Strikes are global. Per-instance error counter survives reset. Reset preserves instance ID, type, difficulty, owner, other modules, timer and global strikes, but increments revision and replaces puzzle/manual/progress. If strike limit is reached, finalize explosion instead of generating a replacement. Manual refresh and puzzle refresh must be atomic; notify both role views without leaking state. In Strike Only, failed inputs never advance or destroy valid progress. Submit modules retain editable drafts but do not expose which ingredients are correct. Solved modules are locked against further actions.

### 5.2 Progress and feedback

Show completed steps, current step, remaining steps and a short error banner on the Defuser UI. Mark already-completed controls where repetition is not allowed; repeated operations are allowed only for variants that explicitly require them. Shared Expert progress includes status, counts, timer, strikes and reset notification, not actual symbols, colors, moves or draft amounts. No correct-answer feedback. For variable-length maze paths, use moves made and destination reached rather than exposing optimal path length or a misleading fixed step count (implementation proposal). For Submit modules, use not started/in progress/solved and submission status, not per-ingredient correctness.

## 6. Puzzle engine and module pool

Use pre-authored rule-based variants, not live AI. Select enabled module types and difficulty-compatible variants; randomize inputs with server-controlled seeds. Generate matching public puzzle state, private manual and server-only solution/validator from one rule definition. Validate solvability before exposure. Unique configurations per team; avoid repeated variants/configurations within a bomb where feasible and repeated puzzles within a team session. Allow reuse if a narrow host pool makes uniqueness impossible, but never produce invalid puzzles. Different teams should receive comparable challenge budgets, not identical answers.

**Implementation proposal:** choose distinct types before repeats when available; if repeats are necessary, prefer distinct variant/configuration fingerprints. Use bounded retries, then a validated fallback fixture; if unavailable, report generation failure to host rather than silently weakening difficulty or starting an invalid bomb. Generate before Role Reveal so timer does not start while content is unavailable. Target 3–5 variants per module type for first MVP, each parameterized across all three difficulty levels where possible (the conversation also mentioned 3–5 per difficulty; see section 13 for clarification).

### 6.1 Module registry contract (conceptual, not repository-specific code)

```ts
type Difficulty = 'easy' | 'medium' | 'hard';
type ValidationMode = 'instant' | 'submit';
interface ModuleDefinition {
  type: string;
  validationMode: ValidationMode;
  generate(input: { difficulty: Difficulty; seed: string }): GeneratedModule;
  validateGenerated(module: GeneratedModule): boolean;
  applyAction(module: GeneratedModule, action: unknown): ActionResult;
  projectDefuser(module: GeneratedModule): unknown;
  projectExpert(module: GeneratedModule): unknown;
}
```

Each instance has stable ID, variant, revision, owner ID, difficulty, complexity, private state, valid progress, error count and status. Validation returns correct/incomplete/solved, wrong, or rejected (no strike). Render manuals from typed content sections (decision tree nodes/edges, table rows, diagram data, text, useful phrases). Keep all answer-bearing data out of general state snapshots, logs exposed to clients, and projector payloads.

## 7. MVP module specifications

The following are abstract game rules and illustrative variant families, not real-world technical instructions. Final variant content should be checked for language clarity, uniqueness and difficulty.

### 7.1 Wire Cutting — virtual colored strips

Defuser sees numbered colored strips in a fixed top-to-bottom arrangement, with intact/completed states. Expert receives a decision tree selecting strips by color, order, or counts. Goal is to select multiple virtual strips in exact order; correct selections remain visibly completed. Incorrect choice leaves strip intact under Strike Only.

| Difficulty | Strip count | Required selections | Rule behavior |
|---|---:|---:|---|
| Easy | 3–4 | 2 | Static, original arrangement |
| Medium | 4–5 | 3 | Static and/or remaining-strip rules |
| Hard | 5–6 | 4 | Primarily dynamic |

Variant families: color priority, position priority, count comparison, adjacency/order, remaining-strip filtering. Every branch must resolve exactly one intact strip; never require selecting a completed strip. Static rules explicitly reference the original arrangement; dynamic rules explicitly reference remaining strips. Original position numbers never change. Generator simulates every expected step, checks target existence/uniqueness and verifies the required number of distinct selections.

Validation: instant per selection; completed strips disabled; preserve prior correct steps. Manual: decision tree with optional table. Speaking focus: first/last, above/below, exactly, remaining, ordinal numbers. Preview: colored strips with state and progress, using both color and labels/patterns.

### 7.2 Keypad — symbol sequence

Defuser sees uniquely identifiable symbols arranged in a small grid. Expert uses conditional rules or ordering tables. Goal: press each required symbol in the correct sequence. Correct steps and completed symbols remain visually marked; completed symbols cannot be pressed again in this MVP.

| Difficulty | Symbols / steps | Behavior |
|---|---|---|
| Easy | 3–4 | Static arrangement |
| Medium | 4–5 | Some variants shuffle after correct inputs |
| Hard | 5–6 | Primarily dynamic arrangements |

Variant families: symbol presence, position-based ordering, relative location, priority table, dynamic rearrangement. Rules must explicitly distinguish original/current grid and unused symbols. Generate unique symbol IDs and deterministic post-correct-step layouts. If completed symbols move, their completion marker moves with their identity. Wrong input never triggers shuffle under Strike Only. Validate by simulating all expected actions and ensuring each rule has a unique eligible result.

Validation: instant. Manual: decision tree + table, optional symbol glossary. Speaking focus: corners, rows, shapes, relative position and confirmation. Preview: current grid and completed markers.

### 7.3 Battery Sequence — fictional indicator panel

Defuser sees virtual batteries/indicator units identified by letter, color and lit/unlit indicators, plus activation controls. Expert uses a state lookup table and decision tree to direct the next action. Unlike Keypad, state counts and activation status matter, not just symbol order. No real electrical procedures.

| Difficulty | Units | Steps | Behavior |
|---|---:|---:|---|
| Easy | 2–3 | 2–3 | Static indicators |
| Medium | 3–4 | 3–4 | Some dynamic indicator changes |
| Hard | 4–5 | 4–6 | Primarily dynamic |

Variant families: indicator count, color priority, active/inactive status, conditional comparisons, dynamic state transitions. Define deterministic transitions and tie-breakers in manual; no ambiguous max/min count. If step count exceeds number of units, variant must allow explicit repeated/toggle actions with distinct step history rather than treating every activated unit as permanently disabled. Otherwise cap steps at unit count. **Implementation proposal:** activation-only variants for Easy/Medium; Hard may include explicit deactivate/reactivate variants. Validate the transition sequence and ensure at least one eligible action at each step, exactly one where required.

Validation: instant; incorrect actions do not change valid state. Manual: table + decision tree. Speaking focus: on/off, more/fewer, highest/lowest, active/inactive. Preview: units and indicator status, progress.

### 7.4 Maze Navigation — split-information grid

Defuser sees coordinates, current position, goal, special blocked edges/unsafe cells, controls and visited path, but not ordinary walls. Expert sees ordinary wall topology, coordinates and movement rules, not current position, destination, path or actual special-obstacle placement. Both must exchange spatial information. **Implementation proposal:** special obstacles are static impassable edges/cells for the MVP; no key collection or separate door-unlock system unless explicitly designed later.

| Difficulty | Grid | Target shortest feasible path | Obstacles |
|---|---|---:|---|
| Easy | 4x4 | 4–6 moves | Ordinary walls |
| Medium | 5x5 | 7–10 moves | Walls + special blocked edges |
| Hard | 6x6 | 11–16 moves | Walls + blocked edges + unsafe cells |

Variant families: single corridor, branching paths, alternate routes, blocked-edge detours, unsafe-cell avoidance. Generate a connected-enough grid and verify at least one safe path from start to goal via graph search after removing all blocked/unsafe edges/cells. Target path length is a generation constraint, not a mandatory exact route. Multiple safe routes are allowed; every legal move is valid, including backtracking. Illegal moves (wall, boundary, special blocked edge, unsafe cell) cost one strike and do not move the player. Reach goal to solve. Do not mark the optimal route. Expert's diagram may include legend but not hidden obstacle placements.

Validation: instant. Manual: zoomable grid diagram with coordinate legend. Speaking focus: directions, coordinates, distance, route alternatives. Preview: Defuser-visible grid and current position only. Shared progress: status and move count, no coordinates/path (proposed exception to fixed-step counters).

### 7.5 Chemical Mixer — fictional colored token recipe

Defuser sees virtual colored liquid-like tokens in labeled containers, abstract symbols and available game-unit quantities. Expert uses a decision tree to identify a recipe and a table for order and amounts. No real substances or real chemical formulas. Goal: create the exact ordered list of fictional token additions and submit.

| Difficulty | Containers | Required entries | Rules |
|---|---:|---:|---|
| Easy | 2–3 | 2 | Simple identification, integer amounts |
| Medium | 3–4 | 3 | Color/symbol comparisons and simple ratios |
| Hard | 4–5 | 4 | Multiple conditions and arithmetic relationships |

Variant families: color matching, symbol identification, quantity comparison, ratio mixing, conditional recipe. Use integer game units, positive quantities, sufficient virtual inventory, clear rounding rules (prefer exact integer arithmetic). Recipe selection must be unambiguous. Generate recipe and decoys; verify that all required entries are possible within inventory and UI step sizes. **Implementation proposal:** use an editable ordered draft with add/remove/reorder/change amount; duplicate entries permitted only when variant allows them. Draft persists through navigation and reconnect. Do not deduct real or irreversible inventory until valid submit; calculate remaining virtual stock from draft.

Validation: Submit only, all-or-nothing for that module. Wrong recipe incurs one strike regardless of number of incorrect entries, keeps editable draft under Strike Only, and provides no component-level correctness. Invalid draft format/amounts beyond available stock are blocked without strike. Correct submission solves module. Manual: decision tree + recipe table. Speaking focus: quantities, comparisons, twice/half, first/then/finally. Preview: container identities and draft count without exposing recipe.

## 8. Scoring and leaderboard

| Difficulty | Max module points M | Completion bonus C | Max time bonus T | Max bomb score | Strike penalty |
|---|---:|---:|---:|---:|---:|
| Easy | 100 | 50 | 50 | 200 | 25 |
| Medium | 200 | 100 | 100 | 400 | 25 |
| Hard | 300 | 150 | 150 | 600 | 25 |

```
modulePoints = floor(M * solvedModuleCount / totalModuleCount)
completionBonus = outcome == DEFUSED ? C : 0
timeBonus = outcome == DEFUSED ? floor(T * remainingTime / actualBombDuration) : 0
bombScore = max(0, modulePoints + completionBonus + timeBonus - 25 * strikes)
teamScore = sum(finalizedBombScores)
```

Use actual adaptive bomb duration and authoritative remaining time, excluding host-paused time. Clamp remaining time to [0, actualBombDuration]. Calculate once at finalization; a duplicate result event cannot add points again. INCOMPLETE treatment is proposed in section 4. No points for partially completed steps within unsolved modules. A failed bomb still counts toward progression and fixed bomb count.

Examples: Medium, four modules, all solved, half the time remaining, one strike: 200 + 100 + 50 - 25 = 325. Medium, three of four solved, two strikes and timeout: 150 - 50 = 100. Medium, one of four solved, three strikes: max(0, 50 - 75) = 0. Easy, four modules, three solved, no strikes and timeout: 75.

Rank by total score descending, then defused count descending, then sum of elapsed active time for successfully defused bombs ascending. **Implementation proposal:** if all tie-breakers match, show shared rank; use stable team ID only for display ordering. Show live leaderboard as provisional until session ends; update cumulative score only on finalization. Fixed-duration mode intentionally favors teams completing more attempts; fixed-count mode offers equal attempt counts. No normalization by team size beyond fixed score cap and adaptive timer. Fairness requires playtesting across team sizes and variant mixes.

## 9. Multiplayer resilience and host controls

### 9.1 Disconnect and reconnect

Keep running by default. A temporary disconnect does not remove membership, relinquish role, reset progress or pause timers. Reconnect with existing room/player identity restores current authorized view, role, module state, manual revisions and deadlines. If the bomb ended in the meantime, return result/current phase rather than reopening it. No new participant may claim a disconnected identity.

### 9.2 Host intervention

Host can pause/resume a team, pause/resume all (including session timer), replace Defuser, reassign a departed Expert's modules, force Next Bomb from results and end session. These are exceptional recovery actions, not normal dynamic assistance. Require host authorization and audit the action. Do not erase strikes, score or completed steps.

**Implementation proposal — pause semantics:** team pause freezes that team's current phase deadline and active bomb time, blocks gameplay and phase advancement; session timer continues unless global pause is active. Global pause freezes all phase deadlines and session deadline. Model nested pause reasons independently to avoid double-adding paused time or resuming a team paused before Pause All. On resume, rebuild deadlines from remaining durations. Do not allow individual players to pause. If shared session time expires while a team is paused, apply INCOMPLETE policy. Show clear paused status and reason.

**Implementation proposal — role replacement:** prefer restoring disconnected Defuser or an eligible roster member without knowledge of unfinished manuals. Since every Expert has an assigned manual, a clean replacement may be impossible. Require explicit host confirmation acknowledging information leakage when necessary; do not claim previously read knowledge can be revoked. Atomically revoke old permissions, transfer Defuser role, redistribute any orphaned unfinished manuals to remaining Experts, and retain all progress/timer/strikes. If fewer than two participating members remain, host may end the bomb as INCOMPLETE and wait/disband rather than enable solo play. Host may also reassign individual orphaned modules without changing Defuser. Role changes invalidate old action tokens/revisions. If previous Defuser disconnects on Result, host can force Next Bomb. Do not grant a newcomer access mid-bomb; exceptions are limited to already rostered players and host recovery.

### 9.3 Late join and team assignment

New room members may join Bomb Squad at session start or during a team's open Volunteer Phase only. Result, reveal, defusing, paused, and finished phases do not admit new members. A reconnect is not a late join. A waiting player sees queue status and no private puzzle/manual data.

Automatic assignment: among eligible, unlocked, non-full teams currently volunteering, choose smallest roster, random on ties. If none, queue until an eligible phase opens or next session. Host may choose destination and override automatic assignment, subject to phase and capacity limits. Moves between existing teams occur only at a safe boundary; a team roster locked for a current bomb cannot lose or gain members through normal transfers. After roster locks, regenerate no current puzzle because of join requests. Late join does not extend the 10-second volunteer deadline. Players admitted before lock can volunteer and become Defuser. Team score and progression belong to the team and are not transferred with a player.

**Implementation proposal:** process waiting queue FIFO for auto assignment, host reservations take priority, and use atomic membership/capacity checks. A reservation is not admission and must be revalidated when the destination opens. To avoid deadlock with undersized teams, allow waiting players to be admitted to WAITING_FOR_PLAYERS as part of the transition into the next volunteer phase, not as active-bomb participants. Host-directed transfers should only commit when both source and destination are at safe boundaries; otherwise queue transfer for later. Define explicit leave versus temporary disconnect using existing room presence semantics.

### 9.4 Insufficient players

At next-bomb boundary, if roster size is below configured minimum, enter WAITING_FOR_PLAYERS, preserving all results. Host can add waiting player, transfer eligible member, allow continuation with at least two, or disband team retaining previous points. When minimum is satisfied, automatically open volunteer phase. Recalculate module count/timer/assignment before next bomb. **Implementation proposal:** minimum override applies to the upcoming bomb only; reevaluate next boundary. If roster drops below minimum during an open volunteer phase, return to waiting unless host overrides; do not start an invalid bomb. A disbanded team is terminal for that session and does not block fixed-count session completion.

## 10. UI/UX requirements

Design mobile-first, readable on narrow phones, with clear touch targets, contrast, labels/patterns in addition to colors, and optional reduced motion. Use English in game-facing text; keep existing localization conventions if present. Timer and strikes should remain visible during gameplay. Avoid relying on sound or animation for essential status.

| Surface | Required content / interactions |
|---|---|
| Host setup | All section 2 settings, validation, conditional inputs, team review, start |
| Waiting player | Queue/connection status, destination if assigned, no private data |
| Volunteer | Countdown, volunteer/withdraw, roster and own selection status |
| Role reveal | Role and assigned module names; five-second countdown; no answer data |
| Defuser overview | Bomb index, difficulty, timer, strikes, total solved count, full previews, instance labels, open any module |
| Defuser detail | Interactive controls, completed/current steps, progress, error/reset feedback, return to overview |
| Expert | Assigned manual list, own module status/step counts, timer, strikes, decision trees/tables/diagrams, Useful Phrases, reset notification |
| Result | DEFUSED/BOOM, difficulty, solved count, time/strikes, full score breakdown and cumulative score; Next Bomb only for previous Defuser when eligible |
| Team summary | Attempts, defused/exploded/incomplete, finalized points, waiting for others if applicable |
| Projector | Live rank, team names, current bomb/difficulty, solved bomb count, score, phase; global time if applicable; final leaderboard |
| Host dashboard | Team sizes, connection/phase/timer status, waiting queue, override assignments and intervention controls |

Full Preview means meaningful actual puzzle preview, not name-only cards. No manual or answer appears in Defuser or public views. Expert trees support pan/zoom/expand, readable YES/NO labels, optional tables/diagrams and retained viewing location while switching manuals (reset viewing state if the manual revision changes). No interactive logic that calculates the correct branch. Correct-step history stays visible after wrong input and after navigation. A visual error banner may clear after roughly one second but progress remains. The projector does not display puzzle states or instructions, preventing accidental disclosure across teams.

## 11. Proposed technical architecture and integration

This section is a conceptual implementation direction, not a verified repository patch. Follow the current CangsPlayground GameModule/registry, room identity, transport, routing, host controls, view-projection and styling conventions after inspecting the current checkout. Earlier discussion referenced existing private viewer state and timers; confirm actual interfaces before coding. Do not introduce a parallel room system unless existing architecture cannot support the requirements.

### 11.1 Domain model

- Session: ID, settings, start/end status, session deadline/remaining duration, teams, waiting queue, global pause state.
- Team: stable ID, roster, current phase, phase deadline, bomb index, volunteers, Defuser ID, assignments, current bomb, finalized results, cumulative points, team pause state and optional minimum override.
- Bomb: ID, difficulty, seed, actual duration, server deadline, strikes, module instances, terminal outcome, finalized score. Active UI module selection is optional presentation state, not a gate for Expert manual access.
- Module: instance ID, variant/type, revision, owner, private puzzle state, manual representation, validator/solution, progress, error count, status, complexity estimate.
- Result: immutable bomb ID, outcome, solved count/total, strikes, elapsed/remaining time, scoring breakdown and team score after finalization.

### 11.2 Commands and events

Use the existing transport and action naming conventions; the following are logical actions, not required API names:

| Actor | Commands |
|---|---|
| Host | start/end session; assign/move/remove waiting or rostered player at legal boundaries; pause/resume team/all; replace Defuser; reassign module; force next; minimum override; disband |
| Player | volunteer/withdraw; open module/manual (local navigation unless server state needed); submit module action/draft; next bomb (previous Defuser only) |
| Server | close volunteer; reveal/start; expire bomb/session; finalize result; process eligible waiting players; publish viewer-specific state |

Validate session/team membership, role, phase, deadline, pause, bomb ID, module ID, revision and action schema before applying. For mutation requests, use a unique action ID and monotonic state revision or equivalent deduplication mechanism. Duplicate requests return prior outcome or current state without additional strike/score. Serialize competing team mutations; coordinate session end with team finalization. Timer callbacks must recheck current phase/deadline to ignore stale callbacks. Persist/reconstruct deadlines according to the repository's existing durability model; browser reconnect support is required, server-process restart recovery is a separate decision.

### 11.3 Information boundaries

Project server state into role-specific payloads. Never send full canonical puzzle object to a client and merely hide fields in UI. Defuser receives only puzzle controls, previews and own progress; Expert receives only assigned manuals and redacted progress; waiting users receive queue/public status; projector and host receive operational metadata without hidden answers unless a separate reviewed debug feature is introduced. Validate ownership on every request. Do not expose solution/seed/hidden state through logs, error messages, generated assets or client bundles when it would reveal answers. Use server-side validator; clients cannot award strikes or score.

## 12. Acceptance criteria and test plan

Use deterministic fixtures/seeds for unit tests and fake authoritative clocks for lifecycle tests. Add integration tests for viewer payloads and concurrent actions; add browser tests for host, multiple phones and projector using existing repo test conventions. These tests are proposed; none have been executed as part of this document.

| ID | Acceptance criterion |
|---|---|
| BS-01 | Defaults match section 2; invalid team ranges, empty pool and unavailable difficulty variants prevent start. |
| BS-02 | First and later volunteer phases last 10s; zero/one/multiple volunteers follow specified random rules; withdrawal and late join before lock work. |
| BS-03 | Role reveal lasts 5s; bomb starts without Ready; puzzle and manuals are not exposed early. |
| BS-04 | Team sizes 2–8 yield correct module counts, adaptive timers and at least one module per Expert; balanced count/complexity assignment obeys constraints. |
| BS-05 | Experts cannot access others' manuals; Defuser cannot access any manual; projector/waiting viewers cannot access puzzle data. Verify actual payloads, not only DOM. |
| BS-06 | All five modules generate valid puzzles across all reachable difficulties and enabled pool subsets; duplicate types have independent instances and identities. |
| BS-07 | Switch mid-module and return: correct steps, current state and editable draft persist; timer is not paused. |
| BS-08 | Wrong instant action adds exactly one strike, preserves prior correct progress for Strike Only and does not reveal solution. Repeated network request has no extra penalty. |
| BS-09 | Strike + Reset and Adaptive reset correct instance/manual atomically; error counter survives reset; other modules and timer unaffected. Maximum strike finalizes once. |
| BS-10 | Submit module allows draft edits without strike; wrong valid submit costs one strike; no ingredient correctness leaks; correct submission solves. |
| BS-11 | Maze generator guarantees a safe path; any legal route solves at goal; illegal move leaves position unchanged under Strike Only. |
| BS-12 | Expert sees redacted shared progress and reset updates but not actual actions, symbols, positions or draft. |
| BS-13 | Timeout and final valid action race produce exactly one outcome; no mutations after expiry/finalization; repeated Next Bomb creates at most one new attempt. |
| BS-14 | Partial score, completion/time bonus, penalty, floor and clamp match section 8; same difficulty cap for all team sizes; leaderboard tie-breaks deterministic. |
| BS-15 | Two teams progress independently, receive distinct puzzles when feasible, and progress Easy/Easy/Medium/Medium/Hard by own attempts. |
| BS-16 | Fixed count counts explosions; finished teams have no Next Bomb; fixed duration ends all teams; endless stops only by host/session termination. |
| BS-17 | Reconnect restores authorized current phase without extending timers; disconnect alone does not pause or delete role. |
| BS-18 | Host-only pause/resume and role/module recovery enforce permissions, preserve progress, and correctly handle nested pause/deadline cases. |
| BS-19 | Late join during volunteer only or session start; roster lock/capacity race safe; waiting player sees no private state; transfer cannot affect active bomb roster. |
| BS-20 | Below minimum enters waiting before next bomb; host override requires >=2; disband retains points and does not block completion. |
| BS-21 | Result stays until prior Defuser or host continues; session timer continues unless globally paused; no next attempt after session end. |
| BS-22 | Mobile layouts show actual previews, completed steps, clear error and reset states, accessible labels, manual diagrams and score breakdown without horizontal overflow except intentional diagram pan. |

Property tests: generate a broad deterministic seed sample per variant/difficulty, simulate all valid solution steps, ensure no dead-end/ambiguous branch, verify no invalid solution acceptance, and validate manual/validator parity. Maze may legitimately have multiple paths. For scoring, verify bounds and monotonicity with solved count, strikes and remaining time within a fixed outcome. For timers, test pause, reconnect, boundary events and session expiry during all phases.

Playtest with beginner/intermediate ESL speakers and teams of 2, 3, 4, 5 and 8. Observe speaking participation, waiting time, clarity of manuals, strikes caused by UI confusion versus communication, average solve time per variant, score distribution and Defuser overload. Tune timer defaults, complexity estimates and difficulty labels based on findings, not assumptions. No speech recording is required.

## 13. Review decisions and open issues

The following are explicit design proposals/ambiguities, not hidden assumptions. Review before implementation or record decisions in the implementation plan.

| Topic | Proposed resolution / remaining question |
|---|---|
| Variant count | Earlier MVP scope said 3–5 variants per type, later module tables said per difficulty. Prefer 3–5 parameterized variant families per type with meaningful Easy/Medium/Hard coverage; confirm expected content volume. |
| Incomplete bomb score | Zero new points on session deadline/host termination; partial points apply to EXPLODED. Confirm whether solved modules should instead count for INCOMPLETE. |
| Host numeric limits | Proposed timer/bomb-count/duration/strike ranges in section 2; confirm UX limits. |
| Maze progress | Move count/status instead of fixed step denominator; avoid revealing optimal distance. |
| Maze doors | Static special blocked edges for MVP; no door unlocking. |
| Battery repeated actions | Explicit toggle variants for Hard when steps exceed unit count; otherwise cap at unique units. |
| Chemical unit labels | Fictional game units rather than real-world chemical quantities; editable ordered draft. |
| Pause semantics | Team pause does not freeze global session timer; global pause freezes both and respects nested reasons. |
| Replacement | Host confirmation for unavoidable information leakage; no clean role switch guarantee. |
| Minimum override | Per upcoming bomb; recheck on next boundary. |
| Late join / waiting | Allow admission as transition into volunteer for undersized teams; FIFO and atomic roster lock. |
| Mid-session new teams | Optional proposed feature; prefer disable for ranked MVP until fairness policy agreed. |
| Team management extras | Lock Team/reservations optional; implement core host assignment and safe transfer first. |
| Complexity/fairness | Initial weights, generator challenge budgets, large team behavior, scoring and timer values need playtest. |
| Server restarts | Reconnect within running server required; durable process restart recovery depends on existing infrastructure. |
| Repo integration | Inspect current checkout before selecting concrete GameModule interfaces, file names, transport, timer scheduler and test harness. |

## 14. Delivery sequence

1. Review this specification and resolve section 13 decisions that affect scope or user-visible behavior.
2. Inspect current repository conventions and write an implementation plan at `docs/superpowers/plans/2026-12-01-bomb-squad-implementation.md`.
3. Implement server-side session/team lifecycle, role projections, timers, scoring and host controls with tests.
4. Implement module registry and five puzzle types with deterministic validators and manual generation; verify content and privacy tests.
5. Implement mobile Defuser/Expert flows, host setup/dashboard, queue, projector and results.
6. Integrate reconnect, late join, safe transfers and intervention edge cases; run full multi-client tests.
7. Playtest and tune before declaring the MVP balanced or production-ready.

This document is a design deliverable only. It does not claim that game code, UI, repository commits or tests have been created.
