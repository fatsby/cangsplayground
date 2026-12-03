import { useState, type FormEvent } from "react";
import { configSchema, moduleTypes, type Config } from "../config";
import "./host.css";

export function HostConfigForm({
  config,
  disabled = false,
  onSave,
  onValuesChange,
}: {
  config: Record<string, unknown>;
  disabled?: boolean;
  onSave: (value: Record<string, unknown>) => Promise<boolean>;
  onValuesChange?: (value: Record<string, unknown>) => void;
}) {
  const [value, setValue] = useState(() =>
    configSchema.safeParse(config).success ? configSchema.parse(config) : configSchema.parse({}),
  );
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const change = (next: Config) => {
    setValue(next);
    onValuesChange?.(next);
  };
  const numeric = (
    key:
      | "minTeamSize"
      | "maxTeamSize"
      | "bombCount"
      | "sessionMinutes"
      | "maxStrikes"
      | "easySeconds"
      | "mediumSeconds"
      | "hardSeconds"
      | "extraSeconds",
    label: string,
    min?: number,
    max?: number,
  ) => (
    <label>
      {label}
      <input
        type="number"
        min={min}
        max={max}
        step="1"
        value={Number.isNaN(value[key]) ? "" : value[key]}
        disabled={disabled || saving}
        onChange={(event) =>
          change({
            ...value,
            [key]: event.target.value === "" ? Number.NaN : Number(event.target.value),
          })
        }
      />
    </label>
  );
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const parsed = configSchema.safeParse(value);
    if (!parsed.success) {
      setError(parsed.error.issues.map((issue) => issue.message).join(" · "));
      return;
    }
    setError("");
    setSaving(true);
    try {
      await onSave(parsed.data);
    } finally {
      setSaving(false);
    }
  };
  return (
    <form className="bs-host-config" onSubmit={submit} noValidate>
      <div className="config-grid">
        {numeric("minTeamSize", "Minimum team size", 2, 8)}
        {numeric("maxTeamSize", "Maximum team size for late joins", 2, 8)}
        <label>
          Difficulty
          <select
            value={value.difficulty}
            disabled={disabled || saving}
            onChange={(event) =>
              change({ ...value, difficulty: event.target.value as Config["difficulty"] })
            }
          >
            <option value="progressive">Progressive</option>
            <option value="easy">Easy only</option>
            <option value="medium">Medium only</option>
            <option value="hard">Hard only</option>
          </select>
        </label>
        <label>
          Session mode
          <select
            value={value.sessionMode}
            disabled={disabled || saving}
            onChange={(event) =>
              change({ ...value, sessionMode: event.target.value as Config["sessionMode"] })
            }
          >
            <option value="count">Fixed bomb count</option>
            <option value="duration">Fixed session duration</option>
            <option value="endless">Endless</option>
          </select>
        </label>
        {value.sessionMode === "count" && numeric("bombCount", "Bomb count", 1)}
        {value.sessionMode === "duration" &&
          numeric("sessionMinutes", "Session duration (minutes)", 1)}
      </div>
      <fieldset disabled={disabled || saving}>
        <legend>Module pool</legend>
        <div className="module-pool">
          {moduleTypes.map((kind) => (
            <label key={kind}>
              <input
                type="checkbox"
                value={kind}
                checked={value.modulePool.includes(kind)}
                onChange={(event) =>
                  change({
                    ...value,
                    modulePool: event.target.checked
                      ? [...value.modulePool, kind]
                      : value.modulePool.filter((item) => item !== kind),
                  })
                }
              />
              {
                {
                  wire: "Wire Cutting",
                  keypad: "Keypad",
                  battery: "Battery Sequence",
                  maze: "Maze Navigation",
                  mixer: "Chemical Mixer",
                }[kind]
              }
            </label>
          ))}
        </div>
      </fieldset>
      <details>
        <summary>Advanced settings</summary>
        <div className="config-grid">
          <label>
            Failure penalty
            <select
              value={value.penalty}
              disabled={disabled || saving}
              onChange={(event) =>
                change({ ...value, penalty: event.target.value as Config["penalty"] })
              }
            >
              <option value="strike-only">Strike only</option>
              <option value="strike-reset">Strike + reset</option>
              <option value="adaptive">Adaptive</option>
            </select>
          </label>
          {numeric("maxStrikes", "Maximum strikes", 1)}
          {numeric("easySeconds", "Easy base timer (seconds)", 1)}
          {numeric("mediumSeconds", "Medium base timer (seconds)", 1)}
          {numeric("hardSeconds", "Hard base timer (seconds)", 1)}
          {numeric("extraSeconds", "Extra module time (seconds)", 0)}
        </div>
        <button
          type="button"
          disabled={disabled || saving}
          onClick={() => change(configSchema.parse({}))}
        >
          Reset to defaults
        </button>
      </details>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={disabled || saving}>
        Save settings
      </button>
    </form>
  );
}
