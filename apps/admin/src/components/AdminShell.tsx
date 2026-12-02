"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  UserCircle,
  Users,
  Layers,
  Radio,
  Video,
  Images,
  CreditCard,
  Bell,
  BarChart3,
  Settings,
  ChevronDown,
  ChevronRight,
  LogOut,
  Menu,
  Search,
  X,
} from "lucide-react";
import { apiFetch, clearToken, getToken } from "@/lib/api";

interface NavChild {
  label: string;
  href: string;
}

interface NavGroup {
  key: string;
  label: string;
  section?: string;
  icon: React.ReactNode;
  href?: string;
  children?: NavChild[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    key: "dashboard",
    label: "Dashboard",
    icon: <LayoutDashboard className="h-4 w-4" />,
    href: "/dashboard",
  },
  {
    key: "management",
    section: "Operations",
    label: "Management",
    icon: <Layers className="h-4 w-4" />,
    children: [
      { label: "Category", href: "/management/batch-categories" },
      { label: "Batches", href: "/management/batches" },
      { label: "Subjects", href: "/management/subjects" },
      { label: "Faculty", href: "/management/faculty" },
    ],
  },
  {
    key: "users",
    label: "Users & Roles",
    icon: <Users className="h-4 w-4" />,
    children: [
      { label: "All Users", href: "/users" },
      { label: "Roles & Permissions", href: "/users/roles" },
    ],
  },
  {
    key: "secure-videos",
    section: "Media & Live",
    label: "Secure Videos",
    icon: <Video className="h-4 w-4" />,
    href: "/secure-videos",
  },
  {
    key: "secure-live",
    label: "Secure Live",
    icon: <Radio className="h-4 w-4" />,
    href: "/secure-live",
  },
  {
    key: "banners",
    label: "Banners & Carousel",
    icon: <Images className="h-4 w-4" />,
    href: "/banners",
  },
  {
    key: "payments",
    section: "Business & System",
    label: "Payments",
    icon: <CreditCard className="h-4 w-4" />,
    href: "/payments",
  },
  {
    key: "notifications",
    label: "Notifications",
    icon: <Bell className="h-4 w-4" />,
    href: "/notifications",
  },
  {
    key: "reports",
    label: "Reports & Analytics",
    icon: <BarChart3 className="h-4 w-4" />,
    href: "/reports",
  },
  {
    key: "settings",
    label: "Settings & Logs",
    icon: <Settings className="h-4 w-4" />,
    href: "/settings",
  },
  {
    key: "profile",
    label: "Profile",
    icon: <UserCircle className="h-4 w-4" />,
    href: "/profile",
  },
];

const QUICK_ROUTES = [
  { label: "Dashboard", group: "Overview", href: "/dashboard" },
  { label: "Category", group: "Management", href: "/management/batch-categories" },
  { label: "Batches", group: "Management", href: "/management/batches" },
  { label: "Faculty", group: "Management", href: "/management/faculty" },
  { label: "All Users", group: "Users & Roles", href: "/users" },
  { label: "Roles & Permissions", group: "Users & Roles", href: "/users/roles" },
  { label: "Secure Videos", group: "Media & Live", href: "/secure-videos" },
  { label: "Secure Live (AWS Channels)", group: "Media & Live", href: "/secure-live" },
  { label: "Banners & Carousel", group: "Media & Live", href: "/banners" },
  { label: "Payments", group: "Business", href: "/payments" },
  { label: "Notifications", group: "System", href: "/notifications" },
  { label: "Reports & Analytics", group: "Business", href: "/reports" },
  { label: "Settings & Logs", group: "System", href: "/settings" },
  { label: "Profile", group: "Account", href: "/profile" },
];

export interface CurrentUser {
  id: string;
  userCode: string;
  name: string;
  email: string | null;
  mobile: string;
  role: { code: string; name: string };
}

