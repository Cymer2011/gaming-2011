"use client";

import { useCallback, useEffect, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import LocalizedDate from "@/components/i18n/LocalizedDate";
import ImageDropzone from "@/components/admin/ImageDropzone";

const PLAYTEST_STATUSES = ["open", "confirmed", "fixed", "dismissed"];

const EMPTY_FORM = {
  id: "",
  gameSlug: "cyberpunk",
  title: "",
  description: "",
  timestampMmss: "",
  status: "open",
  mediaUrl: "",
  archived: false,
};

export default function AdminPlaytestsClient() {
  const { t } = useLanguage();
  const [playtests, setPlaytests] = useState([]);
  const [games, setGames] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [archiveFilter, setArchiveFilter] = useState("all");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/playtests", { credentials: "include", cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || `HTTP ${res.status}`);
        return;
      }
      setPlaytests(Array.isArray(data.playtests) ? data.playtests : []);
      setGames(Array.isArray(data.games) ? data.games : []);
    } catch {
      setError(t("auth.network"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = playtests.filter((p) => {
    const q = search.toLowerCase();
    const match =
      !q ||
      [p.gameSlug, p.title, p.description, p.status].some((v) =>
        String(v || "").toLowerCase().includes(q)
      );
    const sMatch = statusFilter === "all" || p.status === statusFilter;
    const aMatch = archiveFilter === "all" || (archiveFilter === "archived" ? p.archived : !p.archived);
    return match && sMatch && aMatch;
  });

  const openNew = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, gameSlug: games[0]?.id || "cyberpunk" });
    setMessage("");
  };

  const openEdit = (p) => {
    setEditing(p.id);
    setForm({
      id: p.id,
      gameSlug: p.gameSlug || "cyberpunk",
      title: p.title || "",
      description: p.description || "",
      timestampMmss: p.timestampMmss || "",
      status: p.status || "open",
      mediaUrl: p.mediaUrl || "",
      archived: Boolean(p.archived),
    });
    setMessage("");
  };

  const save = async () => {
    setSaving(true);
    setMessage("");
    const payload = {
      ...(editing ? { id: editing } : {}),
      gameSlug: form.gameSlug,
      title: form.title.trim(),
      description: form.description.trim(),
      timestampMmss: form.timestampMmss.trim(),
      status: form.status,
      mediaUrl: form.mediaUrl.trim(),
      archived: form.archived,
    };
    try {
      const res = await fetch("/api/admin/playtests", {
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

  const updateStatus = async (p, nextStatus) => {
    await fetch("/api/admin/playtests", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, status: nextStatus }),
    });
    await load();
  };

  const toggleArchive = async (p) => {
    await fetch("/api/admin/playtests", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id, archived: !p.archived }),
    });
    await load();
  };

  const remove = async (p) => {
    if (!window.confirm(t("admin.cms.confirmDelete", { item: p.title }))) return;
    await fetch("/api/admin/playtests", {
      method: "DELETE",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: p.id }),
    });
    await load();
  };

  return (
    <div>
      <header>
        <h1 className="text-3xl font-bold sm:text-4xl">{t("admin.playtests.title")}</h1>
        <p className="mt-2 text-sm text-gray-400">{t("admin.playtests.body")}</p>
      </header>

      <div className="mt-6 flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("admin.cms.search")}
          className="min-w-0 flex-1 rounded-lg bg-gray-100 px-3 py-2 text-sm text-black sm:max-w-xs"
        />
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-black"
        >
          <option value="all">{t("admin.cms.all")}</option>
          {PLAYTEST_STATUSES.map((s) => (
            <option key={s} value={s}>
              {t(`playtest.status.${s}`)}
            </option>
          ))}
        </select>
        <select
          value={archiveFilter}
          onChange={(e) => setArchiveFilter(e.target.value)}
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
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase text-gray-400">
              <tr>
                <th className="px-4 py-3">Report</th>
                <th className="px-4 py-3">Game</th>
                <th className="px-4 py-3">{t("dashboard.status")}</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filtered.map((p) => (
                <tr key={p.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {p.mediaUrl && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={p.mediaUrl}
                          alt={p.title}
                          className="h-10 w-14 shrink-0 rounded border border-white/10 object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-white">
                          {p.title}
                          {p.archived && (
                            <span className="ml-2 rounded bg-zinc-700 px-2 py-0.5 text-[11px] text-gray-300">
                              {t("admin.cms.archived")}
                            </span>
                          )}
                        </p>
                        <p className="line-clamp-1 text-xs text-gray-400">
                          {p.timestampMmss ? `@ ${p.timestampMmss} · ` : ""}
                          {p.description}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-300">{p.gameSlug}</td>
                  <td className="px-4 py-3">
                    <select
                      aria-label={t("dashboard.status")}
                      value={p.status}
                      onChange={(e) => updateStatus(p, e.target.value)}
                      className="rounded-lg border border-white/15 bg-[#111] px-2.5 py-1 text-xs text-white focus:border-[#DC7000]"
                    >
                      {PLAYTEST_STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {t(`playtest.status.${s}`)}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-400">
                    <LocalizedDate value={p.createdAt} />
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        className="rounded-lg border border-white/20 px-3 py-1 text-xs hover:border-[#DC7000]"
                      >
                        {t("admin.cms.edit")}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleArchive(p)}
                        className="rounded-lg border border-white/20 px-3 py-1 text-xs hover:border-[#DC7000]"
                      >
                        {p.archived ? t("admin.cms.unarchive") : t("admin.cms.archive")}
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(p)}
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
          <select
            value={form.gameSlug}
            onChange={(e) => setForm({ ...form, gameSlug: e.target.value })}
            className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-black"
          >
            {games.map((g) => (
              <option key={g.id} value={g.id}>
                {g.id} · {g.titleKey ? t(g.titleKey) : g.title}
              </option>
            ))}
          </select>
          <select
            value={form.status}
            onChange={(e) => setForm({ ...form, status: e.target.value })}
            className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-black"
          >
            {PLAYTEST_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`playtest.status.${s}`)}
              </option>
            ))}
          </select>
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Report title"
            className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-black"
          />
          <input
            value={form.timestampMmss}
            onChange={(e) => setForm({ ...form, timestampMmss: e.target.value })}
            placeholder="Timestamp (e.g. 02:14)"
            className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-black"
          />
          <textarea
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Reproduction steps & observation..."
            className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-black sm:col-span-2"
          />
          <input
            value={form.mediaUrl}
            onChange={(e) => setForm({ ...form, mediaUrl: e.target.value })}
            placeholder={t("admin.cms.imageUrl")}
            className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-black sm:col-span-2"
          />
          <div className="sm:col-span-2">
            <ImageDropzone
              value={form.mediaUrl}
              onChange={(url) => setForm((prev) => ({ ...prev, mediaUrl: url }))}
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
