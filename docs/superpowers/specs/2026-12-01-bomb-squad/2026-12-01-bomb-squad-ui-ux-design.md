# Bomb Squad — UI/UX Design Specification

- Project: CangsPlayground (ESL Speaking Club)
- Date: 2026-12-01
- Status: UI/UX direction agreed; implementation details and device testing pending
- Target: `docs/superpowers/specs/2026-12-01-bomb-squad-ui-ux-design.md`
- Companion: `2026-12-01-bomb-squad-design.md`

## 1. Purpose and precedence

Deliver a mobile-first, in-person cooperative fictional puzzle experience. The interface creates urgency and immersion without replacing spoken English. This document supplements the gameplay specification; gameplay rules, scoring, role permissions, and host configuration remain authoritative there. New UI decisions accepted during discussion are recorded here. Illustrative layouts and motion timings are design targets, not tested implementation results. Repository-specific component names and styling integration remain to be verified.

No chat, ping, automated hints, microphone permission, recording, speaking-time measurement, or post-bomb solution review. All puzzle panels are abstract game devices; no real-world technical procedures are represented.

## 2. Visual identity and design system

Use **Hybrid Visual Style** and **Force Game Theme**. Defuser: dark Tactical Industrial. Expert: light Modern Technical Manual with shared dark HUD. Host: existing CangsPlayground theme and components. Projector: dark Cinematic Tactical Dashboard. Results: dramatic but restrained game UI. Global light/dark preference does not replace these game-specific surfaces; accessibility preferences still apply.

| Token | Proposed value | Usage |
|---|---|---|
| background | #111318 | Game background |
| surface | #242830 | Industrial panels |
| surface-raised | #323842 | Raised controls |
| accent | #FFBF47 | Primary action, selection |
| success | #22C55E | Solved / confirmed |
| danger | #EF4444 | Error / strikes |
| text-primary | #F1F5F9 | Main dark-surface text |
| text-secondary | #94A3B8 | Secondary dark-surface text |
| manual-paper | #F5F3EE | Reader background |
| manual-ink | #1E293B | Manual text |

Use tabular digital or monospace numerals for the timer; bold uppercase module titles; readable sans-serif manual text; semibold buttons; monospace technical labels. Reuse existing app fonts where appropriate. Verify actual foreground/background contrast; use darker success and danger text on paper when necessary. Do not rely on decorative texture, color, sound or motion to convey state. Industrial styling uses restrained borders, raised controls, LEDs and panel identifiers, not photorealistic devices.

## 3. Surface map and phase routing

| Surface | Screens |
|---|---|
| Shared player | Waiting queue, volunteer, role reveal, paused/reconnecting states, bomb result, team/session summary, preferences |
| Defuser | Physical Bomb Grid, five full-workspace module views, Quick Module Switcher |
| Expert | Manual Library, Fullscreen Reader, Quick Manual Switcher |
| Host | Configure Mission, Assemble Teams, Mission Control Center, management drawer, Inspect Mode |
| Projector | Adaptive live operations, announcements, final podium and leaderboard |

Server phase is authoritative. Route to waiting, volunteer, reveal, active role, result or summary according to the latest authorized snapshot. Reconnecting must not replay selection, scoring or bomb-start effects. A team can progress independently; no screen may assume all teams share a bomb index or difficulty.

## 4. Shared player shell

### Sticky HUD

Always show team, bomb index, difficulty, remaining bomb time, strikes used/limit and solved modules/total during gameplay. Provide a compact settings entry. In detail views, provide Overview/Library navigation. Keep timer numerals stable in width. Scroll workspace content, not HUD or bottom navigation. Respect safe areas and browser viewport changes.

| Timer condition | Treatment |
|---|---|
| >50% remaining | White, stable |
| >25% to 50% | Amber |
| <=25% | Red with explicit numeric countdown |
| <=10 seconds | Optional subtle pulse; no rapid flashing |
| Paused | Frozen authoritative remaining time and PAUSED label |
| Expired | 00:00, then authoritative result |

Thresholds are targets; critical seconds override percentage styling. Never calculate completion from client time alone. A session-duration countdown, where applicable, is separately labeled and never confused with bomb time.

### State feedback

Pending = empty circle and label; in progress = amber plus count; selected = distinct border/underline; solved = green check and label; error = red icon and short text. An error message may clear after approximately one second; correct progress remains. A reset explicitly announces new configuration/manual, clears obsolete input and reader state, and does not reset global strikes or bomb time. Paused screens disable gameplay actions and explain why; resume restores current state.

## 5. Defuser dashboard and navigation

