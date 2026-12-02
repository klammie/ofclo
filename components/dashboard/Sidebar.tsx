"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "@/lib/auth/client";
import type { SessionUser } from "@/lib/auth";
import Image from "next/image";
import StatusModal, { getTierFromXp, getNextTier } from "@/components/status/StatusModal";
import { useAppCounts } from "@/lib/hooks/useAppCounts";
import { STATUS_XP_EARNED_EVENT } from "@/lib/status-xp.client";
import type { EquippedBadge } from "@/lib/equipped-badges.service";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const BG = "#08080f";
const CARD = "#121222";
const SURF = "#0c0c18";
const BORDER = "rgba(124,58,237,0.10)";
const BORDER_STRONG = "rgba(124,58,237,0.18)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";

interface SidebarProps {
  user?: SessionUser;
  equippedBadge: EquippedBadge | null;
  isOpen?: boolean;
  onToggle?: () => void;
  statusXp?: number;
}

type NavItem = {
  label: string;
  href: string;
  icon: string;
  badge?: string | number;
  roles: Array<"admin" | "agency" | "creator" | "user">;
};

const NAV_ITEMS: NavItem[] = [
  // Admin
  { label: "Overview", href: "/dashboard/admin", icon: "📊", roles: ["admin"] },
  { label: "Creators", href: "/dashboard/admin/creators", icon: "⭐", roles: ["admin"] },
  { label: "Agencies", href: "/dashboard/admin/agencies", icon: "🏢", roles: ["admin"] },
  { label: "Users", href: "/dashboard/admin/users", icon: "👥", roles: ["admin"] },
  { label: "Reports", href: "/dashboard/admin/reports", icon: "🚩", badge: "new", roles: ["admin"] },
  { label: "Payouts", href: "/dashboard/admin/payouts", icon: "💸", roles: ["admin"] },
  { label: "Settings", href: "/dashboard/admin/settings", icon: "⚙️", roles: ["admin"] },
  // Agency
  { label: "Overview", href: "/dashboard/agency", icon: "📊", roles: ["agency"] },
  { label: "My Creators", href: "/dashboard/agency/creators", icon: "⭐", roles: ["agency"] },
  { label: "Analytics", href: "/dashboard/agency/analytics", icon: "📈", roles: ["agency"] },
  { label: "Fan Pass", href: "/dashboard/agency/fan-pass", icon: "🏆", roles: ["agency"] },
  { label: "Commissions", href: "/dashboard/agency/payouts", icon: "💰", roles: ["agency"] },
  { label: "Applications", href: "/dashboard/agency/applications", icon: "📋", roles: ["agency"] },
  { label: "Messages", href: "/dashboard/agency/messages", icon: "💬", roles: ["agency"] },
  { label: "Settings", href: "/dashboard/agency/settings", icon: "⚙️", roles: ["agency"] },
  // Creator
  { label: "Overview", href: "/dashboard/creator/overview", icon: "🏠", roles: ["creator"] },
  { label: "Content", href: "/dashboard/creator/content", icon: "📸", roles: ["creator"] },
  { label: "Upload Media", href: "/dashboard/creator/upload", icon: "⬆️", roles: ["creator"] },
  { label: "Subscribers", href: "/dashboard/creator/subscribers", icon: "👥", roles: ["creator"] },
  { label: "Messages", href: "/dashboard/creator/message", icon: "💬", badge: 3, roles: ["creator"] },
  { label: "Earnings", href: "/dashboard/creator/earnings", icon: "💵", roles: ["creator"] },
  { label: "Settings", href: "/dashboard/creator/settings", icon: "⚙️", roles: ["creator"] },
  // User
  { label: "Feed", href: "/dashboard/user/feed", icon: "🏠", roles: ["user"] },
  { label: "Discover", href: "/dashboard/user/discover", icon: "🔍", roles: ["user"] },
  { label: "Subscriptions", href: "/dashboard/user/subscriptions", icon: "⭐", roles: ["user"] },
  { label: "Fan Pass", href: "/dashboard/user/fan-pass", icon: "🎟️", roles: ["user"] },
  { label: "Messages", href: "/dashboard/user/message", icon: "💬", roles: ["user"] },
  { label: "Become a Creator", href: "/dashboard/user/apply-creator", icon: "✨", roles: ["user"] },
  { label: "Wallet", href: "/dashboard/user/wallet", icon: "💳", roles: ["user"] },
  { label: "Shop", href: "/dashboard/user/shop", icon: "🛍️", roles: ["user"] },
  { label: "Bookmarks", href: "/dashboard/user/bookmarks", icon: "🔖", roles: ["user"] },
  { label: "Settings", href: "/dashboard/user/settings", icon: "⚙️", roles: ["user"] },
];

