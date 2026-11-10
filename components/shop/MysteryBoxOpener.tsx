"use client";

import { useState, useCallback, useEffect } from "react";
import {
  MYSTERY_BOXES,
  RARITY_COLORS,
  RARITY_GLOWS,
  type MysteryBoxType,
  type RewardItem,
  type Rarity,
  type ShopItem,
} from "@/lib/types";
import { emitStatusXpEarned } from "@/lib/status-xp.client";

// ─── Theme ────────────────────────────────────────────────────────────────────
const CARD   = "#1a1635";
const SURF   = "#13112b";
const BORDER = "rgba(124,58,237,0.2)";
const TEXT   = "#f0eaff";
const MUTED  = "rgba(240,234,255,0.5)";
const GRAD   = "linear-gradient(135deg, #7c3aed 0%, #ef3976 100%)";

interface OpenableBox {
  id: string;
  shopItemId: string;
  name: string;
  description: string;
  icon: string;
  coinPrice: number;
  gradient: string;
  glowColor: string;
  contents: string;
  rarityColor?: string;
  rarity?: Rarity;
  boxType?: MysteryBoxType;
}

const GENERIC_BOXES: OpenableBox[] = MYSTERY_BOXES.map((box) => ({
  ...box,
  shopItemId: `mystery_box_${box.id}`,
  rarityColor: box.id === "creator" || box.id === "gifts_badges" ? RARITY_COLORS.common : undefined,
  rarity: box.id === "creator" || box.id === "gifts_badges" ? "common" : undefined,
  boxType: box.id,
}));

const DEFAULT_BOX_STYLE = {
  gradient: "linear-gradient(135deg, #7c3aed 0%, #f59e0b 100%)",
  glowColor: "rgba(124,58,237,0.5)",
  contents: "A surprise selection of shop rewards",
};

const BOX_STYLES: { match: (id: string) => boolean; gradient: string; glowColor: string; contents: string }[] = [
  {
    match: (id) => id === "mystery_box_premium",
    gradient: "linear-gradient(135deg, #7c3aed 0%, #f59e0b 100%)",
    glowColor: "rgba(124,58,237,0.5)",
    contents: "Legendary gifts · Badges · Chance to unlock VIP Fan Pass",
  },
  {
    match: (id) => id === "mystery_box_std",
    gradient: "linear-gradient(135deg, #7c3aed 0%, #f59e0b 100%)",
    glowColor: "rgba(124,58,237,0.5)",
    contents: "Common gifts · Badges · 10–50 coins",
  },
  {
    match: (id) => id === "creator" || id === "mystery_box_creator" || id.startsWith("mystery_box_creator_"),
    gradient: "linear-gradient(135deg, #7c3aed 0%, #ef3976 100%)",
    glowColor: "rgba(124,58,237,0.5)",
    contents: "Creator badges · Profile frames · Fan titles · Emotes",
  },
  {
    match: (id) => id === "gifts_badges" || id.startsWith("mystery_box_gifts_badges_"),
    gradient: "linear-gradient(135deg, #475569 0%, #94a3b8 100%)",
    glowColor: "rgba(148,163,184,0.4)",
    contents: "Creator gifts · Profile badges · Fan coins · Stickers",
  },
  {
    match: (id) => id === "boosters" || id === "mystery_box_boosters" || id === "mystery_box_power",
    gradient: "linear-gradient(135deg, #06b6d4 0%, #7c3aed 100%)",
    glowColor: "rgba(6,182,212,0.5)",
    contents: "XP Boosters · Streak Freezes · Coin Boosters",
  },
  {
    match: () => true,
    ...DEFAULT_BOX_STYLE,
  },
];

