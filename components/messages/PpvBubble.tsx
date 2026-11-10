"use client";
import Image from "next/image";
// components/messages/PpvBubble.tsx
import { useCallback, useState } from "react";
import { emitStatusXpEarned } from "@/lib/status-xp.client";

// ─── Theme ───────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const CARD = "#121222";
const BORDER = "rgba(124,58,237,0.16)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";

// ─── Pick your design here ────────────────────────────────────────────────────
export type PpvVariant = "blur-peek" | "split-ticket" | "curtain";
export const PPV_VARIANT: PpvVariant = "blur-peek"; // ← "blur-peek" | "split-ticket" | "curtain"

const PPV_STYLES = `
  @keyframes ppvShimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
  @keyframes ppvPulse {
    0%   { box-shadow: 0 0 0 0 rgba(239,57,118,0.45); }
    70%  { box-shadow: 0 0 0 12px rgba(239,57,118,0); }
    100% { box-shadow: 0 0 0 0 rgba(239,57,118,0); }
  }
  @keyframes ppvUnlockIn {
    from { opacity: 0; transform: scale(0.7); }
    to   { opacity: 1; transform: scale(1); }
  }
  @keyframes ppvUnlockSpark {
    from { opacity: 1; transform: translate(0, 0) scale(0.6); }
    to   { opacity: 0; transform: var(--spark-end) scale(1); }
  }
  .ppv-card { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); }
  .ppv-card:hover {
    border-color: rgba(239,57,118,0.45) !important;
    box-shadow: 0 8px 28px rgba(239,57,118,0.18);
  }
  .ppv-media { transition: filter 0.45s ease, opacity 0.45s ease; }
  .ppv-unlock { position: relative; overflow: hidden; transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1); }
  .ppv-unlock::after {
    content: '';
    position: absolute; top: 0; left: -100%; width: 100%; height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
  }
  .ppv-unlock:hover::after { animation: ppvShimmer 0.8s ease forwards; }
  .ppv-unlock:hover { transform: translateY(-1px); box-shadow: 0 8px 22px rgba(124,58,237,0.45) !important; }
  .ppv-unlock:active { transform: translateY(0) scale(0.97); }
  .ppv-unlock-success { animation: ppvUnlockIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) both; }
  .ppv-unlock-spark { animation: ppvUnlockSpark 0.65s ease-out both; }
  .ppv-unlock-spark:nth-child(1) { --spark-end: translate(-58px, -38px); }
  .ppv-unlock-spark:nth-child(2) { --spark-end: translate(0, -58px); }
  .ppv-unlock-spark:nth-child(3) { --spark-end: translate(58px, -38px); }
  .ppv-unlock-spark:nth-child(4) { --spark-end: translate(-58px, 38px); }
  .ppv-unlock-spark:nth-child(5) { --spark-end: translate(0, 58px); }
  .ppv-unlock-spark:nth-child(6) { --spark-end: translate(58px, 38px); }
  @media (prefers-reduced-motion: reduce) {
    .ppv-unlock-success, .ppv-unlock-spark { animation-duration: 0.01ms; }
  }
`;

// ─── Types ────────────────────────────────────────────────────────────────────
export interface PpvMessage {
  id: string;
  mediaType?: string | null;
  mediaUrl?: string | null;
  thumbnailUrl?: string | null;
  previewUrl?: string | null;
  ppvPrice?: string | number | null;
}

// ─── Hover preview hook — reveal the still image while hovered ────────────────
function usePpvPreview() {
  const [previewing, setPreviewing] = useState(false);

  const stop = useCallback(() => {
    setPreviewing(false);
  }, []);

  const start = useCallback(() => {
    setPreviewing(true);
  }, []);

  return { previewing, start, stop };
}