Use **Physical Bomb Grid + Fullscreen Module**, with Full Preview and Free Switching. Fullscreen means the app workspace, not browser fullscreen. The grid is two columns when legible, falling back to one column on narrow displays. Each panel has a stable instance number, type, meaningful actual puzzle preview, and progress/status. Duplicate module types must be distinguishable by instance number. Solved modules are visibly locked against actions. Preview is read-only, never a shortcut that accidentally commits an action.

```text
ALPHA / BOMB #03 / MEDIUM
             04:32
STRIKES 1/3          SOLVED 1/4
--------------------------------
[01 WIRES  1/3] [02 KEYS  2/4]
[actual preview] [actual preview]
[03 BATT SOLVED] [04 MAZE pending]
--------------------------------
```

Tap a panel to open its complete interactive workspace. Keep the HUD and a horizontally scrollable bottom switcher visible; each switcher item contains instance number, short type name and progress/status. Selected item remains visible. Direct switching does not discard valid steps, draft inputs or selection; timer continues. An in-flight action is reconciled with its original module and revision even if navigation changes. Do not send duplicate action requests. Never expose a manual, solution, hidden wall or other unauthorized state in previews or detail views.

```text
< OVERVIEW            BOMB #03
04:32       STRIKES 1/3  SOLVED 1/4
--------------------------------
MODULE 02 / KEYPAD
[completed][completed][current][pending]
[interactive workspace]
Completed inputs: [symbol] [symbol]
--------------------------------
01 WIRES | 02 KEYS | 03 BATT | ...
```

## 6. Module interaction specifications

All actions are server validated. Correct-step history is persistent and visibly retained on Strike Only retries. Invalid actions never masquerade as successful inputs. Reset uses the new authoritative instance revision. Do not reveal the next correct input. Animation is feedback, not a separate game mechanic.

### 6.1 Wire Cutting — Select & Cut

Render fictional colored strips, ordered top to bottom, with stable numeric IDs and English color labels. Preview shows the same visible arrangement and completed cuts. Tap a row to select it (amber outline); select only one at a time. A persistent `CUT WIRE #NN` button commits the selected action. Disabled until a valid intact strip is selected; no second confirmation dialog. Selection changes are free. Preserve selection when switching away and back unless reset or no longer valid.

```text
STEP 2 OF 3    [check][current][empty]
01 RED       [separated strip]  CUT
02 BLUE      [intact strip]      SELECTED
03 YELLOW    [intact strip]
04 GREEN     [intact strip]
            [CUT WIRE #02]
```

On confirmation, show short pending state; correct action visually separates the strip, adds a check and disables that strip. Incorrect action leaves it intact, briefly marks error and adds one strike if confirmed by server. Existing cuts stay visible. No implied next strip number in step labels. Solved locks controls. Use cut animation and optional feedback; avoid real-world imagery or operational instructions.

### 6.2 Keypad — Direct Press + Animated Shuffle

Render large raised symbol keys with distinct stable symbol identities and visible positions. Tap directly; no extra confirmation. Correct keys receive check/LED treatment and become noninteractive. Display input history in original completion order, including placeholders for remaining steps. Incorrect input produces brief error feedback and retains prior valid inputs.

```text
STEP 3 OF 4
[ STAR / done ] [ MOON ]
[ DIAMOND / done ] [ SPADE ]
HISTORY: [STAR check] [DIAMOND check] [?] [?]
```

Dynamic variants animate key relocation after a confirmed correct step (250–350 ms target). Completion follows symbol identity, not old slot index. Disable input during relocation and pending validation to prevent stale-slot taps. Reduced motion applies the new arrangement immediately. Preview updates with current arrangement. Completed keys stay marked even when moved. No next-key highlight.

### 6.3 Battery Sequence — Tap & Drag Toggle + Dynamic LED

Use fictional indicator units with identifier, English color label, on/off state, indicator dots and textual count. Each has a physical-style toggle. Both tap and drag invoke the same validated action; a partial drag canceled before commit sends nothing. Avoid double firing click after drag. Wrong toggle returns to last confirmed state; completed action history stays visible. Dynamic variants animate indicator changes after confirmed actions, without highlighting the next target.

```text
BATTERY A / GREEN / ACTIVE    2 LIGHTS
[on][on][off]                OFF [toggle] ON
BATTERY B / RED / INACTIVE   1 LIGHT
[on][off][off]               OFF [toggle] ON
HISTORY: [A ON check] [C OFF check] [?]
```

A unit may be used multiple times in variants that require repeated toggling; do not globally disable active units. Preserve current indicator state and action history across navigation. Use two-column panels where legible, one column otherwise, and vertical scrolling as needed. On solved, show SYSTEM STABLE. Repeated toggles are now supported by the accepted UI design; concrete variant rules still belong to the puzzle engine.

