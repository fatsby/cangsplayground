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
        order = s.strips.map((strip, index) => ({ strip, index })).filter(item => !item.strip.cut).sort((a, b) => { const diff = s.priority.indexOf(a.strip.color) - s.priority.indexOf(b.strip.color); return (s.variant === "last" ? -diff : diff) || (s.variant === "bottom" ? b.index - a.index : a.index - b.index); }).map(item => item.strip).slice(0, s.required - s.strips.filter(strip => strip.cut).length);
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
        order = [...s.layout].filter(item => !s.completed.includes(item)).sort((a, b) => s.priority.indexOf(a) - s.priority.indexOf(b));
      if (s.variant === "last") order.reverse();
      if (s.variant === "alternate") { const rest = [...order]; order.length = 0; let reverse = s.completed.length % 2 === 1; while (rest.length) { order.push(reverse ? rest.pop()! : rest.shift()!); reverse = !reverse; } }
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
        order = [...s.vials].sort((a, b) => s.priority.indexOf(a.color) - s.priority.indexOf(b.color));
      if (s.variant === "last") order.reverse();
      if (s.variant === "alternate") { const rest = [...order]; order.length = 0; while (rest.length) { order.push(rest.shift()!); if (rest.length) order.push(rest.pop()!); } }
      return (
        <>
          <b>CHEMICAL MIXER</b>
          <div>Solution: {order.slice(0, s.required).map((vial) => `${vial.id} ${s.units}u`).join(" → ")}</div>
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
      phase: team.pausedRemaining !== null || view.globalPaused ? "paused" : displayPhase(team),
      remaining:
        team.pausedRemaining !== null ? Math.ceil(team.pausedRemaining / 1000) : team.globalRemaining !== null ? Math.ceil(team.globalRemaining / 1000) : team.phase === "active" && team.deadline !== null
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
      members: ("roster" in team && team.roster ? team.roster : group?.playerIds ?? []).flatMap((id) => playerById(id) ?? []),
    };
    return { team, card };
  });
  const current = teams.find(({ card }) => card.id === drawer);
  const manage = (kind: "admit" | "override" | "replace" | "reassign" | "disband", teamId: string, extra: { playerId?: string; moduleId?: string } = {}) => void hostAct?.({ type: "bomb:manage", payload: { kind, teamId, actionId: crypto.randomUUID(), ...extra } });
  const choosePlayer = (candidates: PlayerSummary[], message: string) => {
    const name = window.prompt(`${message}\n${candidates.map(player => player.name).join(", ")}`);
    return candidates.find(player => player.name.toLowerCase() === name?.trim().toLowerCase());
  };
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
            <b>{clockText(((view.globalPausedAt ?? now) - view.startedAt) / 1000)}</b>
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
            <button className="hb" disabled={busy || view.ended} onClick={() => void hostAct?.({ type: "bomb:global-pause", payload: { pause: !view.globalPaused, actionId: crypto.randomUUID() } })}>
              <HudIcon name="pause" />
              {view.globalPaused ? "Resume all" : "Pause all"}
            </button>
            <button className="hb danger" disabled={busy || view.ended} onClick={() => { if (window.confirm("End the session? Unfinished bombs receive 0 points.")) void hostAct?.({ type: "bomb:end-session", payload: { actionId: crypto.randomUUID() } }); }}>
              End session
            </button>
          </div>
        </div>
        <div className="host-grid">
          <section aria-label="Teams">
            <div className="tcards">
              {teams.map(({ card, team }) => (
                <HostTeamCard key={card.id} team={card} individuallyPaused={team.pausedRemaining !== null} onPause={!busy && ["volunteer", "reveal", "active"].includes(team.phase) ? () => void hostAct?.({ type: "bomb:team-pause", payload: { teamId: team.id, pause: team.pausedRemaining === null, actionId: crypto.randomUUID() } }) : undefined} onManage={() => setDrawer(card.id)} />
              ))}
            </div>
          </section>
          <aside className="side">
            <AttentionPanel alerts={alerts} />
            <WaitingPanel players={waiting} onAuto={(playerId) => { const target = teams.filter(({ team }) => team.phase === "volunteer" && "roster" in team && team.roster && team.roster.length < ((session.config as { maxTeamSize?: number } | null)?.maxTeamSize ?? 5)).sort((a, b) => a.card.members.length - b.card.members.length)[0]; if (target) manage("admit", target.card.id, { playerId }); }} onAssign={(playerId) => { const name = window.prompt(`Assign to team: ${teams.map(item => item.card.name).join(", ")}`); const target = teams.find(item => item.card.name.toLowerCase() === name?.trim().toLowerCase()); if (target) manage("admit", target.card.id, { playerId }); }} />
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
                <button className="hb" disabled={busy || current.team.phase !== "active"} onClick={() => { const player = choosePlayer(current.card.members.filter(item => item.id !== current.card.defuserId), "Choose a new Defuser by name"); if (player && window.confirm("The replacement may already know private information. Continue?")) manage("replace", current.card.id, { playerId: player.id }); }}>
                  Replace Defuser…
                </button>
                <button className="hb" disabled={busy || current.team.phase !== "active"} onClick={() => { const number = window.prompt("Module number to reassign"); const module = "moduleSummaries" in current.team && current.team.moduleSummaries?.find(item => item.number === Number(number)); const player = choosePlayer(current.card.members.filter(item => item.id !== current.card.defuserId), "Choose the new Expert by name"); if (module && player && window.confirm("The previous Expert may retain private information. Continue?")) manage("reassign", current.card.id, { playerId: player.id, moduleId: module.id }); }}>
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
                <button className="hb" disabled={busy || current.card.members.length < 2 || !["waiting", "result"].includes(current.team.phase) || view.globalPaused} onClick={() => manage("override", current.card.id)}>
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
                <button className="hb danger" disabled={busy} onClick={() => { if (window.confirm("Disband this team and move its members to the waiting queue?")) { manage("disband", current.card.id); setDrawer(null); } }}>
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