// ─── Bits ─────────────────────────────────────────────────────────────────────
function LockIcon({ size = 16, color = P }: { size?: number; color?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3" y="11" width="18" height="11" rx="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

function LockOverlay({ label, scrim = 0.35 }: { label?: string; scrim?: number }) {
  return (
    <div
      className="pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center gap-2"
      style={{ background: `rgba(8,8,15,${scrim})`, backdropFilter: "blur(2px)" }}
    >
      <div
        className="flex size-10 items-center justify-center rounded-full border"
        style={{ background: "rgba(239,57,118,0.15)", borderColor: "rgba(239,57,118,0.4)", backdropFilter: "blur(8px)" }}
      >
        <LockIcon />
      </div>
      {label && (
        <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/85">{label}</span>
      )}
    </div>
  );
}

/** Renders a blurred still image that is revealed while the card is hovered. */
function PreviewMedia({ msg, previewing }: {
  msg: PpvMessage; previewing: boolean;
}) {
  const isVideo = msg.mediaType === "video";
  const generatedThumbnail = isVideo && msg.id
    ? `/api/messages/thumbnail?messageId=${encodeURIComponent(msg.id)}`
    : null;
  const thumb = msg.thumbnailUrl && msg.thumbnailUrl !== msg.mediaUrl
    ? msg.thumbnailUrl
    : generatedThumbnail ?? msg.thumbnailUrl ?? msg.mediaUrl;
  const src = isVideo ? thumb : msg.previewUrl ?? msg.mediaUrl;

  if (!thumb && !src) {
    return <div className="absolute inset-0" style={{ background: GRAD, opacity: 0.25 }} />;
  }

  const revealImage = isVideo ? thumb ?? src! : msg.mediaUrl ?? thumb ?? src!;
  return (
    <>
      <Image
        src={thumb ?? src!}
        alt=""
        fill
        sizes="280px"
        className="ppv-media absolute inset-0 size-full object-cover"
        style={{ filter: "blur(18px) saturate(1.1)", transform: "scale(1.06)", opacity: previewing ? 0 : 1 }}
        unoptimized={thumb?.startsWith("/api/messages/thumbnail")}
      />
      <Image
        src={revealImage}
        alt=""
        fill
        sizes="280px"
        className="ppv-media absolute inset-0 size-full object-cover"
        style={{ opacity: previewing ? 1 : 0 }}
        onContextMenu={(e) => e.preventDefault()}
        unoptimized={thumb?.startsWith("/api/messages/thumbnail")}
      />
    </>
  );
}

interface VariantProps {
  msg: PpvMessage;
  isVideo: boolean;
  previewing: boolean;
  start: () => void;
  stop: () => void;
  price: string;
  coins: number;
  unlocking: boolean;
  onUnlock: () => void;
}

// ─── VARIANT A · blur-peek ────────────────────────────────────────────────────
function BlurPeek({ msg, isVideo, previewing, start, stop, price, coins, unlocking, onUnlock }: VariantProps) {
  return (
    <div
      className="ppv-card group relative overflow-hidden rounded-2xl border"
      style={{ width: 280, aspectRatio: "3 / 4", background: "#0d0d1a", borderColor: BORDER }}
      onMouseEnter={start}
      onMouseLeave={stop}
    >
      <PreviewMedia msg={msg} previewing={previewing} />

      {/* Locked state / image-hover lock overlay */}
      {(!previewing || !isVideo) && (
        <LockOverlay label={previewing ? "Unlock to view" : isVideo ? "Exclusive video" : "Exclusive photo"} scrim={previewing ? 0.25 : 0.35} />
      )}

      {/* Video thumbnail revealed on hover */}
      {previewing && isVideo && (
        <>
          <div className="absolute left-2.5 top-2.5 z-10 flex items-center gap-1.5 rounded-full px-2.5 py-1" style={{ background: "rgba(8,8,15,0.6)", backdropFilter: "blur(6px)" }}>
            <LockIcon size={10} />
            <span className="text-[9px] font-bold uppercase tracking-wider" style={{ color: P }}>Preview</span>
          </div>
        </>
      )}

      {/* Type badge */}
      <div className="absolute right-2.5 top-2.5 z-10 rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white" style={{ background: "rgba(8,8,15,0.6)", backdropFilter: "blur(6px)" }}>
        {isVideo ? "▶ Video" : "▣ Photo"}
      </div>

      {/* Bottom action bar */}
      <div className="absolute inset-x-0 bottom-0 z-20 flex items-center gap-2 px-3 py-3" style={{ background: "linear-gradient(to top, rgba(8,8,15,0.92), transparent)" }}>
        <span className="rounded-full border px-2.5 py-1 text-[10px] font-bold tabular-nums text-white" style={{ background: "rgba(255,255,255,0.08)", borderColor: "rgba(255,255,255,0.18)" }}>
          ${price}
        </span>
        <button
          onClick={onUnlock}
          disabled={unlocking}
          className="ppv-unlock flex-1 rounded-full py-2 text-[11px] font-bold text-white"
          style={{ background: GRAD, border: "none", cursor: "pointer", opacity: unlocking ? 0.6 : 1 }}
        >
          {unlocking ? "Unlocking…" : `Unlock · ${coins} coins`}
        </button>
      </div>
    </div>
  );
}

// ─── VARIANT B · split-ticket ─────────────────────────────────────────────────
function SplitTicket({ msg, isVideo, previewing, start, stop, coins, unlocking, onUnlock }: VariantProps) {
  return (
    <div
      className="ppv-card relative flex overflow-hidden rounded-2xl border"
      style={{ width: 300, background: CARD, borderColor: BORDER }}
      onMouseEnter={start}
      onMouseLeave={stop}
    >
      {/* Thumb side */}
      <div className="relative size-26 shrink-0 overflow-hidden" style={{ background: "#0d0d1a" }}>
        <PreviewMedia msg={msg} previewing={previewing} />
        {(!previewing || !isVideo) && <LockOverlay scrim={previewing ? 0.2 : 0.35} />}
      </div>

      {/* Perforation */}
      <div className="absolute bottom-2 left-26 top-2 border-l border-dashed" style={{ borderColor: "rgba(124,58,237,0.3)" }} />

      {/* Info side */}
      <div className="flex flex-1 flex-col justify-between gap-2.5 p-3.5">
        <div className="flex items-center gap-2.5">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-xl border" style={{ background: "rgba(239,57,118,0.1)", borderColor: "rgba(239,57,118,0.25)" }}>
            <LockIcon size={13} />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[12px] font-bold" style={{ color: TEXT }}>
              Exclusive {isVideo ? "Video" : "Photo"}
            </p>
            <p className="text-[10px]" style={{ color: MUTED }}>
              {previewing ? (isVideo ? "Video thumbnail" : "Preview locked") : "Hover to preview"}
            </p>
          </div>
        </div>
        <button
          onClick={onUnlock}
          disabled={unlocking}
          className="ppv-unlock w-full rounded-xl py-2 text-[11px] font-bold text-white"
          style={{ background: GRAD, border: "none", cursor: "pointer", opacity: unlocking ? 0.6 : 1, boxShadow: "0 4px 14px rgba(124,58,237,0.3)" }}
        >
          {unlocking ? "Unlocking…" : `Unlock · ${coins} coins`}
        </button>
      </div>
    </div>
  );
}

// ─── VARIANT C · curtain ──────────────────────────────────────────────────────
function Curtain({ msg, isVideo, previewing, start, stop, coins, unlocking, onUnlock }: VariantProps) {
  return (
    <div
      className="ppv-card relative overflow-hidden rounded-2xl border"
      style={{ width: 280, aspectRatio: "16 / 10", background: "#0d0d1a", borderColor: BORDER }}
      onMouseEnter={start}
      onMouseLeave={stop}
    >
      <PreviewMedia msg={msg} previewing={previewing} />

      {/* Vignette curtain */}
      <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(circle at 50% 45%, transparent 28%, rgba(8,8,15,0.8) 100%)" }} />

      {/* Image hover keeps lock overlay */}
      {previewing && !isVideo && <LockOverlay label="Unlock to view" scrim={0.2} />}

      {/* Top tags */}
      <div className="absolute left-2.5 top-2.5 z-10 flex gap-1.5">
        <span className="rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white" style={{ background: GRAD }}>
          PPV
        </span>
        <span className="rounded-full px-2 py-0.5 text-[8px] font-bold uppercase tracking-wider text-white" style={{ background: "rgba(8,8,15,0.6)", backdropFilter: "blur(6px)" }}>
          {isVideo ? "▶ Video" : "▣ Photo"}
        </span>
      </div>

      {/* Center circular unlock + ring countdown */}
      <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2.5">
        <div className="relative">
          <svg width="76" height="76" viewBox="0 0 76 76" className="absolute -inset-1.5">
            <circle cx="38" cy="38" r="34" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="2.5" />
          </svg>
          <button
            onClick={onUnlock}
            disabled={unlocking}
            className="ppv-unlock relative flex size-16 flex-col items-center justify-center gap-0.5 rounded-full text-white"
            style={{
              background: GRAD,
              border: "none",
              cursor: "pointer",
              opacity: unlocking ? 0.6 : 1,
              animation: previewing ? "none" : "ppvPulse 2.4s ease-out infinite",
            }}
          >
            <LockIcon size={13} color="#fff" />
            <span className="text-[10px] font-bold tabular-nums">{coins}</span>
          </button>
        </div>
        <span className="rounded-full px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-white/80" style={{ background: "rgba(8,8,15,0.55)", backdropFilter: "blur(6px)" }}>
          {previewing ? (isVideo ? "Video thumbnail" : "Locked preview") : "Hover to peek"}
        </span>
      </div>
    </div>
  );
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────
export function PpvBubble({ msg, onUnlocked, variant = PPV_VARIANT }: {
  msg: PpvMessage;
  onUnlocked: (id: string, mediaUrl?: string | null) => void;
  variant?: PpvVariant;
}) {
  const isVideo = msg.mediaType === "video";
  const { previewing, start, stop } = usePpvPreview();
  const [unlocking, setUnlocking] = useState(false);
  const [unlockSuccess, setUnlockSuccess] = useState(false);
  const [unlockError, setUnlockError] = useState<string | null>(null);
  const price = (typeof msg.ppvPrice === "string" ? parseFloat(msg.ppvPrice) : Number(msg.ppvPrice ?? 0)).toFixed(2);
  const coins = Math.round(Number(price) * 100);

  const handleUnlock = async () => {
    if (unlocking) return;
    setUnlocking(true);
    setUnlockError(null);
    stop();
    try {
      const res = await fetch("/api/messages/unlock-ppv", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageId: msg.id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Unable to unlock this PPV");
      emitStatusXpEarned(data.statusXpAwarded);
      setUnlockSuccess(true);
      const animationDelay = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 100 : 750;
      await new Promise((resolve) => setTimeout(resolve, animationDelay));
      onUnlocked(msg.id, data.mediaUrl);
    } catch (error) {
      setUnlockError(error instanceof Error ? error.message : "Unable to unlock this PPV");
    } finally {
      setUnlocking(false);
    }
  };

  const props: VariantProps = { msg, isVideo, previewing, start, stop, price, coins, unlocking, onUnlock: handleUnlock };

  return (
    <>
      <style>{PPV_STYLES}</style>
      <div className="relative inline-block align-top">
        {variant === "blur-peek" && <BlurPeek {...props} />}
        {variant === "split-ticket" && <SplitTicket {...props} />}
        {variant === "curtain" && <Curtain {...props} />}
        {unlockSuccess && (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 z-30 flex items-center justify-center overflow-hidden rounded-2xl"
            style={{ background: "rgba(8,8,15,0.72)", backdropFilter: "blur(5px)" }}
          >
            {Array.from({ length: 6 }, (_, index) => (
              <span
                key={index}
                aria-hidden="true"
                className="ppv-unlock-spark absolute size-2 rounded-full"
                style={{
                  left: "50%",
                  top: "50%",
                  background: index % 2 === 0 ? P : "#a78bfa",
                }}
              />
            ))}
            <div
              className="ppv-unlock-success flex flex-col items-center gap-2 text-white"
              style={{ textShadow: "0 2px 18px rgba(239,57,118,0.65)" }}
            >
              <span
                className="flex size-14 items-center justify-center rounded-full"
                style={{ background: GRAD, boxShadow: "0 0 32px rgba(239,57,118,0.45)" }}
              >
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m5 12 4 4L19 6" />
                </svg>
              </span>
              <span className="text-sm font-bold tracking-wide">Unlocked!</span>
            </div>
          </div>
        )}
      </div>
      {unlockError && (
        <p role="alert" className="mt-2 max-w-[280px] text-xs text-rose-300">{unlockError}</p>
      )}
    </>
  );
}