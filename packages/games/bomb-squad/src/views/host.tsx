import { useEffect, useState } from "react";
import type { SessionViewProps } from "@cangsplayground/ui";
import type { PlayerSummary } from "@cangsplayground/core";
import type { projectSession } from "../session-view";
import type { Module } from "../modules/registry";
import { HudIcon } from "./icons";
import { HostTeamCard, type HostTeamCardData } from "./host-team-card";
import { AttentionPanel, WaitingPanel, type HostAlert } from "./host-side-panels";
import { MemberChip } from "./member-chip";
import { clockText, displayPhase, TeamRing } from "./team-status";
import "./base.css";
import "./mission-control.css";
function InspectContents({ puzzle }: { puzzle: Module }) {
  switch (puzzle.kind) {
    case "wire": {
      const s = puzzle.state,
        order = [...s.strips]
          .sort((a, b) => s.priority.indexOf(a.color) - s.priority.indexOf(b.color))
          .slice(0, s.required);
      return (
        <>
          <b>WIRE CUTTING</b>
          <div>
            Solution:{" "}
            {order.map((strip) => `#${strip.id} ${strip.color.toUpperCase()}`).join(" → ")}
          </div>
          <div>
            Cut:{" "}
            {s.strips
              .filter((strip) => strip.cut)
              .map((strip) => `#${strip.id}`)
              .join(", ") || "none"}
          </div>
        </>
      );
    }
    case "keypad": {
      const s = puzzle.state,
        order = [...s.layout].sort((a, b) => s.priority.indexOf(a) - s.priority.indexOf(b));
      return (
        <>
          <b>KEYPAD</b>
          <div>Solution: {order.map((item) => item.toUpperCase()).join(" → ")}</div>
          <div>Confirmed: {s.completed.join(" → ") || "none"}</div>
        </>
      );
    }
    case "battery":
      return (
        <>
          <b>BATTERY SEQUENCE</b>
          <div>Solution: {puzzle.state.steps.join(" → ")}</div>
          <div>Confirmed: {puzzle.state.history.join(" → ") || "none"}</div>
        </>
      );
    case "mixer": {
      const s = puzzle.state,
        order = [...s.vials]
          .sort((a, b) => s.priority.indexOf(a.color) - s.priority.indexOf(b.color))
          .slice(0, s.required);
      return (
        <>
          <b>CHEMICAL MIXER</b>
          <div>Solution: {order.map((vial) => `${vial.id} ${s.units}u`).join(" → ")}</div>
        </>
      );
    }
    case "maze": {
      const s = puzzle.state,
        coord = (p: { x: number; y: number }) => `${String.fromCharCode(65 + p.x)}${p.y + 1}`;
      return (
        <>
          <b>MAZE NAVIGATION</b>
          <div>
            Position: {coord(s.position)} · Exit: {coord(s.goal)}
          </div>
          <div>
            Blocked cells: {s.forbiddenCells.join(", ") || "none"} · Blocked edges:{" "}
            {s.blockedEdges.length}
          </div>
          <div>Ordinary walls: {s.walls.join(" · ") || "none"}</div>
          <div>Multiple valid paths may exist.</div>
        </>
      );
    }
  }
}

/**
 * Mission Control: every team's bomb at a glance, who needs attention, and the per-team drawer.
 * Controls the server cannot perform yet (pause, end session, replace, reassign, disband, waiting
 * queue placement) are drawn disabled rather than hidden so the layout matches the approved design.
 */