### 6.4 Maze Navigation — D-Pad + Movement Trail

Defuser sees coordinate grid, current cell, destination, special blocked obstacles and visited trail, but not secret walls. Expert sees the wall map and coordinates, not current position, destination or private obstacle state. Both grids use consistent orientation; Up always means screen top. Preview obeys the same information boundary.

```text
CURRENT B3                  EXIT E5
     A  B  C  D  E
1    .  .  .  .  .
2    .  o  .  .  .
3    .  P  .  !  .
4    .  #  .  .  .
5    .  .  .  .  X
             [UP]
      [LEFT]     [RIGHT]
            [DOWN]
VALID MOVES: 3
```

One tap = one move. No hold-to-repeat, swipe navigation or automatic routing. Wait for authoritative move result before another move. Valid move updates player and trail (150–200 ms target); invalid move keeps position and trail, gives generic error feedback without revealing a hidden wall. Exit reached shows NAVIGATION COMPLETE. Use move count and status, not percentage of optimal route or fixed total steps; Expert shared progress is valid move count/status. Expert diagram supports zoom/pan and legend, no route or live player marker. This resolves the earlier generic step-denominator UI for Maze without changing its game rules.

### 6.5 Chemical Mixer — Select, Adjust & Pour + Recipe Editor

All materials are fictional colored game tokens/liquids, not real chemicals. Show bottle ID, English color, symbol, available amount, and fill indicator. Select a bottle, adjust amount using plus/minus (hold to accelerate), then Add to Mix. Animate the virtual pour; amount must be within available inventory. Display a chamber, editable ordered recipe list and total amount. Use fictional units (e.g., u) as recommended in gameplay spec; prior ml wireframes are illustrative, not a requirement for real units.

```text
[A BLUE triangle 80u] [B RED circle 150u]
SELECTED B         [-] 40u [+]
               [ADD TO MIX]
MIXING CHAMBER
01 A / 20u               [EDIT] [REMOVE]
02 B / 40u               [EDIT] [REMOVE]
TOTAL 60u                [CLEAR ALL]
                 [SUBMIT MIXTURE]
```

Add, edit amount, remove (restore inventory), reorder via drag with accessible up/down alternatives, and clear all are draft actions, not strikes. Preserve draft when switching modules and after an incorrect submit under Strike Only. Submit validates the complete ordered draft; one failed submit yields one strike, with no per-ingredient correctness indication. Show Incorrect Mixture — Retry; allow editing immediately. Correct submit locks module and shows MIXTURE STABILIZED. Reset replaces inventory/manual and clears draft. Visual fill level is informational, not a dexterity challenge. Exact quantity increments are a per-variant implementation decision.

## 7. Expert dashboard and manual reader

Use **Manual Library + Fullscreen Reader**. At bomb start, open the sole assigned manual automatically if there is only one; otherwise open the library. Each document card shows instance ID, type, status, and public progress for that instance. The quick manual switcher contains assigned instances only. Solved manuals remain readable. No other Expert's manual is accessible in normal play.

```text
TECHNICAL MANUAL / ALPHA / BOMB #03
04:32                          STRIKES 1/3
------------------------------------------
YOUR DOCUMENTS
[01 / WIRE CUTTING / SOLVED]
[03 / BATTERY / IN PROGRESS 2/4]
[05 / MIXER / NOT STARTED]
------------------------------------------
```

Reader uses a paper-like background, legible text and technical diagrams, while retaining a dark shared HUD. Display module name/instance ID, shared progress, manual sections and useful phrases. Experts see completed step counts or Maze move counts, not concrete successful inputs, hidden puzzle configuration or answer validation details. A failed action updates strikes but does not disclose what was pressed. Chemical draft contents stay private; no partial correctness indicators.

### Reader components

| Component | Behavior |
|---|---|
| Decision tree | Primary format where appropriate; clearly labeled YES/NO branches, pan/zoom, expand, readable node text |
| Manual branch highlighting | Expert manually marks a node or branch for reference; purely local, no correctness check, no automated traversal, no message to Defuser |
| Table | Readable headings, horizontal scrolling if needed, sticky header for large tables, optional expanded view |
| Diagram | Pan/zoom, readable coordinates and legend, optional expanded view |
| Text | Supplemental explanation in plain English |
| Useful Phrases | Collapsible accordion; language support only, never contextual hints or calculated answers |
| Progress tracker | Authoritative shared status; display completed/current/pending steps where meaningful |
| Reset notification | Explain that the document changed; reload matching revision and reset reading state |

