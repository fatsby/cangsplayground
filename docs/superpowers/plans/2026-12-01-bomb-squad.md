# Bomb Squad Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a fictional, in-person team puzzle game with private roles, independent team progression, host controls and a public projector.

**Architecture:** Keep puzzle generation, validation, authoritative time and role-specific projections on the server in a game package integrated with the existing room/game system. Clients render authorized snapshots and send validated commands; no answer-bearing canonical state enters public bundles or payloads. Implement every represented interface against the approved HTML from the first UI task, integrated with existing shared-game, identity, routing and test conventions.

**Tech Stack:** TypeScript, Zod, Socket.IO, pnpm workspace, Vitest, React; Node >=22, pnpm 12.14.0. The shared-game contract and integration points below were inspected in this worktree through jCodeMunch.

**Spec:** `docs/superpowers/specs/2026-12-01-bomb-squad/2026-12-01-bomb-squad-design.md` and `docs/superpowers/specs/2026-12-01-bomb-squad/2026-12-01-bomb-squad-ui-ux-design.md`. At planning time these files exist only in the original checkout and must be brought into the implementation checkout before execution. UI spec supersedes the gameplay spec for approved host-only read-only Inspect and its explicitly settled UI decisions.

## Global Constraints

- Fictional abstract puzzles only; no real-world bomb or chemical instructions, microphone, recording, chat, hints or live AI generation. Game-facing copy is English.
- A team has 2–8 players, exactly one Defuser and at least one Expert; each Expert owns at least one module instance. Server filters every view and authorizes every command.
- Host configuration is immutable after start; interventions are distinct, authorized, audited actions. Normal switching, disconnects and settings do not pause a timer.
- Per-bomb volunteer 10 s, role reveal 5 s, automatic start; no puzzle/manual content before active phase. Server time, deadlines, serialization and idempotency determine outcomes.
- The approved HTML is binding for each represented screen, layout, typography, hierarchy, labels, colors, spacing, components, responsive behavior, states, motion and interaction from the first UI task. Do not substitute, reinterpret or redesign approved elements.

## Review Focus

1. Simultaneous expiry and final action, including coincident global deadline: one result; global deadline wins [Task 3].
2. Duplicate, stale, malformed or unauthorized action and reconnect after role replacement: no extra strike or leaked access [Tasks 4, 7].
3. Narrow pool or repeated type: generate valid independent instances or report failure, never silently downgrade [Task 5].
4. Team pause nested with global pause and session expiry while team paused: preserve independent clocks [Task 7].
5. Actual payloads, inspection authorization, old manual revision and projector reconnect: no hidden state or replayed announcement [Tasks 4, 9, 11].

## Decisions and execution gate

Before implementing a behavior that depends on it, obtain the relevant decision on incomplete scoring (proposal: zero), numeric host bounds, 3–5 parameterized variant families per type versus per difficulty, pause nesting, replacement information leakage, minimum override duration, waiting admission or optional mid-session team creation/locks/reservations. Each unresolved decision blocks only its dependent work; continue independent tasks. Proposed values are not approved requirements. Confirm whether restart recovery is needed before implementing that optional capability; reconnect to a running server is required. Playtest complexity weights, fairness, timers and difficulty. The visual design is approved; acceptance verifies fidelity, not a new approval round.

## Approved visual source and precedence

**Artifact:** `bomb-squad-ui-preview-v2.html`, `/home/cang/orca/workspaces/cangsplayground/bomb-squad-ui-preview/bomb-squad-ui-preview-v2.html`; SHA-256 `e4339bf4aed5f9849f77c53770be4c932ffccd132167ee96b228b0cd264da752`. The identical attachment in Orca Home Chat is named `bomb-squad-ui-preview-v2-avatars.html`. Before any UI task, copy this local artifact into a temporary location in the implementation worktree from that attachment or the specified checkout and run:

```sh
sha256sum /path/to/bomb-squad-ui-preview-v2.html
```

Proceed only when the output hash equals the pinned value; stop and obtain the exact attachment if it does not. The filename may differ for the attachment; compare bytes, not names. Keep the verified artifact available locally throughout implementation and screenshot review; do not depend on a public URL, v1 or an earlier v2. This planning assignment creates no copy.

The HTML is the visual and represented interaction source; Markdown specs govern gameplay, configuration, security/privacy, and screens or conditions absent from the mock. Mock data, names, IDs, solutions, embedded avatar assets, preview side-by-side role frames, Demo controls, timers and other prototype shortcuts are not production behavior. Never deliver an unauthorized simultaneous Defuser/Expert view. Assemble Teams is absent from the HTML but remains required by the spec: retain auto-balance, manual edits, validation and start flow, applying the approved host component system consistently; document this as an unmocked surface, not an invented approved screen.