const CREATOR_BOX_DETAILS: Record<string, { description: string; rarity: Rarity }> = {
  creator: {
    description: "Unlock a common creator account or higher.",
    rarity: "common",
  },
  mystery_box_creator: {
    description: "Unlock a common creator account or higher.",
    rarity: "common",
  },
  mystery_box_creator_epic: {
    description: "High chance of unlocking an epic creator account",
    rarity: "epic",
  },
  mystery_box_creator_legendary: {
    description: "High chance of unlocking a legendary creator account.",
    rarity: "legendary",
  },
};

const BOX_NAMES: Record<string, string> = {
  creator: "Creator Box",
  mystery_box_creator_epic: "Creator Box",
  mystery_box_creator_legendary: "Creator Box",
  mystery_box_gifts_badges: "Gifts & Badge Box",
  mystery_box_gifts_badges_epic: "Gifts & Badge Box",
  mystery_box_gifts_badges_legendary: "Gifts & Badge Box",
  mystery_box_boosters: "Power Box",
  mystery_box_power: "Power Box",
};

function getOpenableBox(item: ShopItem): OpenableBox {
  const style = BOX_STYLES.find(({ match }) => match(item.id)) ?? DEFAULT_BOX_STYLE;
  const creatorBoxDetails = CREATOR_BOX_DETAILS[item.id];
  const isCreatorOrGiftsBox = item.id === "creator"
    || item.id === "gifts_badges"
    || item.id.startsWith("mystery_box_creator")
    || item.id.startsWith("mystery_box_gifts_badges");
  const isPowerBox = item.id === "boosters"
    || item.id === "mystery_box_boosters"
    || item.id === "mystery_box_power";
  const isOtherMysteryBox = item.id === "mystery_box_std" || item.id === "mystery_box_premium";
  const usesRarityBoxStyle = isCreatorOrGiftsBox || isOtherMysteryBox;
  const rarityBoxStyle = usesRarityBoxStyle && item.rarity === "common"
    ? {
        gradient: "linear-gradient(135deg, #475569 0%, #94a3b8 100%)",
        glowColor: "rgba(148,163,184,0.4)",
        rarityColor: RARITY_COLORS.common,
      }
    : usesRarityBoxStyle && item.rarity === "epic"
    ? {
        gradient: "linear-gradient(135deg, #5b21b6 0%, #a78bfa 100%)",
        glowColor: "rgba(167,139,250,0.45)",
        rarityColor: RARITY_COLORS.epic,
      }
    : usesRarityBoxStyle && item.rarity === "legendary"
      ? {
        gradient: "linear-gradient(135deg, #a16207 0%, #fbbf24 100%)",
        glowColor: RARITY_GLOWS.legendary,
        rarityColor: RARITY_COLORS.legendary,
        }
      : isPowerBox && item.rarity === "rare"
        ? {
            gradient: "linear-gradient(135deg, #075985 0%, #38bdf8 100%)",
            glowColor: RARITY_GLOWS.rare,
            rarityColor: RARITY_COLORS.rare,
          }
        : isPowerBox && item.rarity === "epic"
          ? {
              gradient: "linear-gradient(135deg, #5b21b6 0%, #a78bfa 100%)",
              glowColor: RARITY_GLOWS.epic,
              rarityColor: RARITY_COLORS.epic,
            }
      : undefined;
  const boxRarity = creatorBoxDetails?.rarity
    ?? (usesRarityBoxStyle || isPowerBox ? item.rarity : undefined);
  return {
    id: item.id,
    shopItemId: item.id,
    name: BOX_NAMES[item.id] ?? item.name,
    description: creatorBoxDetails?.description ?? item.description,
    icon: item.id === "mystery_box_creator_epic"
      ? "🎤"
      : item.id === "mystery_box_creator_legendary"
        ? "🌟"
        : creatorBoxDetails
          ? "🎬"
          : item.icon,
    coinPrice: item.coinPrice,
    gradient: rarityBoxStyle?.gradient ?? style.gradient,
    glowColor: rarityBoxStyle?.glowColor ?? style.glowColor,
    rarityColor: rarityBoxStyle?.rarityColor,
    rarity: boxRarity,
    contents: style.contents,
  };
}