```text
DOCUMENT 01 / WIRE CUTTING
PROGRESS [check][current][pending]
              [Question]
              /        \
           YES          NO
         [Rule A]     [Rule B]
        [-] 100% [+] [EXPAND]
USEFUL PHRASES [expand]
01 WIRES | 03 BATTERY | 05 MIX
```

Preserve scroll position, zoom, pan, highlighted branches, expanded sections and Useful Phrases visibility per document while switching. Reset these values if the manual revision changes, or when a new bomb/assignment invalidates them. An Expert cannot request new manuals after finishing their own; host emergency reassignment is the only exception. Never use manual interaction to solve a puzzle automatically.

## 8. Shared lifecycle screens

### 8.1 Waiting queue and insufficient players

A newcomer sees WAITING TO JOIN, connection status, a reserved destination if applicable, and a plain-language explanation of when they can enter. No private puzzle data. When admitted during an eligible volunteer phase, route to its current countdown (do not reset it). A rostered reconnecting player instead returns to their authorized phase. An undersized team sees WAITING FOR PLAYERS, current headcount/minimum, and explanation that host action or additional players is needed. Display a host-approved continuation when applicable. Never promise a specific admission time.

### 8.2 Volunteer and role reveal

Volunteer phase lasts 10 seconds. Display team, upcoming bomb/difficulty, countdown, roster with public volunteer status and volunteer count. A single primary button toggles I'LL BE THE DEFUSER / WITHDRAW VOLUNTEER. No Expert registration button. Live roster changes are reflected; expired/paused/locked state disables registration. Clearly explain random choice among volunteers or all eligible players when none volunteer.

At deadline, lock roster and requests. Server chooses winner. When multiple or zero volunteers, animate selection for 1–1.5 seconds within the existing five-second Role Reveal budget, using only eligible candidates. One volunteer skips random animation. Reveal chosen person and player's own role; reduced motion skips the animation, not the phase deadline. Never let animation decide the result or extend the server deadline.

```text
TEAM ALPHA / BOMB #03 / MEDIUM
00:08   NEXT DEFUSER NEEDED
Alex: VOLUNTEERED
Ben: --
You: --
[I'LL BE THE DEFUSER]
```

Role Reveal shows DEFUSER or EXPERT, role-specific short instructions, selected Defuser name and five-second phase countdown. Defuser sees module count, difficulty, configured duration and strike limit. Expert sees assigned instance names only. No manual or puzzle preview before active phase. Automatically open correct gameplay screen at start; no ready button. With a random animation, countdown remains tied to the original five-second deadline rather than restarting at five.

### 8.3 Bomb result — Result Only, Manual Continue

Use shared result content for all team members. Status DEFUSED, EXPLODED, or INCOMPLETE; display actual termination reason (timeout, strike limit, session ended). Success uses green status, failure restrained red, incomplete neutral. Show points earned, module completion, remaining time, strikes, module-by-module result status and full score breakdown (including zero bonuses where applicable), cumulative score and current provisional rank. Never show answers, concrete input logs, manuals or post-bomb review. Do not imply a failed attempt erased all earned points.

```text
BOMB DEFUSED / #03 MEDIUM
+325 POINTS EARNED
Solved 4/4   Time 03:30   Strikes 1/3
Module points        +200
Completion bonus     +100
Time bonus            +50
Strike penalty        -25
BOMB SCORE            325
SESSION SCORE         685   RANK #2
[NEXT BOMB >]
```

Only previous Defuser sees enabled Next Bomb when another attempt is permitted; sticky footer. Experts see Waiting for the Defuser to continue. Host can force continuation when needed. No automatic result dismissal. Result animations do not block continuation. Next Bomb opens roster check/volunteer, not the active puzzle directly. At final attempt, no Next Bomb; show team summary. Global session timeout can terminate any phase; incomplete scoring follows the gameplay specification's pending decision (do not assume partial credit for incomplete bombs).

### 8.4 Team and session summary

Show total points, provisional/final rank label, bombs attempted/defused, modules solved, total strikes, and mission history with index, difficulty, status and awarded points. Show contribution counts (times Defuser/Expert, assigned modules, assigned modules solved), not individual score, individual strikes, speaking time or individual ranking. No solution review at session end either. Team Finished may wait for other teams with live provisional rank; Session Finished freezes final ranking. Include departed participants in historical contributions as a proposed display rule; do not silently rewrite history when a newcomer joins.

## 9. Host setup and administration

Use existing CangsPlayground admin styling. Two-step setup: Configure Mission, then Assemble Teams. Basic settings visible, advanced settings collapsed by default. Preserve values when switching dependent options or navigating back. Validate fields inline and server-side; distinguish warnings from blocking errors.

