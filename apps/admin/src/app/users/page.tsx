"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Download,
  Edit3,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { AdminTable } from "@/components/common/AdminTable";
import { ToastNotice } from "@/components/common/ToastNotice";
import { apiFetch } from "@/lib/api";

interface UserRow {
  id: string;
  userCode: string;
  name: string;
  mobile: string;
  email: string | null;
  status: string;
  registeredAt: string;
  lastLoginAt: string | null;
  role: { code: string; name: string };
}

type UserSortOption = "newest" | "oldest" | "name_asc" | "name_desc" | "last_active" | "role";

export default function UsersPage() {
  const [users, setUsers] = useState<UserRow[]>([]);
  const [roles, setRoles] = useState<{ id: string; code: string; name: string }[]>([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState<UserSortOption>("newest");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [notice, setNotice] = useState("");
  const [formError, setFormError] = useState("");
  const [modalMode, setModalMode] = useState<"create" | "edit" | null>(null);
  const [editingUser, setEditingUser] = useState<UserRow | null>(null);

  const [form, setForm] = useState({
    name: "",
    mobile: "",
    email: "",
    password: "",
    roleCode: "STUDENT",
    status: "ACTIVE",
    specialization: "",
  });

  const loadUsers = useCallback(async () => {
    const params = new URLSearchParams({
      page: String(page),
      limit: "15",
      sort: sortBy,
      ...(search ? { search } : {}),
      ...(roleFilter ? { role: roleFilter } : {}),
      ...(statusFilter ? { status: statusFilter } : {}),
    });
    const [res, rolesRes] = await Promise.all([
      apiFetch<{ data: UserRow[]; meta: { totalPages: number; total?: number } }>(`/api/users?${params}`),
      apiFetch<{ roles: { id: string; code: string; name: string }[] }>("/api/users/roles/all"),
    ]);
    setUsers(res.data);
    setRoles(rolesRes.roles || []);
    setTotal(res.meta.total ?? res.data.length);
    setTotalPages(Math.max(1, res.meta.totalPages));
  }, [page, search, roleFilter, statusFilter, sortBy]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const sortedUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return [...users]
      .filter((u) => {
        if (roleFilter && u.role.code !== roleFilter) return false;
        if (statusFilter && u.status !== statusFilter) return false;
        if (!q) return true;
        const hay = `${u.name} ${u.mobile} ${u.email || ""} ${u.userCode} ${u.role.name}`.toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => {
        if (sortBy === "oldest") {
          return new Date(a.registeredAt).getTime() - new Date(b.registeredAt).getTime();
        }
        if (sortBy === "name_asc") return a.name.localeCompare(b.name);
        if (sortBy === "name_desc") return b.name.localeCompare(a.name);
        if (sortBy === "last_active") {
          const at = a.lastLoginAt ? new Date(a.lastLoginAt).getTime() : 0;
          const bt = b.lastLoginAt ? new Date(b.lastLoginAt).getTime() : 0;
          return bt - at;
        }
        if (sortBy === "role") {
          return a.role.name.localeCompare(b.role.name) || a.name.localeCompare(b.name);
        }
        return new Date(b.registeredAt).getTime() - new Date(a.registeredAt).getTime();
      });
  }, [users, search, roleFilter, statusFilter, sortBy]);

  const openCreate = () => {
    setEditingUser(null);
    setFormError("");
    setForm({ name: "", mobile: "", email: "", password: "", roleCode: "STUDENT", status: "ACTIVE", specialization: "" });
    setModalMode("create");
  };

  const openEdit = (u: UserRow) => {
    setEditingUser(u);
    setFormError("");
    setForm({
      name: u.name,
      mobile: u.mobile,
      email: u.email || "",
      password: "",
      roleCode: u.role.code,
      status: u.status,
      specialization: "",
    });
    setModalMode("edit");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    try {
      if (modalMode === "create") {
        await apiFetch("/api/users", {
          method: "POST",
          body: JSON.stringify({
            ...form,
            password: form.password.trim() || undefined,
            email: form.email.trim() || undefined,
          }),
        });
        setNotice(`Added ${form.name}.`);
      } else if (modalMode === "edit" && editingUser) {
        await apiFetch(`/api/users/${editingUser.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            name: form.name,
            mobile: form.mobile,
            email: form.email,
            roleCode: form.roleCode,
            status: form.status,
          }),
        });
        setNotice(`Updated ${form.name}.`);
      }
      setModalMode(null);
      loadUsers();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : "Failed to save user");
    }
  };

  const toggleStatus = async (u: UserRow) => {
    const nextStatus = u.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    await apiFetch(`/api/users/${u.id}`, {
      method: "PATCH",
      body: JSON.stringify({ status: nextStatus }),
    });
    setNotice(`${u.name} is now ${nextStatus.toLowerCase()}.`);
    loadUsers();
  };

  const handleDelete = async (u: UserRow) => {
    await apiFetch(`/api/users/${u.id}`, { method: "DELETE" });
    setNotice(`Removed ${u.name}.`);
    loadUsers();
  };

  const exportCsv = () => {
    const header = "User ID,Name,Mobile,Email,Role,Status,Registered\n";
    const rows = sortedUsers
      .map(
        (u) =>
          `"${u.userCode}","${u.name}","${u.mobile}","${u.email || ""}","${u.role.name}","${u.status}","${u.registeredAt}"`
      )
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "jkrankers-users.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleNameSort = () => {
    setPage(1);
    setSortBy((prev) => (prev === "name_asc" ? "name_desc" : "name_asc"));
  };

  const hasActiveFilters = Boolean(search || roleFilter || statusFilter);

  return (
    <AdminShell title="Users" subtitle="Manage team members, faculty, and students">
      <div className="space-y-4 pb-16">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-[#2a2d37]">
          <span className="text-xs text-zinc-400 tabular-nums">
            <span className="font-semibold text-zinc-100">{sortedUsers.length}</span>{" "}
            {hasActiveFilters && sortedUsers.length !== total ? `of ${total} ` : ""}users
          </span>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="h-3.5 w-3.5 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="Search users"
                placeholder="Search name, mobile, email, ID..."
                value={search}
                onChange={(e) => {
                  setPage(1);
                  setSearch(e.target.value);
                }}
                className="w-full rounded-md bg-[#18191e] border border-[#2a2d37] pl-8 pr-7 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-[#5b5bd6] focus:outline-none"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setPage(1);
                    setSearch("");
                  }}
                  aria-label="Clear search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-200 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <select
              value={roleFilter}
              aria-label="Filter by role"
              onChange={(e) => {
                setPage(1);
                setRoleFilter(e.target.value);
              }}
              className="rounded-md bg-[#18191e] border border-[#2a2d37] px-2.5 py-1.5 text-xs text-zinc-200 focus:border-[#5b5bd6] focus:outline-none"
            >
              <option value="">All Roles</option>
              {roles.map((r) => (
                <option key={r.id} value={r.code}>
                  {r.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              aria-label="Filter by status"
              onChange={(e) => {
                setPage(1);
                setStatusFilter(e.target.value);
              }}
              className="rounded-md bg-[#18191e] border border-[#2a2d37] px-2.5 py-1.5 text-xs text-zinc-200 focus:border-[#5b5bd6] focus:outline-none"
            >
              <option value="">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="SUSPENDED">Suspended</option>
            </select>

            <div className="inline-flex items-center gap-1.5 rounded-md bg-[#18191e] border border-[#2a2d37] px-2.5 py-1.5">
              <ArrowUpDown className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
              <select
                value={sortBy}
                aria-label="Sort users"
                onChange={(e) => {
                  setPage(1);
                  setSortBy(e.target.value as UserSortOption);
                }}
                className="bg-transparent text-xs text-zinc-200 focus:outline-none cursor-pointer"
              >
                <option value="newest" className="bg-[#18191e]">
                  Newest First
                </option>
                <option value="oldest" className="bg-[#18191e]">
                  Oldest First
                </option>
                <option value="name_asc" className="bg-[#18191e]">
                  Name (A → Z)
                </option>
                <option value="name_desc" className="bg-[#18191e]">
                  Name (Z → A)
                </option>
                <option value="last_active" className="bg-[#18191e]">
                  Last Active
                </option>
                <option value="role" className="bg-[#18191e]">
                  Role
                </option>
              </select>
            </div>

            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#2a2d37] bg-[#18191e] hover:bg-[#1f2128] px-3 py-1.5 text-xs font-medium text-zinc-300 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              CSV
            </button>

            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Add User
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <AdminTable>
            <thead className="border-b border-[#2a2d37] text-[11px] uppercase tracking-wider text-zinc-400">
              <tr>
                <th className="py-2.5 pr-4">
                  <button
                    type="button"
                    onClick={toggleNameSort}
                    className="inline-flex items-center gap-1 uppercase tracking-wider hover:text-zinc-100 cursor-pointer"
                  >
                    Name
                    {sortBy === "name_asc" ? (
                      <ArrowUp className="h-3 w-3 text-[#8484f2]" />
                    ) : sortBy === "name_desc" ? (
                      <ArrowDown className="h-3 w-3 text-[#8484f2]" />
                    ) : (
                      <ArrowUpDown className="h-3 w-3 text-zinc-600" />
                    )}
                  </button>
                </th>
                <th className="py-2.5 px-4">ID</th>
                <th className="py-2.5 px-4">Contact</th>
                <th className="py-2.5 px-4">
                  <button
                    type="button"
                    onClick={() => {
                      setPage(1);
                      setSortBy("role");
                    }}
                    className="inline-flex items-center gap-1 uppercase tracking-wider hover:text-zinc-100 cursor-pointer"
                  >
                    Role
                    {sortBy === "role" && <ArrowUp className="h-3 w-3 text-[#8484f2]" />}
                  </button>
                </th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">
                  <button
                    type="button"
                    onClick={() => {
                      setPage(1);
                      setSortBy((prev) => (prev === "newest" ? "oldest" : "newest"));
                    }}
                    className="inline-flex items-center gap-1 uppercase tracking-wider hover:text-zinc-100 cursor-pointer"
                  >
                    Joined
                    {sortBy === "newest" ? (
                      <ArrowDown className="h-3 w-3 text-[#8484f2]" />
                    ) : sortBy === "oldest" ? (
                      <ArrowUp className="h-3 w-3 text-[#8484f2]" />
                    ) : null}
                  </button>
                </th>
                <th className="py-2.5 px-4">
                  <button
                    type="button"
                    onClick={() => {
                      setPage(1);
                      setSortBy("last_active");
                    }}
                    className="inline-flex items-center gap-1 uppercase tracking-wider hover:text-zinc-100 cursor-pointer"
                  >
                    Last Active
                    {sortBy === "last_active" && <ArrowDown className="h-3 w-3 text-[#8484f2]" />}
                  </button>
                </th>
                <th className="py-2.5 pl-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#2a2d37]">
              {sortedUsers.map((u) => (
                <tr key={u.id} className="hover:bg-[#1f2128] transition-colors">
                  <td className="py-3 pr-4 font-medium text-zinc-100">{u.name}</td>
                  <td className="py-3 px-4 font-mono text-xs text-zinc-400">{u.userCode}</td>
                  <td className="py-3 px-4 text-xs text-zinc-300">
                    <div>{u.mobile}</div>
                    <div className="text-zinc-500">{u.email || "—"}</div>
                  </td>
                  <td className="py-3 px-4 text-xs text-zinc-300">{u.role.name}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`text-xs font-medium ${
                        u.status === "ACTIVE" ? "text-emerald-400" : "text-red-400"
                      }`}
                    >
                      {u.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-zinc-400 tabular-nums">
                    {new Date(u.registeredAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4 text-xs text-zinc-400 tabular-nums">
                    {u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : "Never"}
                  </td>
                  <td className="py-3 pl-4 text-right">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(u)}
                        title="Edit user"
                        aria-label={`Edit ${u.name}`}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-[#1f2128] focus:outline-none focus:ring-2 focus:ring-[#5b5bd6] cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleStatus(u)}
                        title={u.status === "ACTIVE" ? "Suspend user" : "Activate user"}
                        aria-label={u.status === "ACTIVE" ? `Suspend ${u.name}` : `Activate ${u.name}`}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-[#1f2128] focus:outline-none focus:ring-2 focus:ring-[#5b5bd6] cursor-pointer"
                      >
                        {u.status === "ACTIVE" ? (
                          <ShieldAlert className="h-3.5 w-3.5" />
                        ) : (
                          <ShieldCheck className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(u)}
                        title="Remove user"
                        aria-label={`Delete ${u.name}`}
                        className="p-1.5 rounded-md text-zinc-400 hover:text-red-400 hover:bg-red-500/15 focus:outline-none focus:ring-2 focus:ring-[#5b5bd6] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {sortedUsers.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-zinc-500 space-y-2">
                    <div>No users match your search or filters.</div>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearch("");
                          setRoleFilter("");
                          setStatusFilter("");
                          setPage(1);
                        }}
                        className="text-[#8484f2] hover:underline cursor-pointer"
                      >
                        Clear filters
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </AdminTable>
        </div>

        <div className="flex items-center justify-between pt-2 text-xs text-zinc-400">
          <span className="tabular-nums">
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="px-3 py-1.5 rounded-md border border-[#2a2d37] disabled:opacity-40 hover:bg-[#1f2128] cursor-pointer"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3 py-1.5 rounded-md border border-[#2a2d37] disabled:opacity-40 hover:bg-[#1f2128] cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <ToastNotice message={notice} onDismiss={() => setNotice("")} />

      {modalMode && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg bg-[#18191e] border border-[#2a2d37] p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#2a2d37]">
              <h3 className="text-base font-semibold text-zinc-100">
                {modalMode === "create" ? "Add User" : `Edit ${editingUser?.name}`}
              </h3>
              <button onClick={() => setModalMode(null)} className="text-zinc-500 hover:text-zinc-300 cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-3">
              {formError && (
                <div className="rounded-md bg-red-500/15 border border-red-500/30 px-3 py-2 text-xs text-red-300">
                  {formError}
                </div>
              )}
              <input
                type="text"
                placeholder="Full Name"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                required
              />
              <input
                type="text"
                placeholder="Mobile Number"
                value={form.mobile}
                onChange={(e) => setForm({ ...form, mobile: e.target.value })}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                required
              />
              <input
                type="email"
                placeholder="Email (optional)"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <select
                  value={form.roleCode}
                  onChange={(e) => setForm({ ...form, roleCode: e.target.value })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.code}>
                      {r.name}
                    </option>
                  ))}
                </select>
                {modalMode === "edit" && (
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="SUSPENDED">Suspended</option>
                  </select>
                )}
              </div>
              {modalMode === "create" && form.roleCode !== "STUDENT" && (
                <input
                  type="password"
                  placeholder="Initial Password"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full rounded-md bg-[#111216] border border-[#2a2d37] px-3 py-2 text-sm text-zinc-100 focus:border-[#5b5bd6] focus:outline-none"
                />
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalMode(null)}
                  className="px-4 py-2 rounded-md border border-[#2a2d37] text-xs font-medium text-zinc-300 hover:bg-[#1f2128] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-[#5b5bd6] hover:bg-[#6e6ee0] text-xs font-medium text-white cursor-pointer"
                >
                  {modalMode === "create" ? "Create User" : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
