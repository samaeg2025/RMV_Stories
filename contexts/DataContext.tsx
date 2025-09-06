import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";
import * as T from "../types";
import {
  initRepository,
  ensureSeedMoves,
  listCharacters,
  upsertCharacter as repoUpsertCharacter,
  deleteCharacterById as repoDeleteCharacter,
  listMoves,
  upsertMove as repoUpsertMove,
  deleteMoveById as repoDeleteMove,
  listMatches,
  upsertMatch as repoUpsertMatch,
  deleteMatchById as repoDeleteMatch,
  getSetting,
  setSetting as repoSetSetting,
} from "../services/db/repository";

type Nullable<T> = T | null;

type DataContextValue = {
  ready: boolean;
  error: string | null;

  characters: T.Character[];
  moves: T.Move[];
  matches: T.Match[];
  settings: any;

  getCharacter: (id: string) => T.Character | undefined;
  getMove: (id: string) => T.Move | undefined;
  getMatch: (id: string) => T.Match | undefined;

  addCharacter: (c: T.Character) => Promise<T.Character>;
  updateCharacter: (c: T.Character) => Promise<T.Character>;
  deleteCharacter: (id: string) => Promise<void>;

  addMove: (m: T.Move) => Promise<T.Move>;
  updateMove: (m: T.Move) => Promise<T.Move>;
  deleteMove: (id: string) => Promise<void>;

  addMatch: (m: T.Match) => Promise<T.Match>;
  updateMatch: (m: T.Match) => Promise<T.Match>;
  deleteMatch: (id: string) => Promise<void>;

  setSettings: (v: any) => Promise<void>;

  refreshAll: () => Promise<void>;
};

const DataContext = createContext<Nullable<DataContextValue>>(null);

const DEFAULT_SETTINGS = {
  moveMeta: {},
};

const newId = () => `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [characters, setCharacters] = useState<T.Character[]>([]);
  const [moves, setMoves] = useState<T.Move[]>([]);
  const [matches, setMatches] = useState<T.Match[]>([]);
  const [settings, setSettingsState] = useState<any>(DEFAULT_SETTINGS);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setError(null);
        await initRepository();
        await ensureSeedMoves();
        const [cs, ms, mt, kv] = await Promise.all([
          listCharacters(),
          listMoves(),
          listMatches(),
          getSetting("appSettings"),
        ]);
        if (!mounted) return;
        setCharacters(cs);
        setMoves(ms);
        setMatches(mt);
        setSettingsState(kv ?? DEFAULT_SETTINGS);
        setReady(true);
      } catch (e: any) {
        console.error("[DataProvider:init] error", e);
        if (mounted) {
          setError(e?.message || "Failed to load database.");
          setReady(true);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const getCharacter = (id: string) => characters.find((c) => c.id === id);
  const getMove = (id: string) => moves.find((m) => m.id === id);
  const getMatch = (id: string) => matches.find((m) => m.id === id);

  // ---- characters ----
  const addCharacter = async (c: T.Character) => {
    const now = new Date().toISOString();
    const payload: T.Character = {
      id: c.id || newId(),
      nameEn: c.nameEn || "New Wrestler",
      nameAr: (c as any).nameAr,
      money: (c as any).money ?? 0,
      power: c.power ?? 50,
      defaultImage: c.defaultImage || "",
      images: c.images || [],
      loadout: c.loadout || { attackIds: [], defenseIds: [], finisherIds: [], utilityIds: [] },
      matchesWon: c.matchesWon ?? 0,
      matchesLost: c.matchesLost ?? 0,
      createdAt: c.createdAt || now,
      updatedAt: now,
    };
    await repoUpsertCharacter(payload);
    setCharacters((prev) => [...prev, payload]);
    return payload;
  };

  const updateCharacter = async (c: T.Character) => {
    const payload: T.Character = {
      ...c,
      updatedAt: new Date().toISOString(),
    };
    await repoUpsertCharacter(payload);
    setCharacters((prev) => prev.map((x) => (x.id === c.id ? payload : x)));
    return payload;
  };

  const deleteCharacter = async (id: string) => {
    await repoDeleteCharacter(id);
    setCharacters((prev) => prev.filter((x) => x.id !== id));
  };

  // ---- moves ----
  const addMove = async (m: T.Move) => {
    const payload: T.Move = {
      ...m,
      id: m.id || newId(),
    };
    await repoUpsertMove(payload);
    setMoves((prev) => [...prev, payload]);
    return payload;
  };

  const updateMove = async (m: T.Move) => {
    const payload: T.Move = { ...m };
    await repoUpsertMove(payload);
    setMoves((prev) => prev.map((x) => (x.id === m.id ? payload : x)));
    return payload;
  };

  const deleteMove = async (id: string) => {
    await repoDeleteMove(id);
    setMoves((prev) => prev.filter((x) => x.id !== id));
  };

  // ---- matches ----
  const addMatch = async (m: T.Match) => {
    const now = new Date().toISOString();
    const payload: T.Match = {
      id: m.id || newId(), // Generate unique ID for new matches
      name: m.name || "New Match",
      type: m.type || "Exhibition",
      wrestlerIds: m.wrestlerIds || [],
      winnerId: m.winnerId,
      gameMode: m.gameMode || "EXHIBITION",
      difficulty: m.difficulty || "normal",
      control: m.control || {},
      rules: m.rules || ({} as T.Rules),
      log: m.log || [],
      comments: m.comments || [],
      story: m.story || "",
      createdAt: m.createdAt || now,
      updatedAt: now,
      status: m.status || "active",
    };
    await repoUpsertMatch(payload);
    // prepend the newest matches at the start of the matches array
    setMatches((prev) => [payload, ...prev.filter((x) => x.id !== payload.id)]);
    return payload;
  };

  const updateMatch = async (m: T.Match) => {
    const payload: T.Match = { ...m, updatedAt: new Date().toISOString() };
    await repoUpsertMatch(payload);
    setMatches((prev) => prev.map((x) => (x.id === m.id ? payload : x)));
    return payload;
  };

  const deleteMatch = async (id: string) => {
    await repoDeleteMatch(id);
    setMatches((prev) => prev.filter((x) => x.id !== id));
  };

  // ---- settings ----
  const setSettings = async (v: any) => {
    await repoSetSetting("appSettings", v);
    setSettingsState(v);
  };

  // ---- utilities ----
  const refreshAll = async () => {
    try {
      const [cs, ms, mt, kv] = await Promise.all([
        listCharacters(),
        listMoves(),
        listMatches(),
        getSetting("appSettings"),
      ]);
      setCharacters(cs);
      setMoves(ms);
      setMatches(mt);
      setSettingsState(kv ?? DEFAULT_SETTINGS);
    } catch (e: any) {
      console.error("[DataProvider:refreshAll] error", e);
      setError(e?.message || "Refresh failed.");
    }
  };

  const value = useMemo<DataContextValue>(
    () => ({
      ready,
      error,

      characters,
      moves,
      matches,
      settings,

      getCharacter,
      getMove,
      getMatch,

      addCharacter,
      updateCharacter,
      deleteCharacter,

      addMove,
      updateMove,
      deleteMove,

      addMatch,
      updateMatch,
      deleteMatch,

      setSettings,

      refreshAll,
    }),
    [
      ready,
      error,
      characters,
      moves,
      matches,
      settings,
    ]
  );

  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
};

// Hook to use context
export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) {
    throw new Error("useData must be used within DataProvider");
  }
  return ctx;
}