| Basic settings | Default |
|---|---|
| Min/max team size (2–8) | 3 / 5 |
| Difficulty (progressive or fixed Easy/Medium/Hard) | Progressive |
| Session mode (fixed count, fixed duration, endless) | Fixed count |
| Count / duration when relevant | 5 / 30 min |
| Module pool, select all/clear | All five enabled |

| Advanced settings | Default |
|---|---|
| Failure penalty | Strike Only |
| Max strikes | 3 |
| Base timers | Easy 6m / Medium 7m / Hard 8m |
| Extra module time | 60s |

Show only relevant count/duration and timer fields; preserve hidden values. Reset defaults and reset advanced separately. Numeric bounds remain proposed in companion spec. Reject min greater than max, no enabled types, invalid values, and insufficient valid variant coverage for reachable difficulty. Warn about 7–8 player communication bottleneck. In team lobby, show team cards, names, count/capacity, unassigned players, auto balance, manual edits, Back to Settings and Start Session. No roles before volunteer. Show actionable validation if teams cannot meet roster requirements; host override is explicit, never below two players.

### 9.1 Mission Control Center

Real-time stable team cards: phase, team name/rank, bomb index/difficulty, timer, solved/total, strikes, score, headcount, and connectivity. Global header shows elapsed time or session deadline, player/team count and total bombs defused. Global pause/resume and end session actions. Waiting queue with auto assign and host destination controls. Do not expose private puzzle content on default dashboard.

```text
SESSION CONTROL     ELAPSED / SESSION REMAINING
[PAUSE ALL]                         [END SESSION]
[ALPHA | #1 | BOMB #3 | 04:32 | 2/4 | 425]
[PAUSE] [MANAGE]
[BRAVO | #2 | VOLUNTEER | 180] [MANAGE]
ATTENTION REQUIRED: Expert offline in Delta
WAITING QUEUE: Player X [AUTO] [ASSIGN]
```

Manage opens side drawer (full-width on narrow host screens), preserving dashboard context. Show members, role/assigned instance names, connection and disconnection duration, relevant actions. Actions enabled only when authorized by current state. Confirm destructive or role-changing operations with explicit consequence and target. Handle stale phase or rejected commands by refreshing and explaining, not pretending success.

| Action | Availability / UI |
|---|---|
| Pause/resume team | Timer-bearing phase, authoritative pause status |
| Pause/resume all | Active session; indicate nested pauses and global clock state |
| Replace Defuser / reassign module | Emergency only; show role leakage warning where applicable |
| Force Next Bomb | Result, if next bomb permitted |
| Add/transfer player | Eligible boundary; reservation if supported |
| Allow Continue | Waiting for players, minimum two |
| Disband team | Confirm, retain historical score |
| End Session | Confirm global termination |

Lock Team, Create Team and reservation features remain optional proposals in gameplay spec; UI must not imply they are mandatory for MVP. Pause semantics follow companion spec's proposed nested reasons: team pause does not stop global session clock; global pause does. Clearly distinguish both. No player-accessible pause shortcut.

### 9.2 Attention Required and Inspect Mode

High priority: disconnected Defuser, insufficient players. Medium: disconnected Expert, waiting players. Info: paused, defused/exploded, finished. Use persistent grouped alerts, not a toast for each strike or correct action. Clear resolved alerts and preserve phase visibility. An offline alert must not replace the actual phase label.

Host-only read-only Inspect Mode exposes selected instance configuration, matching manual, solution and action history for troubleshooting. Explicitly label private view; never mirror to projector. No host module action or automated hint delivery. Authorization is server-enforced; avoid sending private inspection payloads to public/player clients. For Maze show valid paths rather than implying one exclusive route. Host access is a newly approved UI decision supplementing the earlier gameplay document. Emergency role replacement leakage policy still requires implementation review.

## 10. Projector and leaderboard

Read-only, cinematic, high contrast, optimized for 16:9 and viewing at distance. Show team name, rank, total points, current bomb index and difficulty, timer, solved module count, strikes, phase, current Defuser name, and session elapsed/remaining time when applicable. Never show configuration, manuals, answers, action history, host inspection, or management controls. Mark ranks provisional until session ends.

| Teams | Adaptive layout |
|---|---|
| 1 | Single team spotlight |
| 2 | Split screen |
| 3–4 | 2 x 2 team grid |
| 5–6 | Compact team grid |
| 7+ | Leaderboard-first layout |

