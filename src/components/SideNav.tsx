"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { NAV_SECTIONS } from "@/constants/navigation";
import {
  BakeryLogoIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  SignOutIcon,
} from "@/components/icons/NavIcons";

export function SideNav() {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={`relative flex h-screen shrink-0 flex-col bg-white border-r border-zinc-100 sticky top-0 overflow-y-auto shadow-sm transition-all duration-300 ${
        collapsed ? "w-16" : "w-56"
      }`}
    >
      {/* Brand + toggle */}
      <div
        className={`flex items-center border-b border-zinc-100 px-3 py-4 ${
          collapsed ? "justify-center" : "justify-between gap-2"
        }`}
      >
        <div className={`flex items-center gap-2.5 min-w-0 ${collapsed ? "justify-center" : ""}`}>
          <BakeryLogoIcon className="h-9 w-9 shrink-0" />
          {!collapsed && (
            <div className="min-w-0">
              <p className="text-sm font-bold text-zinc-900 leading-tight">Bakery</p>
              <p className="text-xs text-amber-500 font-medium">Management</p>
            </div>
          )}
        </div>

        {/* Collapse toggle */}
        <button
          onClick={() => setCollapsed((c) => !c)}
          className={`shrink-0 rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition-colors ${
            collapsed
              ? "absolute -right-3 top-5 z-10 bg-white border border-zinc-200 shadow-sm rounded-full p-1"
              : ""
          }`}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? (
            <ChevronRightIcon className="h-3.5 w-3.5" />
          ) : (
            <ChevronLeftIcon className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {/* Navigation */}
      <nav className={`flex-1 py-4 space-y-4 ${collapsed ? "px-2" : "px-3"}`}>
        {NAV_SECTIONS.map((section) => (
          <div key={section.title}>
            {!collapsed ? (
              <p className="px-3 mb-1.5 text-[10px] font-semibold uppercase tracking-widest text-zinc-400">
                {section.title}
              </p>
            ) : (
              <div className="my-1 border-t border-zinc-100" />
            )}
            <ul className="space-y-0.5">
              {section.items.map(({ href, label, Icon }) => {
                const isActive =
                  pathname === href || (href !== "/" && pathname.startsWith(href));
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      title={collapsed ? label : undefined}
                      className={`flex items-center rounded-lg transition-all text-sm font-medium ${
                        collapsed
                          ? "justify-center px-2 py-2.5"
                          : "gap-2.5 px-3 py-2"
                      } ${
                        isActive
                          ? "bg-amber-50 text-amber-700 border border-amber-200"
                          : "text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900"
                      }`}
                    >
                      <Icon className="h-[18px] w-[18px] shrink-0" />
                      {!collapsed && <span>{label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* User */}
      <div className={`border-t border-zinc-100 py-3 ${collapsed ? "px-2" : "px-3"}`}>
        {user && (
          <div
            className={`flex items-center rounded-lg bg-amber-50 mb-2 ${
              collapsed ? "justify-center p-2" : "gap-2.5 px-2 py-2"
            }`}
            title={collapsed ? `${user.name} · ${user.role}` : undefined}
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-amber-500 text-xs font-bold text-white">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-zinc-900">{user.name}</p>
                <p className="text-[10px] text-amber-600 font-medium uppercase tracking-wide">
                  {user.role}
                </p>
              </div>
            )}
          </div>
        )}
        <button
          type="button"
          onClick={() => void logout()}
          title={collapsed ? "Sign Out" : undefined}
          className={`w-full rounded-lg border border-zinc-200 text-xs font-medium text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 transition-colors ${
            collapsed ? "flex items-center justify-center py-2" : "px-3 py-1.5"
          }`}
        >
          {collapsed ? (
            <SignOutIcon className="h-4 w-4" />
          ) : (
            "Sign Out"
          )}
        </button>
      </div>
    </aside>
  );
}
