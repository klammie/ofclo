// components/creator/CreatorSidebar.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import {
  BarChart3, Bot, Calendar, LayoutDashboard,
  MessageSquare, PenSquare, Target, Users,
} from "lucide-react";

type NavItem = { href: string; label: string; icon: LucideIcon; exact?: boolean };

const NAV_ITEMS: NavItem[] = [
  { href: "/dashboard/creator", label: "Home", icon: LayoutDashboard, exact: true },
  { href: "/dashboard/creator/overview", label: "Overview", icon: BarChart3 },
  { href: "/dashboard/creator/subscribers", label: "Subscribers", icon: Users },
  { href: "/dashboard/creator/message", label: "Message", icon: MessageSquare },
  { href: "/dashboard/creator/posts/create", label: "Create post", icon: PenSquare },
  { href: "/dashboard/creator/auto-messages", label: "Auto messages", icon: Bot },
  { href: "/dashboard/creator/campaigns", label: "Campaigns", icon: Target },
  { href: "/dashboard/creator/posts/scheduled", label: "Scheduled", icon: Calendar },
];

export function CreatorSidebar({
  subscriberCount,
  unreadCount,
}: {
  subscriberCount: number;
  unreadCount: number;
}) {
  const pathname = usePathname();
  const isActive = (href: string, exact?: boolean) =>
    exact ? pathname === href : pathname.startsWith(href);

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-white/[0.06] bg-zinc-950 lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-white/[0.06] px-6">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-pink-500/15 text-sm font-bold text-pink-400">
            F
          </span>
          <div>
            <p className="text-sm font-semibold leading-none text-white">FanVault</p>
            <p className="mt-0.5 text-[11px] leading-none text-zinc-500">Creator Studio</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-white/[0.06] text-white"
                    : "text-zinc-400 hover:bg-white/[0.04] hover:text-zinc-100"
                }`}
              >
                <span className="flex items-center gap-3">
                  <item.icon
                    className={`h-4 w-4 ${active ? "text-pink-400" : "text-zinc-500 group-hover:text-zinc-300"}`}
                  />
                  {item.label}
                </span>
                {item.href === "/dashboard/creator/messages" && unreadCount > 0 && (
                  <span className="rounded-full bg-pink-500/15 px-2 py-0.5 text-[11px] font-semibold tabular-nums text-pink-400">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/[0.06] p-4">
          <div className="rounded-lg bg-white/[0.03] px-3 py-2.5">
            <p className="text-xs text-zinc-500">Subscribers</p>
            <p className="text-lg font-semibold tabular-nums text-white">{subscriberCount}</p>
          </div>
        </div>
      </aside>

      {/* Mobile top nav */}
      <div className="sticky top-0 z-40 border-b border-white/[0.06] bg-zinc-950/90 backdrop-blur lg:hidden">
        <div className="flex items-center gap-1 overflow-x-auto px-3 py-2">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                  active ? "bg-white/[0.08] text-white" : "text-zinc-400 hover:text-zinc-100"
                }`}
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </div>
    </>
  );
}