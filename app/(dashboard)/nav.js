"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { logout } from "@/app/actions/auth";
import {
  Activity,
  LayoutDashboard,
  Dumbbell,
  Apple,
  Bot,
  BarChart2,
  LogOut,
} from "lucide-react";

export default function Navigation({ user }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const links = [
    { href: "/dashboard", label: "Dashboard", mobileLabel: "Home", icon: LayoutDashboard },
    { href: "/workouts", label: "Workouts", mobileLabel: "Train", icon: Dumbbell },
    { href: "/nutrition", label: "Nutrition", mobileLabel: "Food", icon: Apple },
    { href: "/coach", label: "AI Coach", mobileLabel: "Coach", icon: Bot },
    { href: "/analytics", label: "Analytics", mobileLabel: "Stats", icon: BarChart2 },
  ];

  async function handleLogout() {
    startTransition(async () => {
      await logout();
      router.push("/login");
      router.refresh();
    });
  }

  return (
    <>
      {/* Desktop Sidebar Nav */}
      <aside className="hidden md:flex flex-col w-64 bg-zinc-900 border-r border-zinc-800 h-screen sticky top-0 text-white p-6 justify-between shrink-0">
        <div className="space-y-8">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="p-2 bg-yellow-500/10 rounded-lg border border-yellow-500/20 text-yellow-400">
              <Activity size={20} />
            </div>
            <span className="font-bold text-lg tracking-tight">VoltFit</span>
          </div>

          {/* User Profile Summary */}
          <div className="p-4 bg-zinc-950/60 rounded-xl border border-zinc-800">
            <p className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Active User</p>
            <p className="font-semibold text-sm mt-1 truncate">{user?.name || "Fitness Enthusiast"}</p>
            <p className="text-xs text-yellow-400 mt-0.5">{user?.email}</p>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {links.map((link) => {
              const Icon = link.icon;
              const isActive = pathname === link.href;

              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all group ${
                    isActive
                      ? "bg-yellow-500 text-black shadow-lg shadow-yellow-500/10 font-semibold"
                      : "text-zinc-400 hover:bg-zinc-800/50 hover:text-white"
                  }`}
                >
                  <Icon size={18} className="shrink-0" />
                  {link.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Logout button */}
        <button
          onClick={handleLogout}
          disabled={isPending}
          className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium text-zinc-400 hover:bg-red-500/10 hover:text-red-400 transition-all cursor-pointer disabled:opacity-50"
        >
          <LogOut size={18} className="shrink-0" />
          {isPending ? "Logging out..." : "Log Out"}
        </button>
      </aside>

      {/* Mobile Account Strip */}
      <div className="md:hidden border-b border-zinc-800 bg-zinc-950/95 px-4 py-3 text-white">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user?.name || "Fitness Enthusiast"}</p>
            <p className="truncate text-[11px] text-zinc-500">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            disabled={isPending}
            className="flex shrink-0 items-center gap-2 rounded-xl border border-zinc-800 px-3 py-2 text-xs font-semibold text-zinc-400 transition-all hover:border-red-500/30 hover:bg-red-500/10 hover:text-red-400 disabled:opacity-50"
          >
            <LogOut size={14} />
            {isPending ? "..." : "Log Out"}
          </button>
        </div>
      </div>

      {/* Mobile Bottom Bar Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-zinc-900/95 backdrop-blur-lg border-t border-zinc-800 px-2 py-2 flex justify-around items-center z-50">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href;

          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex min-w-0 flex-1 flex-col items-center gap-1 rounded-lg px-1 py-1.5 transition-all ${
                isActive ? "text-yellow-400" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <Icon size={20} />
              <span className="max-w-full text-[10px] font-semibold">{link.mobileLabel}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
