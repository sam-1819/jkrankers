"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Activity, Globe, RotateCcw, Save, Search, Share2 } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { ToastNotice } from "@/components/common/ToastNotice";
import { apiFetch } from "@/lib/api";

interface LogItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  createdAt: string;
  actor: { name: string; userCode: string } | null;
}

interface SiteSettingsForm {
  brandName: string;
  tagline: string;
  supportEmail: string;
  supportPhone: string;
  whatsappNumber: string;
  address: string;
  supportHours: string;
  playStoreUrl: string;
  appStoreUrl: string;
  socialLinks: {
    youtube: string;
    instagram: string;
    telegram: string;
    facebook: string;
    linkedin: string;
    x: string;
  };
  legal: {
    termsUrl: string;
    privacyUrl: string;
    refundUrl: string;
  };
}

const DEFAULT_SETTINGS: SiteSettingsForm = {
  brandName: "JK Rankers",
  tagline: "Focused coaching for JEE, NEET & Board aspirants with top mentors across Jammu & Kashmir.",
  supportEmail: "support@jkrankers.com",
  supportPhone: "+91 98765 43210",
  whatsappNumber: "+91 98765 43210",
  address: "Residency Road, Srinagar & Jammu, J&K",
  supportHours: "Mon - Sat • 9:00 AM - 7:00 PM",
  playStoreUrl: "",
  appStoreUrl: "",
  socialLinks: {
    youtube: "",
    instagram: "",
    telegram: "",
    facebook: "",
    linkedin: "",
    x: "",
  },
  legal: {
    termsUrl: "#terms",
    privacyUrl: "#privacy",
    refundUrl: "#refund",
  },
};

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState<"social" | "logs">("social");
  const [logs, setLogs] = useState<LogItem[]>([]);
  const [search, setSearch] = useState("");
  const [settings, setSettings] = useState<SiteSettingsForm>(DEFAULT_SETTINGS);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    apiFetch<LogItem[]>("/api/admin/activity-logs")
      .then(setLogs)
      .catch(() => {});
    apiFetch<SiteSettingsForm>("/api/admin/site-settings")
      .then((res) => {
        if (res && typeof res === "object") {
          setSettings({
            ...DEFAULT_SETTINGS,
            ...res,
            socialLinks: { ...DEFAULT_SETTINGS.socialLinks, ...(res.socialLinks || {}) },
            legal: { ...DEFAULT_SETTINGS.legal, ...(res.legal || {}) },
          });
        }
      })
      .catch(() => {});
  }, []);

  const filteredLogs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return logs;
    return logs.filter((l) =>
      `${l.action} ${l.entityType} ${l.actor?.name || ""} ${l.actor?.userCode || ""}`
        .toLowerCase()
        .includes(q)
    );
  }, [logs, search]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await apiFetch<SiteSettingsForm>("/api/admin/site-settings", {
        method: "PUT",
        body: JSON.stringify(settings),
      });
      setSettings(updated);
      const refreshedLogs = await apiFetch<LogItem[]>("/api/admin/activity-logs");
      setLogs(refreshedLogs);
      setNotice("Website details & social media links saved!");
    } catch {
      setNotice("Failed to save website settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleResetDemoState = () => {
    if (typeof window === "undefined") return;
    if (!window.confirm("Reset local demo data back to initial seed state?")) return;
    window.localStorage.removeItem("jkr_admin_mock_state_v1");
    window.location.reload();
  };

  const updateSocial = (key: keyof SiteSettingsForm["socialLinks"], value: string) => {
    setSettings((prev) => ({
      ...prev,
      socialLinks: { ...prev.socialLinks, [key]: value },
    }));
  };

  const updateLegal = (key: keyof SiteSettingsForm["legal"], value: string) => {
    setSettings((prev) => ({
      ...prev,
      legal: { ...prev.legal, [key]: value },
    }));
  };

  return (
    <AdminShell title="Settings & Activity" subtitle="Website footer details, social links, cloud configuration & audit logs">
      <div className="space-y-6">
        {/* Underline Navigation Tabs */}
        <div className="flex flex-wrap gap-6 border-b border-[#242731]">
          <button
            type="button"
            onClick={() => setActiveTab("social")}
            className={`inline-flex items-center gap-2 pb-3 -mb-px text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === "social"
                ? "border-[#5b5bd6] text-white"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            Website, Contact &amp; Social Links
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("logs")}
            className={`inline-flex items-center gap-2 pb-3 -mb-px text-xs font-semibold border-b-2 transition-colors cursor-pointer ${
              activeTab === "logs"
                ? "border-[#5b5bd6] text-white"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Activity className="h-3.5 w-3.5" />
            Platform &amp; Activity Logs
          </button>
        </div>

        {activeTab === "social" ? (
          <form onSubmit={handleSaveSettings} className="space-y-8 max-w-4xl">
            {/* Brand & Contact Section */}
            <div className="space-y-4 pb-6 border-b border-[#242731]">
              <div>
                <h2 className="text-sm font-semibold text-zinc-100">Brand &amp; Support Details</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Shown in the Student Landing Page footer, help section, and login support links.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-zinc-400 mb-1.5 font-medium">Brand Display Name</label>
                  <input
                    type="text"
                    value={settings.brandName}
                    onChange={(e) => setSettings((p) => ({ ...p, brandName: e.target.value }))}
                    className="w-full rounded-md bg-[#18191e] border border-[#262934] px-3 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1.5 font-medium">Support Email</label>
                  <input
                    type="email"
                    value={settings.supportEmail}
                    onChange={(e) => setSettings((p) => ({ ...p, supportEmail: e.target.value }))}
                    placeholder="support@jkrankers.com"
                    className="w-full rounded-md bg-[#18191e] border border-[#262934] px-3 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1.5 font-medium">Support Helpline Phone</label>
                  <input
                    type="text"
                    value={settings.supportPhone}
                    onChange={(e) => setSettings((p) => ({ ...p, supportPhone: e.target.value }))}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-md bg-[#18191e] border border-[#262934] px-3 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1.5 font-medium">WhatsApp Counselling Number</label>
                  <input
                    type="text"
                    value={settings.whatsappNumber}
                    onChange={(e) => setSettings((p) => ({ ...p, whatsappNumber: e.target.value }))}
                    placeholder="+91 98765 43210"
                    className="w-full rounded-md bg-[#18191e] border border-[#262934] px-3 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1.5 font-medium">Office Address</label>
                  <input
                    type="text"
                    value={settings.address}
                    onChange={(e) => setSettings((p) => ({ ...p, address: e.target.value }))}
                    placeholder="Residency Road, Srinagar & Jammu, J&K"
                    className="w-full rounded-md bg-[#18191e] border border-[#262934] px-3 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1.5 font-medium">Support Timings</label>
                  <input
                    type="text"
                    value={settings.supportHours}
                    onChange={(e) => setSettings((p) => ({ ...p, supportHours: e.target.value }))}
                    placeholder="Mon - Sat • 9:00 AM - 7:00 PM"
                    className="w-full rounded-md bg-[#18191e] border border-[#262934] px-3 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-zinc-400 mb-1.5 font-medium">Footer Brand Tagline</label>
                  <textarea
                    rows={2}
                    value={settings.tagline}
                    onChange={(e) => setSettings((p) => ({ ...p, tagline: e.target.value }))}
                    className="w-full rounded-md bg-[#18191e] border border-[#262934] px-3 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Social Media URLs */}
            <div className="space-y-4 pb-6 border-b border-[#242731]">
              <div className="flex items-center gap-2">
                <Share2 className="h-4 w-4 text-[#8484f2]" />
                <div>
                  <h2 className="text-sm font-semibold text-zinc-100">Social Media Links</h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Leave blank any channel you want hidden from the student website footer.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                {[
                  { key: "youtube", label: "YouTube Channel URL", placeholder: "https://youtube.com/@jkrankers" },
                  { key: "instagram", label: "Instagram URL", placeholder: "https://instagram.com/jkrankers" },
                  { key: "telegram", label: "Telegram Channel URL", placeholder: "https://t.me/jkrankers" },
                  { key: "facebook", label: "Facebook Page URL", placeholder: "https://facebook.com/jkrankers" },
                  { key: "linkedin", label: "LinkedIn Page URL", placeholder: "https://linkedin.com/company/jkrankers" },
                  { key: "x", label: "X (Twitter) URL", placeholder: "https://x.com/jkrankers" },
                ].map((field) => (
                  <div key={field.key}>
                    <label className="block text-zinc-400 mb-1.5 font-medium">{field.label}</label>
                    <input
                      type="url"
                      value={settings.socialLinks[field.key as keyof SiteSettingsForm["socialLinks"]]}
                      onChange={(e) =>
                        updateSocial(field.key as keyof SiteSettingsForm["socialLinks"], e.target.value)
                      }
                      placeholder={field.placeholder}
                      className="w-full rounded-md bg-[#18191e] border border-[#262934] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-[#5b5bd6] focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Mobile App & Legal Links */}
            <div className="space-y-4">
              <h2 className="text-sm font-semibold text-zinc-100">App Store &amp; Policy Links</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block text-zinc-400 mb-1.5 font-medium">Google Play Store URL</label>
                  <input
                    type="url"
                    value={settings.playStoreUrl}
                    onChange={(e) => setSettings((p) => ({ ...p, playStoreUrl: e.target.value }))}
                    placeholder="https://play.google.com/store/apps/..."
                    className="w-full rounded-md bg-[#18191e] border border-[#262934] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-[#5b5bd6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1.5 font-medium">Apple App Store URL</label>
                  <input
                    type="url"
                    value={settings.appStoreUrl}
                    onChange={(e) => setSettings((p) => ({ ...p, appStoreUrl: e.target.value }))}
                    placeholder="https://apps.apple.com/..."
                    className="w-full rounded-md bg-[#18191e] border border-[#262934] px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-[#5b5bd6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1.5 font-medium">Terms &amp; Conditions URL</label>
                  <input
                    type="text"
                    value={settings.legal.termsUrl}
                    onChange={(e) => updateLegal("termsUrl", e.target.value)}
                    className="w-full rounded-md bg-[#18191e] border border-[#262934] px-3 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1.5 font-medium">Privacy Policy URL</label>
                  <input
                    type="text"
                    value={settings.legal.privacyUrl}
                    onChange={(e) => updateLegal("privacyUrl", e.target.value)}
                    className="w-full rounded-md bg-[#18191e] border border-[#262934] px-3 py-2 text-xs text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 rounded-md bg-[#5b5bd6] hover:bg-[#6d6de0] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving..." : "Save Website & Social Details"}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-8">
            <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-[#242731]">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-8 text-xs">
                <div>
                  <div className="text-zinc-500">Cloud Region</div>
                  <div className="text-sm font-semibold text-zinc-100 mt-1">AWS Mumbai (ap-south-1)</div>
                </div>
                <div>
                  <div className="text-zinc-500">Slide Map Sync</div>
                  <div className="text-sm font-semibold text-zinc-100 mt-1">Online S3 + PostgreSQL</div>
                </div>
                <div>
                  <div className="text-zinc-500">Notes Automation</div>
                  <div className="text-sm font-semibold text-emerald-400 mt-1">Note 3 Active</div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleResetDemoState}
                className="inline-flex items-center gap-1.5 rounded-md border border-[#262934] bg-[#18191e] hover:bg-[#1f2128] px-3 py-1.5 text-xs font-medium text-zinc-300 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 text-zinc-400" />
                Reset Demo Data
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-zinc-100">Audit Activity Logs</h2>
                <div className="relative w-full sm:w-64">
                  <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Filter logs..."
                    className="w-full rounded-md bg-[#18191e] border border-[#262934] pl-8 pr-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#5b5bd6] focus:outline-none"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#242731] text-zinc-400 uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="py-2.5 pr-4">Actor</th>
                      <th className="py-2.5 px-4">Action</th>
                      <th className="py-2.5 px-4">Target</th>
                      <th className="py-2.5 pl-4 text-right">Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#242731]">
                    {filteredLogs.map((l) => (
                      <tr key={l.id} className="hover:bg-[#1a1c22]">
                        <td className="py-3 pr-4 text-zinc-100 font-medium">
                          {l.actor ? `${l.actor.name} (${l.actor.userCode})` : "System"}
                        </td>
                        <td className="py-3 px-4 text-zinc-300">{l.action}</td>
                        <td className="py-3 px-4 text-zinc-400">{l.entityType}</td>
                        <td className="py-3 pl-4 text-right text-zinc-500 tabular-nums">
                          {new Date(l.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
      <ToastNotice message={notice} onDismiss={() => setNotice("")} />
    </AdminShell>
  );
}
