import { useCallback, useEffect, useRef, useState } from "react";
import type { LobbyView } from "@cangsplayground/core";
import type { SessionViewProps } from "@cangsplayground/ui";
import type { projectSession } from "../session-view";
import { VolunteerPhase } from "./volunteer";
import { InsufficientPhase, RoleReveal, WaitingPhase } from "./phases";
import { HudIcon } from "./icons";
import { defaultPreferences, loadPreferences, savePreferences, SettingsSheet } from "./settings";
import "./base.css";
import "./hud.css";
import { ActiveDefuser, type DefuserModule } from "./active-defuser";
import { ActiveExpert, type ExpertManual } from "./active-expert";
import { ResultPhase } from "./result";
import { ResultTransition } from "./result-transition";
import { TeamSummary } from "./summary";
import { GameAudio } from "./audio";
import { timerCue } from "./timer-cues";
import { useOnline } from "./use-online";
import { prefersReducedMotion } from "./reduced-motion";

export function PlayerSessionScreen({
  session,
  lobby,
  me,
  act,
  serverNow,
}: SessionViewProps & { me: NonNullable<LobbyView["me"]> }) {
  const [now, setNow] = useState(serverNow);
  const [pending, setPending] = useState(false);
  const [settings, setSettings] = useState(false);
  const online = useOnline();
  // Final bomb: the result the player already read, so the summary can follow it locally.
  const [resultRead, setResultRead] = useState<string | null>(null);
  const lastActive = useRef<
    | (
        | {
            bombId: string;
            role: "defuser";
            props: Omit<Parameters<typeof ActiveDefuser>[0], "onSettings" | "onAction">;
          }
        | {
            bombId: string;
            role: "expert";
            props: Omit<Parameters<typeof ActiveExpert>[0], "onSettings">;
          }
      )
    | null
  >(null);
  const seenTransition = useRef<string | null>(null);
  const [, updateTransition] = useState(0);
  const finishTransition = useCallback(() => {
    seenTransition.current = lastActive.current?.bombId ?? null;
    lastActive.current = null;
    updateTransition((value) => value + 1);
  }, []);
  const [preferences, setPreferences] = useState(() => {
    try {
      return loadPreferences(window.localStorage);
    } catch {
      return defaultPreferences;
    }
  });
  const audio = useRef<GameAudio | null>(null);
  const previousClock = useRef<{ bomb: string; seconds: number } | null>(null);
  const previousProgress = useRef<{
    bomb: string;
    strikes: number;
    solved: number;
    phase: string;
  } | null>(null);
  useEffect(() => {
    const instance = new GameAudio();
    audio.current = instance;
    return () => {
      instance.close();
      audio.current = null;
    };
  }, []);
  useEffect(() => {
    const unlock = () => audio.current?.unlock(preferences);
    document.addEventListener("pointerdown", unlock, true);
    document.addEventListener("keydown", unlock, true);
    return () => {
      document.removeEventListener("pointerdown", unlock, true);
      document.removeEventListener("keydown", unlock, true);
    };
  }, [preferences]);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(serverNow()), 250);
    return () => window.clearInterval(timer);
  }, [serverNow]);
  const view = session.shared as ReturnType<typeof projectSession> | null;
  const team = view?.teams.find((item) => "roster" in item && item.roster?.includes(me.playerId));
  useEffect(() => {
    if (!team || team.phase !== "active" || team.deadline === null) {
      previousClock.current = null;
      return;
    }
    const bomb = `${team.id}:${team.attempt}`;
    const seconds = Math.max(0, Math.ceil((team.deadline - now) / 1000));
    const previous = previousClock.current;
    const cue = timerCue(previous?.bomb === bomb ? previous.seconds : null, seconds);
    if (cue === "warning" || cue === "countdown") audio.current?.play(cue, preferences, true);
    previousClock.current = { bomb, seconds };
  }, [team, now, preferences]);
  useEffect(() => {
    if (
      !team ||
      (team.phase !== "active" && team.phase !== "result" && team.phase !== "finished")
    ) {
      previousProgress.current = null;
      return;
    }
    const bomb = `${team.id}:${team.attempt}`;
    const previous = previousProgress.current;
    const vibrate = (pattern: number | number[]) => {
      if (preferences.haptics) {
        try {
          navigator.vibrate?.(pattern);
        } catch {
          /* Optional device feature. */
        }
      }
    };
    if (previous?.bomb === bomb && previous.phase === "active") {
      if (team.phase !== "active" && team.outcome !== "incomplete" && team.outcome) {
        audio.current?.play(team.outcome === "defused" ? "defused" : "exploded", preferences);
        if (
          team.outcome === "exploded" &&
          !preferences.sfx &&
          "result" in team &&
          team.result?.reason === "time"
        )
          audio.current?.play("exploded", preferences, true);
        vibrate(team.outcome === "defused" ? 80 : [200, 100, 300]);
      } else if (team.strikes > previous.strikes) {
        audio.current?.play("wrong", preferences);
        vibrate([40, 60, 40]);
      } else if (team.solved > previous.solved) {
        audio.current?.play("solved", preferences);
        vibrate(80);
      }
    }
    previousProgress.current = {
      bomb,
      strikes: team.strikes,
      solved: team.solved,
      phase: team.phase,
    };
  }, [team, preferences]);
  if (!view) return null;
  if (!team || (team.phase !== "active" && team.phase !== "result" && team.phase !== "finished"))
    lastActive.current = null;
  const player = (id: string) => lobby.players.find((item) => item.id === id);
  const group = team && lobby.groups.find((item) => item.id === team.id);
  const seconds = team?.deadline == null ? 0 : Math.max(0, Math.ceil((team.deadline - now) / 1000));
  const volunteer = async (willing: boolean) => {
    if (!act || !team || pending) return;
    setPending(true);
    try {
      await act({
        type: "bomb:volunteer",
        payload: { actionId: crypto.randomUUID(), attempt: team.attempt, willing },
      });
    } finally {
      setPending(false);
    }
  };
  if (
    team?.phase === "active" &&
    "role" in team &&
    team.role === "defuser" &&
    "modules" in team &&
    team.modules &&
    team.bombId
  ) {
    const send = async (module: DefuserModule, input: unknown) => {
      if (!act || pending) return;
      setPending(true);
      try {
        await act({
          type: "bomb:module",
          payload: {
            actionId: crypto.randomUUID(),
            bombId: team.bombId,
            moduleId: module.id,
            revision: module.revision,
            input,
          },
        });
      } finally {
        setPending(false);
      }
    };
    const reduced = prefersReducedMotion(preferences.motion);
    lastActive.current = {
      bombId: team.bombId,
      role: "defuser",
      props: {
        teamName: group?.name ?? team.id,
        attempt: team.attempt,
        difficulty: team.difficulty,
        seconds,
        duration: team.duration,
        strikes: team.strikes,
        maxStrikes: team.maxStrikes,
        modules: team.modules as DefuserModule[],
        pending: true,
        reducedMotion: reduced,
      },
    };
    return (
      <div className="bs-game">
        <ActiveDefuser
          teamName={group?.name ?? team.id}
          attempt={team.attempt}
          difficulty={team.difficulty}
          seconds={seconds}
          duration={team.duration}
          strikes={team.strikes}
          maxStrikes={team.maxStrikes}
          modules={team.modules as DefuserModule[]}
          pending={pending}
          offline={!online}
          reducedMotion={reduced}
          onSettings={() => setSettings(true)}
          onAction={send}
        />
        {settings && (
          <SettingsSheet
            value={preferences}
            audioReady={audio.current?.ready ?? false}
            onClose={() => setSettings(false)}
            onChange={(value) => {
              setPreferences(value);
              try {
                savePreferences(window.localStorage, value);
              } catch {
                /* Storage is optional. */
              }
            }}
          />
        )}
      </div>
    );
  }
  if (
    team?.phase === "active" &&
    "role" in team &&
    team.role === "expert" &&
    "manuals" in team &&
    team.manuals &&
    team.bombId
  ) {
    lastActive.current = {
      bombId: team.bombId,
      role: "expert",
      props: {
        teamName: group?.name ?? team.id,
        attempt: team.attempt,
        difficulty: team.difficulty,
        seconds,
        duration: team.duration,
        strikes: team.strikes,
        maxStrikes: team.maxStrikes,
        solved: team.solved,
        total: team.total,
        manuals: team.manuals as ExpertManual[],
      },
    };
    return (
      <div className="bs-game">
        <ActiveExpert
          teamName={group?.name ?? team.id}
          attempt={team.attempt}
          difficulty={team.difficulty}
          seconds={seconds}
          duration={team.duration}
          strikes={team.strikes}
          maxStrikes={team.maxStrikes}
          solved={team.solved}
          total={team.total}
          manuals={team.manuals as ExpertManual[]}
          offline={!online}
          onSettings={() => setSettings(true)}
        />
        {settings && (
          <SettingsSheet
            value={preferences}
            audioReady={audio.current?.ready ?? false}
            onClose={() => setSettings(false)}
            onChange={(value) => {
              setPreferences(value);
              try {
                savePreferences(window.localStorage, value);
              } catch {
                /* Storage is optional. */
              }
            }}
          />
        )}
      </div>
    );
  }
  if (
    (team?.phase === "result" || team?.phase === "finished") &&
    "result" in team &&
    team.result &&
    lastActive.current?.bombId === team.result.bombId &&
    seenTransition.current !== team.result.bombId
  ) {
    const capture = lastActive.current;
    const reduced = prefersReducedMotion(preferences.motion);
    return (
      <ResultTransition
        reason={team.result.reason}
        maxStrikes={team.maxStrikes}
        reduced={reduced}
        onDone={finishTransition}
      >
        {capture.role === "defuser" ? (
          <ActiveDefuser
            {...capture.props}
            seconds={team.result.remaining}
            strikes={team.strikes}
            onSettings={() => {}}
            onAction={() => {}}
          />
        ) : (
          <ActiveExpert
            {...capture.props}
            seconds={team.result.remaining}
            strikes={team.strikes}
            onSettings={() => {}}
          />
        )}
      </ResultTransition>
    );
  }
  let content = null;
  if (!team) content = <WaitingPhase />;
  else if (
    team.phase === "waiting" &&
    "roster" in team &&
    team.roster &&
    "minimum" in team &&
    team.minimum
  )
    content = <InsufficientPhase count={team.roster.length} minimum={team.minimum} />;
  else if (
    team.phase === "volunteer" &&
    "roster" in team &&
    team.roster &&
    "volunteers" in team &&
    team.volunteers
  )
    content = (
      <VolunteerPhase
        index={team.attempt + 1}
        difficulty={team.difficulty}
        seconds={seconds}
        me={me.playerId}
        roster={team.roster.flatMap((id) => {
          const member = player(id);
          return member ? [member] : [];
        })}
        volunteers={team.volunteers}
        onVolunteer={volunteer}
        pending={pending}
      />
    );
  else if (team.phase === "reveal" && "role" in team && team.role && team.defuser) {
    const defuser = player(team.defuser);
    const eligible = (team.volunteers ?? []).length ? (team.volunteers ?? []) : (team.roster ?? []);
    const revealCandidates = eligible.flatMap((id) => {
      const member = player(id);
      return member ? [member] : [];
    });
    if (defuser)
      content = (
        <RoleReveal
          role={team.role}
          defuser={defuser}
          assignments={team.assignments ?? []}
          moduleCount={team.total}
          difficulty={team.difficulty}
          duration={team.duration}
          maxStrikes={team.maxStrikes}
          seconds={seconds}
          viewerId={me.playerId}
          candidates={revealCandidates}
          volunteers={team.volunteers ?? []}
          reduced={prefersReducedMotion(preferences.motion)}
        />
      );
  } else if (
    team.phase === "finished" &&
    team.outcome !== "incomplete" &&
    "result" in team &&
    team.result &&
    "resultModules" in team &&
    team.resultModules &&
    resultRead !== team.result.bombId
  ) {
    const bombId = team.result.bombId;
    content = (
      <ResultPhase
        outcome={team.result.outcome}
        reason={team.result.reason}
        score={team.result.score}
        modules={team.resultModules}
        remaining={team.result.remaining}
        strikes={team.strikes}
        maxStrikes={team.maxStrikes}
        attempt={team.attempt}
        difficulty={team.difficulty}
        points={team.points}
        rank={team.rank}
        canNext={false}
        pending={false}
        onNext={() => {}}
        onSummary={() => setResultRead(bombId)}
      />
    );
  } else if (
    team.phase === "finished" &&
    "history" in team &&
    team.history &&
    "contributions" in team &&
    team.contributions
  ) {
    content = (
      <TeamSummary
        name={group?.name ?? team.id}
        rank={team.rank}
        final={view.ended}
        points={team.points}
        history={team.history}
        contributions={team.contributions}
        players={lobby.players}
      />
    );
  } else if (
    team.phase === "result" &&
    "result" in team &&
    team.result &&
    "resultModules" in team &&
    team.resultModules
  ) {
    const defuser =
      team.phase === "result" && team.defuser && team.defuser !== me.playerId
        ? player(team.defuser)
        : undefined;
    const next = async () => {
      if (!act || pending) return;
      setPending(true);
      try {
        await act({
          type: "bomb:next",
          payload: { actionId: crypto.randomUUID(), attempt: team.attempt },
        });
      } finally {
        setPending(false);
      }
    };
    content = (
      <ResultPhase
        outcome={team.result.outcome}
        reason={team.result.reason}
        score={team.result.score}
        modules={team.resultModules}
        remaining={team.result.remaining}
        strikes={team.strikes}
        maxStrikes={team.maxStrikes}
        attempt={team.attempt}
        difficulty={team.difficulty}
        points={team.points}
        rank={team.rank}
        canNext={team.canNext}
        defuser={defuser || undefined}
        pending={pending}
        onNext={next}
      />
    );
  }
  return (
    <div className="bs-game">
      <div className="hud t-ok">
        <div className="hud-top" style={{ paddingBottom: 10 }}>
          <span
            className="hbtn"
            aria-hidden="true"
            style={{ background: "none", borderColor: "transparent" }}
          >
            <HudIcon name="bomb" />
          </span>
          <div className="hud-id">
            <span>TEAM</span>
            <b>{group?.name ?? "WAITING"}</b>
            {team && (
              <>
                <span>·</span>
                <span>
                  #{String(team.attempt + (team.phase === "volunteer" ? 1 : 0)).padStart(2, "0")}
                </span>
                <span className={`diff ${team.difficulty}`}>{team.difficulty.toUpperCase()}</span>
              </>
            )}
            <span className="hud-net">
              {online ? (
                <>
                  <HudIcon name="wifi" />
                  <span className="sr">Connected</span>
                </>
              ) : (
                <>
                  <HudIcon name="wifioff" />
                  <span>OFFLINE</span>
                </>
              )}
            </span>
          </div>
          <button
            className="hbtn"
            aria-label="Settings"
            aria-haspopup="dialog"
            onClick={() => setSettings(true)}
          >
            <HudIcon name="gear" />
          </button>
        </div>
      </div>
      {content}
      {settings && (
        <SettingsSheet
          value={preferences}
          audioReady={audio.current?.ready ?? false}
          onClose={() => setSettings(false)}
          onChange={(value) => {
            setPreferences(value);
            try {
              savePreferences(window.localStorage, value);
            } catch {
              /* Storage is optional. */
            }
          }}
        />
      )}
    </div>
  );
}
