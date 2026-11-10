"use client";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useShop } from "@/lib/hooks/user-shop";
import MysteryBoxOpener from "@/components/shop/MysteryBoxOpener";
import { MYSTERY_BOXES, type ShopItem, type ShopCategory, type ShopItemRarity } from "@/lib/types";
import { getTierFromXp } from "@/components/status/StatusModal";
import InventoryTab from "./InventoryTab";
import { FAN_PASS_VIP_PLANS } from "@/lib/fanpass-vip-pricing";

// ─── Theme ────────────────────────────────────────────────────────────────────
const P      = "#ef3976";
const V      = "#7c3aed";
const GRAD   = `linear-gradient(135deg, ${V} 0%, ${P} 100%)`;
const CARD   = "#1a1635";
const BORDER = "rgba(124,58,237,0.15)";
const TEXT   = "#f0eaff";
const MUTED  = "rgba(240,234,255,0.45)";
const VIP_PLAN_IDS: Record<string, (typeof FAN_PASS_VIP_PLANS)[number]["id"]> = {
  vip_pass_monthly: "monthly",
  vip_pass_3_months: "tri_monthly",
  vip_pass_yearly: "yearly",
};

// ─── ONE uniform grid for every item section (desktop = 4 columns) ───────────
const GRID_CLS = "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4";

// ─── Rarity config ────────────────────────────────────────────────────────────
const RARITY: Record<ShopItemRarity, { label: string; color: string; bg: string; border: string }> = {
  common:    { label: "Common",    color: "#94a3b8", bg: "rgba(148,163,184,0.08)", border: "rgba(148,163,184,0.2)"  },
  rare:      { label: "Rare",      color: "#38bdf8", bg: "rgba(56,189,248,0.08)",  border: "rgba(56,189,248,0.25)"  },
  epic:      { label: "Epic",      color: "#a78bfa", bg: "rgba(124,58,237,0.1)",   border: "rgba(124,58,237,0.3)"   },
  legendary: { label: "Legendary", color: "#fbbf24", bg: "rgba(251,191,36,0.08)",  border: "rgba(251,191,36,0.28)"  },
};

const TIER_OFFERS: Record<string, { title: string; subtitle: string; icon: string; color: string; bg: string; border: string }> = {
  bronze:   { title: "Starter Picks for You",   subtitle: "Great value items to kickstart your fan journey",           icon: "🥉", color: "#cd7f32", bg: "rgba(205,127,50,0.08)",  border: "rgba(205,127,50,0.25)"  },
  silver:   { title: "Silver Fan Picks",        subtitle: "Rare items and boosters matched to your Silver status",     icon: "🥈", color: "#94a3b8", bg: "rgba(148,163,184,0.08)", border: "rgba(148,163,184,0.25)" },
  gold:     { title: "Gold Exclusives for You", subtitle: "Premium selections curated for Gold Fans — 10% coin bonus", icon: "🥇", color: "#fbbf24", bg: "rgba(251,191,36,0.08)",  border: "rgba(251,191,36,0.28)"  },
  platinum: { title: "Platinum Specials",       subtitle: "Epic & Legendary items at your 20% platinum discount",      icon: "💎", color: "#38bdf8", bg: "rgba(56,189,248,0.08)",  border: "rgba(56,189,248,0.25)"  },
  diamond:  { title: "Diamond-Only Selections", subtitle: "Exclusive items and drops available only to Diamond Fans",  icon: "👑", color: "#a78bfa", bg: "rgba(167,139,250,0.1)",  border: "rgba(167,139,250,0.3)"  },
  legend:   { title: "Legend Tier — All Access", subtitle: "Every item, every drop — you have maximum access",         icon: "🔥", color: "#ef3976", bg: "rgba(239,57,118,0.08)",  border: "rgba(239,57,118,0.3)"   },
};

const TIER_MIN_RARITY: Record<string, ShopItemRarity[]> = {
  bronze:   ["common"],
  silver:   ["common", "rare"],
  gold:     ["rare", "epic"],
  platinum: ["epic", "legendary"],
  diamond:  ["epic", "legendary"],
  legend:   ["common", "rare", "epic", "legendary"],
};