export function AdminShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const [mobileOpen, setMobileOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [cmdQuery, setCmdQuery] = useState("");

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.replace("/login");
      return;
    }
    apiFetch<CurrentUser>("/api/auth/me")
      .then(setUser)
      .catch(() => {
        clearToken();
        router.replace("/login");
      });
  }, [router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdQuery("");
        setCmdOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const filteredRoutes = useMemo(() => {
    const q = cmdQuery.trim().toLowerCase();
    if (!q) return QUICK_ROUTES;
    return QUICK_ROUTES.filter(
      (r) => r.label.toLowerCase().includes(q) || r.group.toLowerCase().includes(q)
    );
  }, [cmdQuery]);

  const toggleGroup = (key: string) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleLogout = () => {
    clearToken();
    router.replace("/login");
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#14151a] border-r border-[#242731]">
      <div className="flex items-center justify-between px-4 h-16 border-b border-[#242731] shrink-0">
        <Link href="/dashboard" className="flex items-center gap-2.5">
          <div className="h-7 w-7 rounded-md bg-[#5b5bd6] flex items-center justify-center font-bold text-white text-xs tracking-tight">
            JK
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold tracking-tight text-zinc-100">JK Rankers</div>
            <div className="text-[10px] text-zinc-500">Admin Console</div>
          </div>
        </Link>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden text-zinc-400 hover:text-zinc-100 cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3 space-y-0.5">
        {NAV_GROUPS.map((group) => {
          const sectionHeader = group.section ? (
            <div className="px-2.5 pt-3.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
              {group.section}
            </div>
          ) : null;

          if (group.href) {
            const active = pathname === group.href || pathname.startsWith(group.href + "/");
            return (
              <React.Fragment key={group.key}>
                {sectionHeader}
                <Link
                  href={group.href}
                  onClick={() => setMobileOpen(false)}
                  className={`relative flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs transition-colors ${
                    active
                      ? "bg-[#222430] text-white font-medium"
                      : "text-zinc-400 hover:text-zinc-100 hover:bg-[#1c1e26]"
                  }`}
                >
                  {active && (
                    <span className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-r bg-[#5b5bd6]" />
                  )}
                  <span className={active ? "text-[#8484f2]" : "text-zinc-500"}>{group.icon}</span>
                  <span>{group.label}</span>
                </Link>
              </React.Fragment>
            );
          }

          const isOpen = !!openGroups[group.key];
          const hasActiveChild = group.children?.some(
            (c) => pathname === c.href || pathname.startsWith(c.href + "/")
          );

          return (
            <React.Fragment key={group.key}>
              {sectionHeader}
              <div className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.key)}
                  className={`w-full flex items-center justify-between px-2.5 py-2 rounded-md text-xs transition-colors cursor-pointer ${
                    hasActiveChild
                      ? "text-white font-medium"
                      : "text-zinc-400 hover:text-zinc-100 hover:bg-[#1c1e26]"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={hasActiveChild ? "text-[#8484f2]" : "text-zinc-500"}>
                      {group.icon}
                    </span>
                    <span>{group.label}</span>
                  </span>
                  {isOpen ? (
                    <ChevronDown className="h-3.5 w-3.5 text-zinc-500" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 text-zinc-500" />
                  )}
                </button>
                {isOpen && (
                  <div className="ml-4 pl-2.5 border-l border-[#242731] space-y-0.5 py-0.5">
                    {group.children?.map((child) => {
                      const active = pathname === child.href || pathname.startsWith(child.href + "/");
                      return (
                        <Link
                          key={child.href}
                          href={child.href}
                          onClick={() => setMobileOpen(false)}
                          className={`block px-2.5 py-1.5 rounded-md text-xs transition-colors ${
                            active
                              ? "bg-[#222430] text-white font-medium"
                              : "text-zinc-400 hover:text-zinc-100 hover:bg-[#1c1e26]"
                          }`}
                        >
                          {child.label}
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </React.Fragment>
          );
        })}
      </nav>

      <div className="p-3 border-t border-[#242731] flex items-center justify-between gap-2 shrink-0">
        {user ? (
          <Link href="/profile" className="flex items-center gap-2 min-w-0 group">
            <div className="h-7 w-7 rounded-full bg-[#222430] border border-[#2f3342] flex items-center justify-center text-[11px] font-semibold text-zinc-200 shrink-0">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-medium text-zinc-100 truncate group-hover:underline">
                {user.name}
              </div>
              <div className="text-[10px] text-zinc-500 truncate">{user.role.name}</div>
            </div>
          </Link>
        ) : (
          <div />
        )}
        <button
          onClick={handleLogout}
          title="Sign out"
          className="p-1.5 rounded-md text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
        >
          <LogOut className="h-4 w-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#111216] text-zinc-100">
      <aside className="hidden lg:block w-58 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-60 h-full">{sidebarContent}</div>
          <div className="flex-1 bg-black/65" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 bg-[#111216]/90 backdrop-blur-md border-b border-[#242731] px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-md border border-[#262934] text-zinc-300 cursor-pointer"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold tracking-tight text-zinc-100 truncate">
                {title}
              </h1>
              {subtitle && <p className="text-xs text-zinc-400 truncate">{subtitle}</p>}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setCmdQuery("");
                setCmdOpen(true);
              }}
              className="hidden sm:inline-flex items-center gap-2 rounded-md border border-[#262934] bg-[#18191e] hover:border-[#373c4d] px-3 py-1.5 text-xs text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <Search className="h-3.5 w-3.5 text-zinc-500" />
              <span>Quick jump...</span>
              <kbd className="ml-2 px-1.5 py-0.5 rounded bg-[#111216] border border-[#262934] text-[10px] text-zinc-500">
                Ctrl K
              </kbd>
            </button>
          </div>
        </header>

        <main className="flex-1 px-6 lg:px-8 py-6 max-w-7xl w-full">{children}</main>
      </div>

      {/* Quick Jump Command Palette (Ctrl + K) */}
      {cmdOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[1px] flex items-start justify-center pt-[14vh] p-4"
          onClick={() => setCmdOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-lg bg-[#18191e] border border-[#2a2d37] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-2.5 px-3.5 py-3 border-b border-[#2a2d37]">
              <Search className="h-4 w-4 text-zinc-500 shrink-0" />
              <input
                type="text"
                autoFocus
                value={cmdQuery}
                onChange={(e) => setCmdQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && filteredRoutes[0]) {
                    setCmdOpen(false);
                    router.push(filteredRoutes[0].href);
                  }
                }}
                placeholder="Jump to page (Dashboard, Category, Faculty, Secure Live...)"
                className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 focus:outline-none"
              />
              <button
                onClick={() => setCmdOpen(false)}
                className="text-zinc-500 hover:text-zinc-300 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-72 overflow-y-auto divide-y divide-[#242731]">
              {filteredRoutes.map((r) => (
                <button
                  key={r.href}
                  type="button"
                  onClick={() => {
                    setCmdOpen(false);
                    router.push(r.href);
                  }}
                  className="w-full flex items-center justify-between px-4 py-2.5 text-left text-xs hover:bg-[#1f2128] transition-colors cursor-pointer"
                >
                  <span className="font-medium text-zinc-100">{r.label}</span>
                  <span className="text-zinc-500">{r.group}</span>
                </button>
              ))}
              {filteredRoutes.length === 0 && (
                <div className="py-8 text-center text-xs text-zinc-500">No matching sections.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