// ─── Rarity label config ──────────────────────────────────────────────────────
const RARITY_LABELS: Record<Rarity, string> = {
  common:    "Common",
  rare:      "Rare",
  epic:      "Epic",
  legendary: "Legendary",
};

const RARITY_ICONS: Record<Rarity, string> = {
  common:    "◆",
  rare:      "◆",
  epic:      "◆",
  legendary: "♦",
};

// ─── Confetti particle ────────────────────────────────────────────────────────
function ConfettiParticle({ color, delay, x }: { color: string; delay: number; x: number }) {
  return (
    <div
      className="absolute top-0 pointer-events-none"
      style={{
        left: `${x}%`,
        animation: `confetti-fall 1.2s ease-out ${delay}s forwards`,
        opacity: 0,
      }}
    >
      <div style={{ width: 8, height: 8, background: color, borderRadius: 2, transform: `rotate(${x * 3.6}deg)` }} />
      <style>{`
        @keyframes confetti-fall {
          0%   { transform: translateY(-10px) rotate(0deg);   opacity: 1; }
          100% { transform: translateY(180px) rotate(720deg); opacity: 0; }
        }
      `}</style>
    </div>
  );
}

// ─── Box card ─────────────────────────────────────────────────────────────────
function BoxCard({
  box, selected, onSelect, onBuy, isPurchasing, coinBalance,
}: {
  box: OpenableBox;
  selected: boolean;
  onSelect: () => void;
  onBuy: (box: OpenableBox) => void;
  isPurchasing: boolean;
  coinBalance: number;
}) {
  const canAfford = coinBalance >= box.coinPrice;
  const isCreatorBox = box.rarityColor !== undefined;
  const isRarityStyledBox = box.rarityColor !== undefined;

  return (
    <div
      className="flex flex-col rounded-[18px] border overflow-hidden transition-all duration-200 hover:scale-[1.02]"
      style={{
        background:  CARD,
        borderColor: isRarityStyledBox
          ? `${box.rarityColor}${selected ? "cc" : "66"}`
          : selected ? "rgba(124,58,237,0.7)" : BORDER,
        boxShadow:   selected
          ? `0 0 24px ${box.glowColor}, 0 0 0 1px ${isRarityStyledBox ? box.rarityColor : "rgba(124,58,237,0.5)"}`
          : "none",
        outline:     "none",
      }}
    >
      <button
        onClick={onSelect}
        className="flex flex-col flex-1 text-left"
        style={{ cursor: "pointer" }}
        aria-label={`Select ${box.name}${box.rarity ? `, ${RARITY_LABELS[box.rarity]}` : ""}`}
      >
        {/* Box preview area */}
        <div className="relative h-32 w-full flex items-center justify-center overflow-hidden"
          style={{ background: box.gradient }}>
        {/* Glow blob */}
        <div className="absolute inset-0 pointer-events-none"
          style={{ background: `radial-gradient(circle at 50% 50%, ${box.glowColor} 0%, transparent 65%)` }} />

        {/* Spinning ring (selected) */}
        {selected && (
          <div className="absolute size-20 rounded-full border-2 border-dashed opacity-50"
            style={{ borderColor: "rgba(255,255,255,0.6)", animation: "spin 4s linear infinite" }} />
        )}

        {/* Box icon */}
        <span className="relative z-10 text-[44px] drop-shadow-lg" style={{
          animation: selected ? "box-bounce 0.8s ease-in-out infinite" : "none",
        }}>
          {box.icon}
        </span>

        {/* Selected badge */}
        {selected && (
          <div className="absolute top-2.5 right-2.5 rounded-full px-2 py-0.5 text-[9px] font-black text-white"
            style={{ background: "rgba(255,255,255,0.25)", backdropFilter: "blur(4px)" }}>
            ✓ Selected
          </div>
        )}

        <style>{`
          @keyframes box-bounce { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-6px)} }
          @keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        `}</style>
        </div>

        {/* Info */}
        <div className="p-4 flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <h3 className="text-[14px] font-black" style={{ color: isRarityStyledBox ? box.rarityColor : TEXT }}>{box.name}</h3>
              {isRarityStyledBox && box.rarity && (
                <span
                  className="rounded-full border px-2 py-0.5 text-[8px] font-black uppercase tracking-wider"
                  style={{
                    color: box.rarityColor,
                    background: `${box.rarityColor}18`,
                    borderColor: `${box.rarityColor}55`,
                  }}
                >
                  {RARITY_LABELS[box.rarity]}
                </span>
              )}
            </div>
          </div>

          <p className="text-[11px] leading-snug" style={{ color: MUTED }}>{box.description}</p>

          {!isCreatorBox && (
            <p className="text-[9px] font-bold uppercase tracking-wider" style={{ color: "rgba(240,234,255,0.3)" }}>
              Contains: {box.contents}
            </p>
          )}

          {!canAfford && (
            <p className="text-[10px] font-bold" style={{ color: "#ef3976" }}>
              Need {(box.coinPrice - coinBalance).toLocaleString()} more coins
            </p>
          )}
        </div>
      </button>
      <div className="px-4 pb-4 flex flex-col gap-2">
        <button
          onClick={() => onBuy(box)}
          disabled={!canAfford || isPurchasing}
          className="w-full rounded-xl py-2.5 text-[11px] font-black text-white transition-all"
          style={{
            background: canAfford ? GRAD : "rgba(124,58,237,0.15)",
            opacity: canAfford && !isPurchasing ? 1 : 0.6,
            cursor: canAfford && !isPurchasing ? "pointer" : "not-allowed",
          }}
        >
          {isPurchasing ? "Buying…" : <>Buy · {box.coinPrice.toLocaleString()} 💰</>}
        </button>
      </div>
    </div>
  );
}

