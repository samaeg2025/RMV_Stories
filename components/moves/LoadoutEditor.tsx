// rmv-stories/components/moves/LoadoutEditor.tsx
import React, { useMemo, useState } from "react";
import * as T from "../../types";
import * as Common from "../common";

type Props = {
  character: T.Character;
  moves: T.Move[];
  // Persist changes (you likely pass DataContext.updateCharacter wrapper)
  onChange: (updated: T.Character) => void;
  // Optional: lock max slots (defaults match our design)
  maxAttack?: number;
  maxDefense?: number;
  maxFinisher?: number;
};

const CATEGORIES: T.MoveCategory[] = ["ATTACK", "DEFENSE", "FINISHER", "UTILITY"];

const DEFAULT_MAX = {
  ATTACK: 5,
  DEFENSE: 5,
  FINISHER: 3,
};

function badgeColor(cat: T.MoveCategory) {
  switch (cat) {
    case "ATTACK": return "bg-indigo-600";
    case "DEFENSE": return "bg-emerald-600";
    case "FINISHER": return "bg-rose-600";
    default: return "bg-gray-600";
  }
}

function levelOf(char: T.Character, moveId: string) {
  return char.inventory?.find(i => i.moveId === moveId)?.level ?? 1;
}

function hasMove(char: T.Character, moveId: string) {
  const inv = char.inventory || [];
  return inv.some(i => i.moveId === moveId);
}

function ensureInventory(char: T.Character, moveId: string) {
  const inv = [...(char.inventory || [])];
  if (!hasMove(char, moveId)) inv.push({ moveId, level: 1 });
  return inv;
}

function stripFromInventory(char: T.Character, moveId: string) {
  const inv = [...(char.inventory || [])].filter(i => i.moveId !== moveId);
  // Also remove from loadout if present
  const loadout = normalizeLoadout(char.loadout);
  loadout.attackIds = loadout.attackIds.filter(id => id !== moveId);
  loadout.defenseIds = loadout.defenseIds.filter(id => id !== moveId);
  loadout.finisherIds = loadout.finisherIds.filter(id => id !== moveId);
  return { inv, loadout };
}

function normalizeLoadout(lo?: T.Character["loadout"]) {
  return {
    attackIds: lo?.attackIds ? [...lo.attackIds] : [],
    defenseIds: lo?.defenseIds ? [...lo.defenseIds] : [],
    finisherIds: lo?.finisherIds ? [...lo.finisherIds] : [],
    utilityIds: lo?.utilityIds ? [...lo.utilityIds] : [],
  };
}

