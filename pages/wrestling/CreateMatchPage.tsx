// rmv-stories/pages/wrestling/CreateMatchPage.tsx
import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import * as T from "../../types";
import { defaultRulesFor } from "../../types";
import { useData } from "../../contexts/DataContext";
import * as Common from "../../components/common";

/** --- Match Types (display/context only) --- */
const matchTypes = [
  "Exhibition",
  "Royal Rumble",
  "I Quit",
  "Title",
  "Cup",
  "League",
] as const;

/** --- Game Modes (mechanics) --- */
const modes: T.GameMode[] = [
  "EXHIBITION",
  "BEST_OF",
  "IRON_MAN",
  "LAST_MAN_STANDING",
  "NO_DQ",
  "CUSTOM",
];

const difficulties: T.Difficulty[] = ["easy", "normal", "hard", "legend"];

const CreateMatchPage: React.FC = () => {
  const navigate = useNavigate();
  const { characters, addMatch } = useData();

  // form state
  const [name, setName] = useState("New Match");
  const [typeLabel, setTypeLabel] = useState<(typeof matchTypes)[number]>("Exhibition");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [gameMode, setGameMode] = useState<T.GameMode>("EXHIBITION");
  const [difficulty, setDifficulty] = useState<T.Difficulty>("normal");
  const [rules, setRules] = useState<T.Rules>(() => defaultRulesFor("EXHIBITION"));
  const [control, setControl] = useState<Record<string, T.PlayerControl>>({});

  // when mode changes, reset rules to sensible defaults (user can tweak after)
  useEffect(() => {
    setRules(defaultRulesFor(gameMode));
  }, [gameMode]);

  // keep control map in sync with chosen wrestlers
  useEffect(() => {
    setControl((prev) => {
      const next: Record<string, T.PlayerControl> = {};
      for (const id of selectedIds) next[id] = prev[id] || "cpu";
      return next;
    });
  }, [selectedIds]);

  // helpers
  const toggleWrestler = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id).slice(0, 2);
      if (prev.length >= 2) return [prev[1], id]; // keep max 2, replace first
      return [...prev, id];
    });
  };

  const canSave = selectedIds.length === 2;

  const selectedChars = useMemo(
    () => selectedIds.map((id) => characters.find((c) => c.id === id)).filter(Boolean) as T.Character[],
    [selectedIds, characters]
  );

  const onSave = async () => {
    if (!canSave) {
      alert("Please select exactly two wrestlers.");
      return;
    }

    // Prepare the match data
    const newMatch: T.Match = {
      name,
      type: typeLabel || "Exhibition", // display/context
      wrestlerIds: selectedIds,
      gameMode,
      difficulty,
      control,
      rules,
      status: "active",
      log: [],
      comments: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // Add the match and get the result
    const created = addMatch(newMatch); 

    // Ensure that the created match has an ID
    if (created && created.id) {
      navigate(`/wrestling/matches/${created.id}`);
    } else {
      console.error("Failed to create match or match does not have an ID");
    }
  };

  // UI components
  const RuleToggle: React.FC<{
    label: string;
    value: boolean;
    onChange: (v: boolean) => void;
    disabled?: boolean;
  }> = ({ label, value, onChange, disabled }) => (
    <label className="flex items-center gap-2 text-sm">
      <input
        type="checkbox"
        checked={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className={disabled ? "opacity-60" : ""}>{label}</span>
    </label>
  );

  const NumberField: React.FC<{
    label: string;
    value?: number;
    onChange: (n: number) => void;
    min?: number;
    max?: number;
    step?: number;
    disabled?: boolean;
    suffix?: string;
  }> = ({ label, value, onChange, min, max, step = 1, disabled, suffix }) => (
    <label className="block text-sm">
      <div className="mb-1">{label}</div>
      <div className="flex items-center gap-2">
        <input
          type="number"
          className="w-28 border rounded px-2 py-1 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
          value={value ?? ""}
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
        />
        {suffix && <span className="text-gray-500">{suffix}</span>}
      </div>
    </label>
  );

  return (
    <div className="max-w-6xl mx-auto p-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Create Match</h1>
        <p className="text-gray-500">Pick wrestlers, mode, rules, and who is human vs CPU.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* LEFT: Wrestler selection */}
        <div className="lg:col-span-2">
          <Common.Card className="p-6">
            <h2 className="text-xl font-bold mb-4">Wrestlers (choose 2)</h2>
            {characters.length === 0 ? (
              <div className="text-gray-500">No characters yet.</div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {characters.map((c) => {
                  const sel = selectedIds.includes(c.id);
                  return (
                    <button
                      type="button"
                      key={c.id}
                      onClick={() => toggleWrestler(c.id)}
                      className={`text-left border rounded overflow-hidden hover:border-indigo-500 transition
                        ${sel ? "ring-2 ring-indigo-500 border-indigo-500" : "border-gray-200 dark:border-gray-700"}`}
                    >
                      <div className="relative h-44 bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                        {c.defaultImage ? (
                          <img
                            src={c.defaultImage}
                            alt={c.nameEn}
                            className="max-h-full max-w-full object-contain"
                          />
                        ) : (
                          <div className="text-gray-400 text-sm">No Image</div>
                        )}
                        {sel && (
                          <span className="absolute top-2 left-2 text-xs px-2 py-1 rounded bg-indigo-600 text-white">
                            Selected
                          </span>
                        )}
                        <span className="absolute bottom-2 left-2 text-xs px-2 py-1 rounded-full bg-black/60 text-white">
                          PWR {c.power ?? 50}
                        </span>
                      </div>
                      <div className="p-3">
                        <div className="font-semibold truncate">{c.nameEn}</div>
                        <div className="text-xs text-gray-500">W {c.matchesWon ?? 0} • L {c.matchesLost ?? 0}</div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </Common.Card>

          {/* Control mapping (who is human/cpu) */}
          {selectedChars.length === 2 && (
            <Common.Card className="p-6 mt-6">
              <h2 className="text-xl font-bold mb-4">Control</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {selectedChars.map((c) => (
                  <div key={c.id} className="flex items-center justify-between border rounded p-3">
                    <div className="flex items-center gap-3">
                      <img src={c.defaultImage} alt={c.nameEn} className="w-10 h-10 rounded object-cover" />
                      <div className="font-semibold">{c.nameEn}</div>
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="flex items-center gap-1 text-sm">
                        <input
                          type="radio"
                          name={`ctrl-${c.id}`}
                          checked={control[c.id] === "human"}
                          onChange={() => setControl((prev) => ({ ...prev, [c.id]: "human" }))}
                        />
                        Human
                      </label>
                      <label className="flex items-center gap-1 text-sm">
                        <input
                          type="radio"
                          name={`ctrl-${c.id}`}
                          checked={control[c.id] !== "human"}
                          onChange={() => setControl((prev) => ({ ...prev, [c.id]: "cpu" }))}
                        />
                        CPU
                      </label>
                    </div>
                  </div>
                ))}
              </div>

              {/* Difficulty shows if at least one CPU */}
              {Object.values(control).some((v) => v === "cpu") && (
                <div className="mt-4">
                  <label className="block text-sm">
                    <div className="mb-1">CPU Difficulty</div>
                    <select
                      className="border rounded px-2 py-1 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                      value={difficulty}
                      onChange={(e) => setDifficulty(e.target.value as T.Difficulty)}
                    >
                      {difficulties.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              )}
            </Common.Card>
          )}
        </div>

        {/* RIGHT: Match Config */}
        <div className="lg:col-span-1 space-y-6">
          <Common.Card className="p-6">
            <h2 className="text-xl font-bold mb-4">Basics</h2>

            <label className="block text-sm mb-3">
              <div className="mb-1">Match Name</div>
              <input
                className="w-full border rounded px-3 py-2 text-sm bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>

            <label className="block text-sm mb-3">
              <div className="mb-1">Match Type</div>
              <select
                className="w-full border rounded px-2 py-2 text-sm bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                value={typeLabel}
                onChange={(e) => setTypeLabel(e.target.value as (typeof matchTypes)[number])}
              >
                {matchTypes.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm mb-1">
              <div className="mb-1">Game Mode</div>
              <select
                className="w-full border rounded px-2 py-2 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                value={gameMode}
                onChange={(e) => setGameMode(e.target.value as T.GameMode)}
              >
                {modes.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </label>
          </Common.Card>

          <Common.Card className="p-6">
            <h2 className="text-xl font-bold mb-4">Rules</h2>

            <div className="grid grid-cols-2 gap-3 mb-4">
              <RuleToggle
                label="Pinfall"
                value={!!rules.pinfall}
                onChange={(v) => setRules({ ...rules, pinfall: v })}
                disabled={gameMode === "LAST_MAN_STANDING"}
              />
              <RuleToggle
                label="Submission"
                value={!!rules.submission}
                onChange={(v) => setRules({ ...rules, submission: v })}
                disabled={gameMode === "LAST_MAN_STANDING"}
              />
              <RuleToggle
                label="Disqualification"
                value={!!rules.dq}
                onChange={(v) => setRules({ ...rules, dq: v })}
                disabled={gameMode === "NO_DQ" || gameMode === "LAST_MAN_STANDING"}
              />
              <RuleToggle
                label="Count Out"
                value={!!rules.countOut}
                onChange={(v) => setRules({ ...rules, countOut: v })}
                disabled={gameMode === "NO_DQ" || gameMode === "LAST_MAN_STANDING"}
              />
              <RuleToggle
                label="Rope Break"
                value={!!rules.ropeBreak}
                onChange={(v) => setRules({ ...rules, ropeBreak: v })}
                disabled={gameMode === "LAST_MAN_STANDING"}
              />
              <RuleToggle
                label="Weapons Allowed"
                value={!!rules.weaponsAllowed}
                onChange={(v) => setRules({ ...rules, weaponsAllowed: v })}
                disabled={gameMode !== "NO_DQ" && gameMode !== "CUSTOM"}
              />
            </div>

            {/* Mode-specific numeric rules */}
            {(gameMode === "IRON_MAN" || gameMode === "CUSTOM") && (
              <div className="mb-3">
                <NumberField
                  label="Time Limit"
                  value={rules.timeLimitSec ?? 900}
                  onChange={(n) => setRules({ ...rules, timeLimitSec: Math.max(60, n) })}
                  min={60}
                  step={30}
                  suffix="sec"
                />
              </div>
            )}

            {(gameMode === "BEST_OF" || gameMode === "CUSTOM") && (
              <div className="mb-3">
                <NumberField
                  label="Target Falls (Best Of)"
                  value={rules.targetFalls ?? 2}
                  onChange={(n) => setRules({ ...rules, targetFalls: Math.max(1, Math.floor(n)) })}
                  min={1}
                />
              </div>
            )}

            <RuleToggle
              label="Falls Count Anywhere"
              value={!!rules.fallsCountAnywhere}
              onChange={(v) => setRules({ ...rules, fallsCountAnywhere: v })}
              disabled={gameMode === "LAST_MAN_STANDING"}
            />
          </Common.Card>

          <Common.Card className="p-6">
            <div className="flex flex-col gap-3">
              {!canSave && (
                <div className="text-sm text-amber-600">
                  Select exactly two wrestlers to start.
                </div>
              )}
              <Common.Button disabled={!canSave} onClick={onSave} className="w-full">
                Create & Start Match
              </Common.Button>
            </div>
          </Common.Card>
        </div>
      </div>
    </div>
  );
};

export default CreateMatchPage;
