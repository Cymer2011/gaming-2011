"use client";

import { useCallback, useEffect, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import LocalizedDate from "@/components/i18n/LocalizedDate";
import ImageDropzone from "@/components/admin/ImageDropzone";

const EMPTY_FORM = {
  id: "",
  gameSlug: "cyberpunk",
  version: "",
  title: "",
  summary: "",
  changesText: "",
  mediaUrl: "",
  archived: false,
};

function changesToText(changes) {
  if (!Array.isArray(changes)) return "";
  return changes
    .map((c) => (typeof c === "string" ? c : `${c.type || "improved"}: ${c.text || ""}`))
    .join("\n");
}

function textToChanges(raw) {
  return raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const m = /^(added|improved|fixed)\s*:\s*(.+)$/i.exec(line);
      if (m) return { type: m[1].toLowerCase(), text: m[2].trim() };
      return { type: "improved", text: line };
    });
}

export default function AdminDevlogsClient() {
  const { t } = useLanguage();
  const [devlogs, setDevlogs] = useState([]);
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
      const res = await fetch("/api/admin/devlogs", { credentials: "include", cache: "no-store" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || `HTTP ${res.status}`);
        return;
      }
      setDevlogs(Array.isArray(data.devlogs) ? data.devlogs : []);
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

  const filtered = devlogs.filter((d) => {
    const q = search.toLowerCase();
    const match =
      !q ||
      [d.gameSlug, d.version, d.title, d.summary].some((v) =>
        String(v || "").toLowerCase().includes(q)
      );
    const statusMatch = status === "all" || (status === "archived" ? d.archived : !d.archived);
    return match && statusMatch;
  });

  const openNew = () => {
    setEditing(null);
    setForm({ ...EMPTY_FORM, gameSlug: games[0]?.id || "cyberpunk" });
    setMessage("");
  };

  const openEdit = (d) => {
    setEditing(d.id);
    setForm({
      id: d.id,
      gameSlug: d.gameSlug || "cyberpunk",
      version: d.version || "",
      title: d.title || "",
      summary: d.summary || "",
      changesText: changesToText(d.changes),
      mediaUrl: d.mediaUrl || "",
      archived: Boolean(d.archived),
    });
    setMessage("");
  };

  const save = async () => {
    setSaving(true);
    setMessage("");
    const payload = {
      ...(editing ? { id: editing } : {}),
      gameSlug: form.gameSlug,
      version: form.version.trim(),
      title: form.title.trim(),
      summary: form.summary.trim(),
      changes: textToChanges(form.changesText),
      mediaUrl: form.mediaUrl.trim(),
      archived: form.archived,
    };
    try {
      const res = await fetch("/api/admin/devlogs", {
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

  const toggleArchive = async (d) => {
    await fetch("/api/admin/devlogs", {
      method: "PATCH",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: d.id, archived: !d.archived }),
    });
    await load();
  };

  const remove = async (d) => {
    if (!window.confirm(t("admin.cms.confirmDelete", { item: d.title }))) return;
    await fetch("/api/admin/devlogs", {
      method: "DELETE",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: d.id }),
    });
    await load();
  };

  return (
    <div>
      <header>
        <h1 className="text-3xl font-bold sm:text-4xl">{t("admin.devlogs.title")}</h1>
        <p className="mt-2 text-sm text-gray-400">{t("admin.devlogs.body")}</p>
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
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-white/10 bg-white/[0.03] text-xs uppercase text-gray-400">
              <tr>
                <th className="px-4 py-3">Version / Title</th>
                <th className="px-4 py-3">Game</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">{t("dashboard.status")}</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {filtered.map((d) => (
                <tr key={d.id} className="hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {d.mediaUrl && (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={d.mediaUrl}
                          alt={d.title}
                          className="h-10 w-14 shrink-0 rounded border border-white/10 object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-white">
                          <span className="mr-2 rounded bg-[#DC7000]/20 px-1.5 py-0.5 text-xs text-[#F29A3F]">
                            {d.version}
                          </span>
                          {d.title}
                        </p>
                        <p className="line-clamp-1 text-xs text-gray-400">{d.summary}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-300">{d.gameSlug}</td>
                  <td className="px-4 py-3 text-xs text-gray-400">
                    <LocalizedDate value={d.publishedAt} />
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs ${
                        d.archived
                          ? "bg-zinc-700 text-gray-300"
                          : "border border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
                      }`}
                    >
                      {d.archived ? t("admin.cms.archived") : t("admin.cms.active")}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(d)}
                        className="rounded-lg border border-white/20 px-3 py-1 text-xs hover:border-[#DC7000]"
                      >
                        {t("admin.cms.edit")}
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleArchive(d)}
                        className="rounded-lg border border-white/20 px-3 py-1 text-xs hover:border-[#DC7000]"
                      >
                        {d.archived ? t("admin.cms.unarchive") : t("admin.cms.archive")}
                      </button>
                      <button
                        type="button"
                        onClick={() => remove(d)}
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
          <input
            value={form.version}
            onChange={(e) => setForm({ ...form, version: e.target.value })}
            placeholder="Version (e.g. v0.4.3)"
            className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-black"
          />
          <input
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Devlog title"
            className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-black sm:col-span-2"
          />
          <textarea
            rows={3}
            value={form.summary}
            onChange={(e) => setForm({ ...form, summary: e.target.value })}
            placeholder="Summary of this update..."
            className="rounded-lg bg-gray-100 px-3 py-2 text-sm text-black sm:col-span-2"
          />
          <textarea
            rows={4}
            value={form.changesText}
            onChange={(e) => setForm({ ...form, changesText: e.target.value })}
            placeholder={"Changes (one per line, e.g.:\nadded: New parry spark VFX\nimproved: Shader frame-time\nfixed: Corner dash collision)"}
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
