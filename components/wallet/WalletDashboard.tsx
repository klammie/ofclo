"use client";
import { useState, useCallback, useEffect } from "react";
import { createPortal } from "react-dom";
import { normalizeCryptoSymbol } from "@/lib/nowpayments";
import { MIN_CRYPTO_COIN_PURCHASE_CENTS } from "@/lib/wallet.constants";
import { useWallet } from "@/lib/hooks/use-wallet";
import type {
  CoinPackage,
  Transactions,
  TransactionType,
  WalletBalance,
} from "@/lib/types";

// ─── Theme ────────────────────────────────────────────────────────────────────
const P = "#ef3976";
const V = "#7c3aed";
const GRAD = `linear-gradient(135deg, ${V} 0%, ${P} 100%)`;
const CARD = "#121222";
const SURF = "#0c0c18";
const BORDER = "rgba(124,58,237,0.10)";
const BORDER_STRONG = "rgba(124,58,237,0.20)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";
const MUTED_STRONG = "rgba(232,228,240,0.72)";

// ─── Styles ───────────────────────────────────────────────────────────────────
const WALLET_STYLES = `
  @keyframes wFadeUp {
    from { opacity: 0; transform: translateY(14px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes wFadeIn { from { opacity: 0; } to { opacity: 1; } }
  @keyframes wPopIn {
    from { opacity: 0; transform: scale(0.95) translateY(8px); }
    to   { opacity: 1; transform: scale(1) translateY(0); }
  }
  @keyframes wSweep {
    0%   { transform: translateX(-130%); }
    100% { transform: translateX(230%); }
  }
  @keyframes wShimmer {
    0%   { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  @keyframes wPulse {
    0%, 100% { opacity: 1; }
    50%      { opacity: 0.4; }
  }
  @keyframes wFloat {
    0%, 100% { transform: translateY(0); }
    50%      { transform: translateY(-6px); }
  }
  @keyframes wToastIn {
    from { opacity: 0; transform: translateY(16px) scale(0.96); }
    to   { opacity: 1; transform: translateY(0) scale(1); }
  }

  .w-card {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .w-card:hover {
    transform: translateY(-3px);
    border-color: rgba(124,58,237,0.28) !important;
    box-shadow: 0 16px 40px rgba(0,0,0,0.3);
  }

  .w-btn {
    position: relative;
    overflow: hidden;
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .w-btn::after {
    content: '';
    position: absolute;
    top: 0; left: -100%;
    width: 100%; height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.16), transparent);
  }
  .w-btn:hover::after { animation: wSweep 0.7s ease forwards; }
  .w-btn:hover { transform: translateY(-1px); filter: brightness(1.06); }
  .w-btn:active { transform: translateY(0) scale(0.97); }
  .w-btn:disabled { transform: none; filter: none; }
  .w-btn:disabled::after { display: none; }

  .w-btn-ghost:hover {
    background: rgba(124,58,237,0.1) !important;
    border-color: rgba(124,58,237,0.35) !important;
    color: #e8e4f0 !important;
  }

  .w-input {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .w-input:focus {
    border-color: rgba(124,58,237,0.45) !important;
    box-shadow: 0 0 0 3px rgba(124,58,237,0.08);
    background: rgba(255,255,255,0.05) !important;
  }
  .w-input::placeholder { color: rgba(232,228,240,0.28); }

  .w-tx {
    transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .w-tx:hover {
    background: rgba(124,58,237,0.04);
    transform: translateX(2px);
  }

  .w-tab {
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .w-tab:hover {
    color: rgba(232,228,240,0.85);
    background: rgba(124,58,237,0.06);
  }
  .w-tab:active { transform: scale(0.97); }

  .w-method {
    transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .w-method:hover { transform: translateY(-1px); }
  .w-method:active { transform: scale(0.97); }

  .w-hero-sheen {
    position: absolute;
    top: 0; bottom: 0;
    width: 40%;
    background: linear-gradient(100deg, transparent, rgba(255,255,255,0.05), transparent);
    animation: wSweep 6s ease-in-out infinite;
    pointer-events: none;
  }

  .w-skeleton {
    background: linear-gradient(90deg, rgba(124,58,237,0.05) 25%, rgba(124,58,237,0.10) 50%, rgba(124,58,237,0.05) 75%);
    background-size: 200% 100%;
    animation: wShimmer 1.6s ease-in-out infinite;
  }
`;

function cn(...c: (string | boolean | undefined | null)[]) {
  return c.filter(Boolean).join(" ");
}

function fmt(cents: number) {
  return `$${(cents / 100).toFixed(2)}`;
}

