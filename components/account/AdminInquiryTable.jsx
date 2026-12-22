"use client";

import { useEffect, useState } from "react";
import { useLanguage } from "@/components/i18n/LanguageProvider";
import LocalizedDate from "@/components/i18n/LocalizedDate";

const statuses = ["new", "reviewing", "scheduled", "closed"];

export default function AdminInquiryTable() {
  const { t } = useLanguage();
  const [inquiries, setInquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [pending, setPending] = useState("");

  const load = async (signal) => {
    try {
      const response = await fetch("/api/admin/inquiries", { credentials: "include", cache: "no-store", signal });
      if (!response.ok) throw new Error("admin_inquiries_unavailable");
      const data = await response.json();
      setInquiries(Array.isArray(data.inquiries) ? data.inquiries : []);
      setFailed(false);
    } catch (error) {
      if (error.name !== "AbortError") setFailed(true);
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    void load(controller.signal);
    return () => controller.abort();
  }, []);

  const updateStatus = async (inquiry, status) => {
    setPending(inquiry.id);
    try {
      const response = await fetch("/api/admin/inquiries", {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: inquiry.id, status, adminNotes: inquiry.adminNotes || "" }),
      });
      if (!response.ok) throw new Error("admin_inquiry_update_failed");
      const data = await response.json();
      setInquiries((current) => current.map((item) => item.id === inquiry.id ? data.inquiry : item));
    } catch {
      setFailed(true);
    } finally {
      setPending("");
    }
  };

  if (loading) return <p className="mt-8 text-gray-400">{t("dashboard.loading")}</p>;
  if (failed && !inquiries.length) return <p role="alert" className="mt-8 rounded-lg border border-red-400/20 p-4 text-red-300">{t("admin.error")}</p>;
  if (!inquiries.length) return <p className="mt-8 rounded-xl border border-dashed border-white/15 p-8 text-center text-gray-400">{t("admin.empty")}</p>;

  return <ul className="mt-8 space-y-4">
    {inquiries.map((inquiry) => <li key={inquiry.id} className="rounded-xl border border-white/10 bg-black/40 p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-semibold">{inquiry.name} <span className="font-normal text-gray-500">· {inquiry.email}</span></p>
          <p className="mt-1 text-sm text-[#F29A3F]">{t(`inquiry.category.${inquiry.category}`)}</p>
          <p className="mt-2 whitespace-pre-wrap text-sm text-gray-300">{inquiry.message}</p>
          <p className="mt-2 text-xs text-gray-500">{inquiry.budgetRange ? t(`inquiry.budget.${inquiry.budgetRange}`) : "—"} · {inquiry.timeline ? t(`inquiry.timeline.${inquiry.timeline}`) : "—"} · <LocalizedDate value={inquiry.createdAt} /></p>
        </div>
        <label className="text-sm text-gray-400">{t("dashboard.status")}
          <select value={inquiry.status} disabled={pending === inquiry.id} onChange={(event) => updateStatus(inquiry, event.target.value)} className="mt-1 block rounded-lg border border-white/15 bg-[#111] px-3 py-2 text-white focus:border-[#DC7000]">
            {statuses.map((status) => <option key={status} value={status}>{t(`inquiry.status.${status}`)}</option>)}
          </select>
        </label>
      </div>
    </li>)}
  </ul>;
}