// ─── Sidebar styles ───────────────────────────────────────────────────────────
const SIDEBAR_STYLES = `
  @keyframes sidebarFadeIn {
    from { opacity: 0; transform: translateX(-8px); }
    to { opacity: 1; transform: translateX(0); }
  }
  @keyframes navItemIn {
    from { opacity: 0; transform: translateX(-6px); }
    to { opacity: 1; transform: translateX(0); }
  }
  @keyframes statusGlow {
    0%, 100% { box-shadow: 0 0 8px var(--glow-color); }
    50% { box-shadow: 0 0 18px var(--glow-color); }
  }
  @keyframes statusPulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.7; }
  }
  @keyframes supporterRing {
    0%, 100% { box-shadow: 0 0 0 2px var(--ring-color); }
    50% { box-shadow: 0 0 0 4px var(--ring-color-fade); }
  }
  @keyframes fanaticSpin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
  @keyframes presRing1 { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  @keyframes presRing2 { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
  @keyframes presGlow { 0%, 100% { opacity: 0.6; } 50% { opacity: 1; } }
  @keyframes xpShimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
  @keyframes xpRewardPop {
    0% { opacity: 0; transform: translateY(7px) scale(0.85); }
    18% { opacity: 1; transform: translateY(0) scale(1.05); }
    75% { opacity: 1; transform: translateY(-4px) scale(1); }
    100% { opacity: 0; transform: translateY(-10px) scale(0.96); }
  }

  .sidebar-nav-item {
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
    position: relative;
    overflow: hidden;
  }
  .sidebar-nav-item::before {
    content: '';
    position: absolute;
    left: 0; top: 0; bottom: 0;
    width: 2px;
    background: transparent;
    transition: background 0.2s ease;
    border-radius: 2px;
  }
  .sidebar-nav-item:hover {
    background: rgba(124,58,237,0.06) !important;
    transform: translateX(2px);
  }
  .sidebar-nav-item:hover::before { background: rgba(124,58,237,0.3); }
  .sidebar-nav-item:active { transform: translateX(2px) scale(0.98); }
  .sidebar-nav-item-active { background: rgba(124,58,237,0.12) !important; }
  .sidebar-nav-item-active::before { background: ${GRAD} !important; }

  .sidebar-signout { transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1); }
  .sidebar-signout:hover {
    background: rgba(239,57,118,0.08) !important;
    color: ${P} !important;
    transform: translateX(2px);
  }
  .sidebar-signout:active { transform: translateX(2px) scale(0.98); }

  .sidebar-profile-btn { transition: background 0.25s cubic-bezier(0.4, 0, 0.2, 1); }
  .sidebar-profile-btn:hover { background: rgba(124,58,237,0.05); }
  .sidebar-profile-btn:focus-visible { outline: 2px solid rgba(124,58,237,0.5); outline-offset: -2px; }

  .sidebar-status-chip { transition: transform 0.2s cubic-bezier(0.4, 0, 0.2, 1); }
  .sidebar-status-chip:hover { transform: scale(1.08); }
  .sidebar-status-chip:active { transform: scale(0.94); }

  .xp-bar-fill { background-size: 200% 100%; animation: xpShimmer 3s linear infinite; }
`;