// ─── Count-up hook ────────────────────────────────────────────────────────────
function useCountUp(target: number, duration = 900): number {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let raf: number;
    const start = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(target * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

// ─── Transaction icon + colour ────────────────────────────────────────────────
const TX_META: Record<TransactionType, { icon: string; color: string; label: string }> = {
  deposit:         { icon: "💳", color: "#4ade80", label: "Deposit" },
  withdrawal:      { icon: "🏦", color: P,         label: "Withdrawal" },
  subscription:    { icon: "⭐", color: "#38bdf8", label: "Subscription" },
  tip:             { icon: "💝", color: "#f472b6", label: "Tip" },
  ppv:             { icon: "🎬", color: "#a78bfa", label: "PPV Purchase" },
  coin_purchase:   { icon: "💰", color: "#fbbf24", label: "Coin Purchase" },
  coin_spend:      { icon: "🛍️", color: P,        label: "Coin Spend" },
  coin_earn:       { icon: "⚡", color: "#fbbf24", label: "Coins Earned" },
  refund:          { icon: "↩️", color: "#4ade80", label: "Refund" },
  creator_earning: { icon: "💵", color: "#4ade80", label: "Earning" },
  platform_fee:    { icon: "🏛️", color: "#94a3b8", label: "Platform Fee" },
  crypto_deposit:  { icon: "₿",  color: "#fb923c", label: "Crypto Deposit" },
};

// ─── Crypto currencies ────────────────────────────────────────────────────────
const CRYPTOS = [
  { id: "BTC",  label: "Bitcoin",  icon: "₿", color: "#fb923c" },
  { id: "ETH",  label: "Ethereum", icon: "Ξ", color: "#a78bfa" },
  { id: "USDT", label: "Tether",   icon: "₮", color: "#4ade80" },
  { id: "USDC", label: "USD Coin", icon: "◎", color: "#38bdf8" },
  { id: "LTC",  label: "Litecoin", icon: "Ł", color: "#94a3b8" },
];

// ─── Shared input ─────────────────────────────────────────────────────────────
function Input({ label, value, onChange, type = "text", placeholder = "", prefix }: {
  label: string; value: string; onChange: (v: string) => void;
  type?: string; placeholder?: string; prefix?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: MUTED }}>
        {label}
      </label>
      <div
        className="flex items-center rounded-xl border overflow-hidden"
        style={{ borderColor: BORDER_STRONG, background: "rgba(255,255,255,0.03)" }}
      >
        {prefix && (
          <span className="px-3 text-[13px] font-bold border-r" style={{ color: MUTED, borderColor: BORDER }}>
            {prefix}
          </span>
        )}
        <input
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-input flex-1 px-3 py-2.5 text-[13px] bg-transparent outline-none"
          style={{ color: TEXT, fontFamily: "inherit" }}
        />
      </div>
    </div>
  );
}

// ─── Grad button ──────────────────────────────────────────────────────────────
function GradBtn({ children, onClick, disabled, variant = "primary", size = "md", className }: {
  children: React.ReactNode; onClick?: () => void; disabled?: boolean;
  variant?: "primary" | "ghost" | "danger"; size?: "sm" | "md"; className?: string;
}) {
  const styles = {
    primary: { background: GRAD, color: "#fff", border: "none", boxShadow: "0 4px 16px rgba(124,58,237,0.3)" },
    ghost:   { background: "rgba(124,58,237,0.08)", color: MUTED_STRONG, border: `1px solid ${BORDER_STRONG}` },
    danger:  { background: "rgba(239,57,118,0.1)", color: P, border: "1px solid rgba(239,57,118,0.3)" },
  };
  const sizes = { sm: "px-3 py-1.5 text-[11px]", md: "px-5 py-2.5 text-[12px]" };
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "w-btn rounded-xl font-bold flex items-center justify-center gap-2",
        variant === "ghost" && "w-btn-ghost",
        sizes[size],
        disabled && "opacity-50 cursor-not-allowed",
        className
      )}
      style={{ ...(styles[variant] as any), cursor: disabled ? "not-allowed" : "pointer" }}
    >
      {children}
    </button>
  );
}