Keep team panel positions stable throughout play, update rank badges rather than reshuffling cards on each scoring event. In leaderboard-first layout, use explicit rank ordering with stable tie handling; avoid disruptive movement animations. If team count changes, adapt only when needed. Compact tables still expose relevant timers and phase information. No puzzle preview in any layout.

```text
BOMB SQUAD / LIVE OPERATIONS
SESSION ELAPSED 12:45
---------------------------------------------
ALPHA #1                 BRAVO #2
BOMB #4 MEDIUM           BOMB #3 MEDIUM
02:45                    04:12
SOLVED 3/4 STRIKES 1/3   SOLVED 2/4 STRIKES 0/3
SCORE 875                SCORE 620
---------------------------------------------
CHARLIE #3               DELTA #4
SELECTING DEFUSER        00:42 / EASY
SCORE 375                SCORE 275
---------------------------------------------
[ALPHA — BOMB DEFUSED! +325 PTS]
```

Live event announcements: successful defusal, explosion, reaching Hard via progression, team completion, new leader, session completion. Show a nonblocking banner for approximately 2–3 seconds; don't cover timers. Coalesce bursts, never announce each strike or individual solved module. Proposed implementation detail: deduplicate events by server event ID and prioritize session completion over queued banners; do not replay old announcements on projector reconnect.

Final leaderboard: podium for up to three highest-ranked teams, full ranking below when more teams exist, and aggregate bombs defused/modules solved/participant count. Respect official tie-breaker results; if an exact tie remains, do not invent a winner. No individual performance ranking or blame. Session end switches all projector layouts to final results; a single team finishing does not trigger global podium.

## 11. Sound, haptics and animation

Principle: **Visual First, Audio Optional**. No background music, realistic loud explosion audio, microphone or recording. Use brief industrial electronic sound cues; no audio cue may communicate secret state or substitute spoken English. Audio failure never blocks gameplay.

| Preference | Owner | Default |
|---|---|---|
| Player sound effects | Individual player | Off |
| Timer audio | Individual player | Off; critical countdown only if enabled |
| Projector sound effects | Host | On |
| Haptic feedback | Individual player | On, where supported |
| Volume | Player / host for projector | 50% |
| Reduced motion | System preference with user setting | Follow system |

Player audio events (when enabled): volunteer start (~300ms), selection (~500ms), bomb start (~800ms), correct (~100ms), incorrect (~200ms), virtual strip cut (~150ms), key press (~100ms), toggle (~100ms), movement (~100ms), virtual pour (~300ms), module solved (~500ms), defused (~1.5s), exploded (~1s electronic failure), session completed (~2s). Prefer one meaningful sound per action rather than stacking generic and module-specific cues. Projector plays only major events (defused, exploded, session complete); no per-input or per-strike sounds. Handle browser audio activation constraints with explicit enable action where necessary; default On is a preference, not a guarantee of autoplay.

Timer audio if enabled: single warnings at 60 and 30 seconds; one beep per second from 10 through 1; failure cue at expiry. Avoid replaying skipped thresholds after reconnect or pause. Haptics if supported: short confirmation, two brief error pulses, module completion pulse, optional brief result pattern; no continuous countdown vibration. Gracefully omit vibration when unsupported. No permission prompt solely for an unsupported capability.

| Motion event | Target duration |
|---|---|
| Button feedback | 100–150ms |
| Module switch | 150–200ms |
| Virtual strip cut | 200–300ms |
| Keypad shuffle | 250–350ms |
| LED change | ~300ms |
| Maze move | 150–200ms |
| Virtual pour | 300–400ms |
| Module completion | 400–600ms |
| Score count-up | 600–800ms |
| Random selection | 1–1.5s within role reveal |
| Result reveal | 800–1200ms |

Correct feedback occurs only after authoritative confirmation. Never let motion extend countdowns or block unrelated valid actions. Disable conflicting input during a key shuffle or pending same-module action. Reduced motion uses static transitions and state changes; skip shake, pulse, count-up, animated selection and movement, keeping all labels and phase durations. Avoid rapid flashing; restrained red failure highlight rather than full-screen strobe. Exact timing and audio assets require device testing.

## 12. Responsive design and accessibility

Target smartphones in portrait for Defuser, phones/tablets in either orientation for Expert, desktop/laptop for Host, landscape 16:9 for projector. Do not force device rotation or browser fullscreen. Use CSS viewport/safe-area handling and test with mobile browser chrome visible. Keep control area reachable, even on short viewports.

| Width (CSS px) | Design target |
|---|---|
| <360 | Compact mobile |
| 360–479 | Standard mobile |
| 480–767 | Large mobile |
| 768–1023 | Tablet |
| >=1024 | Desktop |
| >=1920 | Large display |