When exact mock fidelity conflicts with a real rule or accessibility/security constraint, log the exact view, mock behavior, spec requirement and proposed resolution and obtain an explicit owner decision **before changing the approved part**; don't quietly reinterpret or require reapproval of the entire design. The owner has resolved the Maze boundary conflict: “Maze giữ theo HTML, khóa nút ở mép bàn.” This approved decision supersedes the gameplay spec's boundary-move strike rule: disable directions leading outside the grid; the corresponding keyboard input sends no move, and position, trail and strikes remain unchanged. The server safely rejects any out-of-grid request without changing state or adding a strike. Within-grid moves into a wall, blocked edge or forbidden cell remain subject to the gameplay rules, including a strike and unchanged position under Strike Only.

The approved summary's DEF/EXP contribution counts are consistent with UI spec §8.4: show times Defuser/Expert and assigned/solved module counts, without individual score, individual strikes, speaking time, ranking or blame. The approved settings label remains exactly `Timer audio (last 10 s)`; the enabled behavior includes the spec's 60- and 30-second warnings, 10–1 countdown and expiry cue, as already simulated by the HTML. Neither point requires owner review; seek an explicit owner decision only if proposing to change the approved label.

Reference details for implementation and visual comparisons: dark Field Case `#111318`/`#1A1D23`, panels `#242830`, amber `#FFBF47`, green `#22C55E`, red `#EF4444`, paper `#F5F3EE`; mono, system sans and condensed type stacks as specified in the HTML. Replicate the case, stencil bay numbers, hazard stripe, meaningful puzzle previews, LED timer, strike lamps, progress pips and fuse; Expert gets the paper manual beneath the same dark HUD. The HTML uses one-column bays below 360px, full-bleed sticky HUD/dock below 560px, and a single-column host grid with sidebar first below 900px; compare its exact CSS, not these notes alone. Projector uses a 16:9 ops wall with container-scaled ring gauges, team cards and final podium. Reproduce the represented settings, host light/dark themes, focus and reduced-motion states while preserving the spec's readability and privacy constraints.

Every authorized player name displayed anywhere uses the same lobby DiceBear `PlayerIdentity`/`PlayerAvatar` and saved `AvatarConfig`, defaulting to `seed: player.id`; key by ID, not name. Avatar is decorative (`alt=""`) beside the accessible name, while standalone avatar has an appropriate name; test long names, wrapping and responsive sizes. Do not expand identity visibility, use prototype assets/IDs, or substitute initials.

**Repository audit:** jCodeMunch indexed this worktree and confirmed `GameModule` and its shared-state hooks in `packages/core/src/game.ts`, server and web registries, `Lobby` routing, package scripts, and the `GameViews` contract. Do not build a parallel room system. The verified constraints below require explicit core changes, and their regression tests are part of Task 6 rather than an unspecified future audit.

**Integration constraints:** `Lobby.action` currently rejects an ungrouped player before invoking `onSharedAction`; `onSharedPlayerJoined` only fires for `wholeLobby` games and `wholeLobby` collapses the lobby into one group. Bomb Squad needs multiple teams and a waiting queue, so add a narrowly opt-in multi-group join/ungrouped-action capability; keep the existing behavior for all other games. `Lobby.join` currently reclaims an offline player by name without a token, contradicting the spec's identity guarantee: for an active Bomb Squad session disable name-based reclaim and require the existing authenticated token reconnect path, with a regression test that an attacker using the same name cannot obtain the role. Validate reconnect and token handling end-to-end before exposing private manuals.

`GameModule.onSharedAction` returns `Shared | null`; `GameAction` is `{ type: string; payload?: unknown }` and has no game-specific action ID. Put `{ actionId, bombId, moduleId, revision, ... }` in each mutating action payload, validate it with Zod, and keep bounded deduplication records in server shared state. `sharedDeadlines` returns `{ key, endsAt }[]`; `onSharedDeadline` handles a currently exported due deadline. The core settles due deadlines before shared actions; encode team/phase/revision in keys and put the session deadline first on ties. `sharedViewFor({ config, shared, viewer, viewerGroupId })` is the actual privacy boundary. Default host view is redacted; authorized Inspect may appear only in a targeted host response/view, never the projector.

## File map