// ─── Opening animation ────────────────────────────────────────────────────────
function OpeningAnimation({ box }: { box: OpenableBox }) {
  return (
    <div className="flex flex-col items-center gap-6 py-10">
      <div className="relative flex items-center justify-center">
        {/* Outer ring */}
        <div className="absolute size-40 rounded-full border-2"
          style={{
            borderColor:  "rgba(255,255,255,0.15)",
            animation:    "spin-slow 2s linear infinite",
            borderStyle:  "dashed",
          }} />
        {/* Inner ring */}
        <div className="absolute size-28 rounded-full border"
          style={{
            borderColor:  "rgba(255,255,255,0.25)",
            animation:    "spin-slow 1.5s linear infinite reverse",
          }} />
        {/* Glow */}
        <div className="absolute size-32 rounded-full"
          style={{ background: `radial-gradient(circle, ${box.glowColor} 0%, transparent 70%)`, animation: "pulse-glow 1s ease-in-out infinite" }} />
        {/* Box */}
        <span className="relative z-10 text-[60px]" style={{ animation: "shake 0.4s ease-in-out infinite" }}>
          {box.icon}
        </span>
      </div>
      <p className="text-[14px] font-black animate-pulse" style={{ color: TEXT }}>
        Opening {box.name}…
      </p>
      <style>{`
        @keyframes spin-slow  { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
        @keyframes pulse-glow { 0%,100%{opacity:0.6} 50%{opacity:1} }
        @keyframes shake      { 0%,100%{transform:translateX(0) rotate(-3deg)} 50%{transform:translateX(4px) rotate(3deg)} }
      `}</style>
    </div>
  );
}