// ─── Categories ───────────────────────────────────────────────────────────────
const CATEGORIES: { id: ShopCategory | "mystery_boxes" | "for_you" | "inventory"; label: string; icon: string }[] = [
  { id: "for_you",       label: "For You",       icon: "✨" },
  { id: "all",           label: "All",           icon: "🏪" },
  { id: "mystery_boxes", label: "Mystery Boxes", icon: "🎲" },
  { id: "vip",           label: "VIP",           icon: "💎" },
  { id: "boosters",      label: "Boosters",      icon: "⚡" },
  { id: "badges",        label: "Badges",        icon: "🏅" },
  { id: "gifts",         label: "Gifts",         icon: "🎁" },
  { id: "freezes",       label: "Freezes",       icon: "🛡️" },
  { id: "inventory",     label: "Inventory",     icon: "🎒" },
];

const NON_SHOP_CATS = ["mystery_boxes", "for_you", "inventory"];

// ─── Section label ────────────────────────────────────────────────────────────
function SectionLabel({ icon, label, count }: { icon: string; label: string; count?: number }) {
  return (
    <div className="flex items-center gap-2 mb-4">
      <span className="text-[13px]">{icon}</span>
      <h3 className="text-[11px] font-black uppercase tracking-[0.14em]" style={{ color: MUTED }}>{label}</h3>
      {count !== undefined && count > 0 && (
        <span className="rounded-full px-2 py-0.5 text-[9px] font-black tabular-nums" style={{ background: "rgba(124,58,237,0.12)", color: "#a78bfa" }}>
          {count}
        </span>
      )}
      <div className="flex-1 h-px" style={{ background: BORDER }} />
    </div>
  );
}

// ─── Confirm modal ────────────────────────────────────────────────────────────
function ConfirmModal({ item, userCoins, isPurchasing, onConfirm, onCancel }: {
  item: ShopItem; userCoins: number; isPurchasing: boolean;
  onConfirm: () => void; onCancel: () => void;
}) {
  const r = RARITY[item.rarity as ShopItemRarity];
  const canAfford = userCoins >= item.coinPrice;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(13,13,26,0.88)", backdropFilter: "blur(12px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}>
      <div className="w-full max-w-sm rounded-[22px] border overflow-hidden"
        style={{ background: CARD, borderColor: r.border, boxShadow: "0 24px 64px rgba(0,0,0,0.5)", animation: "popIn 0.25s cubic-bezier(0.175,0.885,0.32,1.275) forwards" }}>
        <div className="h-0.5" style={{ background: `linear-gradient(90deg, ${r.color}, transparent)` }} />
        <div className="p-6 flex flex-col gap-5">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="size-16 rounded-2xl flex items-center justify-center text-3xl border" style={{ background: r.bg, borderColor: r.border }}>{item.icon}</div>
            <div>
              <span className="text-[9px] font-black uppercase tracking-widest rounded-full px-2 py-0.5" style={{ background: r.bg, color: r.color }}>{r.label}</span>
              <h3 className="text-[17px] font-black mt-1.5" style={{ color: TEXT }}>{item.name}</h3>
              <p className="text-[12px] mt-0.5" style={{ color: MUTED }}>{item.description}</p>
            </div>
          </div>
          {item.boosterMultiplier && (
            <div className="flex items-center gap-3 rounded-xl border px-4 py-3" style={{ background: "rgba(124,58,237,0.07)", borderColor: BORDER }}>
              <span className="text-xl">⚡</span>
              <div>
                <p className="text-[12px] font-black" style={{ color: TEXT }}>{item.boosterMultiplier}× multiplier</p>
                <p className="text-[10px]" style={{ color: MUTED }}>Active for {item.boosterDurationHours}h</p>
              </div>
            </div>
          )}
          <div className="flex items-center justify-between rounded-xl border px-4 py-3" style={{ background: "rgba(255,255,255,0.02)", borderColor: BORDER }}>
            <div>
              <p className="text-[9px] font-bold uppercase tracking-widest mb-0.5" style={{ color: "rgba(240,234,255,0.25)" }}>Cost</p>
              <p className="text-[18px] font-black" style={{ color: TEXT }}>💰 {item.coinPrice.toLocaleString()} <span className="text-[11px] font-bold ml-1" style={{ color: MUTED }}>coins</span></p>
            </div>
            <div className="text-right">
              <p className="text-[9px] font-bold uppercase tracking-widest mb-0.5" style={{ color: "rgba(240,234,255,0.25)" }}>Balance</p>
              <p className="text-[14px] font-black" style={{ color: canAfford ? "#4ade80" : P }}>{userCoins.toLocaleString()}</p>
            </div>
          </div>
          {!canAfford && <p className="text-center text-[11px] font-bold" style={{ color: P }}>Need {(item.coinPrice - userCoins).toLocaleString()} more coins</p>}
          {canAfford && <p className="text-center text-[10px]" style={{ color: MUTED }}>Balance after: <span className="font-bold" style={{ color: TEXT }}>{(userCoins - item.coinPrice).toLocaleString()} coins</span></p>}
          <div className="flex gap-2.5">
            <button onClick={onCancel} className="flex-1 py-2.5 rounded-xl text-[12px] font-black border" style={{ background: "transparent", borderColor: BORDER, color: MUTED }}>Cancel</button>
            <button onClick={onConfirm} disabled={!canAfford || isPurchasing}
              className="flex-[2] py-2.5 rounded-xl text-[12px] font-black text-white flex items-center justify-center gap-2"
              style={{ background: canAfford ? GRAD : "rgba(124,58,237,0.15)", opacity: !canAfford || isPurchasing ? 0.6 : 1, boxShadow: canAfford ? "0 4px 16px rgba(124,58,237,0.3)" : "none", cursor: !canAfford || isPurchasing ? "not-allowed" : "pointer" }}>
              {isPurchasing
                ? <><svg className="animate-spin size-4" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/></svg>Buying…</>
                : canAfford ? "Confirm" : "Can't afford"}
            </button>
          </div>
        </div>
      </div>
      <style>{`@keyframes popIn{from{transform:scale(0.9);opacity:0}to{transform:scale(1);opacity:1}}`}</style>
    </div>
  );
}

