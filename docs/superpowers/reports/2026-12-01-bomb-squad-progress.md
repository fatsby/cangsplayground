# Bomb Squad — local functional build

The seven UI commits through `84b7982` were integrated with the real lobby, game registry, Socket.IO server and web application. The owner approved the eight gameplay decisions recorded in the plan; the pinned HTML reference was verified as SHA-256 `e4339bf4aed5f9849f77c53770be4c932ffccd132167ee96b228b0cd264da752`.

The implementation includes server-authoritative timing and permissions, team/global nested pause, incomplete final-bomb scoring, host admission and team management, one-bomb minimum override, role replacement and manual reassignment. Maze blocks out-of-grid input on the client and safely rejects it on the server; in-grid wall collisions retain the strike rule. Reconnection is supported while the server remains live; restart recovery is outside the approved scope.

Functional smoke used isolated local server ports and independently isolated Chromium contexts for Host, Projector, two teams and four players. It checked private role payloads, Maze edge and in-grid controls, nested team/global pause and resume, and an exploded final bomb through its score breakdown and team summary. Server tests separately exercised host team management and authorization. The previous successful-defusal smoke and automated five-module solution scenarios predate the UI merge; they do not prove every merged UI path.

The owner replaced formal visual acceptance, the browser/device matrix and playtest with this local functional milestone. Those checks, comprehensive post-merge end-to-end coverage of each host command and physical-device audio/touch validation were not performed. The intended next step is the coordinator's local-only Docker run, without deployment or changes to the running stack.