| Path | Responsibility |
|---|---|
| `packages/games/bomb-squad/src/types.ts`, `config.ts` | Domain types, config schema and defaults |
| `packages/games/bomb-squad/src/lifecycle.ts`, `scoring.ts`, `teams.ts` | Authoritative phases, clocks, scoring, roster and assignment |
| `packages/games/bomb-squad/src/modules/registry.ts`, `wire.ts`, `keypad.ts`, `battery.ts`, `maze.ts`, `mixer.ts` | Typed generator/validator/projection contract and five fictional modules |
| `packages/games/bomb-squad/src/views.ts`, `logic.ts`, `index.ts` | Viewer projections, command dispatch and existing game registration adapter |
| `packages/games/bomb-squad/test/*.test.ts` | Deterministic domain, generator, projection and race tests |
| `packages/core/src/game.ts`, `apps/server/src/lobby/Lobby.ts` | Opt-in hooks for multi-group late join and waiting-player actions; secure token-only reclaim for active Bomb Squad; maintain other games' behavior |
| `apps/server/src/games/registry.ts`, `apps/server/package.json` | Register game module and workspace dependency |
| `apps/web/src/games/registry.ts`, `apps/web/package.json` | Register `./views` and workspace dependency |
| `packages/games/bomb-squad/src/views/index.tsx`, `player.tsx`, `host.tsx`, `projector.tsx`, `modules/*.tsx`, `bomb-squad.css` | Implement existing `GameViews` slots; add scoped subcomponents as needed |
| `apps/server/test/bomb-squad.test.ts`, `bomb-squad-socket.test.ts` | Lobby, scheduler, transport, reconnect and actual role payloads |
| `apps/web/test/bomb-squad-player.test.tsx`, `bomb-squad-host-projector.test.tsx` | Follow existing Werewolf component test location and fixtures |

For each task: write the named failing tests first, run the scoped Vitest command and confirm the intended failure; implement, rerun to green, then run affected existing suites. Scaffold package `@cangsplayground/game-bomb-squad` with `test: vitest run`, following the inspected Shark Tank package; use `pnpm --filter @cangsplayground/game-bomb-squad exec vitest run test/<file>.test.ts` once created. Existing scripts support `pnpm --filter @cangsplayground/server exec vitest run test/bomb-squad.test.ts test/bomb-squad-socket.test.ts`, `pnpm --filter @cangsplayground/web exec vitest run test/bomb-squad-player.test.tsx test/bomb-squad-host-projector.test.tsx`, and the corresponding `pnpm --filter @cangsplayground/server test` / `pnpm --filter @cangsplayground/web test`. These future files and commands have not been executed. Do not commit as part of this documentation assignment.

### Task 1: Configuration, team partition and assignment

**Files:** create `config.ts`, `teams.ts`, `types.ts`; test `test/config-teams.test.ts`; create package scaffold only after audit.

**Interfaces:** `validateConfig(input: unknown): ConfigResult`; `partitionTeams(playerIds: string[], min: number, max: number): PartitionResult`; `assignModules(experts: string[], modules: ModuleSummary[], rng: Rng): Assignment[]`. Define `Rng` as an injected seeded random source and `ModuleSummary` as instance ID plus complexity; adapters map these types to verified repository IDs.

- [ ] Test defaults: team 3–5, progressive, five bombs, 30 minutes, strike-only, three strikes, all five types, 360/420/480 s and 60 s extra. Reject invalid 2–8 range, min > max, empty pool and unavailable reachable difficulty; gate proposed numeric caps on approval.
- [ ] Test balanced partition with remainder, never exceed max or silently admit fewer than two; allow explicit host override. Test 2–8 roster sizes and at least one module per Expert, counts differing by at most one; minimize load range then squared deviations, with seeded random ties.
- [ ] Implement schema, partition and balanced assignment; run `test/config-teams.test.ts`. Expected: all cases pass; chosen weights remain playtest estimates.

### Task 2: Independent lifecycle and authoritative deadlines

**Files:** create `lifecycle.ts`; modify `types.ts`, `logic.ts`; test `test/lifecycle.test.ts`.

**Interfaces:** `advanceTeam(state: SessionState, teamId: string, now: number, rng: Rng): SessionState`; `teamDeadlines(state: SessionState): Deadline[]`; `applyCommand(state: SessionState, actor: Actor, command: Command, now: number): CommandResult`. Map these internal interfaces to verified scheduler and transport.

