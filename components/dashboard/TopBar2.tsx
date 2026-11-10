"use client";
import { useState, useRef, useEffect } from "react";
import type { SessionUser } from "@/lib/types";
import { useRouter } from "next/navigation";
import { signOut } from "@/lib/auth/client";
import Image from "next/image";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import StatusModal from "../status/StatusModal";
import { AgencyNotificationBell } from "../agency/AgencyNotificationBell";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V} 0%, ${P} 100%)`;
const BG = "#08080f";
const CARD = "#121222";
const BORDER = "rgba(124,58,237,0.10)";
const BORDER_STRONG = "rgba(124,58,237,0.18)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";

const TOPBAR_STYLES = `
  @keyframes dropIn {
    from { opacity: 0; transform: translateY(-8px) scale(0.98); }
    to { opacity: 1; transform: translateY(0) scale(1); }
  }
  @keyframes topbarFadeIn {
    from { opacity: 0; transform: translateY(-4px); }
    to { opacity: 1; transform: translateY(0); }
  }

  .topbar-avatar-btn {
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .topbar-avatar-btn:hover {
    background: rgba(255,255,255,0.05) !important;
    border-color: rgba(124,58,237,0.3) !important;
    transform: translateY(-1px);
  }
  .topbar-avatar-btn:active {
    transform: translateY(0) scale(0.98);
  }

  .topbar-dropdown-item {
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .topbar-dropdown-item:hover {
    background: rgba(124,58,237,0.08) !important;
    transform: translateX(2px);
  }
  .topbar-dropdown-item:active {
    transform: translateX(2px) scale(0.98);
  }

  .topbar-signout-btn {
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .topbar-signout-btn:hover {
    background: rgba(239,57,118,0.12) !important;
    transform: translateX(2px);
  }
`;

interface TopbarProps {
  user: SessionUser;
  onMenuClick?: () => void;
}

export function Topbar2({ user, onMenuClick }: TopbarProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [showStatus, setShowStatus] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const router = useRouter();

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    if (dropdownOpen) document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [dropdownOpen]);

  async function handleSignOut() {
    setIsSigningOut(true);
    setDropdownOpen(false);
    try {
      await fetch("/api/agency/stop-impersonate", { method: "POST" }).catch(() => {});
      await signOut({
        fetchOptions: {
          onSuccess: () => router.push("/login"),
          onError: () => setIsSigningOut(false),
        },
      });
    } catch {
      setIsSigningOut(false);
    }
  }

  const initials = user.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const userStatus = {
    tier: "Loyal",
    emoji: "⭐",
    progress: 65,
    xp: 4500,
    currentRewards: ["Exclusive badge", "Discount in shop"],
    nextRewards: ["Creator shoutout", "VIP access"],
  };

  return (
    <>
      <style>{TOPBAR_STYLES}</style>
      <header
        className="sticky top-0 z-30 flex items-center justify-between px-5 h-[64px]"
        style={{
          background: "rgba(8,8,15,0.88)",
          backdropFilter: "blur(24px) saturate(180%)",
          WebkitBackdropFilter: "blur(24px) saturate(180%)",
          borderBottom: `1px solid ${BORDER}`,
          animation: "topbarFadeIn 0.4s ease-out",
          fontFamily: "'Inter', 'Be Vietnam Pro', sans-serif",
        }}
      >
        {/* Left: Mobile logo */}
        <div className="flex items-center gap-1.5 lg:hidden">
          <Image
            src="/fanzluv-logo.png"
            alt=""
            width={80}
            height={59}
            className="h-auto w-11 flex-shrink-0 object-contain sm:w-[52px]"
          />
          <span className="text-[15px] font-bold tracking-tight" style={{ color: TEXT }}>
            Fanzluv
          </span>
        </div>
        <div className="hidden lg:block" />

        {/* Right: notifications + avatar menu */}
        <div className="flex items-center gap-3">
          {user.role === "agency" || user.role === "creator" ? (
            <AgencyNotificationBell />
          ) : (
            <NotificationBell />
          )}

          {/* Avatar + dropdown */}
          <div ref={dropdownRef} className="relative">
            <button
              onClick={() => setDropdownOpen((o) => !o)}
              className="topbar-avatar-btn flex items-center gap-2.5 rounded-xl px-2.5 py-2"
              style={{
                border: `1px solid ${BORDER}`,
                background: "rgba(255,255,255,0.02)",
                cursor: "pointer",
              }}
            >
              {(user as any).image ? (
                <img
                  src={(user as any).image}
                  alt={user.name}
                  className="size-7 rounded-full object-cover flex-shrink-0"
                  style={{ border: `1.5px solid ${V}` }}
                />
              ) : (
                <div
                  className="size-7 rounded-full flex items-center justify-center text-[10px] font-bold text-white flex-shrink-0"
                  style={{ background: GRAD }}
                >
                  {initials}
                </div>
              )}
              <span
                className="hidden sm:block text-[12px] font-semibold max-w-[100px] truncate"
                style={{ color: "rgba(232,228,240,0.8)" }}
              >
                {user.name}
              </span>
              <svg
                width="11"
                height="11"
                viewBox="0 0 11 11"
                fill="none"
                className="hidden sm:block flex-shrink-0 transition-transform duration-300"
                style={{
                  color: MUTED,
                  transform: dropdownOpen ? "rotate(180deg)" : "rotate(0deg)",
                }}
              >
                <path d="M2 4l3.5 3.5L9 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>

            {/* Dropdown */}
            {dropdownOpen && (
              <div
                className="absolute right-0 top-full mt-2.5 w-56 rounded-2xl border overflow-hidden z-50"
                style={{
                  background: CARD,
                  borderColor: BORDER_STRONG,
                  boxShadow: "0 20px 60px rgba(0,0,0,0.5), 0 0 0 1px rgba(124,58,237,0.06)",
                  animation: "dropIn 0.2s cubic-bezier(0.16, 1, 0.3, 1) both",
                }}
              >
                {/* User info header */}
                <div className="px-4.5 py-4 border-b" style={{ borderColor: BORDER }}>
                  <p className="text-[13px] font-bold truncate" style={{ color: TEXT }}>
                    {user.name}
                  </p>
                  <p className="text-[11px] mt-1 truncate" style={{ color: MUTED }}>
                    {user.email}
                  </p>
                </div>

                {/* Menu items */}
                <div className="py-2">
                  {[
                    { icon: "👤", label: "Profile", href: "/dashboard/user/settings?tab=profile" },
                    { icon: "👑", label: "Status" },
                    { icon: "⚙️", label: "Settings", href: "/dashboard/user/settings" },
                    { icon: "💳", label: "Wallet", href: "/dashboard/user/wallet" },
                  ].map((item) => (
                    <button
                      key={item.label}
                      onClick={() => {
                        if (item.label === "Status") {
                          setShowStatus(true);
                          setDropdownOpen(false);
                        } else if (item.href) {
                          router.push(item.href);
                          setDropdownOpen(false);
                        }
                      }}
                      className="topbar-dropdown-item w-full flex items-center gap-3 px-4.5 py-2.5 text-[12px] font-semibold text-left"
                      style={{ color: "rgba(232,228,240,0.7)", background: "transparent", border: "none", cursor: "pointer" }}
                    >
                      <span className="text-[14px]">{item.icon}</span>
                      {item.label}
                    </button>
                  ))}
                </div>

                {/* Sign out */}
                <div className="px-3 py-2.5 border-t" style={{ borderColor: BORDER }}>
                  <button
                    onClick={handleSignOut}
                    disabled={isSigningOut}
                    className="topbar-signout-btn w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-[12px] font-bold"
                    style={{
                      background: "rgba(239,57,118,0.06)",
                      color: isSigningOut ? "rgba(239,57,118,0.4)" : P,
                      cursor: isSigningOut ? "not-allowed" : "pointer",
                      border: "none",
                    }}
                  >
                    <span className="text-[14px]">🚪</span>
                    {isSigningOut ? "Signing out…" : "Sign Out"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Status Modal */}
      {showStatus && <StatusModal xp={userStatus?.xp || 0} onClose={() => setShowStatus(false)} />}
    </>
  );
}