// ─── Resolve the best available avatar url ────────────────────────────────────
function resolveAvatar(user: any): string | null {
  return user?.image ?? user?.avatarUrl ?? user?.profile?.avatarUrl ?? null;
}

// ─── Status chip — now a real button that opens the Fan Status modal ──────────
function StatusBadge({ tier, isOpen, onClick }: {
  tier: ReturnType<typeof getTierFromXp>;
  isOpen: boolean;
  onClick?: (e: React.MouseEvent<HTMLButtonElement>) => void;
}) {
  const isPresidential = tier.id === "presidential";
  const isFanatic = tier.id === "fanatic";
  return (
    <button
      type="button"
      onClick={onClick}
      title="View fan status"
      className="sidebar-status-chip flex items-center gap-1.5 rounded-full px-2.5 py-1 flex-shrink-0"
      style={{
        background: tier.bg,
        border: `1px solid ${tier.border}`,
        boxShadow: `0 0 8px ${tier.glow}`,
        animation: isPresidential ? "statusGlow 2s ease-in-out infinite" : isFanatic ? "statusPulse 1.8s ease-in-out infinite" : "none",
        cursor: onClick ? "pointer" : "default",
        ["--glow-color" as any]: tier.glow,
      }}
    >
      <span style={{ fontSize: 11 }}>{tier.emoji}</span>
      {isOpen && (
        <span className="text-[9px] font-bold uppercase tracking-[0.12em] whitespace-nowrap" style={{ color: tier.color }}>
          {tier.label}
        </span>
      )}
    </button>
  );
}

// ─── Avatar with tier ring — shows the profile picture when available ─────────
function TieredAvatar({ user, tier, size = 40 }: {
  user: SessionUser;
  tier: ReturnType<typeof getTierFromXp>;
  size?: number;
}) {
  const avatarSrc = resolveAvatar(user);
  const isPresidential = tier.id === "presidential";
  const isFanatic = tier.id === "fanatic";
  const isSupporter = tier.id === "supporter";

  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }}>
      <div
        className="rounded-full overflow-hidden size-full flex items-center justify-center font-bold text-white transition-transform duration-300 hover:scale-105"
        style={{
          background: avatarSrc ? "transparent" : GRAD,
          fontSize: size * 0.38,
          border: `2px solid ${tier.color}`,
          boxShadow: `0 0 12px ${tier.glow}, 0 0 0 2px ${SURF}`,
        }}
      >
        {avatarSrc ? (
          <Image src={avatarSrc} alt={user.name} width={size} height={size} className="rounded-full object-cover size-full" />
        ) : (
          user.name.charAt(0).toUpperCase()
        )}
      </div>

      {tier.id === "explorer" && (
        <div className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2" style={{ background: tier.color, borderColor: SURF }} />
      )}

      {isSupporter && (
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            boxShadow: `0 0 0 2px ${tier.color}60`,
            animation: "supporterRing 2.5s ease-in-out infinite",
            ["--ring-color" as any]: `${tier.color}60`,
            ["--ring-color-fade" as any]: `${tier.color}30`,
          }}
        />
      )}

      {isFanatic && (
        <div className="absolute pointer-events-none rounded-full" style={{ inset: -3, border: `2px dashed ${tier.color}`, animation: "fanaticSpin 4s linear infinite" }} />
      )}

      {isPresidential && (
        <>
          <div className="absolute pointer-events-none rounded-full" style={{ inset: -4, border: `2px solid ${tier.color}`, animation: "presRing1 3s linear infinite", boxShadow: `0 0 14px ${tier.glow}` }} />
          <div className="absolute pointer-events-none rounded-full" style={{ inset: -7, border: `1.5px dashed ${tier.color}70`, animation: "presRing2 5s linear infinite reverse" }} />
          <div className="absolute inset-0 rounded-full pointer-events-none" style={{ background: `radial-gradient(circle, ${tier.glow} 0%, transparent 70%)`, animation: "presGlow 2s ease-in-out infinite" }} />
        </>
      )}
    </div>
  );
}

