"use client";

import { useCallback, useEffect, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import { GAME_GENRES } from "@/lib/catalog";
import ImageDropzone from "@/components/admin/ImageDropzone";

const EMPTY_FORM = {
  id: "",
  titleKey: "",
  genre: "action",
  platforms: "",
  engine: "",
  image: "",
  archived: false,
};

export default function AdminGamesClient() {
  const { t } = useLanguage();
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("all");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/games", { credentials: "include", cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || `HTTP ${res.status}`);
        setGames([]);
        return;
      }
      setGames(Array.isArray(data.games) ? data.games : []);
    } catch {
      setError(t("auth.network"));
      setGames([]);
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = games.filter((g) => {
    const q = search.toLowerCase();
    const resolvedTitle = g.titleKey ? t(g.titleKey) : g.id;
    const match =
      !q ||
      [g.id, g.titleKey, resolvedTitle, g.genre, g.engine].some((v) =>
        String(v || "").toLowerCase().includes(q)
      );
    const statusMatch = status === "all" || (status === "archived" ? g.archived : !g.archived);
    return match && statusMatch;
  });

  const openNew = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setMessage("");
  };

  const openEdit = (g) => {
    setEditing(g.id);
    setForm({
      id: g.id,
      titleKey: g.titleKey || "",
      genre: g.genre || "action",
      platforms: (g.platforms || []).join(", "),
      engine: g.engine || "",
      image: g.image || "",
      archived: Boolean(g.archived),
    });
    setMessage("");
  };

  const save = async () => {
    setSaving(true);
    setMessage("");
    const payload = {
      id: form.id.trim(),
      titleKey: form.titleKey.trim(),
      genre: form.genre,
      platforms: form.platforms
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      engine: form.engine.trim(),
      image: form.image.trim(),
      archived: form.archived,
    };
    try {
      const res = await fetch("/api/admin/games", {
        method: editing ? "PATCH" : "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMessage(data.error || t("auth.error"));
        return;
      }
      setMessage(t("admin.cms.saved"));
      openNew();
      await load();
    } catch {
      setMessage(t("auth.network"));
    } finally {
      setSaving(false);
    }
  };

  const toggleArchive = async (g) => {
    await fetch("/api/admin/games", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: g.id, archived: !g.archived }),
    });
    await load();
  };

  const remove = async (g) => {
    if (!window.confirm(t("admin.cms.confirmDelete", { item: g.id }))) return;
    await fetch("/api/admin/games", {
      method: "DELETE",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: g.id }),
    });
    await load();
  };

  return (
    <div>
      <header>
        <h1 className="text-3xl font-bold sm:text-4xl">{t("admin.games.title")}</h1>
        <p className="mt-2 text-sm text-gray-400">{t("admin.games.body")}</p>
      </header>

      <div className="mt-6 flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("admin.cms.search")}
          className="min-w-0 flex-1 rounded-lg bg-gray-100 px-3 py-2 text-sm text-black sm:max-w-xs"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-black"
        >
          <option value="all">{t("admin.cms.all")}</option>
          <option value="active">{t("admin.cms.active")}</option>
          <option value="archived">{t("admin.cms.archived")}</option>
        </select>
        <button
          type="button"
          onClick={openNew}
          className="rounded-lg bg-[#DC7000] px-4 py-2 text-sm font-medium text-white hover:bg-[#F08016]"
        >
          {t("admin.cms.new")}
        </button>
      </div>

      {error && <p role="alert" className="mt-4 text-sm text-red-400">{error}</p>}

      {loading ? (
        <p className="mt-6 text-gray-400">{t("admin.cms.loading")}</p>
      ) : filtered.length === 0 ? (
        <p className="mt-6 rounded-xl border border-dashed border-white/15 p-8 text-center text-gray-400">
          {t("admin.cms.empty")}
        </p>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-white/10 bg-black/40">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase text-gray-400">
              <tr>
                <th className="px-4 py-3">Slug / Title</th>
                <th className="px-4 py-3">{t("catalog.category")}</th>
                <th className="px-4 py-3">{t("catalog.engine")}</th>
                <th className="px-4 py-3">{t("dashboard.status")}</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filtered.map((g) => (
                <tr key={g.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {g.image && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={g.image}
                          alt={g.id}
                          className="h-10 w-14 shrink-0 rounded border border-white/10 object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-white">{g.id}</p>
                        <p className="truncate text-xs text-gray-400">
                          {g.titleKey ? t(g.titleKey) : g.titleKey}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-300">{t(`genre.${g.genre}`)}</td>
                  <td className="px-4 py-3 text-gray-400">{g.engine || "—"}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs ${
                        g.archived
                          ? "bg-zinc-700 text-gray-300"
                          : "border border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                      }`}
                    >
                      {g.archived ? t("admin.cms.archived") : t("admin.cms.active")}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(g)}
                        className="rounded-lg border border-white/20 px-3 py-1 text-xs hover:border-[#DC7000]"
                      >
                        {t("admin.cms.edit")}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleArchive(g)}
                        className="rounded-lg border border-white/20 px-3 py-1 text-xs hover:border-[#DC7000]"
                      >
                        {g.archived ? t("admin.cms.unarchive") : t("admin.cms.archive")}
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(g)}
                        className="rounded-lg border border-red-500/40 px-3 py-1 text-xs text-red-400 hover:bg-red-500/10"
                      >
                        {t("admin.cms.delete")}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <section className="mt-8 rounded-xl border border-white/10 bg-black/40 p-5 sm:p-6">
        <h2 className="text-xl font-bold">
          {editing ? t("admin.cms.editMode") : t("admin.cms.createMode")}
        </h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <input
            value={form.id}
            onChange={(e) => setForm({ ...form, id: e.target.value })}
            placeholder="slug (e.g. neon-blade)"
            disabled={Boolean(editing)}
            className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-black disabled:opacity-60"
          />
          <input
            value={form.titleKey}
            onChange={(e) => setForm({ ...form, titleKey: e.target.value })}
            placeholder="Title or translation key (e.g. game.cyber.title)"
            className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-black"
          />
          <select
            value={form.genre}
            onChange={(e) => setForm({ ...form, genre: e.target.value })}
            className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-black"
          >
            {GAME_GENRES.map((genre) => (
              <option key={genre} value={genre}>
                {t(`genre.${genre}`)}
              </option>
            ))}
          </select>
          <input
            value={form.platforms}
            onChange={(e) => setForm({ ...form, platforms: e.target.value })}
            placeholder="platforms (pc, console, webgl, mobile)"
            className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-black"
          />
          <input
            value={form.engine}
            onChange={(e) => setForm({ ...form, engine: e.target.value })}
            placeholder="Engine (e.g. Unreal Engine, Unity)"
            className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-black"
          />
          <input
            value={form.image}
            onChange={(e) => setForm({ ...form, image: e.target.value })}
            placeholder={t("admin.cms.imageUrl")}
            className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-black"
          />
          <div className="sm:col-span-2">
            <ImageDropzone
              value={form.image}
              onChange={(url) => setForm((prev) => ({ ...prev, image: url }))}
              onError={setMessage}
            />
          </div>
        </div>
        <label className="mt-4 flex items-center gap-2 text-sm text-gray-300">
          <input
            type="checkbox"
            checked={form.archived}
            onChange={(e) => setForm({ ...form, archived: e.target.checked })}
          />
          {t("admin.cms.archived")}
        </label>
        <div className="mt-4 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={save}
            disabled={saving}
            className="rounded-lg bg-[#DC7000] px-5 py-2 text-sm font-medium text-white hover:bg-[#F08016] disabled:opacity-60"
          >
            {saving ? t("admin.cms.saving") : t("admin.cms.save")}
          </button>
          {editing && (
            <button
              type="button"
              onClick={openNew}
              className="rounded-lg border border-white/20 px-4 py-2 text-sm text-gray-200 hover:border-[#DC7000]"
            >
              {t("admin.cms.cancel")}
            </button>
          )}
        </div>
        {message && <p className="mt-3 text-sm text-[#F29A3F]">{message}</p>}
      </section>
    </div>
  );
}