// ─── Purchase toast ───────────────────────────────────────────────────────────
function PurchaseToast({ item, onDone }: { item: ShopItem; onDone: () => void }) {
  useEffect(() => { const t = setTimeout(onDone, 3000); return () => clearTimeout(t); }, [onDone]);
  const r = RARITY[item.rarity as ShopItemRarity];
  return (
    <div className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-2xl border px-4 py-3"
      style={{ background: CARD, borderColor: r.border, boxShadow: "0 8px 32px rgba(0,0,0,0.4)", animation: "slideUp 0.35s cubic-bezier(0.175,0.885,0.32,1.275) forwards" }}>
      <div className="size-10 rounded-xl flex items-center justify-center text-xl" style={{ background: r.bg }}>{item.icon}</div>
      <div>
        <p className="text-[12px] font-black" style={{ color: TEXT }}>
          {item.type === "vip_pass" ? "Fan Pass VIP activated" : "Purchase successful"}
        </p>
        <p className="text-[11px]" style={{ color: MUTED }}>{item.name}</p>
      </div>
      <div className="size-5 rounded-full bg-green-500 flex items-center justify-center text-[9px] text-white font-black">✓</div>
      <style>{`@keyframes slideUp{from{transform:translateY(16px);opacity:0}to{transform:translateY(0);opacity:1}}`}</style>
    </div>
  );
}