- [ ] Fake-clock tests: volunteer/withdraw through 10 s; choose uniformly from eligible volunteers or roster when none, lock roster, generate and reveal roles for 5 s, then auto-start; no early secret. Cover no/one/multiple volunteers, late join before lock, invalidated volunteer and previous Defuser volunteering again.
- [ ] Test progression by attempts Easy/Easy/Medium/Medium/Hard, fixed modes and independent teams; for each size 2–8 assert `max(base modules, size - 1)` and base time plus 60 s per extra at defaults. Include six-player Medium = 5 modules/480 s and eight-player all difficulties = 7/600 s.
- [ ] Test fixed-count failures count and finished teams wait, fixed-duration expires during every phase, endless ends by host, result persists until previous Defuser or host continues; stale timer callback and repeated Next cannot start two bombs.
- [ ] Implement transitions, deadline keys and current-phase rechecks; run `test/lifecycle.test.ts` with fake time. Expected: exactly one new attempt and no action after end.

### Task 3: Scoring, finalization and races

**Files:** create `scoring.ts`; modify `lifecycle.ts`; test `test/scoring.test.ts`, `test/races.test.ts`.

**Interfaces:** `scoreBomb(input: ScoreInput): ScoreBreakdown`; `finalizeBomb(state: SessionState, teamId: string, outcome: Outcome, now: number): SessionState`; `rankTeams(results: TeamTotals[]): RankedTeam[]`.

- [ ] Test `floor(M * solved / total) + (defused ? C + floor(T * clamp(remaining,0,duration)/duration) : 0) - 25 * strikes`, floored at zero, with `(M,C,T)` Easy `(100,50,50)`, Medium `(200,100,100)`, Hard `(300,150,150)`. Examples: Medium half-time/one strike = 325, 3/4 timeout/two strikes = 100, 1/4/three strikes = 0, Easy 3/4 timeout = 75.
- [ ] Test duplicate finalization does not change total; rank by points, defused count, then successful active time; exact ties share rank with stable display order. Pin approved INCOMPLETE scoring decision separately.
- [ ] Race fake-clock valid final action versus bomb deadline; reject at or after deadline, serialize mutation, commit exactly one outcome; simultaneous session deadline takes priority. Run both tests, expecting green and no post-finalization mutation.

### Task 4: Module contract, command validation and privacy projections

**Files:** create `modules/registry.ts`, `views.ts`; modify `logic.ts`, `types.ts`; test `test/privacy.test.ts`, `test/actions.test.ts`.

**Interfaces:** `ModuleDefinition` has `generate({difficulty, seed}): GeneratedModule`, `validateGenerated(module): boolean`, `applyAction(module, action): ActionResult`, `projectDefuser(module): DefuserModuleView`, `projectExpert(module): ExpertManualView`. `projectView(state: SessionState, viewer: Viewer): ViewerSnapshot` returns a fresh allowlisted payload; module IDs and revisions identify ownership and reset.

- [ ] Test actual serialized payloads for Defuser, assigned and other Expert, waiting user, host default and projector: no seeds, solutions, unauthorized manuals, puzzle state or actions. Maze Defuser receives no ordinary wall topology; Expert receives no position, goal, route or special-obstacle placement. Host Inspect is an explicitly authorized read-only exception, never public.
- [ ] Test session/team/role, phase, deadline, pause, bomb and module IDs, revision and schema checks before mutation. Wrong valid action adds one strike; malformed, stale, duplicate, unauthorized or out-of-phase actions add none. Repeated action ID returns prior outcome/current state without another strike.
- [ ] Test reset replaces puzzle and manual atomically, retains ID/type/difficulty/owner, increments revision, preserves other modules, timer, strikes and error counter; solved modules lock. Strike-only preserves progress; reset policy resets each wrong action; Adaptive resets starting with the second wrong action on that instance; strike limit finalizes before generation.
- [ ] Implement projections and command pipeline, run both test files; inspect serialized data, not just UI visibility.

### Task 5: Deterministic fictional puzzle generation

**Files:** create five files in `src/modules/` from file map; test `test/modules.test.ts`, `test/generation.test.ts`.

**Interfaces:** each module implements Task 4's `ModuleDefinition`; `generateBomb(config: Config, roster: string[], difficulty: Difficulty, seed: string): GenerationResult` produces validated independent instances or an explicit host-visible error.

