"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const inputClass = "mt-2 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1e3a5f]";

export default function TicketAlerts({ initial, channels }) {
  const router = useRouter();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  function change(values) {
    setForm({ ...form, ...values });
    setSaved(false);
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    setSaved(false);
    const res = await fetch("/api/admin/settings/alerts", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setSaving(false);
    if (!res?.ok) {
      setError(data?.error || "Could not save. Please try again.");
      return;
    }
    setError("");
    setSaved(true);
    router.refresh();
  }

  return (
    <form onSubmit={save} noValidate className="max-w-2xl bg-white rounded-xl border border-gray-200 p-6 mb-6">
      <h2 className="text-lg font-semibold text-gray-900">New ticket alerts</h2>
      <p className="text-sm text-gray-500 mt-1">
        Choose how you hear about it when a tenant at one of your properties opens a ticket. You can pick both.
      </p>

      <div className="mt-4 space-y-4">
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <input type="checkbox" checked={form.alertBySms} onChange={(e) => change({ alertBySms: e.target.checked })} />
            Text message
          </label>
          <input
            type="tel"
            aria-label="Phone number for alerts"
            autoComplete="tel"
            value={form.alertPhone}
            onChange={(e) => change({ alertPhone: e.target.value })}
            className={inputClass}
          />
          {!channels.sms && <p className="text-xs text-amber-700 mt-1">Texts won&apos;t send until Twilio is set up on the server.</p>}
        </div>
        <div>
          <label className="flex items-center gap-2 text-sm font-medium text-gray-700">
            <input type="checkbox" checked={form.alertByEmail} onChange={(e) => change({ alertByEmail: e.target.checked })} />
            Email
          </label>
          <input
            type="email"
            aria-label="Email address for alerts"
            autoComplete="email"
            value={form.alertEmail}
            onChange={(e) => change({ alertEmail: e.target.value })}
            className={inputClass}
          />
          {!channels.email && <p className="text-xs text-amber-700 mt-1">Emails won&apos;t send until a mail account (SMTP) is set up on the server.</p>}
        </div>
      </div>

      <div className="flex items-center gap-3 mt-4">
        <button type="submit" disabled={saving} className="px-4 py-2 bg-[#1e3a5f] text-white rounded-lg text-sm hover:bg-[#2a5280] disabled:opacity-50 cursor-pointer">
          {saving ? "Saving..." : "Save"}
        </button>
        <span role="status" className={`text-sm ${error ? "text-red-600" : "text-green-700"}`}>
          {error || (saved ? "Saved" : "")}
        </span>
      </div>
    </form>
  );
}
