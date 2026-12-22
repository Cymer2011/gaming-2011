"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

const SavedGamesContext = createContext(null);

export function SavedGamesProvider({ children }) {
  const [savedIds, setSavedIds] = useState([]);
  const [savedNotes, setSavedNotes] = useState({});
  const [authenticated, setAuthenticated] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/account/saved-games", { credentials: "include", cache: "no-store" });
      if (response.status === 401) {
        setAuthenticated(false);
        setSavedIds([]);
        setSavedNotes({});
        setLoadError(false);
        return;
      }
      if (!response.ok) throw new Error("saved_games_read_failed");
      const data = await response.json();
      setAuthenticated(true);
      const records = Array.isArray(data.savedGames) ? data.savedGames : [];
      setSavedIds(records.map((saved) => saved.gameId));
      setSavedNotes(Object.fromEntries(records.map((saved) => [saved.gameId, saved.personalNote || ""])));
      setLoadError(false);
    } catch {
      setAuthenticated(false);
      setSavedIds([]);
      setSavedNotes({});
      setLoadError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const handleAuthChanged = () => { void refresh(); };
    void refresh();
    window.addEventListener("auth:changed", handleAuthChanged);
    return () => window.removeEventListener("auth:changed", handleAuthChanged);
  }, [refresh]);

  const toggleGame = useCallback(async (gameId) => {
    if (!authenticated) return { ok: false, authRequired: true };
    try {
      const response = await fetch("/api/account/saved-games", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId }),
      });
      if (response.status === 401) {
        setAuthenticated(false);
        setSavedIds([]);
        setSavedNotes({});
        return { ok: false, authRequired: true };
      }
      if (!response.ok) throw new Error("saved_games_write_failed");
      const data = await response.json();
      const records = Array.isArray(data.savedGames) ? data.savedGames : [];
      const nextIds = records.map((saved) => saved.gameId);
      setSavedIds(nextIds);
      setSavedNotes(Object.fromEntries(records.map((saved) => [saved.gameId, saved.personalNote || ""])));
      return { ok: true, saved: nextIds.includes(gameId) };
    } catch {
      return { ok: false };
    }
  }, [authenticated]);

  const saveNote = useCallback(async (gameId, personalNote) => {
    if (!authenticated) return { ok: false, authRequired: true };
    try {
      const response = await fetch("/api/account/saved-games", {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gameId, personalNote }),
      });
      if (response.status === 401) {
        setAuthenticated(false);
        setSavedIds([]);
        setSavedNotes({});
        return { ok: false, authRequired: true };
      }
      if (!response.ok) throw new Error("saved_game_note_write_failed");
      const data = await response.json();
      setSavedNotes((current) => ({ ...current, [gameId]: data.savedGame?.personalNote || "" }));
      if (!savedIds.includes(gameId)) setSavedIds((current) => [...current, gameId]);
      return { ok: true };
    } catch {
      return { ok: false };
    }
  }, [authenticated, savedIds]);

  const value = useMemo(() => ({ savedIds, savedNotes, authenticated, loading, loadError, refresh, toggleGame, saveNote }), [savedIds, savedNotes, authenticated, loading, loadError, refresh, toggleGame, saveNote]);
  return <SavedGamesContext.Provider value={value}>{children}</SavedGamesContext.Provider>;
}

export function useSavedGames() {
  const context = useContext(SavedGamesContext);
  if (!context) throw new Error("useSavedGames must be used within SavedGamesProvider.");
  return context;
}