// ─── Reward reveal card ───────────────────────────────────────────────────────
function RewardReveal({ reward, onClose, onOpenAnother }: {
  reward: RewardItem;
  onClose: () => void;
  onOpenAnother: () => void;
}) {
  const color = RARITY_COLORS[reward.rarity];
  const glow  = RARITY_GLOWS[reward.rarity];
  const isLegendary = reward.rarity === "legendary";
  const isEpic      = reward.rarity === "epic";

  const confettiColors = ["#ef3976", "#7c3aed", "#fbbf24", "#4ade80", "#38bdf8", "#fb923c"];
  const confettiPieces = isLegendary ? 30 : isEpic ? 20 : 0;

  return (
    <div className="flex flex-col items-center gap-6 py-6 relative">
      {/* Confetti */}
      {[...Array(confettiPieces)].map((_, i) => (
        <ConfettiParticle
          key={i}
          color={confettiColors[i % confettiColors.length]}
          delay={i * 0.04}
          x={10 + (i * 73 % 80)}
        />
      ))}

      {/* Rarity label */}
      <div className="flex items-center gap-1.5 rounded-full px-4 py-1.5 border"
        style={{ background: color + "18", borderColor: color + "50" }}>
        <span style={{ color, fontSize: 10 }}>{RARITY_ICONS[reward.rarity]}</span>
        <span className="text-[11px] font-black uppercase tracking-widest" style={{ color }}>
          {RARITY_LABELS[reward.rarity]}
        </span>
      </div>

      {/* Reward icon */}
      <div className="relative flex items-center justify-center">
        <div className="absolute size-32 rounded-full"
          style={{ background: `radial-gradient(circle, ${glow} 0%, transparent 70%)` }} />
        <div className="relative size-28 rounded-[24px] flex items-center justify-center border-2 text-[56px]"
          style={{
            background:  `linear-gradient(135deg, ${color}20, ${color}08)`,
            borderColor: color + "60",
            boxShadow:   `0 8px 32px ${glow}`,
            animation:   "reward-pop 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards",
          }}>
          {reward.icon}
        </div>
      </div>

      {/* Name and description */}
      <div className="text-center">
        <h3 className="text-[20px] font-black mb-1" style={{ color: TEXT }}>{reward.name}</h3>
        <p className="text-[13px] max-w-xs mx-auto" style={{ color: MUTED }}>{reward.description}</p>

        {/* Extra info for boosters */}
        {reward.boosterDurationHours && (
          <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 mt-2"
            style={{ background: color + "18", border: `1px solid ${color}30` }}>
            <span className="text-[11px] font-black" style={{ color }}>
              {reward.boosterMultiplier}× boost · {reward.boosterDurationHours >= 24
                ? `${reward.boosterDurationHours / 24}d`
                : `${reward.boosterDurationHours}h`}
            </span>
          </div>
        )}
        {reward.rewardType === "streak_freeze" && reward.rewardAmount && (
          <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 mt-2"
            style={{ background: color + "18", border: `1px solid ${color}30` }}>
            <span className="text-[11px] font-black" style={{ color }}>
              {reward.rewardAmount} day{reward.rewardAmount > 1 ? "s" : ""} of protection
            </span>
          </div>
        )}
        {reward.rewardType === "coins" && reward.rewardAmount && (
          <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 mt-2"
            style={{ background: "rgba(251,191,36,0.15)", border: "1px solid rgba(251,191,36,0.3)" }}>
            <span className="text-[11px] font-black" style={{ color: "#fbbf24" }}>
              +{reward.rewardAmount.toLocaleString()} coins added to your balance
            </span>
          </div>
        )}
        {reward.rewardType === "creator" && reward.creatorUsername && (
          <a
            href={`/${encodeURIComponent(reward.creatorUsername)}`}
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 mt-2 text-[11px] font-black"
            style={{ background: color + "18", border: `1px solid ${color}30`, color }}
          >
            View @{reward.creatorUsername}
          </a>
        )}
      </div>

      {/* Buttons */}
      <div className="flex gap-3 w-full max-w-xs">
        <button onClick={onOpenAnother}
          className="flex-1 py-2.5 rounded-xl text-[12px] font-black text-white transition-all hover:opacity-90"
          style={{ background: GRAD, boxShadow: "0 4px 16px rgba(124,58,237,0.35)" }}>
          Open Another
        </button>
        <button onClick={onClose}
          className="flex-1 py-2.5 rounded-xl text-[12px] font-black border transition-all"
          style={{ background: "rgba(255,255,255,0.04)", borderColor: BORDER, color: MUTED }}>
          Done
        </button>
      </div>

      <style>{`
        @keyframes reward-pop {
          0%   { transform: scale(0.3) rotate(-10deg); opacity: 0; }
          100% { transform: scale(1)   rotate(0deg);   opacity: 1; }
        }
      `}</style>
    </div>
  );
}