Breakpoints are proposed integration targets; reuse existing responsive tokens if behavior remains equivalent. Grid becomes one column when previews would become unreadable. Horizontal scrolling is scoped to switchers, tables and diagrams; avoid whole-page horizontal overflow. Manual zoom must not force HUD offscreen. Host drawer can become full-width; projector scales text for actual projection distance.

| Component | Target |
|---|---|
| Touch target | >=44 x 44 CSS px |
| Primary action | >=48px height |
| Keypad key | >=64 x 64px where space permits |
| D-pad button | >=56 x 56px |
| Button spacing | >=8px |
| Manual body | >=16px |
| Secondary text | >=14px |
| Mobile timer | 40–56px |
| Contrast | Aim for WCAG AA; verify rendered colors |

Provide text/shape/icon cues in addition to color; English color names on strips, indicator units and bottles. Label controls and status for assistive technology. Use semantic buttons, logical focus order, visible focus, keyboard equivalents for taps, toggles, D-pad and list reorder. Preserve focus on updates; don't steal focus with countdown changes. Announce meaningful results/errors/phase changes without reading every timer tick. Diagrams and symbols should have descriptive labels that disclose only authorized information. Support text enlargement and reduced motion. These are implementation recommendations derived from accessibility goals, not a claim of audited compliance.

## 13. Network UX and preferences

| Network state | Behavior |
|---|---|
| Connected | Normal gameplay |
| Slow/pending | Show concise validating indicator; prevent duplicate committed actions |
| Disconnected | Persistent banner/overlay; explain timer normally continues; disable invalid offline actions |
| Reconnecting | Auto retry plus manual retry control |
| Reconnected | Fetch current authorized snapshot and reconcile input/phase |
| Session ended | Route to official result/summary |

If team is paused, reflect that instead of falsely saying the timer is running. Do not show unconfirmed actions as successful, locally increment strikes, or blindly resend ambiguous commands. Reconcile using action identity and authoritative module revision. Restore current role/manual only if still authorized; if host replaced a player, do not restore stale privileges. Close stale puzzle views on result/session end. Display connection and loading states without exposing answers. Server handles idempotency and timer authority as specified in gameplay document.

Settings Drawer accessible from sticky HUD: sound effects, timer audio, haptic feedback, reduced motion, master volume. Close returns to same module/manual position. Settings do not pause bomb or session timers. Persist personal preferences on device across sessions; host controls projector separately. Respect system reduced-motion default; offer system-following option if using an explicit override. Preference storage must not persist private puzzle payloads beyond authorized lifecycle.

## 14. Information boundary and component contract

| Data | Defuser | Assigned Expert | Other Expert | Waiting/Public/Projector | Host Inspect |
|---|---|---|---|---|---|
| Team public status | Yes | Yes | Yes | Public subset | Yes |
| Actual puzzle state | Yes, authorized subset | No | No | No | Yes |
| Assigned manual | No | Yes | No | No | Yes |
| Concrete action history | Own confirmed inputs | No | No | No | Yes |
| Shared step progress | Yes | Assigned only | Own assignments | Aggregate only | Yes |
| Canonical solution | No | No (rules only) | No | No | Yes |
| Perform puzzle actions | Yes, active role | No | No | No | No |

Maze is a specific exception to generic puzzle/manual fields: secret wall map is Expert-side, current position and exit are Defuser-side. Host inspection has both. Role-based filtering is server enforced, not CSS hiding. Do not put hidden solutions in DOM attributes, public stores, serialized previews, logs, accessibility labels or projector payloads. Result Only means player-facing historical views contain aggregate results, never answer logs. Host read-only Inspect is an explicit privileged exception.

Suggested reusable UI boundaries (names illustrative, not verified repo APIs): BombHUD, ModulePreview, ModuleWorkspace, QuickModuleSwitcher, ProgressTracker, ManualLibrary, ManualReader, DecisionTreeViewer, RuleTable, DiagramViewer, PhaseScreen, ScoreBreakdown, TeamCard, TeamManagementDrawer, HostInspectPanel, ProjectorTeamPanel, LiveAnnouncement, PreferencesDrawer. Use authoritative snapshot plus transient local UI state; manual reading position, uncommitted selections and animation preferences are not authoritative game outcomes. Instance IDs and revisions scope local state and prevent stale reset interactions.

## 15. UI acceptance criteria and verification

