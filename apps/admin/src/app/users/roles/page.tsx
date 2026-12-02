"use client";

import React, { useEffect, useState } from "react";
import { Check, Plus, Trash2, X } from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { apiFetch } from "@/lib/api";

interface Permission {
  id: string;
  code: string;
  name: string;
  module: string;
}

interface RoleItem {
  id: string;
  code: string;
  name: string;
  description: string | null;
  isSystem?: boolean;
  _count: { users: number };
  permissions: { permission: Permission }[];
}

export default function RolesPage() {
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [permissions, setPermissions] = useState<Permission[]>([]);
  const [selectedRole, setSelectedRole] = useState<RoleItem | null>(null);
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [savedMsg, setSavedMsg] = useState("");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newRole, setNewRole] = useState({ name: "", code: "", description: "" });
  const [newRolePerms, setNewRolePerms] = useState<Set<string>>(new Set());

  const selectRole = (role: RoleItem) => {
    setSelectedRole(role);
    setCheckedIds(new Set(role.permissions.map((p) => p.permission.id)));
    setSavedMsg("");
  };

  const load = async (selectId?: string) => {
    const res = await apiFetch<{ roles: RoleItem[]; permissions: Permission[] }>("/api/users/roles/all");
    setRoles(res.roles);
    setPermissions(res.permissions);
    const target =
      (selectId && res.roles.find((r) => r.id === selectId)) ||
      (selectedRole && res.roles.find((r) => r.id === selectedRole.id)) ||
      res.roles[0];
    if (target) {
      selectRole(target);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const togglePerm = (id: string) => {
    const next = new Set(checkedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setCheckedIds(next);
  };

  const toggleNewRolePerm = (id: string) => {
    const next = new Set(newRolePerms);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setNewRolePerms(next);
  };

  const handleSave = async () => {
    if (!selectedRole) return;
    await apiFetch(`/api/users/roles/${selectedRole.id}/permissions`, {
      method: "PUT",
      body: JSON.stringify({ permissionIds: Array.from(checkedIds) }),
    });
    setSavedMsg("Permissions saved.");
    load(selectedRole.id);
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await apiFetch<RoleItem>("/api/users/roles", {
      method: "POST",
      body: JSON.stringify({
        name: newRole.name,
        code: newRole.code,
        description: newRole.description,
        permissionIds: Array.from(newRolePerms),
      }),
    });
    setNewRole({ name: "", code: "", description: "" });
    setNewRolePerms(new Set());
    setShowCreateModal(false);
    await load(created?.id);
  };

  const handleDeleteRole = async (role: RoleItem) => {
    await apiFetch(`/api/users/roles/${role.id}`, { method: "DELETE" });
    setSelectedRole(null);
    await load();
  };

  return (
    <AdminShell title="Roles & Permissions" subtitle="Create custom roles and control module access">
      <div className="space-y-6">
        <div className="flex items-center justify-between pb-3 border-b border-[#2a2d37]">
          <span className="text-xs text-zinc-400">
            <span className="font-semibold text-zinc-100">{roles.length}</span> roles
          </span>
          <button
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Role
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-4 divide-y divide-[#2a2d37]">
            {roles.map((r) => {
              const active = selectedRole?.id === r.id;
              return (
                <div
                  key={r.id}
                  onClick={() => selectRole(r)}
                  className={`py-3.5 px-3 rounded-md transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                    active ? "bg-[#1f2128]" : "hover:bg-[#1f2128]"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`font-medium text-sm ${active ? "text-zinc-100 font-semibold" : "text-zinc-200"}`}>
                        {r.name}
                      </span>
                      {!r.isSystem && <span className="text-[10px] font-mono text-[#8484f2]">Custom</span>}
                    </div>
                    <div className="text-xs text-zinc-400 mt-0.5">{r.description || r.code}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-zinc-500">{r._count.users}</span>
                    {!r.isSystem && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteRole(r);
                        }}
                        title="Delete custom role"
                        className="p-1 text-zinc-500 hover:text-red-400 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-8">
            {selectedRole ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-[#2a2d37]">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold text-zinc-100">{selectedRole.name}</h2>
                      <span className="font-mono text-[11px] text-zinc-500">{selectedRole.code}</span>
                    </div>
                    <p className="text-xs text-zinc-400">Select capabilities for this role</p>
                  </div>
                  <div className="flex items-center gap-3">
                    {savedMsg && (
                      <span className="inline-flex items-center gap-1 text-xs text-emerald-400">
                        <Check className="h-3.5 w-3.5" />
                        {savedMsg}
                      </span>
                    )}
                    <button
                      onClick={handleSave}
                      className="rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] px-3.5 py-1.5 text-xs font-medium text-white cursor-pointer"
                    >
                      Save Changes
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-[#2a2d37]">
                  {permissions.map((perm) => (
                    <label
                      key={perm.id}
                      className="flex items-center justify-between py-3 px-2 hover:bg-[#1f2128] cursor-pointer"
                    >
                      <div>
                        <div className="text-sm font-medium text-zinc-100">{perm.name}</div>
                        <div className="text-xs text-zinc-400">
                          {perm.module} • {perm.code}
                        </div>
                      </div>
                      <input
                        type="checkbox"
                        checked={checkedIds.has(perm.id)}
                        onChange={() => togglePerm(perm.id)}
                        className="h-4 w-4 accent-[#5b5bd6] cursor-pointer"
                      />
                    </label>
                  ))}
                </div>
              </div>
            ) : (
              <div className="text-sm text-zinc-400">Select a role to view permissions.</div>
            )}
          </div>
        </div>
      </div>

      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg bg-[#18191e] border border-[#2a2d37] p-6 shadow-xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2d37]">
              <h3 className="text-base font-semibold text-zinc-100">Create Custom Role</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-zinc-500 hover:text-zinc-300 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleCreateRole} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Role Name</label>
                <input
                  type="text"
                  placeholder="e.g. Doubt Mentor"
                  value={newRole.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    const code = name
                      .trim()
                      .toUpperCase()
                      .replace(/[^A-Z0-9]+/g, "_")
                      .replace(/(^_|_$)/g, "");
                    setNewRole({ ...newRole, name, code });
                  }}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Role Code</label>
                <input
                  type="text"
                  placeholder="DOUBT_MENTOR"
                  value={newRole.code}
                  onChange={(e) => setNewRole({ ...newRole, code: e.target.value.toUpperCase() })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-xs font-mono text-zinc-200 focus:border-[#5b5bd6] focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1">Description</label>
                <input
                  type="text"
                  placeholder="What can this role do?"
                  value={newRole.description}
                  onChange={(e) => setNewRole({ ...newRole, description: e.target.value })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-zinc-300 mb-1.5">Permissions</label>
                <div className="divide-y divide-[#2a2d37] border border-[#2a2d37] rounded-md px-3 max-h-48 overflow-y-auto">
                  {permissions.map((p) => (
                    <label key={p.id} className="flex items-center justify-between py-2 text-xs cursor-pointer">
                      <span className="text-zinc-200">{p.name}</span>
                      <input
                        type="checkbox"
                        checked={newRolePerms.has(p.id)}
                        onChange={() => toggleNewRolePerm(p.id)}
                        className="accent-[#5b5bd6]"
                      />
                    </label>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 rounded-md border border-[#2a2d37] text-xs font-medium text-zinc-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] text-xs font-medium text-white cursor-pointer"
                >
                  Create Role
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
