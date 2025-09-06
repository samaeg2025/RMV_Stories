// rmv-stories/pages/moves/MovesPage.tsx
import React, { useEffect, useMemo, useState } from "react";
import { useData } from "../../contexts/DataContext";
import * as Common from "../../components/common";
import * as T from "../../types";

const CATS: T.MoveCategory[] = ["ATTACK", "DEFENSE", "FINISHER", "UTILITY"];
const normalizeCat = (raw: any): T.MoveCategory => {
  const s = typeof raw === "string" ? raw.trim().toUpperCase() : "";
  return (CATS as string[]).includes(s) ? (s as T.MoveCategory) : "ATTACK";
};

const emptyMove = (): T.Move => ({
  id: "",
  name: "",
  category: "ATTACK",
  tier: 1,
  baseDamage: 0,
  baseHit: 0.9,
  baseBlock: 0.5,
  staminaCost: 0,
  comboAffinity: 0,
  image: undefined,
  tags: [],
  levelCap: 10,
  unlockCost: 0,
});

const MovesPage: React.FC = () => {
  const { moves, addMove, updateMove, deleteMove } = useData();

  // filters & edit state
  const [tab, setTab] = useState<"ALL" | T.MoveCategory>("ALL");
  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<T.Move | null>(null);

  // normalize categories once, so nothing breaks when grouping
  const normalized = useMemo<T.Move[]>(
    () => (moves || []).map((m) => ({ ...m, category: normalizeCat(m.category) })),
    [moves]
  );

  // (optional) auto-fix persisted bad categories (only when needed)
  useEffect(() => {
    // find any that were changed by normalize
    const dirty = (moves || []).filter((m) => normalizeCat(m.category) !== m.category);
    if (dirty.length) {
      dirty.forEach((m) => updateMove({ ...m, category: normalizeCat(m.category) }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moves?.length]);

  const filtered = useMemo(() => {
    let list = normalized;
    if (tab !== "ALL") list = list.filter((m) => m.category === tab);
    if (q.trim()) {
      const qq = q.toLowerCase();
      list = list.filter((m) => (m.name || "").toLowerCase().includes(qq));
    }
    // stable sort
    return [...list].sort((a, b) => (a.name || "").localeCompare(b.name || ""));
  }, [normalized, tab, q]);

  const startNew = () => {
    const m = emptyMove();
    // generate id here (keep consistent with DataContext newId pattern)
    m.id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    setEditing(m);
  };

  const onEdit = (m: T.Move) => setEditing({ ...m });
  const onCancel = () => setEditing(null);
  const onSave = async () => {
    if (!editing) return;
    // sanitize
    const payload: T.Move = {
      ...editing,
      name: String(editing.name || "").trim(),
      category: normalizeCat(editing.category),
      tier: Number(editing.tier ?? 1),
      baseDamage: Number(editing.baseDamage ?? 0),
      baseHit: editing.baseHit != null ? Number(editing.baseHit) : 1,
      baseBlock: editing.baseBlock != null ? Number(editing.baseBlock) : 0.5,
      staminaCost: Number(editing.staminaCost ?? 0),
      comboAffinity: editing.comboAffinity != null ? Number(editing.comboAffinity) : 0,
      levelCap: Number(editing.levelCap ?? 10),
      unlockCost: Number(editing.unlockCost ?? 0),
      tags: Array.isArray(editing.tags) ? editing.tags : [],
      image: editing.image || undefined,
    };
    if (!payload.id) payload.id = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    if (!payload.name) return alert("Move name is required.");
    if (!CATS.includes(payload.category)) payload.category = "ATTACK";

    if (moves.find((x) => x.id === payload.id)) await updateMove(payload);
    else await addMove(payload);
    setEditing(null);
  };

  const onDelete = async (id: string) => {
    if (!confirm("Delete this move?")) return;
    await deleteMove(id);
  };

  return (
    <div className="max-w-7xl mx-auto p-8">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Manage Moves</h1>
          <p className="text-gray-500">Create, edit, and organize moves by category.</p>
        </div>
        <div className="flex items-center gap-2">
          <input
            className="border rounded px-3 py-2 text-sm bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
            placeholder="Search moves…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <Common.Button onClick={startNew}>Add Move</Common.Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mt-6 border-b border-gray-200 dark:border-gray-800">
        {(["ALL", ...CATS] as const).map((t) => {
          const sel = tab === t;
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-3 py-2 -mb-px text-sm font-semibold ${
                sel
                  ? "border-b-2 border-indigo-600 text-indigo-600"
                  : "text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              }`}
            >
              {t}
            </button>
          );
        })}
      </div>

      {/* Table */}
      <div className="mt-4 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="text-left bg-gray-50 dark:bg-gray-900/40">
            <tr>
              <th className="px-3 py-2">Name</th>
              <th className="px-3 py-2">Category</th>
              <th className="px-3 py-2">Tier</th>
              <th className="px-3 py-2">Damage</th>
              <th className="px-3 py-2">Hit%</th>
              <th className="px-3 py-2">Block%</th>
              <th className="px-3 py-2">Stamina</th>
              <th className="px-3 py-2">Combo</th>
              <th className="px-3 py-2">Level Cap</th>
              <th className="px-3 py-2">Cost</th>
              <th className="px-3 py-2 w-28">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((m) => (
              <tr key={m.id} className="border-b border-gray-100 dark:border-gray-800">
                <td className="px-3 py-2">{m.name}</td>
                <td className="px-3 py-2">{m.category}</td>
                <td className="px-3 py-2">{m.tier ?? 1}</td>
                <td className="px-3 py-2">{m.baseDamage ?? 0}</td>
                <td className="px-3 py-2">{Math.round((m.baseHit ?? 0) * 100)}%</td>
                <td className="px-3 py-2">
                  {normalizeCat(m.category) === "DEFENSE" ? `${Math.round((m.baseBlock ?? 0) * 100)}%` : "—"}
                </td>
                <td className="px-3 py-2">{m.staminaCost ?? 0}</td>
                <td className="px-3 py-2">{m.comboAffinity ?? 0}</td>
                <td className="px-3 py-2">{m.levelCap ?? 10}</td>
                <td className="px-3 py-2">{m.unlockCost ?? 0}</td>
                <td className="px-3 py-2">
                  <div className="flex items-center gap-2">
                    <Common.Button size="sm" variant="secondary" onClick={() => onEdit(m)}>
                      Edit
                    </Common.Button>
                    <Common.Button size="sm" variant="ghost" onClick={() => onDelete(m.id)}>
                      Delete
                    </Common.Button>
                  </div>
                </td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr>
                <td colSpan={11} className="px-3 py-10 text-center text-gray-500">
                  No moves found. Try a different filter or add a move.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Editor */}
      {editing && (
        <div className="mt-6">
          <Common.Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">{moves.find((x) => x.id === editing.id) ? "Edit Move" : "New Move"}</h2>
              <div className="flex items-center gap-2">
                <Common.Button variant="secondary" onClick={onCancel}>
                  Cancel
                </Common.Button>
                <Common.Button onClick={onSave}>Save</Common.Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <label className="block text-sm">
                <div className="mb-1">Name</div>
                <input
                  className="w-full border rounded px-2 py-2 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                  value={editing.name}
                  onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                />
              </label>

              <label className="block text-sm">
                <div className="mb-1">Category</div>
                <select
                  className="w-full border rounded px-2 py-2 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                  value={normalizeCat(editing.category)}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value as T.MoveCategory })}
                >
                  {CATS.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-sm">
                <div className="mb-1">Tier</div>
                <input
                  type="number"
                  min={1}
                  className="w-full border rounded px-2 py-2 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                  value={editing.tier ?? 1}
                  onChange={(e) => setEditing({ ...editing, tier: Number(e.target.value) })}
                />
              </label>

              <label className="block text-sm">
                <div className="mb-1">Base Damage</div>
                <input
                  type="number"
                  className="w-full border rounded px-2 py-2 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                  value={editing.baseDamage ?? 0}
                  onChange={(e) => setEditing({ ...editing, baseDamage: Number(e.target.value) })}
                />
              </label>

              <label className="block text-sm">
                <div className="mb-1">Base Hit (0-1)</div>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={1}
                  className="w-full border rounded px-2 py-2 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                  value={editing.baseHit ?? 0.9}
                  onChange={(e) => setEditing({ ...editing, baseHit: Number(e.target.value) })}
                />
              </label>

              <label className="block text-sm">
                <div className="mb-1">Base Block (0-1, DEFENSE)</div>
                <input
                  type="number"
                  step="0.01"
                  min={0}
                  max={1}
                  className="w-full border rounded px-2 py-2 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                  value={editing.baseBlock ?? 0.5}
                  onChange={(e) => setEditing({ ...editing, baseBlock: Number(e.target.value) })}
                />
              </label>

              <label className="block text-sm">
                <div className="mb-1">Stamina Cost</div>
                <input
                  type="number"
                  className="w-full border rounded px-2 py-2 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                  value={editing.staminaCost ?? 0}
                  onChange={(e) => setEditing({ ...editing, staminaCost: Number(e.target.value) })}
                />
              </label>

              <label className="block text-sm">
                <div className="mb-1">Combo Affinity</div>
                <input
                  type="number"
                  step="0.01"
                  className="w-full border rounded px-2 py-2 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                  value={editing.comboAffinity ?? 0}
                  onChange={(e) => setEditing({ ...editing, comboAffinity: Number(e.target.value) })}
                />
              </label>

              <label className="block text-sm">
                <div className="mb-1">Image URL (optional)</div>
                <input
                  className="w-full border rounded px-2 py-2 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                  value={editing.image || ""}
                  onChange={(e) => setEditing({ ...editing, image: e.target.value || undefined })}
                  placeholder="https://…"
                />
              </label>

              <label className="block text-sm">
                <div className="mb-1">Tags (comma-separated)</div>
                <input
                  className="w-full border rounded px-2 py-2 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                  value={(editing.tags || []).join(", ")}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      tags: e.target.value
                        .split(",")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </label>

              <label className="block text-sm">
                <div className="mb-1">Level Cap</div>
                <input
                  type="number"
                  min={1}
                  className="w-full border rounded px-2 py-2 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                  value={editing.levelCap ?? 10}
                  onChange={(e) => setEditing({ ...editing, levelCap: Number(e.target.value) })}
                />
              </label>

              <label className="block text-sm">
                <div className="mb-1">Unlock Cost</div>
                <input
                  type="number"
                  min={0}
                  className="w-full border rounded px-2 py-2 bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
                  value={editing.unlockCost ?? 0}
                  onChange={(e) => setEditing({ ...editing, unlockCost: Number(e.target.value) })}
                />
              </label>
            </div>
          </Common.Card>
        </div>
      )}
    </div>
  );
};

export default MovesPage;