- [ ] Property-test many deterministic seeds for every approved family and difficulty: generated manual and validator agree, required actions are possible and unambiguous; sample pool subsets, repeated types/independent IDs and constrained fallback failure. Prefer distinct types then variant/config fingerprints; bounded retries and validated fallback, never lower difficulty.
- [ ] Wire: Easy 3–4 strips/2 selections, Medium 4–5/3, Hard 5–6/4; fixed position labels, exact sequence, original versus remaining rules explicit, wrong preserves completed strips. Keypad: 3–4, 4–5, 5–6 unique symbols respectively; deterministic shuffles after correct inputs only, completed identity survives movement.
- [ ] Battery: 2–3 units/2–3 steps, 3–4/3–4, 4–5/4–6; test deterministic indicator transitions, unique tie-breakers and explicit repeat/toggle variants when steps exceed units. Wrong actions retain valid state.
- [ ] Maze: 4×4/4–6, 5×5/7–10, 6×6/11–16 target shortest safe moves; graph-search solvability after fictional obstacles. Test alternate valid routes and backtracking solve; inside-grid wall, blocked-edge and forbidden-cell moves strike without moving under Strike Only; a direct out-of-grid request is rejected without changing position, trail, strikes or other state. Assert no optimal-route progress leak.
- [ ] Mixer: 2–3/2, 3–4/3, 4–5/4 containers/entries by difficulty; integer fictional units, ordered editable draft and inventory constraints. Edits never strike, invalid format is rejected, wrong valid submission strikes once with no ingredient-level feedback, correct submission solves.
- [ ] Implement generators and simulation validation; run both tests. Stop with generation error when no valid fallback exists.

### Task 6: Session adapter and existing room integration

**Files:** modify `logic.ts`, `index.ts`, `packages/core/src/game.ts`, `apps/server/src/lobby/Lobby.ts`, `apps/server/src/games/registry.ts`, `apps/server/package.json`, `apps/web/src/games/registry.ts`, `apps/web/package.json`, and `pnpm-lock.yaml`; create `apps/server/test/bomb-squad.test.ts` and `apps/server/test/bomb-squad-socket.test.ts`.

**Interfaces:** export `bombSquad: GameModule<Config, null, SessionState>` with `prepareShared`, `onSharedAction`, `sharedDeadlines`, `onSharedDeadline` and `sharedViewFor`. Add `allowUngroupedSharedActions?: boolean` and `onSharedUngroupedPlayerJoined?(args: SharedArgs<Config, Shared> & { playerId: PlayerId }): Shared` to `GameModule`; only modules explicitly opting in receive ungrouped actions and join notifications. Add `requireTokenReclaim?: boolean` to disable offline-name reclaim while that module is active. In `Lobby.join`, call the new hook for an ungrouped late joiner after settling deadlines; in `Lobby.action`, allow an ungrouped player only when the flag is true, then invoke the existing shared action path. Reject every other game's ungrouped action as before. Keep waiting-player `groupId` null; game-owned team roster in shared state is authoritative for Bomb Squad admission and private projection, and do not mutate active `Lobby` group membership mid-bomb. Supply existing roster data to the hook and preserve atomic capacity/roster checks in the shared reducer. Use a safe credentialed reconnect path to restore identity; ensure join by an offline member's name cannot return that member's token.

- [ ] Before code, write failing lobby/socket tests: waiting ungrouped Bomb Squad player can issue only explicitly allowed queue/volunteer actions; late join reaches the hook once; other games still reject ungrouped actions; same-name stranger cannot reclaim an offline Bomb Squad identity; valid token reconnect restores authorized view and remaining time. Assert simultaneous session and team deadlines finalize once with the session outcome regardless of callback order; explicitly check session expiration inside every team-deadline/action handler rather than depending on scheduler ordering.
- [ ] Integration-test host setup/start and two simultaneous teams with different phases; actions update only their own team and deadlines fire when all clients disconnect. Reconnect via existing identity receives current authorized view and remaining time.
- [ ] Test seeded fixtures give different configurations across teams where feasible and retain per-team progression. Verify no game-specific behavior regresses existing games.
- [ ] Wire existing transport and scheduler, package registration and tests; run `pnpm --filter @cangsplayground/server exec vitest run test/bomb-squad.test.ts test/bomb-squad-socket.test.ts test/late-join.test.ts test/shared-deadlines.test.ts test/security.test.ts` and `pnpm --filter @cangsplayground/game-bomb-squad exec vitest run`. Expected: green.

### Task 7: Recovery, pauses, late join and host actions

**Files:** modify `lifecycle.ts`, `teams.ts`, `logic.ts`, `views.ts`; test `test/recovery.test.ts`, `test/late-join.test.ts`.

