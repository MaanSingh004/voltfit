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
  Menu,
} from "lucide-react";

export default function Navigation({ user }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const links = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/workouts", label: "Workouts", icon: Dumbbell },
    { href: "/nutrition", label: "Nutrition", icon: Apple },
    { href: "/coach", label: "AI Coach", icon: Bot },
    { href: "/analytics", label: "Analytics", icon: BarChart2 },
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
            <div className="p-2 bg-emerald-500/10 rounded-lg border border-emerald-500/20 text-emerald-400">
              <Activity size={20} />
            </div>
            <span className="font-bold text-lg tracking-tight">Antigravity</span>
          </div>

          {/* User Profile Summary */}
          <div className="p-4 bg-zinc-950/60 rounded-xl border border-zinc-800">
            <p className="text-xs text-zinc-500 font-semibold uppercase tracking-wider">Active User</p>
            <p className="font-semibold text-sm mt-1 truncate">{user?.name || "Fitness Enthusiast"}</p>
            <p className="text-xs text-emerald-400 mt-0.5">{user?.email}</p>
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
                      ? "bg-emerald-500 text-black shadow-lg shadow-emerald-500/10 font-semibold"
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

      {/* Mobile Bottom Bar Nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-zinc-900/90 backdrop-blur-lg border-t border-zinc-800 px-4 py-2 flex justify-around items-center z-50">
        {links.map((link) => {
          const Icon = link.icon;
          const isActive = pathname === link.href;

          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex flex-col items-center gap-1 py-1 px-3 rounded-lg transition-all ${
                isActive ? "text-emerald-400" : "text-zinc-500 hover:text-zinc-300"
              }`}
            >
              <Icon size={20} />
              <span className="text-[10px] font-semibold">{link.label}</span>
            </Link>
          );
        })}
        <button
          onClick={handleLogout}
          disabled={isPending}
          className="flex flex-col items-center gap-1 py-1 px-3 rounded-lg text-zinc-500 hover:text-red-400 cursor-pointer disabled:opacity-50"
        >
          <LogOut size={20} />
          <span className="text-[10px] font-semibold">Log Out</span>
        </button>
      </nav>
    </>
  );
}