// ─── XP mini progress bar ─────────────────────────────────────────────────────
function XpBar({ xp, tier, isOpen, xpGain }: {
  xp: number;
  tier: ReturnType<typeof getTierFromXp>;
  isOpen: boolean;
  xpGain: number;
}) {
  if (!isOpen || tier.maxXp === Infinity) return null;
  const pct = Math.min(100, Math.round(((xp - tier.minXp) / (tier.maxXp - tier.minXp)) * 100));
  return (
    <div className="relative flex flex-col gap-1.5">
      {xpGain > 0 && (
        <span
          key={`${xp}-${xpGain}`}
          aria-live="polite"
          className="absolute -top-5 right-0 text-[10px] font-black"
          style={{ color: tier.color, animation: "xpRewardPop 1.35s ease-out forwards" }}
        >
          +{xpGain} XP
        </span>
      )}
      <div className="flex justify-between items-center">
        <span className="text-[9px] font-bold tabular-nums" style={{ color: "rgba(232,228,240,0.35)" }}>
          {xp.toLocaleString()} XP
        </span>
        <span className="text-[9px] font-bold tabular-nums" style={{ color: tier.color }}>{pct}%</span>
      </div>
      <div className="h-[5px] rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.06)" }}>
        <div
          className="xp-bar-fill h-full rounded-full transition-all duration-700 ease-out"
          style={{
            width: `${pct}%`,
            backgroundImage: `linear-gradient(90deg, ${tier.color}, ${tier.color}cc, ${tier.color})`,
            boxShadow: `0 0 6px ${tier.glow}`,
          }}
        />
      </div>
    </div>
  );
}