**Interfaces:** host commands for pause/resume team/all, replacement, reassignment, force next, minimum override, disband and end; player join/transfer commands enter existing transport. `applyCommand` performs authorization and state checks atomically.

- [ ] Test nested pause reasons: team pause freezes team only; global pause also freezes session; resuming global leaves previously team-paused team paused; session expiry while team paused applies approved incomplete policy. Preserve active elapsed time exactly once.
- [ ] Test disconnected identity keeps role/progress without pausing; reconnect after result or replacement gets only current authorized snapshot. Confirm host role replacement acknowledges knowledge leakage, revokes previous privileges atomically and redistributes orphaned manuals without erasing progress; under two players cannot continue.
- [ ] Test queue/admission only at session start or open volunteer, no countdown extension, capacity/lock races and safe transfers; waiting receives no secrets. Below minimum waits, host override is >=2, disband retains finalized score and does not block session completion. Optional reservations/new teams remain out until approved.
- [ ] Implement and audit host actions, run both tests and affected server suite; verify stale commands return a refreshable error.

### Task 8: Player shell, lifecycle and role views

**Files:** create `packages/games/bomb-squad/src/views/index.tsx`, `player.tsx` and `apps/web/test/bomb-squad-player.test.tsx`; consume `ViewerSnapshot` and commands from Tasks 4/6. Wire `PlayerSessionScreen` and required `PlayerScreen` through `GameViews` in `packages/ui/src/game-views.ts`; use its `act`, `serverNow` and `me` props.

- [ ] Test waiting, volunteer/withdraw, reveal without secrets, automatic active entry, Defuser full previews with stable duplicate labels, Expert single/manual library and Result Only. Next is available only to previous Defuser or authorized host, never final result. Team/session summary retains DEF/EXP and assigned/solved module contribution counts and excludes individual score, strikes, speaking time and ranking.
- [ ] Implement the exact approved Field Case, HUD and dock from the pinned HTML at the outset: seven-segment fixed-width clock, status-colored fuse, strike lamps, bay progress, settings, switcher and labeled full previews. Match waiting/insufficient, volunteer ring with avatar roster and selection highlight, five-second role reveal, team/session summaries and result ledger in phone portrait and compact widths. Source winner and all counts from the server, never the prototype's fixtures.
- [ ] Implement Expert's lined paper library/reader, status tabs, zoomable tree/map, tables, local pencil marks and Useful Phrases as shown; single manual opens automatically, navigation preserves position and revision reset clears stale marks. Use existing `PlayerIdentity`/`PlayerAvatar` for every authorized displayed player name, including role reveal, result waiting and summary; assert matching ID/avatar across surfaces, long names and decorative-image alt behavior.
- [ ] For timeout **and** strike limit, show the HTML's cause on the actual case, then on-case impact/scorch/cracks and EXPLODED stamp, then the official result; expose keyboard-focusable `SKIP TO RESULT`. Reproduce the reduced-motion static cause and result path, and ensure skip/animation cannot change or delay server finalization, duplicate scoring, or replay after reconnect. Defused uses the matching case success treatment.
- [ ] Implement sticky timer/strikes, module switching, retained local reading/draft state and revision-scoped reset; server confirmations alone update committed progress. Experts see only assigned manuals and redacted progress, no automated branch selection.
- [ ] Test reconnect/pending UI disables duplicate submissions, rejects stale privilege and closes obsolete views; local preferences persist without persisting private payloads. Run audited component tests and multi-client integration tests.

### Task 9: Five module interactions and host/projector surfaces

**Files:** create `packages/games/bomb-squad/src/views/modules/*.tsx`, `host.tsx`, `projector.tsx`, and `apps/web/test/bomb-squad-host-projector.test.tsx`; register `HostSessionPanel` and `ProjectorScreen` via `GameViews`.