// ─── Balance hero ─────────────────────────────────────────────────────────────
function BalanceHero({ balance, onDeposit, onWithdraw }: {
  balance: WalletBalance;
  onDeposit: () => void;
  onWithdraw: () => void;
}) {
  const animated = useCountUp(balance.usdBalance, 1100);

  return (
    <div
      className="w-card relative overflow-hidden rounded-3xl border p-6"
      style={{
        background: "linear-gradient(135deg, rgba(124,58,237,0.14) 0%, rgba(239,57,118,0.08) 100%)",
        borderColor: BORDER_STRONG,
        animation: "wFadeUp 0.5s ease both",
      }}
    >
      <div className="w-hero-sheen" />
      <div
        className="pointer-events-none absolute -right-12 -top-12 size-56 rounded-full"
        style={{ background: "radial-gradient(circle, rgba(124,58,237,0.14) 0%, transparent 70%)" }}
      />

      <div className="relative z-10">
        <p className="mb-2.5 text-[10px] font-bold uppercase tracking-[0.18em]" style={{ color: MUTED }}>
          Available Balance
        </p>
        <p className="text-[42px] font-extrabold leading-none tracking-tight tabular-nums" style={{ color: TEXT }}>
          {fmt(animated)}
        </p>

        {balance.pendingBalance > 0 && (
          <p className="mt-2.5 flex items-center gap-1.5 text-[12px]" style={{ color: MUTED }}>
            <span className="size-1.5 rounded-full" style={{ background: "#fbbf24", animation: "wPulse 2s ease-in-out infinite" }} />
            + {fmt(balance.pendingBalance)} pending
          </p>
        )}

        {/* Coin balance chip */}
        <div className="mb-6 mt-4 flex items-center gap-2">
          <div
            className="flex items-center gap-1.5 rounded-full border px-3 py-1.5"
            style={{ background: "rgba(251,191,36,0.08)", borderColor: "rgba(251,191,36,0.25)" }}
          >
            <span className="text-[14px]">💰</span>
            <span className="text-[13px] font-extrabold tabular-nums" style={{ color: TEXT }}>
              {balance.coinsBalance.toLocaleString()}
            </span>
            <span className="text-[10px] font-bold" style={{ color: "rgba(251,191,36,0.75)" }}>coins</span>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={onDeposit}
            className="w-btn flex-1 rounded-xl py-3 text-[12px] font-bold text-white"
            style={{ background: GRAD, boxShadow: "0 6px 18px rgba(124,58,237,0.3)", border: "none", cursor: "pointer" }}
          >
            ＋ Add Funds
          </button>
          <button
            onClick={onWithdraw}
            className="w-btn w-btn-ghost flex-1 rounded-xl py-3 text-[12px] font-bold"
            style={{ background: "rgba(255,255,255,0.03)", border: `1px solid ${BORDER_STRONG}`, color: MUTED_STRONG, cursor: "pointer" }}
          >
            ↑ Withdraw
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Stats row ────────────────────────────────────────────────────────────────
function StatCard({ label, cents, icon, color, index }: {
  label: string; cents: number; icon: string; color: string; index: number;
}) {
  const n = useCountUp(cents);
  return (
    <div
      className="w-card rounded-2xl border p-4"
      style={{
        background: "rgba(255,255,255,0.02)",
        borderColor: BORDER,
        animation: `wFadeUp 0.5s ease ${index * 0.06}s both`,
      }}
    >
      <div className="mb-2 flex items-center gap-1.5">
        <span
          className="flex size-7 items-center justify-center rounded-lg border text-[13px]"
          style={{ background: `${color}0c`, borderColor: `${color}1e` }}
        >
          {icon}
        </span>
        <span className="text-[9px] font-bold uppercase tracking-[0.16em]" style={{ color: MUTED }}>
          {label}
        </span>
      </div>
      <p className="text-[18px] font-extrabold leading-none tabular-nums" style={{ color }}>
        {fmt(n)}
      </p>
    </div>
  );
}

function StatsRow({ balance }: { balance: WalletBalance }) {
  const stats = [
    { label: "Total Deposited", cents: balance.lifetimeDeposited, icon: "📥", color: "#4ade80" },
    { label: "Total Spent",     cents: balance.lifetimeSpent,     icon: "🛍️", color: P },
    { label: "Total Earned",    cents: balance.lifetimeEarned,    icon: "💵", color: "#38bdf8" },
    { label: "Total Withdrawn", cents: balance.lifetimeWithdrawn, icon: "🏦", color: "#a78bfa" },
  ];
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {stats.map((s, i) => (
        <StatCard key={s.label} label={s.label} cents={s.cents} icon={s.icon} color={s.color} index={i} />
      ))}
    </div>
  );
}

// ─── Coin package card ────────────────────────────────────────────────────────
function CoinPackageCard({ pkg, onBuy, isActing, usdBalance, index }: {
  pkg: CoinPackage;
  onBuy: (pkg: CoinPackage, method: "usd_balance" | "crypto") => void;
  isActing: boolean;
  usdBalance: number;
  index: number;
}) {
  const canAffordUsd = usdBalance >= pkg.priceCents;
  const canPayWithCrypto = pkg.priceCents > MIN_CRYPTO_COIN_PURCHASE_CENTS;
  return (
    <div
      className="w-card relative flex flex-col overflow-hidden rounded-2xl border"
      style={{
        background: pkg.isBestValue ? `linear-gradient(160deg, rgba(251,191,36,0.10), ${CARD})` : CARD,
        borderColor: pkg.isMostPopular ? `${V}60` : pkg.isBestValue ? "rgba(251,191,36,0.4)" : BORDER,
        boxShadow: pkg.isMostPopular ? "0 0 20px rgba(124,58,237,0.2)" : "none",
        animation: `wFadeUp 0.5s ease ${Math.min(index, 6) * 0.06}s both`,
      }}
    >
      {/* Top badge */}
      {(pkg.isMostPopular || pkg.isBestValue) && (
        <div className="absolute left-0 right-0 top-0 flex justify-center">
          <span
            className="rounded-b-lg px-3 py-1 text-[8px] font-bold uppercase tracking-[0.14em] text-white"
            style={{ background: pkg.isMostPopular ? GRAD : "rgba(251,191,36,0.85)" }}
          >
            {pkg.isMostPopular ? "⭐ Most Popular" : "💎 Best Value"}
          </span>
        </div>
      )}

      <div className="flex flex-col gap-3 p-4 pt-6">
        {/* Coin amount */}
        <div className="flex items-center gap-2">
          <span className="text-[22px]">💰</span>
          <div>
            <p className="text-[18px] font-extrabold leading-none tabular-nums" style={{ color: TEXT }}>
              {pkg.coins.toLocaleString()}
            </p>
            {pkg.bonusCoins > 0 && (
              <p className="mt-0.5 text-[10px] font-bold" style={{ color: "#fbbf24" }}>
                + {pkg.bonusCoins.toLocaleString()} bonus
              </p>
            )}
          </div>
        </div>

        {pkg.bonusCoins > 0 && (
          <div
            className="rounded-lg px-2 py-1 text-center text-[10px] font-bold"
            style={{ background: "rgba(251,191,36,0.1)", color: "#fbbf24" }}
          >
            {pkg.totalCoins.toLocaleString()} total coins
          </div>
        )}

        {/* Price */}
        <p className="text-[20px] font-extrabold tabular-nums" style={{ color: TEXT }}>
          {fmt(pkg.priceCents)}
        </p>

        {/* Buy with USD balance */}
        <button
          onClick={() => onBuy(pkg, "usd_balance")}
          disabled={isActing || !canAffordUsd}
          className="w-btn w-full rounded-xl py-2 text-[11px] font-bold text-white"
          style={{
            background: canAffordUsd ? GRAD : "rgba(124,58,237,0.12)",
            color: canAffordUsd ? "#fff" : "rgba(232,228,240,0.35)",
            opacity: isActing ? 0.6 : 1,
            border: "none",
            cursor: isActing || !canAffordUsd ? "not-allowed" : "pointer",
          }}
        >
          {canAffordUsd ? "Buy with Balance" : `Need ${fmt(pkg.priceCents - usdBalance)} more`}
        </button>

        {/* Buy with crypto */}
        <button
          onClick={() => onBuy(pkg, "crypto")}
          disabled={isActing || !canPayWithCrypto}
          title={canPayWithCrypto ? undefined : "Crypto payments are available on purchases over $20.00"}
          className="w-btn w-full rounded-xl border py-2 text-[11px] font-bold"
          style={{
            background: canPayWithCrypto ? "rgba(251,152,36,0.08)" : "rgba(232,228,240,0.04)",
            borderColor: canPayWithCrypto ? "rgba(251,152,36,0.3)" : "rgba(232,228,240,0.12)",
            color: canPayWithCrypto ? "#fb923c" : "rgba(232,228,240,0.35)",
            opacity: isActing ? 0.6 : 1,
            cursor: isActing || !canPayWithCrypto ? "not-allowed" : "pointer",
          }}
        >
          ₿ Pay with Crypto
        </button>
        {!canPayWithCrypto && (
          <p className="text-center text-[9px]" style={{ color: MUTED }}>
            Available on purchases over $20.00
          </p>
        )}
      </div>
    </div>
  );
}

// ─── Transaction row ──────────────────────────────────────────────────────────
function TxRow({ tx, index }: { tx: Transactions; index: number }) {
  const meta = TX_META[tx.type] ?? { icon: "💳", color: "#94a3b8", label: tx.type };
  const isCredit = ["deposit", "refund", "creator_earning", "coin_earn", "crypto_deposit"].includes(tx.type);
  const isCoins = tx.currency === "coins";
  const date = new Date(tx.createdAt).toLocaleDateString("en-US", {
    month: "short", day: "numeric", hour: "2-digit", minute: "2-digit",
  });
  const statusColors: Record<string, string> = {
    completed: "#4ade80", pending: "#fbbf24", failed: P, refunded: "#94a3b8",
  };

  return (
    <div
      className="w-tx flex items-center gap-3 border-b px-2 py-3"
      style={{
        borderColor: "rgba(124,58,237,0.08)",
        animation: `wFadeUp 0.4s ease ${Math.min(index, 10) * 0.03}s both`,
      }}
    >
      <div
        className="size-9 flex-shrink-0 rounded-xl flex items-center justify-center text-[16px]"
        style={{ background: meta.color + "15" }}
      >
        {meta.icon}
      </div>

      <div className="flex-1 min-w-0">
        <p className="truncate text-[12px] font-bold" style={{ color: TEXT }}>{tx.description}</p>
        <div className="mt-0.5 flex items-center gap-2">
          <span className="text-[9px] font-bold uppercase tracking-wider tabular-nums" style={{ color: "rgba(232,228,240,0.35)" }}>
            {date}
          </span>
          <span
            className="rounded-full px-1.5 py-px text-[9px] font-bold uppercase"
            style={{ background: statusColors[tx.status] + "20", color: statusColors[tx.status] }}
          >
            {tx.status}
          </span>
        </div>
      </div>

      <p className="flex-shrink-0 text-[13px] font-extrabold tabular-nums" style={{ color: isCredit ? "#4ade80" : P }}>
        {isCredit ? "+" : "-"}
        {isCoins ? `${tx.coinsAmount.toLocaleString()} 💰` : fmt(tx.amountCents)}
      </p>
    </div>
  );
}
// ─── Portal modal shell — escapes transformed ancestors so it's always viewport-centered ───
function ModalShell({ onClose, children }: {
  onClose: () => void;
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);

  // Escape to close + lock body scroll (centralized for all modals)
  useEffect(() => {
    const handler = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("keydown", handler);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handler);
      document.body.style.overflow = "";
    };
  }, [onClose]);

  if (!mounted || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{
        background: "rgba(0,0,0,0.85)",
        backdropFilter: "blur(12px)",
        animation: "wFadeIn 0.2s ease both",
      }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {children}
    </div>,
    document.body
  );
}
// ─── Crypto payment modal ─────────────────────────────────────────────────────
function CryptoModal({ address, amount, currency, expiresAt, onClose }: {
  address: string; amount: string; currency: string;
  expiresAt?: string; onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const copy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const displayCurrency = normalizeCryptoSymbol(currency) || "USDT";
  const crypto = CRYPTOS.find((c) => c.id === displayCurrency) ?? CRYPTOS[2];

  return (
    <ModalShell onClose={onClose}>
      <div
        className="w-full max-w-sm overflow-hidden rounded-2xl border"
        style={{ background: CARD, borderColor: crypto.color + "40", boxShadow: "0 24px 60px rgba(0,0,0,0.55)", animation: "wPopIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) both" }}
      >
        <div className="h-[3px]" style={{ background: `linear-gradient(90deg, ${crypto.color}, ${P})` }} />

        <div className="flex flex-col gap-4 p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-[16px] font-extrabold tracking-tight" style={{ color: TEXT }}>
              Pay with {crypto.label}
            </h3>
            <button
              onClick={onClose}
              className="w-btn flex size-8 items-center justify-center rounded-xl text-[12px]"
              style={{ background: "rgba(255,255,255,0.04)", color: MUTED, border: `1px solid ${BORDER}`, cursor: "pointer" }}
            >
              ✕
            </button>
          </div>

          {/* Amount */}
          <div
            className="rounded-xl border p-4 text-center"
            style={{ background: crypto.color + "10", borderColor: crypto.color + "30" }}
          >
            <p className="mb-1 text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: MUTED }}>
              Send Exactly
            </p>
            <p className="text-[28px] font-extrabold tabular-nums" style={{ color: crypto.color }}>
              {amount} <span className="text-[16px]">{displayCurrency}</span>
            </p>
          </div>

          {/* Address */}
          <div>
            <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(232,228,240,0.35)" }}>
              To This Address
            </p>
            <div
              className="flex items-center gap-2 rounded-xl border p-3"
              style={{ background: "rgba(255,255,255,0.03)", borderColor: BORDER_STRONG }}
            >
              <p className="flex-1 break-all font-mono text-[11px] leading-relaxed" style={{ color: TEXT }}>
                {address}
              </p>
              <button
                onClick={() => copy(address)}
                className="w-btn flex-shrink-0 rounded-lg border px-2.5 py-1.5 text-[10px] font-bold"
                style={{
                  background: copied ? "rgba(34,197,94,0.15)" : "rgba(124,58,237,0.1)",
                  borderColor: copied ? "rgba(34,197,94,0.3)" : BORDER_STRONG,
                  color: copied ? "#4ade80" : V,
                  cursor: "pointer",
                }}
              >
                {copied ? "✓ Copied" : "Copy"}
              </button>
            </div>
          </div>

          {/* Warning */}
          <div
            className="flex items-start gap-2 rounded-xl border px-3 py-2.5"
            style={{ background: "rgba(251,191,36,0.06)", borderColor: "rgba(251,191,36,0.2)" }}
          >
            <span className="mt-0.5 flex-shrink-0 text-[14px]">⚠️</span>
            <p className="text-[10px] leading-relaxed" style={{ color: MUTED_STRONG }}>
              Send the exact amount shown. Your balance will be credited automatically after network confirmation.
              {expiresAt && ` Invoice expires at ${new Date(expiresAt).toLocaleTimeString()}.`}
            </p>
          </div>

          <GradBtn onClick={onClose} variant="ghost" className="w-full">
            I&apos;ve sent the payment
          </GradBtn>
        </div>
      </div>
    </ModalShell>
  );
}

// ─── Deposit modal ────────────────────────────────────────────────────────────
function DepositModal({ onDeposit, isActing, onClose }: {
  onDeposit: (amountCents: number) => void;
  isActing: boolean; onClose: () => void;
}) {
  const [amount, setAmount] = useState("20.00");
  const amountCents = Math.round(parseFloat(amount || "0") * 100);
  const valid = amountCents >= 100;

  return (
    <ModalShell onClose={onClose}>
      <div
        className="w-full max-w-sm overflow-hidden rounded-2xl border"
        style={{ background: CARD, borderColor: BORDER_STRONG, boxShadow: "0 24px 60px rgba(0,0,0,0.55)", animation: "wPopIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) both" }}
      >
        <div className="h-[3px]" style={{ background: GRAD }} />

        <div className="flex flex-col gap-4 p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-[16px] font-extrabold tracking-tight" style={{ color: TEXT }}>Add Funds</h3>
            <button
              onClick={onClose}
              className="w-btn flex size-8 items-center justify-center rounded-xl text-[12px]"
              style={{ background: "rgba(255,255,255,0.04)", color: MUTED, border: `1px solid ${BORDER}`, cursor: "pointer" }}
            >
              ✕
            </button>
          </div>

          <Input label="Amount (USD)" value={amount} onChange={setAmount} type="number" placeholder="20.00" prefix="$" />

          <div
            className="flex items-center gap-2 rounded-xl border px-3 py-2.5"
            style={{ background: "rgba(124,58,237,0.06)", borderColor: BORDER }}
          >
            <span className="text-[14px]">🔒</span>
            <p className="text-[10px] leading-relaxed" style={{ color: MUTED }}>
              You&apos;ll choose the crypto and complete the payment on the NowPayments page.
            </p>
          </div>

          <div className="flex gap-3 pt-1">
            <GradBtn variant="ghost" onClick={onClose} className="flex-1">Cancel</GradBtn>
            <GradBtn onClick={() => onDeposit(amountCents)} disabled={!valid || isActing} className="flex-1">
              {isActing ? "Processing…" : "Continue to Payment"}
            </GradBtn>
          </div>
        </div>
      </div>
    </ModalShell>
  );
}

// ─── Withdraw modal ───────────────────────────────────────────────────────────
function WithdrawModal({ balance, onWithdraw, isActing, onClose }: {
  balance: number;
  onWithdraw: (amountCents: number, method: "bank" | "crypto", details: any) => void;
  isActing: boolean; onClose: () => void;
}) {
  const [amount, setAmount]         = useState("20.00");
  const [method, setMethod]         = useState<"bank" | "crypto">("bank");
  const [accountName, setName]      = useState("");
  const [accountNumber, setAcct]    = useState("");
  const [routing, setRouting]       = useState("");
  const [cryptoAddr, setCryptoAddr] = useState("");
  const [cryptoCurr, setCryptoCurr] = useState("USDT");

  const amountCents = Math.round(parseFloat(amount || "0") * 100);
  const valid = amountCents >= 2000 && amountCents <= balance;

  const submit = () => {
    const details = method === "bank"
      ? { bankDetails: { accountName, accountNumber, routingNumber: routing } }
      : { cryptoAddress: cryptoAddr, cryptoCurrency: cryptoCurr };
    onWithdraw(amountCents, method, details);
  };

  return (
    <ModalShell onClose={onClose}>
      <div
        className="flex max-h-[88vh] w-full max-w-sm flex-col overflow-hidden rounded-2xl border"
        style={{ background: CARD, borderColor: BORDER_STRONG, boxShadow: "0 24px 60px rgba(0,0,0,0.55)", animation: "wPopIn 0.3s cubic-bezier(0.16, 1, 0.3, 1) both" }}
      >
        <div className="h-[3px] flex-shrink-0" style={{ background: GRAD }} />

        <div className="flex flex-shrink-0 items-center justify-between px-6 pb-4 pt-5">
          <h3 className="text-[16px] font-extrabold tracking-tight" style={{ color: TEXT }}>Withdraw Funds</h3>
          <button
            onClick={onClose}
            className="w-btn flex size-8 items-center justify-center rounded-xl text-[12px]"
            style={{ background: "rgba(255,255,255,0.04)", color: MUTED, border: `1px solid ${BORDER}`, cursor: "pointer" }}
          >
            ✕
          </button>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 pb-6">
          <div className="rounded-xl border px-4 py-3" style={{ background: "rgba(124,58,237,0.06)", borderColor: BORDER }}>
            <p className="mb-0.5 text-[9px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(232,228,240,0.35)" }}>
              Available
            </p>
            <p className="text-[18px] font-extrabold tabular-nums" style={{ color: TEXT }}>{fmt(balance)}</p>
          </div>

          <Input label="Amount (min $20)" value={amount} onChange={setAmount} type="number" prefix="$" />

          {/* Method */}
          <div className="grid grid-cols-2 gap-2">
            {(["bank", "crypto"] as const).map((m) => (
              <button
                key={m}
                onClick={() => setMethod(m)}
                className="w-method rounded-xl border py-2.5 text-[12px] font-bold"
                style={method === m
                  ? { background: "rgba(124,58,237,0.15)", borderColor: V, color: TEXT, cursor: "pointer" }
                  : { background: "rgba(255,255,255,0.02)", borderColor: BORDER_STRONG, color: MUTED, cursor: "pointer" }}
              >
                {m === "bank" ? "🏦 Bank Transfer" : "₿ Crypto"}
              </button>
            ))}
          </div>

          {method === "bank" && (
            <div className="flex flex-col gap-2.5">
              <Input label="Account Name" value={accountName} onChange={setName} />
              <Input label="Account Number" value={accountNumber} onChange={setAcct} />
              <Input label="Routing Number" value={routing} onChange={setRouting} />
            </div>
          )}

          {method === "crypto" && (
            <div className="flex flex-col gap-3">
              <div className="grid grid-cols-5 gap-1.5">
                {CRYPTOS.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setCryptoCurr(c.id)}
                    className="w-method flex flex-col items-center gap-1 rounded-xl border px-1 py-2"
                    style={cryptoCurr === c.id
                      ? { background: c.color + "15", borderColor: c.color + "50", cursor: "pointer" }
                      : { background: "rgba(255,255,255,0.02)", borderColor: BORDER, cursor: "pointer" }}
                  >
                    <span className="text-[14px] font-extrabold" style={{ color: c.color }}>{c.icon}</span>
                    <span className="text-[8px] font-bold" style={{ color: MUTED }}>{c.id}</span>
                  </button>
                ))}
              </div>
              <Input
                label="Your Wallet Address"
                value={cryptoAddr}
                onChange={setCryptoAddr}
                placeholder={`Your ${cryptoCurr} address`}
              />
            </div>
          )}

          <p className="text-center text-[9px]" style={{ color: "rgba(232,228,240,0.3)" }}>
            {method === "bank" ? "3–5 business days" : "10–30 minutes"} · Minimum $20
          </p>
        </div>

        <div className="flex flex-shrink-0 gap-3 border-t px-6 py-4" style={{ borderColor: BORDER, background: SURF }}>
          <GradBtn variant="ghost" onClick={onClose} className="flex-1">Cancel</GradBtn>
          <GradBtn onClick={submit} disabled={!valid || isActing} className="flex-1">
            {isActing ? "Processing…" : "Submit Withdrawal"}
          </GradBtn>
        </div>
      </div>
    </ModalShell>
  );
}

