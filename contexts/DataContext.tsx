import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  ReactNode,
} from "react";
import * as T from "../types";
import { apiService } from '../services/apiService';

type Nullable<T> = T | null;

type DataContextValue = {
  ready: boolean;
  error: string | null;

  characters: T.Character[];
  matches: T.Match[];
  settings: any;

  getCharacter: (id: string) => Promise<T.Character | undefined>;
  getMatch: (id: string) => Promise<T.Match | undefined>;
  getStory: (id: string) => Promise<any | undefined>;

  addCharacter: (c: T.Character) => Promise<T.Character>;
  updateCharacter: (c: T.Character) => Promise<T.Character>;
  deleteCharacter: (id: string) => Promise<void>;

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

export const DataProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [characters, setCharacters] = useState<T.Character[]>([]);
  const [matches, setMatches] = useState<T.Match[]>([]);
  const [settings, setSettingsState] = useState<any>(DEFAULT_SETTINGS);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setError(null);
        const [cs, mt, kv] = await Promise.all([
          apiService.listCharacters(),
          apiService.listMatches(),
          apiService.getSettings(),
        ]);
        if (!mounted) return;
        setCharacters(cs);
        setMatches(mt);
        setSettingsState(kv ?? DEFAULT_SETTINGS);
        setReady(true);
      } catch (e: any) {
        console.error("[DataProvider:init] error", e);
        if (mounted) {
          setError(e?.message || "Failed to load data from server.");
          setReady(true);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  const getCharacter = async (id: string) => {
    const existing = characters.find((c) => c.id === id);
    if (existing) return existing;
    const fetched = await apiService.getCharacter(id);
    if (fetched) setCharacters((prev) => [...prev, fetched]);
    return fetched;
  };
  const getMatch = async (id: string) => {
    const existing = matches.find((m) => m.id === id);
    if (existing) return existing;
    const fetched = await apiService.getMatch(id);
    if (fetched) setMatches((prev) => [...prev, fetched]);
    return fetched;
  };
  const getStory = async (id: string) => {
    // Stories are not stored in state, so we always fetch.
    return apiService.getStory(id);
  };

  // ---- characters ----
  const addCharacter = async (c: T.Character) => {
    const newCharacter = await apiService.createCharacter(c);
    setCharacters((prev) => [...prev, newCharacter]);
    return newCharacter;
  };

  const updateCharacter = async (c: T.Character) => {
    const updatedCharacter = await apiService.updateCharacter(c.id, c);
    setCharacters((prev) => prev.map((x) => (x.id === c.id ? updatedCharacter : x)));
    return updatedCharacter;
  };

  const deleteCharacter = async (id: string) => {
    await apiService.deleteCharacter(id);
    setCharacters((prev) => prev.filter((x) => x.id !== id));
  };

  // ---- matches ----
  const addMatch = async (m: T.Match) => {
    const newMatch = await apiService.createMatch(m);
    setMatches((prev) => [newMatch, ...prev]);
    return newMatch;
  };

  const updateMatch = async (m: T.Match) => {
    const updatedMatch = await apiService.updateMatch(m.id, m);
    setMatches((prev) => prev.map((x) => (x.id === m.id ? updatedMatch : x)));
    return updatedMatch;
  };

  const deleteMatch = async (id: string) => {
    await apiService.deleteMatch(id);
    setMatches((prev) => prev.filter((x) => x.id !== id));
  };

  // ---- settings ----
  const setSettings = async (v: any) => {
    await apiService.updateSettings(v);
    setSettingsState(v);
  };

  // ---- utilities ----
  const refreshAll = async () => {
    try {
      const [cs, mt, kv] = await Promise.all([
        apiService.listCharacters(),
        apiService.listMatches(),
        apiService.getSettings(),
      ]);
      setCharacters(cs);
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
      matches,
      settings,

      getCharacter,
      getMatch,

      addCharacter,
      updateCharacter,
      deleteCharacter,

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