const LoadoutEditor: React.FC<Props> = ({
  character,
  moves,
  onChange,
  maxAttack = DEFAULT_MAX.ATTACK,
  maxDefense = DEFAULT_MAX.DEFENSE,
  maxFinisher = DEFAULT_MAX.FINISHER,
}) => {
  const [query, setQuery] = useState("");
  const [activeCat, setActiveCat] = useState<T.MoveCategory | "ALL">("ALL");

  const loadout = useMemo(() => normalizeLoadout(character.loadout), [character.loadout]);

  const counts = {
    ATTACK: loadout.attackIds.length,
    DEFENSE: loadout.defenseIds.length,
    FINISHER: loadout.finisherIds.length,
  };

  const limits = {
    ATTACK: maxAttack,
    DEFENSE: maxDefense,
    FINISHER: maxFinisher,
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return moves
      .filter(m => activeCat === "ALL" ? true : m.category === activeCat)
      .filter(m => !q ? true : (m.name.toLowerCase().includes(q) || (m.description || "").toLowerCase().includes(q)));
  }, [moves, activeCat, query]);

  const equipped = new Set([
    ...loadout.attackIds,
    ...loadout.defenseIds,
    ...loadout.finisherIds,
    ...(loadout.utilityIds || []),
  ]);

  function toggleEquip(m: T.Move) {
    // Ensure owned in inventory
    let inv = ensureInventory(character, m.id);
    const lo = normalizeLoadout(character.loadout);

    if (equipped.has(m.id)) {
      // Unequip from whichever bucket it's in
      lo.attackIds = lo.attackIds.filter(id => id !== m.id);
      lo.defenseIds = lo.defenseIds.filter(id => id !== m.id);
      lo.finisherIds = lo.finisherIds.filter(id => id !== m.id);
      onChange({ ...character, inventory: inv, loadout: lo, updatedAt: new Date().toISOString() });
      return;
    }

    // Equip into its category, enforcing limits
    if (m.category === "ATTACK") {
      if (lo.attackIds.length >= maxAttack) return;
      lo.attackIds = [...lo.attackIds, m.id];
    } else if (m.category === "DEFENSE") {
      if (lo.defenseIds.length >= maxDefense) return;
      lo.defenseIds = [...lo.defenseIds, m.id];
    } else if (m.category === "FINISHER") {
      if (lo.finisherIds.length >= maxFinisher) return;
      lo.finisherIds = [...lo.finisherIds, m.id];
    } else {
      lo.utilityIds = [...(lo.utilityIds || []), m.id];
    }

    onChange({ ...character, inventory: inv, loadout: lo, updatedAt: new Date().toISOString() });
  }

  function randomize() {
    // Pick random legal set from library
    const byCat: Record<T.MoveCategory, T.Move[]> = {
      ATTACK: [],
      DEFENSE: [],
      FINISHER: [],
      UTILITY: [],
    };
    for (const m of moves) byCat[m.category].push(m);
    const pickN = (arr: T.Move[], n: number) => {
      const copy = [...arr];
      const out: T.Move[] = [];
      while (copy.length && out.length < n) {
        const idx = Math.floor(Math.random() * copy.length);
        out.push(copy.splice(idx, 1)[0]);
      }
      return out;
    };
    const atk = pickN(byCat.ATTACK, maxAttack).map(m => m.id);
    const def = pickN(byCat.DEFENSE, maxDefense).map(m => m.id);
    const fin = pickN(byCat.FINISHER, maxFinisher).map(m => m.id);
    const invSet = new Set([...(character.inventory || []).map(i => i.moveId), ...atk, ...def, ...fin]);
    const inv = Array.from(invSet).map(id => ({ moveId: id, level: levelOf(character, id) || 1 }));
    onChange({
      ...character,
      inventory: inv,
      loadout: { attackIds: atk, defenseIds: def, finisherIds: fin, utilityIds: character.loadout?.utilityIds || [] },
      updatedAt: new Date().toISOString(),
    });
  }

  function levelUp(moveId: string) {
    const inv = [...(character.inventory || [])];
    const it = inv.find(i => i.moveId === moveId);
    if (!it) inv.push({ moveId, level: 2 });
    else it.level = Math.min(10, (it.level ?? 1) + 1);
    onChange({ ...character, inventory: inv, updatedAt: new Date().toISOString() });
  }

  function levelDown(moveId: string) {
    const inv = [...(character.inventory || [])];
    const it = inv.find(i => i.moveId === moveId);
    if (!it) return;
    it.level = Math.max(1, (it.level ?? 1) - 1);
    onChange({ ...character, inventory: inv, updatedAt: new Date().toISOString() });
  }

  function removeFromInventory(moveId: string) {
    const { inv, loadout } = stripFromInventory(character, moveId);
    onChange({ ...character, inventory: inv, loadout, updatedAt: new Date().toISOString() });
  }

  return (
    <div className="space-y-6">
      {/* Top: filters + counters */}
      <Common.Card className="p-4">
        <div className="flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex gap-2">
            {(["ALL", ...CATEGORIES] as const).map(cat => (
              <button
                key={cat}
                onClick={() => setActiveCat(cat as any)}
                className={`px-3 py-1 rounded text-sm ${
                  activeCat === cat
                    ? "bg-indigo-600 text-white"
                    : "bg-gray-100 dark:bg-gray-800"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="flex-1" />
          <input
            placeholder="Search moves…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full md:w-64 border rounded px-3 py-2 text-sm bg-white dark:bg-gray-900 border-gray-300 dark:border-gray-700"
          />
        </div>

        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          <span className="px-2 py-1 rounded bg-gray-200 dark:bg-gray-800">
            Attack {counts.ATTACK}/{maxAttack}
          </span>
          <span className="px-2 py-1 rounded bg-gray-200 dark:bg-gray-800">
            Defense {counts.DEFENSE}/{maxDefense}
          </span>
          <span className="px-2 py-1 rounded bg-gray-200 dark:bg-gray-800">
            Finisher {counts.FINISHER}/{maxFinisher}
          </span>

          <div className="flex-1" />
          <Common.Button onClick={randomize} variant="secondary">
            Randomize Loadout
          </Common.Button>
        </div>
      </Common.Card>

      {/* Grid: filtered library */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((m) => {
          const equippedHere = equipped.has(m.id);
          const lvl = levelOf(character, m.id);
          const disabledByLimit =
            (!equippedHere &&
              ((m.category === "ATTACK" && counts.ATTACK >= maxAttack) ||
               (m.category === "DEFENSE" && counts.DEFENSE >= maxDefense) ||
               (m.category === "FINISHER" && counts.FINISHER >= maxFinisher)));

          return (
            <Common.Card key={m.id} className={`p-4 ${equippedHere ? "ring-2 ring-indigo-500" : ""}`}>
              <div className="flex items-start justify-between">
                <div className="font-semibold">{m.name}</div>
                <span className={`text-[10px] px-2 py-0.5 rounded text-white ${badgeColor(m.category)}`}>
                  {m.category}
                </span>
              </div>
              {m.description && (
                <p className="text-xs text-gray-500 mt-1">{m.description}</p>
              )}
              <div className="mt-3 text-xs flex flex-wrap gap-2">
                <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800">Dmg {m.baseDamage}</span>
                <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800">Hit {Math.round((m.baseHit ?? 0.7)*100)}%</span>
                {typeof m.staminaCost === "number" && (
                  <span className="px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800">Stm {m.staminaCost}</span>
                )}
                <span className="px-2 py-0.5 rounded bg-amber-600/20 text-amber-700 dark:text-amber-300">
                  Lv {lvl}
                </span>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <Common.Button
                  onClick={() => toggleEquip(m)}
                  disabled={disabledByLimit}
                  className="flex-1"
                >
                  {equippedHere ? "Unequip" : "Equip"}
                </Common.Button>
                <div className="inline-flex rounded overflow-hidden border border-gray-300 dark:border-gray-700">
                  <button
                    className="px-2 text-sm bg-gray-100 dark:bg-gray-800"
                    onClick={() => levelDown(m.id)}
                    title="Level down"
                  >−</button>
                  <button
                    className="px-2 text-sm bg-gray-100 dark:bg-gray-800"
                    onClick={() => levelUp(m.id)}
                    title="Level up"
                  >＋</button>
                </div>
              </div>

              {hasMove(character, m.id) && (
                <button
                  className="mt-2 text-xs text-rose-600 hover:underline"
                  onClick={() => removeFromInventory(m.id)}
                  title="Remove from inventory (also unequips)"
                >
                  Remove from inventory
                </button>
              )}
            </Common.Card>
          );
        })}
      </div>
    </div>
  );
};

export default LoadoutEditor;