export function HostSessionPanel({
  lobby,
  session,
  hostAct,
  busy = false,
  serverNow,
}: SessionViewProps) {
  const [now, setNow] = useState(serverNow);
  const [drawer, setDrawer] = useState<string | null>(null);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(serverNow()), 250);
    return () => window.clearInterval(timer);
  }, [serverNow]);
  const view = session.shared as ReturnType<typeof projectSession> | null;
  if (!view) return null;
  const playerById = (id: string): PlayerSummary | undefined =>
    lobby.players.find((player) => player.id === id);
  const waitingIds = "waiting" in view && Array.isArray(view.waiting) ? view.waiting : [];
  const waiting = waitingIds.flatMap((id) => playerById(id) ?? []);
  const teams = view.teams.map((team) => {
    const group = lobby.groups.find((item) => item.id === team.id);
    const card: HostTeamCardData = {
      id: team.id,
      name: group?.name ?? team.id,
      rank: team.rank,
      phase: displayPhase(team),
      remaining:
        team.phase === "active" && team.deadline !== null
          ? Math.max(0, Math.ceil((team.deadline - now) / 1000))
          : 0,
      duration: team.duration,
      attempt: team.attempt,
      difficulty: team.difficulty,
      solved: team.solved,
      total: team.total,
      strikes: team.strikes,
      maxStrikes: team.maxStrikes,
      points: team.points,
      defuserId: team.defuser ?? undefined,
      members: (group?.playerIds ?? []).flatMap((id) => playerById(id) ?? []),
    };
    return { team, card };
  });
  const current = teams.find(({ card }) => card.id === drawer);
  const alerts: HostAlert[] = [
    ...teams.flatMap(({ card }) =>
      card.members
        .filter((member) => !member.connected)
        .map((member): HostAlert => {
          const role = member.id === card.defuserId ? "Defuser" : "Expert";
          return {
            key: `off-${member.id}`,
            level: "md",
            icon: "wifioff",
            text: `${card.name.toUpperCase()} · ${role}`,
            player: member,
            after: "offline",
          };
        }),
    ),
    ...(waiting.length
      ? [
          {
            key: "waiting",
            level: "md" as const,
            icon: "glass" as const,
            text: `${waiting.length} player${waiting.length === 1 ? "" : "s"} waiting to join`,
          },
        ]
      : []),
  ];
  return (
    <div className="bs-host">
      <div className="host">
        <div className="host-bar">
          <h1>Mission Control</h1>
          <div className="kpi">
            <small>Session elapsed</small>
            <b>{clockText((now - view.startedAt) / 1000)}</b>
          </div>
          <div className="kpi">
            <small>Players · teams</small>
            <b>
              {lobby.players.length} · {teams.length}
            </b>
          </div>
          <div className="kpi">
            <small>Bombs defused</small>
            <b>{view.aggregate.defused}</b>
          </div>
          <div className="acts">
            <button className="hb" disabled>
              <HudIcon name="pause" />
              Pause all
            </button>
            <button className="hb danger" disabled>
              End session
            </button>
          </div>
        </div>
        <div className="host-grid">
          <section aria-label="Teams">
            <div className="tcards">
              {teams.map(({ card }) => (
                <HostTeamCard key={card.id} team={card} onManage={() => setDrawer(card.id)} />
              ))}
            </div>
          </section>
          <aside className="side">
            <AttentionPanel alerts={alerts} />
            <WaitingPanel players={waiting} />
          </aside>
        </div>
        {current && (
          <div
            className="drawer-ov"
            onClick={(event) => {
              if (event.target === event.currentTarget) setDrawer(null);
            }}
          >
            <div
              className="drawer"
              role="dialog"
              aria-modal="true"
              aria-label={`Manage team ${current.card.name}`}
            >
              <h2>
                Team {current.card.name.toUpperCase()}
                <button
                  className="hb"
                  aria-label="Close"
                  onClick={() => {
                    setDrawer(null);
                    void hostAct?.({ type: "bomb:inspect-close" });
                  }}
                >
                  <HudIcon name="x" />
                </button>
              </h2>
              <div className="drawer-sum">
                <TeamRing
                  name={current.card.name}
                  phase={current.card.phase}
                  seconds={current.card.remaining}
                  duration={current.card.duration}
                  attempt={current.card.attempt}
                  difficulty={current.card.difficulty}
                  variant="mring"
                />
                <span>
                  Bomb #{String(current.card.attempt).padStart(2, "0")} ·{" "}
                  {current.card.difficulty.toUpperCase()}
                  <br />
                  {current.card.phase.toUpperCase()} · {current.card.solved}/{current.card.total}{" "}
                  solved · {current.card.strikes}/{current.card.maxStrikes} strikes
                </span>
              </div>
              {current.card.members.map((member) => (
                <div className="mrow" key={member.id}>
                  <MemberChip player={member} />
                  <span className="r">
                    {member.id === current.card.defuserId ? "DEFUSER" : "EXPERT"}
                  </span>
                </div>
              ))}
              <div style={{ display: "grid", gap: 8 }}>
                <button className="hb" disabled>
                  Replace Defuser…
                </button>
                <button className="hb" disabled>
                  Reassign a manual…
                </button>
                <button
                  className="hb"
                  disabled={busy || !("canForceNext" in current.team && current.team.canForceNext)}
                  onClick={() =>
                    void hostAct?.({
                      type: "bomb:force-next",
                      payload: {
                        teamId: current.card.id,
                        attempt: current.card.attempt,
                        actionId: crypto.randomUUID(),
                      },
                    })
                  }
                >
                  Force next bomb
                </button>
                <button className="hb" disabled>
                  Allow continue with 2+
                </button>
                {"moduleSummaries" in current.team &&
                  Array.isArray(current.team.moduleSummaries) &&
                  current.team.moduleSummaries.map(
                    (module: { id: string; number: number; kind: string }) => (
                      <button
                        className="hb"
                        data-inspect
                        key={module.id}
                        disabled={busy}
                        onClick={() =>
                          void hostAct?.({
                            type: "bomb:inspect",
                            payload: { teamId: current.card.id, moduleId: module.id },
                          })
                        }
                      >
                        <HudIcon name="eye" />
                        Inspect {String(module.number).padStart(
                          2,
                          "0",
                        )} {module.kind.toUpperCase()} (private)
                      </button>
                    ),
                  )}
                <button className="hb danger" disabled>
                  Disband team…
                </button>
              </div>
              {"inspection" in view && view.inspection?.teamId === current.card.id && (
                <div className="inspect" role="region" aria-label="Private inspect view">
                  <span className="priv">
                    <HudIcon name="eye" />
                    PRIVATE · HOST ONLY · NEVER ON PROJECTOR
                  </span>
                  <InspectContents puzzle={view.inspection.puzzle} />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