// ─── MAIN SIDEBAR ─────────────────────────────────────────────────────────────
export function Sidebar({ user, equippedBadge, isOpen = true, onToggle, statusXp = 0 }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [showStatus, setShowStatus] = useState(false);
  const [xpGain, setXpGain] = useState(0);
  const xpGainTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { messages: unreadMessages } = useAppCounts();

  useEffect(() => {
    const handleStatusXpEarned = (event: Event) => {
      const amount = (event as CustomEvent<{ amount?: number }>).detail?.amount;
      if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) return;

      setXpGain((current) => current + amount);
      if (xpGainTimeout.current) clearTimeout(xpGainTimeout.current);
      xpGainTimeout.current = setTimeout(() => setXpGain(0), 1400);
    };

    window.addEventListener(STATUS_XP_EARNED_EVENT, handleStatusXpEarned);
    return () => {
      window.removeEventListener(STATUS_XP_EARNED_EVENT, handleStatusXpEarned);
      if (xpGainTimeout.current) clearTimeout(xpGainTimeout.current);
    };
  }, []);

  if (!user) {
    return (
      <aside className="fixed left-0 top-0 h-screen z-40 w-[272px] flex flex-col p-5" style={{ background: SURF, borderRight: `1px solid ${BORDER}` }}>
        <div className="animate-pulse flex flex-col gap-4">
          <div className="h-12 w-12 rounded-full" style={{ background: "rgba(124,58,237,0.15)" }} />
          <div className="h-4 w-32 rounded" style={{ background: "rgba(124,58,237,0.1)" }} />
          <div className="h-4 w-24 rounded" style={{ background: "rgba(124,58,237,0.07)" }} />
        </div>
      </aside>
    );
  }

  const userRole = user.role as "admin" | "agency" | "creator" | "user";
  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(userRole));
  const tier = getTierFromXp(statusXp);
  const nextTier = getNextTier(tier);

  const openStatus = () => setShowStatus(true);

  async function handleSignOut() {
    setIsSigningOut(true);
    try {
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

  return (
    <>
      <style>{SIDEBAR_STYLES}</style>
      <aside
        className="fixed left-0 top-0 h-screen z-40 flex flex-col transition-all duration-400 ease-[cubic-bezier(0.4,0,0.2,1)]"
        style={{
          width: isOpen ? 272 : 76,
          background: SURF,
          borderRight: `1px solid ${BORDER}`,
          fontFamily: "'Inter', 'Be Vietnam Pro', sans-serif",
          animation: "sidebarFadeIn 0.4s ease-out",
        }}
      >
        {/* ── Logo ── */}
        <div className="flex items-center justify-between px-4 h-[68px] flex-shrink-0 border-b" style={{ borderColor: BORDER }}>
          <div className={`flex items-center gap-2 ${!isOpen ? "justify-center w-full" : ""}`}>
            <Image
              src="/fanzluv-logo.png"
              alt=""
              width={44}
              height={32}
              className={`h-auto flex-shrink-0 object-contain transition-transform duration-300 hover:scale-105 ${isOpen ? "w-11" : "w-10"}`}
            />
            {isOpen && (
              <span className="text-[17px] font-bold tracking-tight" style={{ color: TEXT }}>Fanzluv</span>
            )}
          </div>
          {onToggle && isOpen && (
            <button onClick={onToggle} className="size-7 rounded-lg flex items-center justify-center text-[11px] transition-all duration-200 hover:scale-105 active:scale-95" style={{ background: "rgba(255,255,255,0.04)", color: MUTED, border: `1px solid ${BORDER}` }}>
              ◀
            </button>
          )}
          {onToggle && !isOpen && (
            <button onClick={onToggle} className="absolute -right-3 top-7 size-6 rounded-full flex items-center justify-center text-[10px] border transition-all duration-200 hover:scale-110" style={{ background: SURF, borderColor: BORDER_STRONG, color: MUTED }}>
              ▶
            </button>
          )}
        </div>

        {/* ── Profile + Status card (div, so the status chip can be a real button) ── */}
        <div
          role="button"
          tabIndex={0}
          onClick={openStatus}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              openStatus();
            }
          }}
          className="sidebar-profile-btn flex flex-col gap-3 px-4 py-4 border-b text-left cursor-pointer"
          style={{ borderColor: BORDER, background: "transparent" }}
        >
          <div className={`flex items-center gap-3 ${!isOpen ? "justify-center" : ""}`}>
            <TieredAvatar user={user} tier={tier} size={isOpen ? 44 : 36} />
            {isOpen && (
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-bold truncate mb-1.5" style={{ color: TEXT }}>{user.name}</p>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {/* Status chip — clickable, opens the Fan Status modal */}
                  <StatusBadge
                    tier={tier}
                    isOpen={isOpen}
                    onClick={(e) => {
                      e.stopPropagation();
                      openStatus();
                    }}
                  />
                  {(() => {
                    const roleConfig: Record<string, { label: string; color: string; bg: string; border: string; icon?: string }> = {
                      user:    { label: "Fan",     color: "#38bdf8", bg: "rgba(56,189,248,0.10)",  border: "rgba(56,189,248,0.25)" },
                      creator: { label: "Creator", color: "#a78bfa", bg: "rgba(124,58,237,0.12)", border: "rgba(124,58,237,0.3)",  icon: "✨" },
                      agency:  { label: "Agency",  color: "#fbbf24", bg: "rgba(251,191,36,0.10)",  border: "rgba(251,191,36,0.25)",  icon: "🏢" },
                      admin:   { label: "Admin",   color: "#ef3976", bg: "rgba(239,57,118,0.10)", border: "rgba(239,57,118,0.25)", icon: "🛡️" },
                    };
                    const cfg = roleConfig[userRole] ?? roleConfig.user;
                    const icon = userRole === "user" ? equippedBadge?.icon : cfg.icon;
                    return (
                      <div className="flex items-center gap-1 rounded-full px-2 py-0.5" style={{ background: cfg.bg, border: `1px solid ${cfg.border}` }}>
                        {icon && <span title={userRole === "user" ? equippedBadge?.name : undefined} style={{ fontSize: 9 }}>{icon}</span>}
                        <span className="text-[9px] font-bold uppercase tracking-[0.1em]" style={{ color: cfg.color }}>{cfg.label}</span>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>

          {isOpen && <XpBar xp={statusXp} tier={tier} isOpen={isOpen} xpGain={xpGain} />}

          {!isOpen && (
            <div className="flex justify-center">
              <StatusBadge
                tier={tier}
                isOpen={false}
                onClick={(e) => {
                  e.stopPropagation();
                  openStatus();
                }}
              />
            </div>
          )}

          {isOpen && (
            <p className="text-[9px] font-bold opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ color: tier.color }}>
              {tier.id === "presidential"
                ? "👑 Maximum status achieved"
                : `Tap to view · ${(tier.maxXp - statusXp).toLocaleString()} XP to ${nextTier?.label}`}
            </p>
          )}
        </div>

        {/* ── Nav items ── */}
        <nav className="flex-1 overflow-y-auto py-4 px-3" style={{ scrollbarWidth: "none" }}>
          <div className="flex flex-col gap-1">
            {visibleNav.map((item, idx) => {
              const isActive = pathname === item.href || pathname.startsWith(item.href + "/");
              const isMessages = item.label === "Messages";
              const msgBadge = isMessages && unreadMessages > 0 ? unreadMessages : 0;
              return (
                <a
                  key={item.href}
                  href={item.href}
                  className={`sidebar-nav-item flex items-center gap-3 px-3.5 py-2.5 rounded-xl ${!isOpen ? "justify-center" : ""} ${isActive ? "sidebar-nav-item-active" : ""}`}
                  style={{
                    color: isActive ? TEXT : MUTED,
                    textDecoration: "none",
                    animation: `navItemIn 0.3s ease ${idx * 0.03}s both`,
                  }}
                >
                  <div className="relative flex-shrink-0">
                    <span className="text-[16px]">{item.icon}</span>
                    {!isOpen && msgBadge > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 size-2.5 rounded-full border-2" style={{ background: P, borderColor: SURF }} />
                    )}
                  </div>
                  {isOpen && (
                    <>
                      <span className="flex-1 text-[13px] font-semibold">{item.label}</span>
                      {msgBadge > 0 ? (
                        <span className="rounded-full px-2 py-0.5 text-[9px] font-bold text-white" style={{ background: P, boxShadow: "0 2px 8px rgba(239,57,118,0.3)" }}>
                          {msgBadge > 9 ? "9+" : msgBadge}
                        </span>
                      ) : item.badge ? (
                        <span className="rounded-full px-2 py-0.5 text-[9px] font-bold text-white" style={{ background: typeof item.badge === "number" ? P : V }}>
                          {item.badge}
                        </span>
                      ) : null}
                    </>
                  )}
                </a>
              );
            })}
          </div>
        </nav>

        {/* ── Sign out ── */}
        <div className="p-3.5 border-t flex-shrink-0" style={{ borderColor: BORDER }}>
          <button
            onClick={handleSignOut}
            disabled={isSigningOut}
            className={`sidebar-signout w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl ${!isOpen ? "justify-center" : ""}`}
            style={{ color: MUTED, opacity: isSigningOut ? 0.5 : 1, background: "transparent", border: "none", cursor: "pointer" }}
          >
            <span className="text-[16px] flex-shrink-0">🚪</span>
            {isOpen && <span className="text-[13px] font-semibold">{isSigningOut ? "Signing out…" : "Sign Out"}</span>}
          </button>
        </div>
      </aside>

      {/* Fan Status modal */}
      {showStatus && <StatusModal xp={statusXp} onClose={() => setShowStatus(false)} />}
    </>
  );
}