# Bomb Squad implementation evidence — work in progress

The pinned visual reference was copied locally and verified as SHA-256 `e4339bf4aed5f9849f77c53770be4c932ffccd132167ee96b228b0cd264da752`. The game is connected to the real lobby, Socket.IO transport and registries in this worktree, but it is **not release-ready**: the open gameplay decisions, several required interventions and the visual/acceptance matrix remain unfinished.

## Browser observations, not acceptance

The following captures used Orca's Electron browser, Chromium `156.0.8078.100` / Electron `45.4.1`, Linux, DPR 1, dark color scheme and system reduced motion off. The actual app used separate local ports 43107/43108; the pinned reference was served from port 43109. The player capture used 390×844 CSS pixels; host and projector used 1366×768. The app was exercised through lobby creation, join, group assignment, game selection and preparation. The host's Force Next command advanced the actual server session. Captures were taken before subsequent changes and do not establish current pixel parity.

| Surface | Reference | Actual | Side by side | Unmasked pixel difference |
|---|---|---|---|---|
| Expert Maze, mobile | [reference](bomb-squad-evidence/reference-expert-390.png) | [actual](bomb-squad-evidence/actual-expert-390.png) | [pair](bomb-squad-evidence/side-by-side-expert-390.png) | [diff](bomb-squad-evidence/diff-expert-390.png) |
| Host, desktop | [reference](bomb-squad-evidence/reference-host-1366.png) | [actual](bomb-squad-evidence/actual-host-1366.png) | [pair](bomb-squad-evidence/side-by-side-host-1366.png) | [diff](bomb-squad-evidence/diff-host-1366.png) |
| Projector, desktop | [reference](bomb-squad-evidence/reference-projector-1366.png) | [actual](bomb-squad-evidence/actual-projector-1366.png) | [pair](bomb-squad-evidence/side-by-side-projector-1366.png) | [diff](bomb-squad-evidence/diff-projector-1366.png) |

These pairs are **not a valid pixel acceptance comparison**: they use different authorized data, different team sizes and phases, dynamic timers, and the reference's preview chrome. The initial manual capture revealed an accidental red border and unreadable light text; those were fixed and the actual mobile image shown above is after that fix. The outer lobby header and padding also differed; opt-in full-bleed player/projector shells were added afterward, so the older projector image includes chrome that has since been removed. Differences in manual map, icons, module progress, host controls and layout remain to be checked against matched deterministic fixtures. No masking was applied to these diagnostic diffs. No fixed-frame motion recording or physical-device/projector review has been completed.

The three Orca tabs shared browser storage and converged on one player identity, so this exploratory pass does **not** demonstrate independent browser clients. Automated Socket.IO tests use distinct clients and cover token reconnect, host-only Inspect and public payload filtering, but do not replace the planned multi-client browser matrix.

## Remaining release gates

- Obtain the owner decisions already requested for incomplete scoring, numeric host bounds, variant family count, nested pause, replacement knowledge leakage, override duration, waiting/admission and restart recovery. Proposed values have not been approved.
- Finish host interventions, pause/recovery, safe admission/transfers, variant families and generation validation. Fixed-count completion and an initial server-derived team summary are implemented; timed incomplete scoring remains unresolved. The current puzzle rules are only initial families and do not meet the planned variety or playtest bar.
- Complete all represented visual states and interaction details, including manual trees, projector events, audio/haptics, Mixer drag and motion, case/result animation and accessibility. Existing component tests are partial evidence, not a fidelity audit.
- Run the full BS-01–BS-22 and UI acceptance matrices with independent browser sessions, matched deterministic fixtures, image and motion review at every required viewport, reduced motion, supported devices and a physical projector. Playtest with the required ESL participants and team sizes.

## Latest checks

`pnpm test`, `pnpm typecheck`, `pnpm lint` and `pnpm build` passed after commit `e5dee54`; the full test run included 51 Bomb Squad package tests, 177 server tests and 424 web tests. An earlier concurrent full run timed out in the server simulation; a later run timed out in an existing Murder Mystery intro test, which passed alone and in the full rerun. Build initially exposed nested keyframes unsupported by Lightning CSS; moving those keyframes to the stylesheet top level fixed the build. Timer and outcome/strike/solved cues are wired, but other action cues and device-level sound and haptic verification remain.
