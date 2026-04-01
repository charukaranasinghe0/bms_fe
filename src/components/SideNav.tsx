"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { NAV_SECTIONS } from "@/constants/navigation";

export function SideNav() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside className="flex h-screen w-56 flex-shrink-0 flex-col bg-white border-r border-zinc-100 sticky top-0 overflow-y-auto shadow-sm">
      {/* Brand */}
      <div className="flex items-center gap-3 px-5 py-5 border-b border-zinc-100">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-lg shadow-sm">
          🥐
        </div>
        <div>
          <p className="text-sm font-bold text-zinc-900 leading-tight">Bakery</p>
          <p className="text-xs text-amber-500 font-medium">Management</p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-5">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title}>
            <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
              {section.title}
            </p>
            <ul className="space-y-0.5">
              {section.items.map(({ href, label }) => {
                const isActive = pathname === href || (href !== "/" && pathname.startsWith(href));
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-all ${
                        isActive
                          ? "bg-amber-50 text-amber-700 border border-amber-200"
                          : "text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900"
                      }`}
                    >
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* User */}
      <div className="border-t border-zinc-100 px-3 py-3">
        {user && (
          <div className="flex items-center gap-2.5 px-2 py-2 mb-2 rounded-lg bg-amber-50">
            <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-zinc-900">{user.name}</p>
              <p className="text-[10px] text-amber-600 font-medium uppercase tracking-wide">{user.role}</p>
            </div>
          </div>
        )}
        <button
          type="button"
          onClick={() => void logout()}
          className="w-full rounded-lg border border-zinc-200 px-3 py-1.5 text-xs font-medium text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 transition-colors"
        >
          Sign Out
        </button>
      </div>
    </aside>
  );
}