1. Default setup is usable without expanding Advanced; all agreed host settings remain configurable and dependent inputs retain values.
2. Invalid setup is blocked with actionable inline errors; valid warnings do not block start.
3. Team lobby supports auto balance and host edits; no role data appears before volunteer.
4. Volunteer list/count update live, toggling works until deadline, and late join never restarts countdown.
5. Selection animation reflects server winner and stays within five-second reveal; single volunteer skips animation.
6. No puzzle/manual content appears before active phase; automatic start does not require a ready action.
7. Defuser dashboard displays meaningful full previews with instance labels, including duplicate types, and no hidden solution data.
8. Sticky timer/strikes and bottom switcher remain reachable on narrow and short phones; switching preserves progress.
9. Virtual strip selection is free; only explicit Cut commits; correct strips remain visibly cut after a wrong action.
10. Keypad direct press validates each input; shuffle preserves completed symbol identity/history and prevents stale taps.
11. Battery tap and drag produce equivalent single actions; incomplete drag cancels; invalid toggle restores state; repeated toggle variants remain usable.
12. Maze D-pad moves once per press; invalid move leaves trail/position intact; neither role receives the other's secret map information; no optimal-route progress leak.
13. Mixer draft supports editing, removal, reorder and clear; only submit may strike; failed submit keeps draft under Strike Only without identifying incorrect ingredients.
14. Each module clearly shows retained correct steps after errors; reset clears obsolete state and updates corresponding manual.
15. Single-manual Expert opens reader automatically; multiple-manual Expert sees library and can switch without losing reading state.
16. Manual branch marks are local and unvalidated; tables/diagrams support readable expansion; no auto solution or hints.
17. Experts see assigned shared progress but not concrete inputs; completed Experts cannot open extra manuals normally.
18. Result explains actual score, including partial points, and exposes no solution review; Next Bomb only for authorized previous Defuser/host intervention.
19. Team summary distinguishes provisional vs final ranks and avoids individual score/blame; final session has no Next Bomb.
20. Host dashboard shows independent team phases, timers, alerts and waiting queue; state-aware interventions require appropriate confirmation.
21. Host Inspect is authorized, read-only and never mirrored to projector or players.
22. Projector adapts to 1, 2, 3–4, 5–6 and 7+ teams, preserves panel locations, shows nonblocking announcements and final podium/full ranking.
23. Audio defaults, critical countdown, supported haptics and reduced motion work without affecting game rules; no microphone access or background music.
24. Reconnect restores latest authorized phase and progress without duplicate actions, stale private data, or replayed score/selection effects.
25. Color-independent labels, adequate touch areas, keyboard focus, text size, contrast and reduced-motion alternatives are verified.
26. Settings persist locally and do not stop countdown; forced role themes coexist with accessibility settings.

### Verification matrix

- Viewports: 320, 360, 390, 480, 768, 1024, 1366 and 1920 CSS px; include short mobile heights, safe areas, portrait/landscape, browser chrome and enlarged text.
- Roles and phases: Defuser, one/multi-manual Expert, host, projector, waiting newcomer, reconnecting member; every phase including pause, insufficient players, incomplete, and final.
- Content: 2–7 Experts, duplicate module types, maximum symbol/indicator count, 6x6 Maze, long decision tree/table, long team/player names.
- Interactions: rapid taps, drag cancellation, switch during pending validation, reset while reading, incorrect submit, disconnect/reconnect, late join at deadline, simultaneous results.
- Accessibility/audio: keyboard only, screen reader smoke tests, color-vision simulation, reduced motion, muted device, browser audio blocked, unsupported vibration.
- Multiplayer: multiple teams at different difficulty/phase, late join and emergency role replacement, pause/resume, fixed session expiry, host inspect authorization and public payload inspection.
- Test types: component/state tests, interaction tests, multi-client end-to-end tests, visual regression snapshots, physical phone and projector playtest. No completed testing is claimed by this document.

## 16. Open decisions and implementation handoff

Gameplay companion retains unresolved items such as incomplete-bomb scoring, exact numeric host bounds, variant family counts, emergency replacement leakage, pause nesting, minimum override duration and mid-session team creation. This UI specification does not silently settle those rules. It does settle Maze move-count display, repeated-toggle UI support, host read-only inspection, Result Only, and fictional unit presentation (the latter follows the earlier gameplay proposal; exact label can be reviewed). Exact color contrast, responsive breakpoints, motion timings, audio assets, browser capability support and accessibility behavior require implementation verification. No current repository checkout or deployed UI was inspected for this document; component names and integration points are conceptual.

Suggested next deliverables: repository-specific architecture and implementation plan, then implement shared shell/phase routing, role-specific screens and five modules, host/projector, resilience/accessibility, and multi-client tests. Keep gameplay and UI specs together in `docs/superpowers/specs/`. Do not commit or modify repository files until authorized and a repository connection is available.
