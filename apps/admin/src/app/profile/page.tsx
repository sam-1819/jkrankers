"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { ToastNotice } from "@/components/common/ToastNotice";
import { apiFetch } from "@/lib/api";

interface ProfileData {
  id: string;
  userCode: string;
  name: string;
  mobile: string;
  email: string | null;
  status: string;
  registeredAt: string;
  lastLoginAt: string | null;
  role: { code: string; name: string };
  permissions: string[];
}

export default function ProfilePage() {
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    apiFetch<ProfileData>("/api/auth/me").then((data) => {
      setProfile(data);
      setName(data.name);
      setEmail(data.email || "");
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage("");
    await apiFetch("/api/auth/me", {
      method: "PATCH",
      body: JSON.stringify({
        name,
        ...(email ? { email } : {}),
        ...(password ? { password } : {}),
      }),
    });
    setPassword("");
    setMessage("Profile updated.");
  };

  return (
    <AdminShell title="Profile" subtitle="Personal details and role permissions">
      {!profile ? (
        <div className="text-sm text-zinc-400">Loading profile...</div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 max-w-5xl">
          <div className="lg:col-span-7 space-y-5">
            <div className="pb-2.5 border-b border-[#2a2d37]">
              <h2 className="text-sm font-semibold text-zinc-100">Account Details</h2>
            </div>

            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">User ID</label>
                  <input
                    type="text"
                    value={profile.userCode}
                    disabled
                    className="w-full rounded-md bg-[#18191e] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-400 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Mobile Number</label>
                  <input
                    type="text"
                    value={profile.mobile}
                    disabled
                    className="w-full rounded-md bg-[#18191e] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Full Name</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-md bg-[#18191e] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-zinc-400 mb-1">Email Address</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-md bg-[#18191e] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-400 mb-1">New Password (optional)</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Leave blank to keep current password"
                  className="w-full rounded-md bg-[#18191e] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 placeholder:text-zinc-500 focus:border-[#5b5bd6] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] px-4 py-2 text-xs font-medium text-white cursor-pointer"
              >
                Save Changes
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="pb-2.5 border-b border-[#2a2d37]">
              <h2 className="text-sm font-semibold text-zinc-100">Role & Access</h2>
            </div>

            <div className="space-y-1">
              <div className="text-xs text-zinc-400">Assigned Role</div>
              <div className="text-sm font-semibold text-zinc-100">{profile.role.name}</div>
              <div className="text-xs text-zinc-400">Status: {profile.status}</div>
            </div>

            <div>
              <div className="text-xs text-zinc-400 mb-2">Permissions ({profile.permissions.length})</div>
              <div className="flex flex-wrap gap-1.5">
                {profile.permissions.map((perm) => (
                  <span key={perm} className="text-xs text-zinc-300 bg-[#1f2128] px-2 py-1 rounded">
                    {perm}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
      <ToastNotice message={message} onDismiss={() => setMessage("")} />
    </AdminShell>
  );
}