- [ ] Test explicit strip Cut, direct keypad press and shuffle lock, equivalent battery tap/drag, single D-pad move, editable ordered mixer draft and all-or-nothing submit. Switching preserves correct state; revision changes discard obsolete manual/draft state. No color-only labels.
- [ ] Match all five approved workspaces, including Wire selection/cut and retained marks; Keypad direct symbol keys, history and 300 ms shuffle; Battery color/name, LEDs, OFF/ON switches and history. For Battery tap, Space and completed drag send exactly one toggle, cancelled/below-half drag sends none, rejected toggle snaps back, confirmed LEDs change in ~300 ms, and explicit repeated toggles stay possible.
- [ ] Implement Mixer using the actual shaped, filled vials and the chamber's ordered liquid layers from the HTML, not a generic list in their place: select vial, adjust dose, pour into a visible bottom-to-top layer, select layer or row, adjust/remove/clear and reorder via drag or keyboard-accessible controls. Show animated vial travel/tilt, stream and rising layer for 300–400 ms (HTML 380 ms); reduced motion commits immediately with static result. Wrong valid submit keeps the draft under Strike Only and shows no component correctness; edits and invalid drafts never strike.
- [ ] Reproduce Maze grid/trail and D-pad/keyboard, manual-only wall map, exact approved state visuals and confirmed error feedback without exposing other role's information. At every grid edge test outward buttons disabled and corresponding arrow keys send no move, preserving position, trail and strikes; separately test a within-grid wall or forbidden-cell attempt follows the gameplay strike policy.
- [ ] Implement host settings and unmocked Assemble Teams per spec, then the HTML Mission Control dashboard, responsive sidebar, alerts, member identity chips, management drawer, confirmation and private Inspect; show nested pauses, connectivity and waiting queue. Host Inspect is read-only, authorized server-side, and never mirrored to projector.
- [ ] Test projector 1, 2, 3–4, 5–6 and 7+ layouts, stable team positions/ranks, final tie handling and 2–3 s nonblocking deduplicated major event banners; reconnect does not replay old events. Inspect raw payload for leaks.
- [ ] Match approved projector ops wall, status rings, stable panel positions, live banners and final podium, including authorized Defuser identity. Run component and server privacy suites; expected all green.

### Task 10: Visual fidelity, accessibility and preferences

**Files:** game UI styles, shared components only where existing conventions require, component tests at audited paths.

- [ ] Compare each component already implemented in Tasks 8–9 against the pinned HTML at matching state and viewport; fix any difference in approved tokens, layout, type, spacing, labels, interaction or motion before acceptance. For missing screens and conflicts apply the precedence and owner gate above.
- [ ] Test widths 320, 360, 390, 480, 768, 1024, 1366, 1920 plus short screens, safe areas and enlarged text. Check 44×44 touch targets, 48px primary controls, labels/patterns, keyboard, focus, screen-reader phase announcements, contrast and reduced motion; pan only scoped diagrams/tables.
- [ ] Test player sound/timer audio default off, projector sound preference on subject to browser activation, haptics on where supported, volume 50%, reduced motion follows system; no audio or motion affects rules, no timer-tick announcements, no microphone. Assert the exact approved label `Timer audio (last 10 s)` and, with timer audio enabled, one warning at 60 and 30 seconds, each second 10–1, expiry cue, and no replay of skipped thresholds after reconnect/pause; test unsupported vibration and silent autoplay failure. Verify one meaningful cue per action, short success/error haptics and projector major-event sounds only, per UI spec §11.
- [ ] Implement preferences matching the HTML settings sheet and spec, run component tests and record accessibility and physical-device findings.

### Task 11: End-to-end acceptance and playtest

**Files:** existing browser/multi-client test location discovered at audit; add test fixtures and a short test report in the implementation change.

- [ ] Run multi-client scenarios covering BS-01–BS-22 from gameplay spec and all 26 UI acceptance criteria: host, multiple teams/phones, waiting player and projector; include privacy payload inspection, reset while reading, late join at lock, simultaneous results, fixed-duration expiry and host Inspect authorization.
- [ ] Run `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build` and any audited existing acceptance/browser commands; record failures and environment rather than claiming unrun checks passed.
- [ ] Playtest with beginner/intermediate ESL speakers, teams of 2, 3, 4, 5 and 8; record participation, manual clarity, solve time, UI-caused strikes, waiting, score distribution and Defuser load without recording speech. Review timer, fairness and complexity weights before release.

### Release evidence matrix: approved HTML and real behavior

Use deterministic, authorized test fixtures matching the HTML's visible content/state for image comparisons; never ship those fixtures. Launch the pinned HTML locally and the implementation in the **same browser/version**, viewport, DPR, font availability, color scheme and reduced-motion setting. Capture both at stable state; compare side-by-side and pixel diffs, inspecting bounding boxes, typography, color, hierarchy, spacing, icons, copy and state. For animations capture fixed elapsed frames and a short recording; freeze clocks and mask only dynamic timer digits or authorized fixture values, never whole components. Save reference/actual/diff images, motion recordings, browser/version, viewport/DPR, settings, fixture ID, artifact hash, commands, pass/fail and reviewed differences in the implementation's test report or CI artifacts. No unapproved visual difference passes; record owner-approved conflict decisions with evidence rather than silently accepting a threshold. Test real interaction and payload privacy independently; image similarity alone cannot pass.