// ─── MAIN COMPONENT ───────────────────────────────────────────────────────────

interface MysteryBoxOpenerProps {
  items: ShopItem[];
  coinBalance:    number;
  onBalanceChange: (newBalance: number) => void;
}

type Phase = "select" | "opening" | "reveal";

export default function MysteryBoxOpener({ items, coinBalance, onBalanceChange }: MysteryBoxOpenerProps) {
  const itemIds = new Set(items.map((item) => item.id));
  const boxes = [
    ...GENERIC_BOXES.filter((box) => !itemIds.has(box.shopItemId)),
    ...items.map(getOpenableBox),
  ];
  const [selectedBoxId, setSelectedBoxId] = useState("mystery_box_creator");
  const [phase, setPhase]             = useState<Phase>("select");
  const [reward, setReward]           = useState<RewardItem | null>(null);
  const [error, setError]             = useState<string | null>(null);
  const [notice, setNotice]           = useState<string | null>(null);
  const [purchasingBoxId, setPurchasingBoxId] = useState<string | null>(null);
  const [currentBalance, setBalance]  = useState(coinBalance);

  // Sync external balance
  useEffect(() => { setBalance(coinBalance); }, [coinBalance]);

  const selectedBoxDef = boxes.find((box) => box.id === selectedBoxId) ?? boxes[0];
  const boxGroups = [
    {
      label: "Creator Boxes",
      boxes: boxes
        .filter((box) => box.shopItemId === "mystery_box_creator" || box.shopItemId.startsWith("mystery_box_creator_"))
        .sort((a, b) => {
          const order = ["creator", "mystery_box_creator_epic", "mystery_box_creator_legendary"];
          return order.indexOf(a.shopItemId) - order.indexOf(b.shopItemId);
        }),
    },
    {
      label: "Gifts & Badge Boxes",
      boxes: boxes
        .filter((box) => box.shopItemId === "mystery_box_gifts_badges" || box.shopItemId.startsWith("mystery_box_gifts_badges_"))
        .sort((a, b) => {
          const order = ["mystery_box_gifts_badges", "mystery_box_gifts_badges_epic", "mystery_box_gifts_badges_legendary"];
          return order.indexOf(a.shopItemId) - order.indexOf(b.shopItemId);
        }),
    },
    {
      label: "Power Boxes",
      boxes: boxes
        .filter((box) => box.shopItemId === "mystery_box_boosters" || box.shopItemId === "mystery_box_power")
        .sort((a, b) => {
          const order = ["mystery_box_boosters", "mystery_box_power"];
          return order.indexOf(a.shopItemId) - order.indexOf(b.shopItemId);
        }),
    },
    {
      label: "Other Mystery Boxes",
      boxes: boxes.filter((box) =>
        box.shopItemId !== "mystery_box_creator"
        && box.shopItemId !== "mystery_box_gifts_badges"
        && box.shopItemId !== "mystery_box_boosters"
        && !box.shopItemId.startsWith("mystery_box_creator_")
        && !box.shopItemId.startsWith("mystery_box_gifts_badges_")
        && box.shopItemId !== "mystery_box_power",
      ).sort((a, b) => {
        const order = ["mystery_box_std", "mystery_box_premium"];
        return order.indexOf(a.shopItemId) - order.indexOf(b.shopItemId);
      }),
    },
  ].filter((group) => group.boxes.length > 0);
  const handlePurchase = useCallback(async (boxToBuy: OpenableBox) => {
    if (purchasingBoxId) return;
    setPurchasingBoxId(boxToBuy.shopItemId);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/shop/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId: boxToBuy.shopItemId, currency: "coins" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to purchase mystery box");
      emitStatusXpEarned(data.statusXpAwarded);
      setBalance(data.newCoinBalance);
      setNotice(`${boxToBuy.name} added to your inventory.`);
      onBalanceChange(data.newCoinBalance);
    } catch (purchaseError) {
      setError(purchaseError instanceof Error ? purchaseError.message : "Failed to purchase mystery box");
    } finally {
      setPurchasingBoxId(null);
    }
  }, [onBalanceChange, purchasingBoxId]);

  const handleClose = () => {
    setPhase("select");
    setReward(null);
  };

  const handleOpenAnother = () => {
    setReward(null);
    setPhase("select");
  };

  return (
    <div className="flex flex-col gap-6 max-w-2xl mx-auto w-full"
      style={{ fontFamily: "'Be Vietnam Pro', sans-serif", color: TEXT }}>

      {/* Error */}
      {error && (
        <div className="flex items-center gap-2.5 rounded-xl border px-4 py-3"
          style={{ background: "rgba(239,57,118,0.08)", borderColor: "rgba(239,57,118,0.3)" }}>
          <span>⚠️</span>
          <p className="text-[12px] font-bold" style={{ color: "#ef3976" }}>{error}</p>
          <button onClick={() => setError(null)} className="ml-auto opacity-50 hover:opacity-100">✕</button>
        </div>
      )}
      {notice && (
        <div className="rounded-xl border px-4 py-3 text-[12px] font-bold"
          style={{ background: "rgba(124,58,237,0.1)", borderColor: "rgba(167,139,250,0.3)", color: "#c4b5fd" }}>
          {notice}
        </div>
      )}

      {/* Phase: Select */}
      {phase === "select" && (
        <>
          {boxGroups.map((group) => (
            <section key={group.label} className="flex flex-col gap-4">
              <div className="flex items-center gap-2">
                <h3 className="text-[11px] font-black uppercase tracking-[0.14em]" style={{ color: MUTED }}>{group.label}</h3>
                <span className="rounded-full px-2 py-0.5 text-[9px] font-black tabular-nums" style={{ background: "rgba(124,58,237,0.12)", color: "#a78bfa" }}>
                  {group.boxes.length}
                </span>
                <div className="flex-1 h-px" style={{ background: BORDER }} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {group.boxes.map((box) => (
                  <BoxCard
                    key={box.id}
                    box={box}
                    selected={selectedBoxId === box.id}
                    onSelect={() => setSelectedBoxId(box.id)}
                    onBuy={handlePurchase}
                    isPurchasing={purchasingBoxId === box.shopItemId}
                    coinBalance={currentBalance}
                  />
                ))}
              </div>
            </section>
          ))}
        </>
      )}

      {/* Phase: Opening */}
      {phase === "opening" && (
        <div className="rounded-4xl border"
          style={{ background: CARD, borderColor: selectedBoxDef.glowColor + "50" }}>
          <OpeningAnimation box={selectedBoxDef} />
        </div>
      )}

      {/* Phase: Reveal */}
      {phase === "reveal" && reward && (
        <div className="rounded-4xl border relative overflow-hidden"
          style={{
            background:  CARD,
            borderColor: RARITY_COLORS[reward.rarity] + "60",
            boxShadow:   `0 0 40px ${RARITY_GLOWS[reward.rarity]}`,
          }}>
          {/* Top accent */}
          <div className="h-1" style={{ background: `linear-gradient(90deg, ${RARITY_COLORS[reward.rarity]}, transparent)` }} />
          <RewardReveal
            reward={reward}
            onClose={handleClose}
            onOpenAnother={handleOpenAnother}
          />
        </div>
      )}
    </div>
  );
}