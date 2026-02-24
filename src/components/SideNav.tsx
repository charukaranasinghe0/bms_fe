"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { NAV_SECTIONS } from "@/constants/navigation";

function UserAvatar({
  name,
  profilePic,
}: {
  name: string;
  profilePic?: string | null;
}) {
  const initials = name
    .split(" ")
    .map((s) => s[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  if (profilePic) {
    return (
      <div className="relative h-9 w-9 flex-shrink-0 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-700">
        <Image
          src={profilePic}
          alt={name}
          fill
          className="object-cover"
          sizes="36px"
        />
      </div>
    );
  }

  return (
    <div
      className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-amber-200 text-sm font-semibold text-amber-900 dark:bg-amber-800 dark:text-amber-100"
      aria-hidden
    >
      {initials}
    </div>
  );
}

export function SideNav() {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  return (
    <aside className="flex h-full w-64 flex-shrink-0 flex-col border-r border-zinc-200 bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-950">
      {/* Logo / Brand */}
      <div className="flex h-16 items-center gap-3 border-b border-zinc-200 px-4 dark:border-zinc-800">
        <div className="relative h-9 w-9 flex-shrink-0 overflow-hidden rounded-lg bg-amber-100 dark:bg-amber-900/40">
          <Image
            src="/logo.svg"
            alt="Bakery"
            fill
            className="object-contain p-1"
            priority
          />
        </div>
        <div className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-zinc-900 dark:text-zinc-50">
            Bakery
          </span>
          <span className="block truncate text-xs text-zinc-500 dark:text-zinc-400">
            Management
          </span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className="mb-6 last:mb-0">
            <h3 className="mb-2 px-4 text-xs font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
              {section.title}
            </h3>
            <ul className="space-y-0.5 px-3">
              {section.items.map(({ href, label }) => {
                const isActive = pathname === href;
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      className={`flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-amber-100 text-amber-900 dark:bg-amber-900/50 dark:text-amber-200"
                          : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-50"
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

      {/* User profile + Logout */}
      <div className="border-t border-zinc-200 dark:border-zinc-800">
        {user && (
          <div className="flex items-center gap-3 px-4 py-3">
            <UserAvatar name={user.name} profilePic={user.profilePic} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-zinc-900 dark:text-zinc-50">
                {user.name}
              </p>
              {user.email && (
                <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                  {user.email}
                </p>
              )}
            </div>
          </div>
        )}
        <div className="px-3 pb-3">
          <button
            type="button"
            onClick={logout}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-600 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
          >
            Log out
          </button>
        </div>
      </div>

      {/* Footer strip */}
      <div className="border-t border-zinc-200 px-4 py-3 dark:border-zinc-800">
        <p className="text-xs text-zinc-400 dark:text-zinc-500">
          © Bakery Management
        </p>
      </div>
    </aside>
  );
}