| View | State / deterministic fixture | Viewport | Functional and image pass conditions |
|---|---|---|---|
| Defuser | Field Case, duplicate bays, solved/in-progress, timer normal/amber/red/critical | 320×640, 390×844, 480×800, desktop 1366×768 | HUD/fuse, bay previews and dock match; switch retains progress, authoritative timer never pauses |
| Defuser | Each of Wire, Keypad, Battery, Maze, Mixer; correct, wrong, solved, pending and reset | 320×640, 390×844, 768×1024 | Compare each workspace/state; exercise select/cut, shuffle lock, toggle tap/drag/cancel, D-pad, vial/layer edit and wrong draft retention. At Maze edges outward button is disabled, matching arrow key sends nothing and position/trail/strikes remain unchanged; in-grid obstacles follow strike rules; direct out-of-grid server requests leave state unchanged |
| Defuser / Expert | Timeout and strike-limit explosion, success, skip, reduced motion | 390×844 and 320×640 | Capture cause → case impact → scorch/stamp → result and static reduced-motion frames; skip goes to same server result, no replay or double scoring |
| Expert | One-manual reader; multi-manual library, tree mark, table/map zoom, reset | 320×640, 390×844, 768×1024 landscape and portrait | Paper/HUD/dock match, reading state retained, only assigned content in payload; resize and keyboard/zoom remain usable |
| Player | Waiting, insufficient, volunteer zero/one/many, reveal/selection, active, pause team/all, slow/offline/reconnect, result/final, settings | 320×640 and 390×844 | Exact labels and ring/roster/state visuals; no secret before active, no stale role/duplicate action, identity consistent, correct result navigation |
| Host | Setup, unmocked Assemble Teams, live team cards, alerts, queue, drawer, confirm, Inspect, team/global pause, light/dark | 768×1024, 899×768, 900×768, 1366×768 | Compare mocked views, validate unmocked flow against spec and approved component system; authorized controls only, Inspect absent from public payload |
| Projector | 1, 2, 3–4, 5–6, 7+ teams, waiting/paused, result banner, final/tie | 1366×768 and 1920×1080 (16:9) | Rings, cards, table, podium and typography match; ranks stable/provisional, banners don't obscure timers or replay; no private content |
| Cross-surface | Same player ID, long name, configured/default avatar, multiple team phases | 320×640, 768×1024, 1920×1080 | Same lobby avatar everywhere identity is authorized, correct alt and wrapping; no newly disclosed player names |
| Motion / audio | Timer warnings, pour, toggle, selection, keypad, explosion; muted/unsupported, reduced motion | 390×844 and desktop | Compare 300–400 ms pour and reference timing frames; keyboard equivalent, cues/haptics and reduced motion match spec and never block authoritative updates |

Run the Task 6 server tests, Task 8–9 web tests and `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build` on the implementation, then execute browser-based multi-client scenarios and capture the matrix. Include 360, 1024 and 1920 CSS-pixel widths, short screens and enlarged text in the full UI-spec matrix. Release passes only with every applicable row and behavioral/security test green, evidence retained, approved conflict decisions documented and required device/projector checks completed; a failed, omitted or unreviewed row blocks release. Tests and screenshots described here have not been run in this documentation task.

## Coverage and limitations

Tasks 1–7 cover gameplay spec sections 2–9 and 11–12; Tasks 8–11 cover UI sections 3–15 and the gameplay surface requirements. The UI's optional extras remain optional, and its approved host Inspect supersedes the earlier general host privacy restriction. The HTML design and Maze boundary behavior are approved; this document does not claim implementation or test execution, and the other listed gameplay decisions remain open.
# Owner MVP decisions (approved)

The owner approved: incomplete bombs score zero new points; configuration bounds are 1–20 bombs, 5–120 minutes, 1–10 strikes, 60–1800 second base timers and 0–300 second extra time in 30-second steps; 3–5 variant families per puzzle across all difficulties; team pause freezes that team and global pause freezes the session while preserving individual pauses on resume; emergency replacement requires a knowledge-leak warning and immediate permission reassignment; the minimum-team override applies to one next bomb with at least two players; waiting players may enter an existing team during volunteer without extending its timer; reconnect is supported while the server runs, with restart recovery out of MVP. Maze boundary controls remain locked as specified in this plan.
