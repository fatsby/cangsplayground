import { useEffect, useState } from "react";
import { PlayerIdentity, type SessionViewProps } from "@cangsplayground/ui";
import type { projectSession } from "../session-view";
import type { Module } from "../modules/registry";
import { HudIcon } from "./icons";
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

const clock = (seconds: number) =>
  `${String(Math.floor(Math.max(0, seconds) / 60)).padStart(2, "0")}:${String(Math.floor(Math.max(0, seconds)) % 60).padStart(2, "0")}`;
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
  const waiting = "waiting" in view && Array.isArray(view.waiting) ? view.waiting : [];
  const teams = view.teams.map((team) => ({
    ...team,
    group: lobby.groups.find((group) => group.id === team.id),
    remaining:
      team.pausedRemaining !== null
        ? Math.ceil(team.pausedRemaining / 1000)
        : team.phase === "active" && team.deadline !== null
          ? Math.max(0, Math.ceil((team.deadline - now) / 1000))
          : 0,
  }));
  const current = teams.find((team) => team.id === drawer);
  return (
    <div className="bs-host">
      <div className="host">
        <div className="host-bar">
          <h1>Mission Control</h1>
          <div className="kpi">
            <small>Session elapsed</small>
            <b>{clock((now - view.startedAt) / 1000)}</b>
          </div>
          <div className="kpi">
            <small>Players · teams</small>
            <b>
              {lobby.players.length} · {teams.length}
            </b>
          </div>
          <div className="acts">
            <button className="hb" disabled>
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
              {teams.map((team) => (
                <article
                  className="tcard"
                  key={team.id}
                  aria-label={`Team ${team.group?.name ?? team.id}`}
                >
                  <div className="tc-h">
                    <b>{team.group?.name ?? team.id}</b>
                    <span className="rank">#{team.rank}*</span>
                    <span className="phase-chip">
                      {team.pausedRemaining !== null ? "PAUSED" : team.phase.toUpperCase()}
                    </span>
                  </div>
                  <div className="tc-body">
                    <div
                      className="mring"
                      role="img"
                      aria-label={`${team.group?.name ?? team.id} time left ${clock(team.remaining)}`}
                    >
                      <b>
                        {team.phase === "active" || team.pausedRemaining !== null
                          ? clock(team.remaining)
                          : "—"}
                      </b>
                    </div>
                    <div className="tc-stats">
                      <div className="row">
                        BOMB #{String(team.attempt).padStart(2, "0")} ·{" "}
                        {team.difficulty.toUpperCase()}
                      </div>
                      <div className="row">
                        {team.solved}/{team.total} SOLVED
                      </div>
                      <div className="row">
                        {team.strikes}/{team.maxStrikes} STRIKES · <b>{team.points}</b> pts
                      </div>
                    </div>
                  </div>
                  <div className="members">
                    {team.group?.playerIds.map((id) => {
                      const member = lobby.players.find((player) => player.id === id);
                      return member ? (
                        <span className="mem" key={id}>
                          <PlayerIdentity player={member} size={24} />
                          {!member.connected && " · OFFLINE"}
                        </span>
                      ) : null;
                    })}
                  </div>
                  <div className="tc-acts">
                    <button
                      className="hb"
                      disabled={busy || !["volunteer", "reveal", "active"].includes(team.phase)}
                      onClick={() =>
                        void hostAct?.({
                          type: "bomb:team-pause",
                          payload: {
                            teamId: team.id,
                            pause: team.pausedRemaining === null,
                            actionId: crypto.randomUUID(),
                          },
                        })
                      }
                    >
                      {team.pausedRemaining !== null ? "Resume" : "Pause"}
                    </button>
                    <button className="hb" onClick={() => setDrawer(team.id)}>
                      Manage
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>
          <aside className="side">
            <div className="panel">
              <h2>Attention</h2>
              <div className="alert-g">
                {teams.flatMap(
                  (team) =>
                    team.group?.playerIds.map((id) => {
                      const member = lobby.players.find((player) => player.id === id);
                      return member && !member.connected ? (
                        <div className="alert-i md" key={id}>
                          {team.group?.name} · <PlayerIdentity player={member} size={18} /> offline
                        </div>
                      ) : null;
                    }) ?? [],
                )}
                {waiting.length > 0 && (
                  <div className="alert-i md">
                    {waiting.length} player{waiting.length === 1 ? "" : "s"} waiting to join
                  </div>
                )}
              </div>
            </div>
            <div className="panel">
              <h2>Waiting queue</h2>
              {waiting.map((id) => {
                const member = lobby.players.find((player) => player.id === id);
                return member ? (
                  <div className="queue" key={id}>
                    <PlayerIdentity player={member} size={24} />
                  </div>
                ) : null;
              })}
            </div>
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
              aria-label={`Manage team ${current.group?.name ?? current.id}`}
            >
              <h2>
                Team {current.group?.name ?? current.id}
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
              <div>
                Bomb #{String(current.attempt).padStart(2, "0")} ·{" "}
                {current.difficulty.toUpperCase()}
                <br />
                {current.phase.toUpperCase()} · {current.solved}/{current.total} solved ·{" "}
                {current.strikes}/{current.maxStrikes} strikes
              </div>
              {current.group?.playerIds.map((id) => {
                const member = lobby.players.find((player) => player.id === id);
                return member ? (
                  <div className="mrow" key={id}>
                    <PlayerIdentity player={member} size={24} />
                    <span className="r">{id === current.defuser ? "DEFUSER" : "EXPERT"}</span>
                  </div>
                ) : null;
              })}
              <div style={{ display: "grid", gap: 8 }}>
                <button
                  className="hb"
                  disabled={busy || !("canForceNext" in current && current.canForceNext)}
                  onClick={() =>
                    void hostAct?.({
                      type: "bomb:force-next",
                      payload: {
                        teamId: current.id,
                        attempt: current.attempt,
                        actionId: crypto.randomUUID(),
                      },
                    })
                  }
                >
                  Force next bomb
                </button>
                {"moduleSummaries" in current &&
                  Array.isArray(current.moduleSummaries) &&
                  current.moduleSummaries.map(
                    (module: { id: string; number: number; kind: string }) => (
                      <button
                        className="hb"
                        data-inspect
                        key={module.id}
                        disabled={busy}
                        onClick={() =>
                          void hostAct?.({
                            type: "bomb:inspect",
                            payload: { teamId: current.id, moduleId: module.id },
                          })
                        }
                      >
                        Inspect {String(module.number).padStart(2, "0")} {module.kind.toUpperCase()}{" "}
                        (private)
                      </button>
                    ),
                  )}
              </div>
              {"inspection" in view && view.inspection?.teamId === current.id && (
                <div className="inspect" role="region" aria-label="Private inspect view">
                  <span className="priv">PRIVATE · HOST ONLY · NEVER ON PROJECTOR</span>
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