// ─── Buy coins section ────────────────────────────────────────────────────────
function BuyCoinsSection({ packages, balance, onBuy, isActing }: {
  packages: CoinPackage[];
  balance: number;
  onBuy: (pkg: CoinPackage, method: "usd_balance" | "crypto") => void;
  isActing: boolean;
}) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <span className="flex size-8 items-center justify-center rounded-xl border text-[14px]" style={{ background: "rgba(251,191,36,0.08)", borderColor: "rgba(251,191,36,0.2)" }}>
          💰
        </span>
        <h3 className="text-[14px] font-extrabold tracking-tight" style={{ color: TEXT }}>Buy Coins</h3>
        <div className="flex-1 h-px" style={{ background: BORDER }} />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {packages.map((pkg, i) => (
          <CoinPackageCard key={pkg.id} pkg={pkg} onBuy={onBuy} isActing={isActing} usdBalance={balance} index={i} />
        ))}
      </div>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
type WalletTab = "overview" | "buy-coins" | "history";

export default function WalletDashboard() {
  const {
    balance, transactions, packages, isLoading, isActing, error,
    deposit, withdraw, buyCoins, loadMoreTransactions, hasMoreTransactions, clearError,
  } = useWallet();

  const [activeTab, setActiveTab]       = useState<WalletTab>("overview");
  const [showDeposit, setShowDeposit]   = useState(false);
  const [showWithdraw, setShowWithdraw] = useState(false);
  const [cryptoModal, setCryptoModal]   = useState<{ address: string; amount: string; currency: string; expiresAt?: string } | null>(null);
  const [successMsg, setSuccessMsg]     = useState<string | null>(null);

  const handleDeposit = useCallback(async (amountCents: number) => {
    const result = await deposit({ amountCents, method: "card" });
    if (!result) return;
    setShowDeposit(false);
    if (result.checkoutUrl) {
      window.location.assign(result.checkoutUrl);
      return;
    }
    if (result.cryptoAddress) {
      setSuccessMsg("Payment setup did not return a hosted checkout page. Please try again.");
      setTimeout(() => setSuccessMsg(null), 5000);
      return;
    }
  }, [deposit]);

  const handleWithdraw = useCallback(async (amountCents: number, method: "bank" | "crypto", details: any) => {
    const result = await withdraw({ amountCents, method, ...details });
    if (!result) return;
    setShowWithdraw(false);
    setSuccessMsg(result.message);
    setTimeout(() => setSuccessMsg(null), 5000);
  }, [withdraw]);

  const handleBuyCoins = useCallback(async (pkg: CoinPackage, method: "usd_balance" | "crypto") => {
    if (method === "crypto") {
      const result = await buyCoins({ packageId: pkg.id, method: "crypto", cryptoCurrency: "USDT" });
      if (result?.checkoutUrl) {
        window.location.assign(result.checkoutUrl);
      } else if (result?.cryptoAddress) {
        setCryptoModal({
          address: result.cryptoAddress,
          amount: result.cryptoAmount ?? "",
          currency: result.cryptoCurrency ?? "",
          expiresAt: result.expiresAt,
        });
      } else if (result) {
        setSuccessMsg("Crypto checkout could not be started. Please try again.");
        setTimeout(() => setSuccessMsg(null), 5000);
      }
    } else {
      const result = await buyCoins({ packageId: pkg.id, method: "usd_balance" });
      if (result?.success && result.coinsAdded !== undefined) {
        setSuccessMsg(`${result.coinsAdded.toLocaleString()} coins added to your account! 🎉`);
        setTimeout(() => setSuccessMsg(null), 4000);
      }
    }
  }, [buyCoins]);

  const TABS: { id: WalletTab; label: string; icon: string }[] = [
    { id: "overview",  label: "Overview",  icon: "💳" },
    { id: "buy-coins", label: "Buy Coins", icon: "💰" },
    { id: "history",   label: "History",   icon: "📜" },
  ];

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">
        <style>{WALLET_STYLES}</style>
        <div className="w-skeleton h-44 rounded-3xl" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="w-skeleton h-20 rounded-2xl" />
          ))}
        </div>
        <div className="w-skeleton h-40 rounded-2xl" />
      </div>
    );
  }

  return (
    <div
      className="mx-auto flex w-full max-w-4xl flex-col gap-6 pb-8"
      style={{ fontFamily: "'Inter', 'Be Vietnam Pro', sans-serif", color: TEXT }}
    >
      <style>{WALLET_STYLES}</style>

      
     {/* Success toast */}
{successMsg && createPortal(
  <div
    className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl border px-5 py-3"
    style={{
      background: CARD,
      borderColor: "rgba(34,197,94,0.4)",
      boxShadow: "0 8px 40px rgba(34,197,94,0.15)",
      animation: "wToastIn 0.4s cubic-bezier(0.16, 1, 0.3, 1) both",
    }}
  >
    <span className="flex size-8 items-center justify-center rounded-xl text-[15px]" style={{ background: "rgba(34,197,94,0.12)", border: "1px solid rgba(34,197,94,0.25)" }}>
      ✅
    </span>
    <p className="text-[12px] font-bold" style={{ color: TEXT }}>{successMsg}</p>
      </div>,
      document.body   // ← ✅ the missing "container" argument
    )}

      {/* Error */}
      {error && (
        <div
          className="flex items-center gap-3 rounded-xl border px-4 py-3"
          style={{ background: "rgba(239,57,118,0.07)", borderColor: "rgba(239,57,118,0.3)", animation: "wFadeUp 0.3s ease both" }}
        >
          <span className="flex size-8 flex-shrink-0 items-center justify-center rounded-xl border text-[14px]" style={{ background: "rgba(239,57,118,0.08)", borderColor: "rgba(239,57,118,0.2)" }}>
            ⚠️
          </span>
          <p className="flex-1 text-[12px] font-bold" style={{ color: P }}>{error}</p>
          <button
            onClick={clearError}
            className="w-btn flex size-7 items-center justify-center rounded-lg text-[11px]"
            style={{ background: "rgba(255,255,255,0.04)", color: MUTED, border: "none", cursor: "pointer" }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Tab bar */}
      <div className="flex gap-1 border-b" style={{ borderColor: BORDER }}>
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="w-tab relative flex items-center gap-1.5 border-b-2 px-4 py-3 text-[12px] font-bold"
              style={isActive
                ? { color: "#a78bfa", borderColor: V, background: "rgba(124,58,237,0.06)", cursor: "pointer" }
                : { color: MUTED, borderColor: "transparent", cursor: "pointer" }}
            >
              <span className="text-[14px]">{tab.icon}</span>
              <span>{tab.label}</span>
              {isActive && (
                <span
                  className="absolute -bottom-px left-1/2 h-0.5 w-6 -translate-x-1/2 rounded-full"
                  style={{ background: GRAD, boxShadow: "0 0 8px rgba(124,58,237,0.6)" }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* ── Tab content (animated on switch) ── */}
      <div key={activeTab} style={{ animation: "wFadeUp 0.35s cubic-bezier(0.16, 1, 0.3, 1) both" }}>
        {/* ── Overview ── */}
        {activeTab === "overview" && balance && (
          <div className="flex flex-col gap-5">
            <BalanceHero
              balance={balance}
              onDeposit={() => setShowDeposit(true)}
              onWithdraw={() => setShowWithdraw(true)}
            />
            <StatsRow balance={balance} />

            {/* Recent transactions */}
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[13px] font-extrabold tracking-tight" style={{ color: TEXT }}>Recent Activity</h3>
                <button
                  onClick={() => setActiveTab("history")}
                  className="w-btn rounded-lg px-2 py-1 text-[11px] font-bold"
                  style={{ color: V, background: "none", border: "none", cursor: "pointer" }}
                >
                  View all →
                </button>
              </div>
              <div className="rounded-2xl border px-3 py-1" style={{ background: CARD, borderColor: BORDER }}>
                {transactions.length === 0 ? (
                  <div className="flex flex-col items-center gap-2.5 py-10 text-center">
                    <span className="text-3xl" style={{ animation: "wFloat 4s ease-in-out infinite" }}>📭</span>
                    <p className="text-[12px]" style={{ color: MUTED }}>No transactions yet</p>
                  </div>
                ) : (
                  transactions.slice(0, 5).map((tx, i) => <TxRow key={tx.id} tx={tx} index={i} />)
                )}
              </div>
            </div>

            {/* Quick buy coins */}
            {packages.length > 0 && (
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-[13px] font-extrabold tracking-tight" style={{ color: TEXT }}>Quick Buy Coins</h3>
                  <button
                    onClick={() => setActiveTab("buy-coins")}
                    className="w-btn rounded-lg px-2 py-1 text-[11px] font-bold"
                    style={{ color: V, background: "none", border: "none", cursor: "pointer" }}
                  >
                    See all packages →
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {packages.slice(0, 3).map((pkg, i) => (
                    <CoinPackageCard key={pkg.id} pkg={pkg} onBuy={handleBuyCoins} isActing={isActing} usdBalance={balance.usdBalance} index={i} />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ── Buy Coins ── */}
        {activeTab === "buy-coins" && balance && (
          <div className="flex flex-col gap-5">
            {/* Balance reminder */}
            <div
              className="flex items-center justify-between rounded-xl border px-4 py-3"
              style={{ background: "rgba(124,58,237,0.06)", borderColor: BORDER, animation: "wFadeUp 0.4s ease both" }}
            >
              <div>
                <p className="text-[9px] font-bold uppercase tracking-[0.16em]" style={{ color: "rgba(232,228,240,0.35)" }}>
                  Your Balance
                </p>
                <p className="text-[16px] font-extrabold tabular-nums" style={{ color: TEXT }}>{fmt(balance.usdBalance)}</p>
              </div>
              <GradBtn size="sm" onClick={() => setShowDeposit(true)}>+ Add Funds</GradBtn>
            </div>

            <BuyCoinsSection
              packages={packages}
              balance={balance.usdBalance}
              onBuy={handleBuyCoins}
              isActing={isActing}
            />

            {/* Earn coins note */}
            <div
              className="flex items-start gap-3 rounded-xl border p-4"
              style={{ background: "rgba(124,58,237,0.04)", borderColor: BORDER, animation: "wFadeUp 0.4s ease 0.1s both" }}
            >
              <span className="text-[20px]" style={{ animation: "wFloat 4s ease-in-out infinite" }}>💡</span>
              <div>
                <p className="text-[12px] font-extrabold" style={{ color: TEXT }}>Earn free coins</p>
                <p className="mt-0.5 text-[10px] leading-relaxed" style={{ color: MUTED }}>
                  Complete daily quests · Maintain your login streak · Refer friends · Participate in campaigns
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ── Transaction History ── */}
        {activeTab === "history" && (
          <div className="flex flex-col gap-4">
            <div className="rounded-2xl border px-3 py-1" style={{ background: CARD, borderColor: BORDER }}>
              {transactions.length === 0 ? (
                <div className="flex flex-col items-center gap-3 py-16 text-center">
                  <span className="text-4xl" style={{ animation: "wFloat 4s ease-in-out infinite" }}>📭</span>
                  <p className="text-[13px] font-bold" style={{ color: MUTED }}>No transactions yet</p>
                </div>
              ) : (
                <>
                  {transactions.map((tx, i) => <TxRow key={tx.id} tx={tx} index={i} />)}
                  {hasMoreTransactions && (
                    <div className="flex justify-center py-4">
                      <GradBtn size="sm" variant="ghost" onClick={loadMoreTransactions} disabled={isActing}>
                        {isActing ? "Loading…" : "Load more"}
                      </GradBtn>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {/* ── Modals ── */}
      {showDeposit && (
        <DepositModal onDeposit={handleDeposit} isActing={isActing} onClose={() => setShowDeposit(false)} />
      )}
      {showWithdraw && balance && (
        <WithdrawModal
          balance={balance.usdBalance}
          onWithdraw={handleWithdraw}
          isActing={isActing}
          onClose={() => setShowWithdraw(false)}
        />
      )}
      {cryptoModal && (
        <CryptoModal
          address={cryptoModal.address}
          amount={cryptoModal.amount}
          currency={cryptoModal.currency}
          expiresAt={cryptoModal.expiresAt}
          onClose={() => setCryptoModal(null)}
        />
      )}
    </div>
  );
}