// ─── UNIFORM shop item card ───────────────────────────────────────────────────
// Fixed-height zones (badge row → icon stage → 1-line name → 2-line desc →
// meta row → button) so every tile in the grid is pixel-identical in size.
function ShopItemCard({ item, userCoins, isPurchasing, onBuy, highlight }: {
  item: ShopItem; userCoins: number; isPurchasing: boolean;
  onBuy: (item: ShopItem) => void; highlight?: boolean;
}) {
  const r = RARITY[item.rarity as ShopItemRarity];
  const canAfford = userCoins >= item.coinPrice;
  const isOwned   = item.owned && ["badge", "emote"].includes(item.type);
  const vipPlanId = VIP_PLAN_IDS[item.id];
  const vipPlan = FAN_PASS_VIP_PLANS.find((plan) => plan.id === vipPlanId);
  const monthlyPlan = FAN_PASS_VIP_PLANS.find((plan) => plan.id === "monthly");
  const savings = vipPlan && monthlyPlan && vipPlan.months > 1
    ? monthlyPlan.coins * vipPlan.months - vipPlan.coins
    : 0;
  const savingsPercent = vipPlan && monthlyPlan && savings > 0
    ? Math.round((savings / (monthlyPlan.coins * vipPlan.months)) * 100)
    : 0;

  return (
    <div
      className="relative flex flex-col rounded-2xl border overflow-hidden transition-all duration-200 group hover:-translate-y-1"
      style={{
        background: CARD,
        borderColor: highlight ? r.border : BORDER,
        boxShadow: highlight ? `0 0 18px ${r.bg}` : "none",
      }}
    >
      {/* Rarity accent line */}
      <div className="h-[2px] flex-shrink-0" style={{ background: highlight ? r.color : "transparent" }} />

      {/* Badge row — absolute so it never shifts layout */}
      <div className="absolute top-2.5 left-3 right-3 flex items-center justify-between pointer-events-none z-10">
        <span className="text-[8px] font-black uppercase tracking-wider rounded-full px-2 py-0.5" style={{ background: r.bg, color: r.color, border: `1px solid ${r.border}` }}>
          {r.label}
        </span>
        <div className="flex gap-1">
          {item.isFeatured && <span className="text-[8px] font-black rounded-full px-1.5 py-0.5" style={{ background: "rgba(251,191,36,0.15)", color: "#fbbf24" }}>★</span>}
          {item.isLimitedTime && <span className="text-[8px] font-black rounded-full px-1.5 py-0.5 animate-pulse" style={{ background: "rgba(239,57,118,0.15)", color: P }}>⏱</span>}
        </div>
      </div>

      {/* Icon stage — fixed height */}
      <div className="flex items-center justify-center h-28 px-4 pt-6 pb-3 flex-shrink-0">
        <div className="size-12 rounded-xl flex items-center justify-center text-[22px] border transition-transform duration-200 group-hover:scale-110" style={{ background: r.bg, borderColor: r.border }}>
          {item.icon}
        </div>
      </div>

      {/* Text — fixed line counts */}
      <div className="px-3.5 pb-2 flex flex-col gap-1 flex-1">
        <h3 className="text-[12px] font-black leading-tight line-clamp-1" style={{ color: TEXT }}>{item.name}</h3>
        <p className="text-[10px] leading-snug line-clamp-2 min-h-[28px]" style={{ color: MUTED }}>{item.description}</p>
        {/* Meta row — reserved height so buttons align across cards */}
        <div className="flex items-center gap-1.5 flex-wrap mt-auto pt-1 min-h-[20px]">
          {savings > 0 && (
            <span
              className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] font-black"
              style={{
                background: "linear-gradient(135deg, rgba(124,58,237,0.2), rgba(239,57,118,0.12))",
                borderColor: "rgba(167,139,250,0.35)",
                color: "#d8b4fe",
                boxShadow: "0 0 12px rgba(124,58,237,0.12)",
              }}
              aria-label={`Save ${savings.toLocaleString()} coins, ${savingsPercent}% versus buying monthly`}
            >
              <span aria-hidden="true">↓</span>
              SAVE {savings.toLocaleString()} COINS · {savingsPercent}%
            </span>
          )}
          {item.boosterMultiplier && (
            <span className="text-[9px] font-black rounded-full px-2 py-0.5" style={{ background: "rgba(124,58,237,0.12)", color: V }}>
              {item.boosterMultiplier}× · {item.boosterDurationHours}h
            </span>
          )}
          {item.stock !== undefined && item.stock <= 10 && (
            <span className="text-[9px] font-bold" style={{ color: P }}>Only {item.stock} left</span>
          )}
        </div>
      </div>

      {/* Footer button — always pinned to bottom */}
      <div className="px-3 pb-3 flex-shrink-0">
        {isOwned ? (
          <div className="w-full py-2 rounded-xl flex items-center justify-center gap-1.5 text-[11px] font-black border" style={{ background: "rgba(34,197,94,0.07)", borderColor: "rgba(34,197,94,0.2)", color: "#4ade80" }}>
            ✓ Owned
          </div>
        ) : (
          <button onClick={() => onBuy(item)} disabled={isPurchasing}
            className="w-full py-2 rounded-xl flex items-center justify-center gap-1.5 text-[11px] font-black transition-all"
            style={{ background: canAfford ? GRAD : "rgba(124,58,237,0.1)", color: canAfford ? "#fff" : MUTED, boxShadow: canAfford ? "0 4px 12px rgba(124,58,237,0.25)" : "none", cursor: isPurchasing ? "not-allowed" : "pointer" }}>
            {isPurchasing
              ? <svg className="animate-spin size-3.5" viewBox="0 0 24 24" fill="none"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"/></svg>
              : <>
              <span>💰</span>{item.coinPrice.toLocaleString()}{!canAfford && <span className="text-[9px] opacity-50">need more</span>
               } </>}
            </button>
        )}
      </div>
    </div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────
function SkeletonCard() {
  return <div className="h-64 rounded-2xl border overflow-hidden animate-pulse" style={{ background: CARD, borderColor: BORDER }} />;
}

// ─── For You banner ───────────────────────────────────────────────────────────
function ForYouBanner({ tierId }: { tierId: string }) {
  const offer = TIER_OFFERS[tierId] ?? TIER_OFFERS.bronze;
  return (
    <div className="rounded-2xl border px-5 py-4 flex items-center gap-4" style={{ background: offer.bg, borderColor: offer.border }}>
      <span className="text-[32px] flex-shrink-0">{offer.icon}</span>
      <div className="flex-1 min-w-0">
        <p className="text-[13px] font-black" style={{ color: TEXT }}>{offer.title}</p>
        <p className="text-[11px] mt-0.5" style={{ color: MUTED }}>{offer.subtitle}</p>
      </div>
    </div>
  );
}

// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────
interface ShopTabProps {
  statusXp?: number;
  initialCategory?: string;
}

export default function ShopTab({ statusXp = 0, initialCategory = "for_you" }: ShopTabProps) {
  const { items, coins, isLoading, isPurchasing, error, purchase, refetch } = useShop();
  const [activeCategory, setActiveCategory] = useState<string>(
    initialCategory === "inventory" ? "inventory" : "for_you",
  );
  const [invRefreshKey,  setInvRefreshKey]  = useState(0);
  const [selectedItem,   setSelectedItem]   = useState<ShopItem | null>(null);
  const [showToast,      setShowToast]      = useState(false);
  const [toastItem,      setToastItem]      = useState<ShopItem | null>(null);

  const tier          = getTierFromXp(statusXp);
  const allowedRarity = TIER_MIN_RARITY[tier.id] ?? ["common"];
  const router = useRouter();
  const mysteryBoxItems = items.filter((item) => item.type === "mystery_box");

  const handleBuy     = useCallback((item: ShopItem) => setSelectedItem(item), []);
  const handleConfirm = useCallback(async () => {
    if (!selectedItem) return;
    const result = await purchase(selectedItem.id, "coins");
    if (!result) return;
    setToastItem(result.item);
    setShowToast(true);
    setSelectedItem(null);
    setInvRefreshKey((key) => key + 1);
  }, [selectedItem, purchase]);

  const handleCategoryClick = (catId: string) => {
    setActiveCategory(catId);
    if (catId === "inventory") setInvRefreshKey((k) => k + 1);
  };

  const filtered =
    activeCategory === "for_you"
      ? items.filter((i) => i.type !== "mystery_box" && allowedRarity.includes(i.rarity))
      : activeCategory === "all"
        ? items
        : activeCategory === "mystery_boxes"
          ? mysteryBoxItems
          : items.filter((i) => i.type !== "mystery_box" && i.category === activeCategory);

  // ONE uniform stream: featured first (flagged in-card), then the rest
  const unified = [...filtered.filter((i) => i.isFeatured), ...filtered.filter((i) => !i.isFeatured)];
  const regularUnified = activeCategory === "all"
    ? unified.filter((item) => item.type !== "mystery_box")
    : unified;

  const isInventoryTab   = activeCategory === "inventory";
  const isMysteryTab     = activeCategory === "mystery_boxes";
  const isForYouTab      = activeCategory === "for_you";
  const isRegularShopTab = !NON_SHOP_CATS.includes(activeCategory);

  const gridLabel =
    activeCategory === "all"
      ? "All Items"
      : CATEGORIES.find((c) => c.id === activeCategory)?.label ?? "Items";

  return (
    <div className="flex flex-col gap-6 pb-8" style={{ fontFamily: "'Be Vietnam Pro', sans-serif" }}>
      {/* ── Header ── */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-[20px] font-black" style={{ color: TEXT }}>Fan Shop</h2>
          <p className="text-[12px] mt-0.5" style={{ color: MUTED }}>Spend your coins on badges, boosters, gifts and more</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 rounded-2xl border px-3 py-1.5" style={{ background: tier.bg, borderColor: tier.border }}>
            <span className="text-[14px]">{tier.emoji}</span>
            <span className="text-[11px] font-black" style={{ color: tier.color }}>{tier.label}</span>
          </div>
          <div className="flex items-center gap-2 rounded-2xl border px-4 py-2" style={{ background: "rgba(251,191,36,0.07)", borderColor: "rgba(251,191,36,0.22)" }}>
            <span className="text-[18px]">💰</span>
            <div>
              <p className="text-[8px] font-black uppercase tracking-widest" style={{ color: "rgba(251,191,36,0.55)" }}>Balance</p>
              <p className="text-[16px] font-black leading-none" style={{ color: TEXT }}>{coins.toLocaleString()}</p>
            </div>
            <span className="text-[10px] font-bold" style={{ color: MUTED }}>coins</span>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-3 rounded-xl border px-4 py-3" style={{ background: "rgba(239,57,118,0.07)", borderColor: "rgba(239,57,118,0.25)" }}>
          <span>⚠️</span>
          <p className="text-[12px] font-bold flex-1" style={{ color: P }}>{error}</p>
        </div>
      )}

      {/* ── Category pills ── */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {CATEGORIES.map((cat) => {
          const count =
            cat.id === "all"       ? items.length + MYSTERY_BOXES.length
            : cat.id === "for_you" ? items.filter((i) => i.type !== "mystery_box" && allowedRarity.includes(i.rarity)).length
            : cat.id === "inventory" ? 0
            : cat.id === "mystery_boxes" ? mysteryBoxItems.length + MYSTERY_BOXES.length
            : items.filter((i) => i.type !== "mystery_box" && i.category === cat.id).length;
          const active = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => handleCategoryClick(cat.id)}
              className="flex items-center gap-1.5 rounded-full border px-4 py-2 text-[11px] font-black whitespace-nowrap flex-shrink-0 transition-all"
              style={active
                ? { background: cat.id === "for_you" ? tier.bg : "rgba(124,58,237,0.15)", borderColor: cat.id === "for_you" ? tier.border : V, color: TEXT, boxShadow: "0 0 10px rgba(124,58,237,0.2)" }
                : { background: "transparent", borderColor: BORDER, color: MUTED }}>
              <span>{cat.icon}</span>
              {cat.label}
              {count > 0 && (
                <span className="rounded-full px-1.5 py-px text-[8px] font-black" style={{ background: active ? "rgba(124,58,237,0.25)" : "rgba(124,58,237,0.08)", color: active ? TEXT : MUTED }}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ── Inventory tab ── */}
      {isInventoryTab && <InventoryTab key={invRefreshKey} />}

      {/* ── Shop content ── */}
      {!isInventoryTab && (
        isLoading ? (
          <div className={GRID_CLS}>
            {[...Array(8)].map((_, i) => <SkeletonCard key={i} />)}
          </div>
        ) : (
          <>
            {/* FOR YOU */}
            {isForYouTab && (
              <section className="flex flex-col gap-5">
                <ForYouBanner tierId={tier.id} />
                {unified.length === 0 ? (
                  <div className="flex flex-col items-center gap-3 py-12">
                    <span className="text-4xl">🏪</span>
                    <p className="text-[13px] font-bold" style={{ color: MUTED }}>No items available yet</p>
                  </div>
                ) : (
                  <div className={GRID_CLS}>
                    {unified.map((item) => (
                      <ShopItemCard key={item.id} item={item} userCoins={coins} isPurchasing={isPurchasing === item.id} onBuy={handleBuy} highlight={item.isFeatured} />
                    ))}
                  </div>
                )}
                {tier.id !== "legend" && (
                  <div className="rounded-2xl border p-4 flex items-center gap-4" style={{ background: "rgba(124,58,237,0.05)", borderColor: BORDER }}>
                    <span className="text-[28px]">⬆️</span>
                    <div className="flex-1">
                      <p className="text-[12px] font-black" style={{ color: TEXT }}>Rank up to unlock more items</p>
                      <p className="text-[11px] mt-0.5" style={{ color: MUTED }}>Higher status unlocks exclusive offers, discounts and rare drops</p>
                    </div>
                  </div>
                )}
              </section>
            )}

            {/* Mystery boxes use the same animated cards on Mystery Boxes and All */}
            {isMysteryTab && (
              <section>
                <MysteryBoxOpener items={mysteryBoxItems} coinBalance={coins} onBalanceChange={() => refetch()} />
              </section>
            )}

            {/* REGULAR SHOP TABS + "ALL" — one uniform stream */}
            {isRegularShopTab && (
              <section className="flex flex-col gap-6">
                {/* Mystery boxes keep their openable card design on All */}
                {activeCategory === "all" && (
                  <section>
                    <MysteryBoxOpener items={mysteryBoxItems} coinBalance={coins} onBalanceChange={() => refetch()} />
                  </section>
                )}

                <div>
                  <SectionLabel icon="🏪" label={gridLabel} count={regularUnified.length} />
                  {regularUnified.length === 0 ? (
                    <div className="flex flex-col items-center gap-3 py-20">
                      <span className="text-4xl">🏪</span>
                      <p className="text-[14px] font-bold" style={{ color: MUTED }}>No items in this category</p>
                    </div>
                  ) : (
                    <div className={GRID_CLS}>
                      {regularUnified.map((item) => (
                        <ShopItemCard
                          key={item.id}
                          item={item}
                          userCoins={coins}
                          isPurchasing={isPurchasing === item.id}
                          onBuy={handleBuy}
                          highlight={item.isFeatured}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </section>
            )}
          </>
        )
      )}

      {/* ── Earn coins tip ── */}
      <div className="flex items-center gap-4 rounded-2xl border px-5 py-4" style={{ background: "rgba(124,58,237,0.04)", borderColor: BORDER }}>
        <span className="text-2xl flex-shrink-0">💡</span>
        <div className="flex-1 min-w-0">
          <p className="text-[12px] font-black" style={{ color: TEXT }}>How to earn more coins</p>
          <p className="text-[11px] mt-0.5" style={{ color: MUTED }}>Daily quests · Login streaks · Tip creators · Refer friends · Complete campaigns</p>
        </div>
        <button
          onClick={() => router.push("/dashboard/user/fan-pass?tab=quests")}
          className="flex-shrink-0 rounded-xl px-4 py-2 text-[11px] font-black text-white transition-all hover:opacity-90"
          style={{ background: GRAD }}>
          Quests
        </button>
      </div>

      {/* ── Modals ── */}
      {selectedItem && (
        <ConfirmModal item={selectedItem} userCoins={coins} isPurchasing={isPurchasing === selectedItem.id} onConfirm={handleConfirm} onCancel={() => setSelectedItem(null)} />
      )}
      {showToast && toastItem && <PurchaseToast item={toastItem} onDone={() => setShowToast(false)} />}
    </div>
  );
}