import { HudIcon } from "./icons";
import { useEffect, useRef } from "react";
import "./base.css";
import "./hud.css";
import "./settings.css";
import { z } from "zod";
export interface Preferences {
  sfx: boolean;
  timerAudio: boolean;
  haptics: boolean;
  motion: "system" | "reduce" | "full";
  volume: number;
}
export const defaultPreferences: Preferences = {
  sfx: false,
  timerAudio: false,
  haptics: true,
  motion: "system",
  volume: 50,
};
const preferenceSchema = z
  .object({
    sfx: z.boolean(),
    timerAudio: z.boolean(),
    haptics: z.boolean(),
    motion: z.enum(["system", "reduce", "full"]),
    volume: z.number().min(0).max(100),
  })
  .strict();
export function loadPreferences(storage: Pick<Storage, "getItem">): Preferences {
  try {
    const value = storage.getItem("bomb-squad-preferences");
    if (value) {
      const parsed = preferenceSchema.safeParse(JSON.parse(value));
      if (parsed.success) return parsed.data;
    }
  } catch {
    /* Storage may be unavailable. */
  }
  return { ...defaultPreferences };
}
export function savePreferences(storage: Pick<Storage, "setItem">, value: Preferences): void {
  const parsed = preferenceSchema.safeParse(value);
  if (!parsed.success) return;
  try {
    storage.setItem("bomb-squad-preferences", JSON.stringify(parsed.data));
  } catch {
    /* Gameplay does not depend on storage. */
  }
}
export function SettingsSheet({
  value,
  onChange,
  onClose,
  audioReady = true,
}: {
  value: Preferences;
  onChange: (value: Preferences) => void;
  onClose: () => void;
  audioReady?: boolean;
}) {
  const dialog = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const focusable = () => [
      ...(dialog.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ) ?? []),
    ];
    focusable()[0]?.focus();
    const keydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        close.current();
        return;
      }
      if (event.key !== "Tab") return;
      const items = focusable(),
        first = items[0],
        last = items.at(-1);
      if (!first || !last) return;
      if (
        event.shiftKey &&
        (document.activeElement === first || !dialog.current?.contains(document.activeElement))
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", keydown);
    return () => {
      document.removeEventListener("keydown", keydown);
      previous?.focus();
    };
  }, []);
  return (
    <div className="bs-game">
      <div
        className="sheet-ov"
        onClick={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
      >
        <div
          ref={dialog}
          className="settings"
          role="dialog"
          aria-modal="true"
          aria-label="Settings"
        >
          <h2>
            <HudIcon name="gear" />
            {"\u00a0"} SETTINGS
            <button className="hbtn" onClick={onClose} aria-label="Close settings">
              <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </h2>
          {(
            [
              ["sfx", "Sound effects"],
              ["timerAudio", "Timer audio (last 10 s)"],
              ["haptics", "Haptic feedback"],
            ] as const
          ).map(([key, label]) => (
            <div className="srow" key={key}>
              <span>{label}</span>
              <button
                className="tog"
                role="switch"
                aria-label={label}
                aria-checked={value[key]}
                onClick={() => onChange({ ...value, [key]: !value[key] })}
              />
            </div>
          ))}
          <div className="srow">
            <span>Reduced motion</span>
            <div className="seg3" role="group" aria-label="Reduced motion">
              {(
                [
                  ["system", "SYSTEM"],
                  ["reduce", "ON"],
                  ["full", "OFF"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  aria-pressed={value.motion === key}
                  onClick={() => onChange({ ...value, motion: key })}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
          <div className="srow">
            <label htmlFor="bs-volume">Volume</label>
            <input
              id="bs-volume"
              type="range"
              min="0"
              max="100"
              step="10"
              value={value.volume}
              onChange={(event) => onChange({ ...value, volume: Number(event.target.value) })}
            />
          </div>
          {(value.sfx || value.timerAudio) && !audioReady && (
            <p style={{ margin: 0, fontSize: 12, color: "var(--accent)" }}>
              Sound starts after your next tap or key press.
            </p>
          )}
          <p style={{ margin: 0, fontSize: 12, color: "var(--tx2)" }}>
            The bomb timer keeps running while this is open.
          </p>
        </div>
      </div>
    </div>
  );
}
