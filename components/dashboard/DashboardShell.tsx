"use client";
import { useState, useEffect, useCallback } from "react";
import { Sidebar } from "./Sidebar";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { StatusTierUpOverlay } from "@/components/fan-pass/StatusTierUpOverlay";
import type { DbUser } from "@/lib/types";
import { Topbar2 } from "./TopBar2";
import { OnboardingModal } from "@/components/onboarding/OnboardingModal";
import { emitStatusXpEarned, STATUS_XP_EARNED_EVENT } from "@/lib/status-xp.client";
import type { EquippedBadge } from "@/lib/equipped-badges.service";

// ─── Theme ────────────────────────────────────────────────────────────────────
const BG = "#08080f";

interface DashboardShellProps {
  user: DbUser;
  children: React.ReactNode;
  unreadMessages?: number;
  statusXp?: number;
  equippedBadge: EquippedBadge | null;
}

const SHELL_STYLES = `
  @keyframes shellFadeIn {
    from { opacity: 0; transform: translateY(8px); }
    to { opacity: 1; transform: translateY(0); }
  }
  .shell-main {
    animation: shellFadeIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) backwards;
  }
`;

export function DashboardShell({ user, children, unreadMessages = 0, statusXp = 0, equippedBadge }: DashboardShellProps) {
  const [localStatusXp, setLocalStatusXp] = useState(statusXp);
  const currentStatusXp = Math.max(statusXp, localStatusXp);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const showOnboarding =
    user.role === "user" &&
    !user.onboardingCompleted;

  const handleOnboardingComplete = useCallback(() => {
    // The API call and router refresh happen in OnboardingModal
    // This callback is just for cleanup if needed
  }, []);

  useEffect(() => {
    const handleStatusXpEarned = (event: Event) => {
      const amount = (event as CustomEvent<{ amount?: number }>).detail?.amount;
      if (typeof amount === "number" && Number.isFinite(amount) && amount > 0) {
        setLocalStatusXp((current) => Math.max(current, statusXp) + amount);
      }
    };

    window.addEventListener(STATUS_XP_EARNED_EVENT, handleStatusXpEarned);
    return () => window.removeEventListener(STATUS_XP_EARNED_EVENT, handleStatusXpEarned);
  }, [statusXp]);

  useEffect(() => {
    const url = new URL(window.location.href);
    const postId = url.searchParams.get("postId");
    if (url.searchParams.get("ppv") !== "success" || !postId) return;

    const animatedKey = `ofclo:ppv-xp-animated:${user.id}:${postId}`;
    if (sessionStorage.getItem(animatedKey)) return;

    let active = true;
    const checkPurchaseReward = async () => {
      for (let attempt = 0; attempt < 30 && active; attempt++) {
        try {
          const response = await fetch(`/api/checkout/ppv/status?postId=${encodeURIComponent(postId)}`);
          if (!response.ok) throw new Error(`PPV reward status returned ${response.status}`);
          const result = await response.json() as { statusXpAwarded?: number; pending?: boolean };
          if (typeof result.statusXpAwarded === "number" && result.statusXpAwarded > 0) {
            sessionStorage.setItem(animatedKey, "1");
            emitStatusXpEarned(result.statusXpAwarded);
            url.searchParams.delete("ppv");
            window.history.replaceState(window.history.state, "", url.toString());
            return;
          }
        } catch (error) {
          console.error("[DashboardShell] Failed to check PPV XP reward:", error);
          return;
        }

        await new Promise((resolve) => window.setTimeout(resolve, 1000));
      }
    };

    void checkPurchaseReward();
    return () => {
      active = false;
    };
  }, [user.id]);

  // Detect mobile
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const handle = (e: MediaQueryListEvent | MediaQueryList) => {
      setIsMobile(e.matches);
      if (e.matches) setSidebarOpen(false);
    };
    handle(mq);
    mq.addEventListener("change", handle);
    return () => mq.removeEventListener("change", handle);
  }, []);

  // CSS variable for sidebar width
  useEffect(() => {
    const width = isMobile ? "0px" : sidebarOpen ? "272px" : "76px";
    document.documentElement.style.setProperty("--sidebar-width", width);
  }, [sidebarOpen, isMobile]);

  const userRole = (user.role ?? "user") as string;

  return (
    <div
      className="flex min-h-screen"
      style={{
        background: BG,
        fontFamily: "'Inter', 'Be Vietnam Pro', -apple-system, sans-serif",
      }}
    >
      <style>{SHELL_STYLES}</style>
      <StatusTierUpOverlay statusXp={currentStatusXp} />

      {/* Sidebar — hidden on mobile */}
      {!isMobile && (
        <Sidebar
          user={user}
          equippedBadge={equippedBadge}
          isOpen={sidebarOpen}
          onToggle={() => setSidebarOpen((prev) => !prev)}
          statusXp={currentStatusXp}
        />
      )}

      {/* Main content */}
      <div
        className="flex flex-col flex-1 min-w-0 transition-all duration-400 ease-in-out"
        style={{
          marginLeft: isMobile ? 0 : sidebarOpen ? 272 : 76,
          paddingBottom: isMobile ? 88 : 0,
        }}
      >
        <Topbar2
          user={user}
          onMenuClick={() => {
            if (!isMobile) setSidebarOpen((prev) => !prev);
          }}
        />
        <main className="shell-main flex-1 p-4 md:p-6 lg:p-8">
          {children}
        </main>
      </div>

      {/* Mobile bottom nav */}
      {isMobile && (
        <MobileBottomNav
          unreadMessages={unreadMessages}
          userRole={userRole}
        />
      )}

      {showOnboarding && (
        <OnboardingModal onComplete={handleOnboardingComplete} />
      )}
    </div>
  );
}