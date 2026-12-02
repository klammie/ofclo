"use client";
import { useState, useEffect, useRef, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { LandingNav } from "./LandingNav";

// ─── Theme ────────────────────────────────────────────────────────────────────
const P = "#ef3976";
const V = "#7c3aed";
const GRAD = `linear-gradient(135deg, ${V} 0%, ${P} 100%)`;
const BG = "#08080f";
const SURF = "#0c0c18";
const CARD_SOLID = "#121222";
const BORDER = "rgba(124,58,237,0.10)";
const BORDER_STRONG = "rgba(124,58,237,0.18)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";
const MUTED_STRONG = "rgba(232,228,240,0.72)";

// ─── Global animation styles ──────────────────────────────────────────────────
const GLOBAL_ANIMATIONS = `
  @keyframes fadeInUp {
    from { opacity: 0; transform: translateY(28px); }
    to { opacity: 1; transform: translateY(0); }
  }
  @keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
  }
  @keyframes scaleIn {
    from { opacity: 0; transform: scale(0.95); }
    to { opacity: 1; transform: scale(1); }
  }
  @keyframes float {
    0%, 100% { transform: translateY(0px); }
    50% { transform: translateY(-12px); }
  }
  @keyframes breathe {
    0%, 100% { opacity: 0.6; }
    50% { opacity: 1; }
  }
  @keyframes shimmer {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(100%); }
  }
  @keyframes priceChange {
    0% { opacity: 0; transform: translateY(8px) scale(0.96); }
    100% { opacity: 1; transform: translateY(0) scale(1); }
  }

  .animate-fade-in-up {
    animation: fadeInUp 0.7s cubic-bezier(0.16, 1, 0.3, 1) both;
  }
  .animate-fade-in {
    animation: fadeIn 0.6s ease both;
  }
  .animate-scale-in {
    animation: scaleIn 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
  }

  .btn-primary {
    position: relative;
    overflow: hidden;
    transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .btn-primary::before {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(135deg, rgba(255,255,255,0.2) 0%, transparent 60%);
    opacity: 0;
    transition: opacity 0.35s ease;
  }
  .btn-primary::after {
    content: '';
    position: absolute;
    top: 0;
    left: -100%;
    width: 100%;
    height: 100%;
    background: linear-gradient(90deg, transparent, rgba(255,255,255,0.12), transparent);
    transition: none;
  }
  .btn-primary:hover::before {
    opacity: 1;
  }
  .btn-primary:hover::after {
    animation: shimmer 0.8s ease forwards;
  }
  .btn-primary:hover {
    transform: translateY(-2px) scale(1.02);
    box-shadow: 0 16px 40px rgba(124,58,237,0.35);
  }
  .btn-primary:active {
    transform: translateY(0) scale(0.98);
    box-shadow: 0 8px 20px rgba(124,58,237,0.25);
  }

  .btn-secondary {
    position: relative;
    overflow: hidden;
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .btn-secondary:hover {
    transform: translateY(-1px);
    border-color: rgba(124,58,237,0.35) !important;
    background: rgba(124,58,237,0.06) !important;
    box-shadow: 0 8px 24px rgba(0,0,0,0.2);
  }
  .btn-secondary:active {
    transform: translateY(0) scale(0.98);
  }

  .card-hover {
    transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .card-hover:hover {
    transform: translateY(-6px);
    box-shadow: 0 24px 60px rgba(0,0,0,0.3), 0 0 0 1px rgba(124,58,237,0.15);
  }

  .feature-card {
    transition: all 0.35s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .feature-card:hover {
    transform: translateY(-4px);
    border-color: rgba(124,58,237,0.25) !important;
    box-shadow: 0 20px 50px rgba(0,0,0,0.25);
  }
  .feature-card:hover .feature-icon {
    transform: scale(1.1);
  }
  .feature-icon {
    transition: transform 0.35s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .plan-tab {
    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  }
  .plan-tab:hover {
    background: rgba(124,58,237,0.08);
  }
  .plan-tab-active {
    background: rgba(124,58,237,0.12) !important;
    border-color: rgba(124,58,237,0.4) !important;
    box-shadow: 0 4px 16px rgba(124,58,237,0.15);
  }

  .price-animate {
    animation: priceChange 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;
  }
`;

// ─── Icon helpers ─────────────────────────────────────────────────────────────
type IconProps = {
  color?: string;
  size?: number;
  strokeWidth?: number;
};

const ICON_PATHS = {
  arrowRight: "M17 8l4 4m0 0l-4 4m4-4H3",
  ticket: "M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 110 4v3a2 2 0 002 2h14a2 2 0 002-2v-3a2 2 0 110-4V7a2 2 0 00-2-2H5z",
  coins: "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  shop: ["M16 11V7a4 4 0 00-8 0v4", "M5 9h14l1 12H4L5 9z"],
  flame: [
    "M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z",
    "M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z",
  ],
  chat: "M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z",
  wallet: ["M3 10h18", "M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"],
  bolt: "M13 10V3L4 14h7v7l9-11h-7z",
  gift: "M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5.5A2.5 2.5 0 109.5 8H12zm-7 4h14M5 12a2 2 0 110-4h14a2 2 0 110 4M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7",
  sparkles: ["M5 3v4", "M3 5h4", "M6 17v4", "M4 19h4", "M13 3l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"],
  check: "M5 13l4 4L19 7",
  user: ["M16 7a4 4 0 11-8 0 4 4 0 018 0z", "M12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"],
  document: "M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z",
  badge: "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z",
};

function LineIcon({ d, color = "currentColor", size = 18, strokeWidth = 1.8 }: IconProps & { d: string | string[] }) {
  const paths = Array.isArray(d) ? d : [d];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      {paths.map((path, i) => (
        <path key={i} d={path} />
      ))}
    </svg>
  );
}

function GradientText({ children }: { children: ReactNode }) {
  return (
    <span
      style={{
        background: GRAD,
        WebkitBackgroundClip: "text",
        WebkitTextFillColor: "transparent",
        backgroundClip: "text",
      }}
    >
      {children}
    </span>
  );
}

function SectionEyebrow({ children, color = V }: { children: ReactNode; color?: string }) {
  return (
    <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.22em]" style={{ color }}>
      {children}
    </p>
  );
}

// ─── Animated counter ─────────────────────────────────────────────────────────
function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  const started = useRef(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[0];
      if (entry?.isIntersecting && !started.current) {
        started.current = true;
        const duration = 2000;
        const steps = 60;
        let step = 0;
        const timer = setInterval(() => {
          step++;
          const progress = step / steps;
          const eased = 1 - Math.pow(1 - progress, 3);
          setCount(Math.round(to * eased));
          if (step >= steps) clearInterval(timer);
        }, duration / steps);
      }
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [to]);

  return (
    <span ref={ref} className="tabular-nums">
      {count.toLocaleString()}
      {suffix}
    </span>
  );
}

// ─── Intersection Observer hook for scroll animations ─────────────────────────
function useInView(threshold = 0.15) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);

  return { ref, inView };
}

function AnimatedSection({ children, className = "", delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const { ref, inView } = useInView();
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: inView ? 1 : 0,
        transform: inView ? "translateY(0)" : "translateY(32px)",
        transition: `all 0.8s cubic-bezier(0.16, 1, 0.3, 1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

// ─── Creator card ─────────────────────────────────────────────────────────────
function CreatorShowcaseCard({
  name,
  tag,
  rarity,
  color,
  subscribers,
  avatarUrl,
  coverUrl,
  username,
}: {
  name: string;
  tag: string;
  rarity: string;
  color: string;
  subscribers: string;
  avatarUrl?: string | null;
  coverUrl?: string | null;
  username?: string | null;
}) {
  const href = username ? `/${username}` : "/signup";
  return (
    <Link
      href={href}
      className="card-hover group block overflow-hidden rounded-2xl border"
      style={{
        background: CARD_SOLID,
        borderColor: `${color}18`,
        textDecoration: "none",
      }}
    >
      {/* Cover */}
      <div
        className="relative h-28 overflow-hidden"
        style={{
          backgroundImage: coverUrl
            ? `linear-gradient(180deg, rgba(8,8,15,0.15), rgba(8,8,15,0.55)), url(${coverUrl})`
            : `linear-gradient(135deg, ${color}22, ${V}12)`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        <div
          className="absolute left-3.5 top-3.5 flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.16em]"
          style={{
            background: "rgba(8,8,15,0.6)",
            borderColor: `${color}35`,
            color,
            backdropFilter: "blur(12px)",
          }}
        >
          <span className="h-1.5 w-1.5 rounded-full animate-pulse" style={{ background: color }} />
          {rarity}
        </div>
      </div>

      {/* Avatar */}
      <div className="relative z-10 -mt-7 px-5">
        <div
          className="flex h-14 w-14 items-center justify-center overflow-hidden rounded-full border-[2.5px] text-lg font-bold text-white shadow-lg transition-transform duration-300 group-hover:scale-105"
          style={{
            background: `linear-gradient(135deg, ${color}55, ${V}35)`,
            borderColor: `${color}70`,
            boxShadow: `0 8px 24px ${color}20`,
          }}
        >
          {avatarUrl ? (
            <Image src={avatarUrl} alt={name} width={56} height={56} className="h-full w-full object-cover" />
          ) : (
            name[0]
          )}
        </div>
      </div>

      {/* Body */}
      <div className="px-5 pb-5 pt-4">
        <div className="mb-1.5 flex items-center gap-2">
          <p className="text-[14px] font-bold tracking-tight" style={{ color: TEXT }}>
            {name}
          </p>
          <svg className="h-4 w-4 shrink-0" viewBox="0 0 20 20" fill={color}>
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z"
            />
          </svg>
        </div>
        <p className="mb-2.5 text-[12px] leading-relaxed" style={{ color: MUTED }}>
          {tag}
        </p>
        <p className="mb-4 text-[12px] font-bold" style={{ color }}>
          {subscribers} subscribers
        </p>
        <div
          className="rounded-xl border py-2.5 text-center text-[11px] font-bold uppercase tracking-[0.08em] transition-all duration-300 group-hover:border-opacity-50 group-hover:bg-opacity-20"
          style={{
            background: `${color}08`,
            borderColor: `${color}20`,
            color,
          }}
        >
          View Profile
        </div>
      </div>
    </Link>
  );
}

// ─── Feature card ─────────────────────────────────────────────────────────────
function FeatureCard({
  icon,
  title,
  description,
  color,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  color: string;
}) {
  return (
    <div
      className="feature-card h-full rounded-2xl border p-7"
      style={{
        background: CARD_SOLID,
        borderColor: BORDER,
      }}
    >
      <div
        className="feature-icon mb-5 flex h-11 w-11 items-center justify-center rounded-xl border"
        style={{
          background: `${color}0c`,
          borderColor: `${color}1e`,
        }}
      >
        {icon}
      </div>
      <h3 className="mb-2.5 text-[15px] font-bold tracking-tight" style={{ color: TEXT }}>
        {title}
      </h3>
      <p className="text-[13px] leading-[1.7]" style={{ color: MUTED }}>
        {description}
      </p>
    </div>
  );
}

// ─── Stat card ────────────────────────────────────────────────────────────────
function StatCard({ value, suffix, label, color }: { value: number; suffix?: string; label: string; color: string }) {
  return (
    <div
      className="card-hover rounded-2xl border p-7 text-center"
      style={{
        background: CARD_SOLID,
        borderColor: BORDER,
      }}
    >
      <div className="mx-auto mb-4 h-0.75 w-9 rounded-full" style={{ background: color, opacity: 0.8 }} />
      <p className="text-[30px] font-extrabold leading-none tracking-tight" style={{ color: TEXT }}>
        <Counter to={value} suffix={suffix} />
      </p>
      <p className="mt-3 text-[11px] font-semibold uppercase tracking-[0.16em]" style={{ color: MUTED }}>
        {label}
      </p>
    </div>
  );
}

// ─── Fan Pass reward tile ─────────────────────────────────────────────────────
function PassReward({ icon, label, color, background }: { icon: ReactNode; label: string; color: string; background: string }) {
  return (
    <div
      className="flex w-24 flex-col items-center gap-2.5 rounded-xl border p-3.5 text-center transition-transform duration-300 hover:scale-105 sm:w-28"
      style={{
        background,
        borderColor: `${color}20`,
      }}
    >
      {icon}
      <p className="text-[10px] font-bold leading-snug" style={{ color }}>
        {label}
      </p>
    </div>
  );
}

// ─── Fan Pass preview card ────────────────────────────────────────────────────
function FanPassPreview() {
  const rewards = [
    {
      level: 5,
      freeLabel: "100 Coins",
      freeColor: "#94a3b8",
      freeIcon: <LineIcon d={ICON_PATHS.coins} color="#94a3b8" size={18} />,
      vipLabel: "Creator Badge",
      vipColor: "#fbbf24",
      vipIcon: <LineIcon d={ICON_PATHS.badge} color="#fbbf24" size={18} />,
    },
    {
      level: 10,
      freeLabel: "Mystery Box",
      freeColor: "#38bdf8",
      freeIcon: <LineIcon d={ICON_PATHS.gift} color="#38bdf8" size={18} />,
      vipLabel: "Epic Creator",
      vipColor: V,
      vipIcon: <LineIcon d={ICON_PATHS.user} color={V} size={18} />,
    },
    {
      level: 15,
      freeLabel: "250 Coins",
      freeColor: "#94a3b8",
      freeIcon: <LineIcon d={ICON_PATHS.coins} color="#94a3b8" size={18} />,
      vipLabel: "Exclusive Post",
      vipColor: P,
      vipIcon: <LineIcon d={ICON_PATHS.document} color={P} size={18} />,
    },
  ];

  return (
    <div
      className="overflow-hidden rounded-2xl border"
      style={{
        background: CARD_SOLID,
        borderColor: BORDER_STRONG,
        boxShadow: "0 32px 80px rgba(5,5,10,0.4)",
        animation: "float 6s ease-in-out infinite",
      }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between border-b px-6 py-4"
        style={{ background: SURF, borderColor: BORDER }}
      >
        <div className="flex items-center gap-2.5">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-lg"
            style={{ background: "rgba(251,191,36,0.08)", border: "1px solid rgba(251,191,36,0.15)" }}
          >
            <LineIcon d={ICON_PATHS.sparkles} color="#fbbf24" size={14} />
          </span>
          <span className="text-[14px] font-bold" style={{ color: TEXT }}>
            Fan Pass — Season 1
          </span>
        </div>
        <span
          className="rounded-full border px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide"
          style={{
            background: "rgba(239,57,118,0.06)",
            borderColor: "rgba(239,57,118,0.15)",
            color: P,
          }}
        >
          14 days left
        </span>
      </div>

      {/* Track labels */}
      <div className="flex items-center justify-between px-6 pb-3 pt-5">
        <span className="text-[9px] font-bold uppercase tracking-[0.2em]" style={{ color: MUTED }}>
          Free Track
        </span>
        <span className="text-[9px] font-bold uppercase tracking-[0.2em]" style={{ color: P }}>
          Premium Track
        </span>
      </div>

      {/* Reward rows */}
      <div className="relative flex flex-col gap-6 px-6 pb-6">
        <div
          className="absolute bottom-3 left-1/2 top-3 w-px -translate-x-1/2"
          style={{
            background: `repeating-linear-gradient(to bottom, ${BORDER} 0, ${BORDER} 5px, transparent 5px, transparent 10px)`,
          }}
        />
        {rewards.map((reward) => (
          <div key={reward.level} className="flex items-center justify-between gap-3">
            <div className="flex flex-1 justify-end">
              <PassReward icon={reward.freeIcon} label={reward.freeLabel} color={reward.freeColor} background="rgba(124,58,237,0.04)" />
            </div>
            <div
              className="z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white shadow-lg"
              style={{ background: GRAD, boxShadow: "0 4px 16px rgba(124,58,237,0.3)" }}
            >
              {reward.level}
            </div>
            <div className="flex flex-1 justify-start">
              <PassReward icon={reward.vipIcon} label={reward.vipLabel} color={reward.vipColor} background="rgba(239,57,118,0.04)" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── VIP Plan data ────────────────────────────────────────────────────────────
type PlanKey = "monthly" | "quarterly" | "yearly";

const VIP_PLANS: Record<PlanKey, { label: string; price: string; period: string; save?: string; total?: string }> = {
  monthly: {
    label: "Monthly",
    price: "$14.99",
    period: "/month",
  },
  quarterly: {
    label: "3 Months",
    price: "$12.99",
    period: "/month",
    save: "Save 13%",
    total: "$38.97 billed every 3 months",
  },
  yearly: {
    label: "Yearly",
    price: "$9.99",
    period: "/month",
    save: "Save 33%",
    total: "$119.88 billed annually",
  },
};

// ─── MAIN LANDING PAGE ────────────────────────────────────────────────────────
interface FeaturedCreator {
  id: string;
  userId: string;
  name: string;
  username: string;
  avatarUrl: string | null;
  coverUrl: string | null;
  subscriberCount: number;
  bio: string | null;
  rarity: "common" | "rare" | "epic" | "legendary";
  standardPrice: number | null;
}

interface LandingPageProps {
  featuredCreators?: FeaturedCreator[];
}

const RARITY_CONFIG: Record<FeaturedCreator["rarity"], { color: string; label: string }> = {
  legendary: { color: "#fbbf24", label: "Icon" },
  epic: { color: "#a78bfa", label: "Spotlight" },
  rare: { color: "#38bdf8", label: "Rising" },
  common: { color: P, label: "New" },
};

export default function LandingPage({ featuredCreators = [] }: LandingPageProps) {
  const [selectedPlan, setSelectedPlan] = useState<PlanKey>("yearly");

  const fanPassPoints = [
    { icon: ICON_PATHS.bolt, label: "Earn XP from every action", color: "#fbbf24" },
    { icon: ICON_PATHS.gift, label: "Unlock rewards at every level", color: P },
    { icon: ICON_PATHS.sparkles, label: "VIP track with exclusive perks", color: V },
    { icon: ICON_PATHS.flame, label: "Daily login streak bonuses", color: "#fb923c" },
  ];

  const creatorStats = [
    { value: "80%", label: "You keep", color: "#4ade80" },
    { value: "$20", label: "Min withdrawal", color: "#fbbf24" },
    { value: "1-3d", label: "Payout speed", color: "#38bdf8" },
    { value: "∞", label: "Subscriber limit", color: V },
  ];

  const creatorSteps = [
    { n: "01", title: "Apply", desc: "Submit your identity verification and creator profile." },
    { n: "02", title: "Get Approved", desc: "Our team reviews your application within 1-3 business days." },
    { n: "03", title: "Set Your Price", desc: "Choose your standard and VIP subscription prices." },
    { n: "04", title: "Get Paid", desc: "Earn monthly. Withdraw to your bank or crypto wallet anytime." },
  ];

  const freeFeatures = [
    "Browse all creators",
    "Subscribe to creators",
    "Free track Fan Pass rewards",
    "Daily login streak bonuses",
    "Earn coins through quests",
    "Basic fan shop access",
  ];

  const vipFeatures = [
    "Everything in Free",
    "VIP reward track unlocked",
    "2× XP multiplier on all quests",
    "Instant reward unlocks",
    "Exclusive VIP badges & gifts",
    "Priority messaging",
    "Exclusive access to Featured Creators",
  ];

  const activePlan = VIP_PLANS[selectedPlan];

  return (
    <div
      style={{
        background: BG,
        color: TEXT,
        fontFamily: "'Inter', 'Be Vietnam Pro', -apple-system, sans-serif",
        overflowX: "hidden",
      }}
    >
      <style>{GLOBAL_ANIMATIONS}</style>
      <LandingNav anchored={true} />

      {/* ══════════════════════════════════════════════════════════════
          HERO
      ══════════════════════════════════════════════════════════════ */}
      <section className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 pb-28 pt-36">
        {/* Background */}
        <div className="pointer-events-none absolute inset-0">
          <div
            className="absolute -left-48 -top-45 h-150 w-150 rounded-full opacity-[0.12]"
            style={{ background: `radial-gradient(circle, ${V}, transparent 65%)`, animation: "breathe 8s ease-in-out infinite" }}
          />
          <div
            className="absolute -right-36 -bottom-40 h-130 w-130 rounded-full opacity-[0.09]"
            style={{ background: `radial-gradient(circle, ${P}, transparent 68%)`, animation: "breathe 10s ease-in-out infinite 2s" }}
          />
          <div
            className="absolute left-1/2 top-1/3 h-75 w-75 -translate-x-1/2 rounded-full opacity-[0.05]"
            style={{ background: `radial-gradient(circle, ${V}, transparent 70%)`, animation: "breathe 6s ease-in-out infinite 1s" }}
          />
          <div
            className="absolute inset-0 opacity-[0.015]"
            style={{
              backgroundImage: `linear-gradient(rgba(124,58,237,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(124,58,237,0.1) 1px, transparent 1px)`,
              backgroundSize: "64px 64px",
            }}
          />
        </div>

        <div className="relative z-10 mx-auto max-w-4xl text-center">
          {/* Badge */}
          <div
            className="animate-fade-in-up mb-9 inline-flex items-center gap-2.5 rounded-full border px-5 py-2 text-[11px] font-bold uppercase tracking-[0.16em]"
            style={{
              background: "rgba(124,58,237,0.06)",
              borderColor: "rgba(124,58,237,0.16)",
              color: "#a78bfa",
              animationDelay: "0.1s",
            }}
          >
            <span className="h-1.5 w-1.5 animate-pulse rounded-full" style={{ background: V }} />
            The creator platform that reward$ real fanz
          </div>

          {/* Headline */}
          <h1
            className="animate-fade-in-up mb-7 text-[52px] font-extrabold leading-[1.04] tracking-[-0.03em] sm:text-[64px] lg:text-[76px]"
            style={{ animationDelay: "0.2s" }}
          >
            Your fandom
            <br />
            <GradientText>pays off.</GradientText>
          </h1>

          {/* Subheadline */}
          <p
            className="animate-fade-in-up mx-auto mb-12 max-w-2xl text-[17px] leading-[1.75] sm:text-[19px]"
            style={{ color: MUTED_STRONG, animationDelay: "0.35s" }}
          >
            Subscribe to your favourite creators, earn rewards with the Fan Pass,
            spend coins in the shop — and get rewarded just for showing up.
          </p>

          {/* CTA buttons */}
          <div className="animate-fade-in-up mb-16 flex flex-col items-center justify-center gap-4 sm:flex-row" style={{ animationDelay: "0.5s" }}>
            <Link
              href="/signup"
              className="btn-primary inline-flex items-center gap-2.5 rounded-xl px-8 py-4 text-[14px] font-bold text-white"
              style={{
                background: GRAD,
                boxShadow: "0 12px 36px rgba(124,58,237,0.25)",
                textDecoration: "none",
              }}
            >
              Start for Free
              <LineIcon d={ICON_PATHS.arrowRight} color="#ffffff" size={16} strokeWidth={2.4} />
            </Link>
            <Link
              href="#creators"
              className="btn-secondary inline-flex items-center gap-2.5 rounded-xl border px-8 py-4 text-[14px] font-bold"
              style={{
                borderColor: BORDER_STRONG,
                color: TEXT,
                background: "rgba(255,255,255,0.02)",
                textDecoration: "none",
              }}
            >
              Explore Creators
            </Link>
          </div>

          {/* Social proof */}
          <div
            className="animate-fade-in-up flex flex-col items-center justify-center gap-3.5 text-[13px] sm:flex-row"
            style={{ color: MUTED, animationDelay: "0.65s" }}
          >
            <div className="flex -space-x-2.5">
              {[
                { initial: "A", color: P },
                { initial: "K", color: V },
                { initial: "J", color: "#38bdf8" },
                { initial: "E", color: "#4ade80" },
                { initial: "R", color: "#fbbf24" },
              ].map((item) => (
                <div
                  key={item.initial}
                  className="flex h-9 w-9 items-center justify-center rounded-full border-[2.5px] text-[10px] font-bold text-white transition-transform duration-200 hover:scale-110"
                  style={{ background: item.color, borderColor: BG }}
                >
                  {item.initial}
                </div>
              ))}
            </div>
            <span>
              Join <strong style={{ color: TEXT }}>20,000+</strong> fans already on the platform
            </span>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          STATS
      ══════════════════════════════════════════════════════════════ */}
      <section className="border-y px-6 py-16" style={{ background: SURF, borderColor: BORDER }}>
        <AnimatedSection>
          <div className="mx-auto grid max-w-5xl grid-cols-2 gap-5 sm:grid-cols-4">
            <StatCard value={20000} suffix="+" label="Active Fans" color={P} />
            <StatCard value={400} suffix="+" label="Creators" color={V} />
            <StatCard value={18000} suffix="+" label="Subscriptions" color="#38bdf8" />
            <StatCard value={800000} suffix="+" label="Payed Out" color="#fbbf24" />
          </div>
        </AnimatedSection>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          CREATOR SHOWCASE
      ══════════════════════════════════════════════════════════════ */}
      <section id="creators" className="px-6 py-28">
        <div className="mx-auto max-w-6xl">
          <AnimatedSection>
            <div className="mx-auto mb-16 max-w-2xl text-center">
              <SectionEyebrow>Discover Creators</SectionEyebrow>
              <h2 className="mb-5 text-[38px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[48px]">
                Find creators you&apos;ll <GradientText>luv</GradientText>
              </h2>
              <p className="text-[15px] leading-[1.75]" style={{ color: MUTED }}>
                From fresh faces to fan-favorite icons, discover creators worth
                following and find a community that feels like yours.
              </p>
            </div>
          </AnimatedSection>

          <AnimatedSection delay={150}>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {featuredCreators.length > 0 ? (
                featuredCreators.map((c) => {
                  const rc = RARITY_CONFIG[c.rarity] ?? RARITY_CONFIG.common;
                  const subs =
                    c.subscriberCount >= 1_000_000
                      ? `${(c.subscriberCount / 1_000_000).toFixed(1)}M`
                      : c.subscriberCount >= 1000
                      ? `${(c.subscriberCount / 1000).toFixed(1)}k`
                      : String(c.subscriberCount);
                  return (
                    <CreatorShowcaseCard
                      key={c.id}
                      name={c.name}
                      tag={c.bio?.slice(0, 30) ?? "Creator"}
                      rarity={rc.label}
                      color={rc.color}
                      subscribers={subs}
                      avatarUrl={c.avatarUrl}
                      coverUrl={c.coverUrl}
                      username={c.username}
                    />
                  );
                })
              ) : (
                <>
                  <CreatorShowcaseCard name="Alysia Megan" tag="Lifestyle & Wellness" rarity="Icon" color="#fbbf24" subscribers="42.1k" />
                  <CreatorShowcaseCard name="Kira Shanon" tag="Art & Fashion" rarity="Spotlight" color="#a78bfa" subscribers="8.2k" />
                  <CreatorShowcaseCard name="Jasun Luv" tag="Gaming & Entertainment" rarity="Rising" color="#38bdf8" subscribers="1.2k" />
                  <CreatorShowcaseCard name="Nova Dreams" tag="Music & Vibes" rarity="New" color={P} subscribers="45" />
                </>
              )}
            </div>
          </AnimatedSection>

        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          FEATURES
      ══════════════════════════════════════════════════════════════ */}
      <section id="features" className="border-y px-6 py-28" style={{ background: SURF, borderColor: BORDER }}>
        <div className="mx-auto max-w-6xl">
          <AnimatedSection>
            <div className="mx-auto mb-16 max-w-2xl text-center">
              <SectionEyebrow color={P}>Everything you need</SectionEyebrow>
              <h2 className="text-[38px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[48px]">
                Built for fans. Built for creators.
              </h2>
            </div>
          </AnimatedSection>

          <AnimatedSection delay={150}>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              <FeatureCard color={P} title="Fan Pass" icon={<LineIcon d={ICON_PATHS.ticket} color={P} size={20} />} description="Earn just for being a fan. Earn XP from daily quests, login streaks and activity. Free and VIP tracks with exclusive rewards at every level." />
              <FeatureCard color="#fbbf24" title="Coin Economy" icon={<LineIcon d={ICON_PATHS.coins} color="#fbbf24" size={20} />} description="Earn coins through quests and streaks. Spend them in the shop on badges, boosters, streak freezes, mystery boxes and more." />
              <FeatureCard color={V} title="Fan Shop" icon={<LineIcon d={ICON_PATHS.shop} color={V} size={20} />} description="A full coin-powered shop. Buy XP boosters, profile badges, gifts to send creators, and VIP passes — all with coins you've earned." />
              <FeatureCard color="#fb923c" title="Login Streaks" icon={<LineIcon d={ICON_PATHS.flame} color="#fb923c" size={20} />} description="Daily login bonuses that reward consistency. Hit 3, 7, 14 and 30-day milestones for big coin and XP drops. Protect your streak with freezes." />
              <FeatureCard color="#38bdf8" title="Direct Messaging" icon={<LineIcon d={ICON_PATHS.chat} color="#38bdf8" size={20} />} description="Chat directly with your favourite creators. Subscribers get priority messaging and creators can send exclusive DMs to their top fans." />
              <FeatureCard color="#4ade80" title="Built-in Wallet" icon={<LineIcon d={ICON_PATHS.wallet} color="#4ade80" size={20} />} description="Deposit with crypto (BTC, ETH, USDT and more). Withdraw earnings via bank transfer or crypto. Full transaction history." />
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          FAN PASS PREVIEW
      ══════════════════════════════════════════════════════════════ */}
      <section id="fan-pass" className="relative overflow-hidden border-y px-6 py-24 sm:py-28" style={{ background: SURF, borderColor: BORDER }}>
        <div className="pointer-events-none absolute inset-0">
          <div
            className="absolute left-1/2 top-0 h-96 w-96 -translate-x-1/2 rounded-full opacity-[0.12] blur-3xl"
            style={{ background: `radial-gradient(circle, ${V}, transparent 68%)` }}
          />
          <div
            className="absolute -bottom-48 -right-36 h-96 w-96 rounded-full opacity-[0.08] blur-3xl"
            style={{ background: `radial-gradient(circle, ${P}, transparent 68%)` }}
          />
        </div>
        <div className="relative mx-auto max-w-6xl">
          <AnimatedSection>
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <span
                className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border"
                style={{ background: "rgba(124,58,237,0.12)", borderColor: BORDER_STRONG }}
              >
                <LineIcon d={ICON_PATHS.ticket} color="#c4b5fd" size={22} />
              </span>
              <SectionEyebrow>Fan Pass</SectionEyebrow>
              <h2 className="mb-5 text-[38px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[48px]">
                Make every day <GradientText>count</GradientText>
              </h2>
              <p className="mx-auto max-w-xl text-[15px] leading-[1.8]" style={{ color: MUTED }}>
                Take on quests, keep your streak alive, and level up through the season.
                Every milestone brings new rewards—with free and VIP tracks to explore.
              </p>
            </div>
          </AnimatedSection>

          <AnimatedSection delay={120}>
            <div className="mx-auto max-w-2xl">
              <FanPassPreview />
            </div>
          </AnimatedSection>

          <AnimatedSection delay={220}>
            <div className="mx-auto mt-10 grid max-w-5xl grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {fanPassPoints.map((point) => (
                <div
                  key={point.label}
                  className="flex items-center gap-3 rounded-xl border p-4"
                  style={{ background: "rgba(18,18,34,0.72)", borderColor: BORDER }}
                >
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                    style={{ background: `${point.color}0a`, borderColor: `${point.color}1a` }}
                  >
                    <LineIcon d={point.icon} color={point.color} size={16} />
                  </span>
                  <span className="text-[12px] font-semibold leading-snug" style={{ color: TEXT }}>
                    {point.label}
                  </span>
                </div>
              ))}
            </div>
          </AnimatedSection>

          <AnimatedSection delay={300}>
            <div className="mt-9 text-center">
              <Link
                href="/signup"
                className="btn-primary inline-flex items-center gap-2.5 rounded-xl px-7 py-3.5 text-[13px] font-bold text-white"
                style={{
                  background: GRAD,
                  boxShadow: "0 10px 28px rgba(124,58,237,0.22)",
                  textDecoration: "none",
                }}
              >
                Start Earning Rewards
                <LineIcon d={ICON_PATHS.arrowRight} color="#ffffff" size={15} strokeWidth={2.4} />
              </Link>
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          FAN STATUS
      ══════════════════════════════════════════════════════════════ */}
      <section id="status" className="border-y px-6 py-28" style={{ background: SURF, borderColor: BORDER }}>
        <div className="mx-auto max-w-6xl">
          <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-2">
            <AnimatedSection>
              <div>
                <SectionEyebrow color={P}>Fan Status</SectionEyebrow>
                <h2 className="mb-6 text-[38px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[48px]">
                  Your activity, <GradientText>recognized</GradientText>
                </h2>
                <p className="mb-9 text-[15px] leading-[1.8]" style={{ color: MUTED }}>
                  Fan Status is your progress and rewards for being part of FanzLuv. Earn Status XP
                  as you engage across the platform, separate from Fan Pass XP and rise through
                  four ranks to unlock new perks and discounts along the way.
                </p>
                <div className="grid gap-4 sm:grid-cols-3">
                  {[
                    {
                      icon: ICON_PATHS.badge,
                      title: "Show your status",
                      description: "Earn standout profile badges and separate yourself as you rank up.",
                      color: V,
                    },
                    {
                      icon: ICON_PATHS.coins,
                      title: "Get more value",
                      description: "Unlock coin bonuses, discounts, and better shop rewards.",
                      color: P,
                    },
                    {
                      icon: ICON_PATHS.gift,
                      title: "Unlock exclusives",
                      description: "Reach higher ranks for special drops and exclusive content.",
                      color: "#fbbf24",
                    },
                  ].map((benefit) => (
                    <div
                      key={benefit.title}
                      className="rounded-2xl border p-5"
                      style={{ background: CARD_SOLID, borderColor: BORDER }}
                    >
                      <span
                        className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border"
                        style={{ background: `${benefit.color}12`, borderColor: `${benefit.color}30` }}
                      >
                        <LineIcon d={benefit.icon} color={benefit.color} size={18} />
                      </span>
                      <h3 className="mb-2 text-[13px] font-bold" style={{ color: TEXT }}>
                        {benefit.title}
                      </h3>
                      <p className="text-[12px] leading-[1.7]" style={{ color: MUTED }}>
                        {benefit.description}
                      </p>
                    </div>
                  ))}
                </div>
                <Link
                  href="/signup"
                  className="btn-primary mt-8 inline-flex items-center gap-2.5 rounded-xl px-7 py-3.5 text-[13px] font-bold text-white"
                  style={{
                    background: GRAD,
                    boxShadow: "0 10px 28px rgba(124,58,237,0.22)",
                    textDecoration: "none",
                  }}
                >
                  Start Building Your Status
                  <LineIcon d={ICON_PATHS.arrowRight} color="#ffffff" size={15} strokeWidth={2.4} />
                </Link>
              </div>
            </AnimatedSection>

            <AnimatedSection delay={150}>
              <div className="rounded-3xl border p-6 sm:p-8" style={{ background: CARD_SOLID, borderColor: BORDER }}>
                <div className="mb-7">
                  <p className="text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: MUTED }}>
                    The four status ranks
                  </p>
                  <p className="mt-2 text-[14px] font-semibold" style={{ color: TEXT }}>
                    Keep showing up. Keep leveling up.
                  </p>
                </div>
                <div className="grid gap-3">
                  {[
                    { label: "Explorer", detail: "Your journey starts here", color: "#38bdf8", emoji: "🧭" },
                    { label: "Supporter", detail: "More perks as you engage", color: "#a78bfa", emoji: "💙" },
                    { label: "Fanatic", detail: "Unlock even more rewards", color: P, emoji: "🔥" },
                    { label: "Presidential", detail: "Reach the highest status", color: "#fbbf24", emoji: "👑" },
                  ].map((tier, index) => (
                    <div
                      key={tier.label}
                      className="flex items-center gap-4 rounded-2xl border p-4"
                      style={{
                        background: `${tier.color}0a`,
                        borderColor: `${tier.color}30`,
                      }}
                    >
                      <span
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl"
                        style={{ background: `${tier.color}18` }}
                      >
                        {tier.emoji}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] font-bold" style={{ color: tier.color }}>
                          {tier.label}
                        </p>
                        <p className="mt-1 text-[11px]" style={{ color: MUTED }}>
                          {tier.detail}
                        </p>
                      </div>
                      {index < 3 && (
                        <LineIcon d={ICON_PATHS.arrowRight} color={`${tier.color}99`} size={16} />
                      )}
                    </div>
                  ))}
                </div>
                <p className="mt-5 text-center text-[11px] leading-relaxed" style={{ color: MUTED }}>
                  Track your XP, rank, perks, and ways to earn more from your status badge.
                </p>
              </div>
            </AnimatedSection>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          FOR CREATORS
      ══════════════════════════════════════════════════════════════ */}
      <section className="border-y px-6 py-24 sm:py-28" style={{ background: SURF, borderColor: BORDER }}>
        <div className="mx-auto max-w-6xl">
          <AnimatedSection>
            <div className="mx-auto mb-12 max-w-2xl text-center">
              <SectionEyebrow color={P}>For Creators</SectionEyebrow>
              <h2 className="mb-5 text-[38px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[48px]">
                Make your audience <GradientText>your business</GradientText>
              </h2>
              <p className="text-[15px] leading-[1.8]" style={{ color: MUTED }}>
                Grow your community, set your own prices, and get paid on your terms.
              </p>
            </div>
          </AnimatedSection>

          <AnimatedSection delay={100}>
            <div
              className="relative mb-12 overflow-hidden rounded-3xl border p-7 sm:p-10 lg:p-12"
              style={{
                background: `radial-gradient(ellipse at 12% 0%, ${V}30, transparent 48%), radial-gradient(ellipse at 100% 100%, ${P}24, transparent 45%), ${CARD_SOLID}`,
                borderColor: BORDER_STRONG,
              }}
            >
              <div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
                <div className="max-w-xl">
                  <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.18em]" style={{ color: "#c4b5fd" }}>
                    Your work. Your community. Your earnings.
                  </p>
                  <h3 className="mb-3 text-[26px] font-extrabold leading-tight sm:text-[32px]" style={{ color: TEXT }}>
                    Keep <span style={{ color: "#f9a8d4" }}>80%</span> of what you earn
                  </h3>
                  <p className="max-w-lg text-[13px] leading-[1.8]" style={{ color: MUTED_STRONG }}>
                    Choose your subscription prices and withdraw your earnings by bank transfer or crypto.
                    No audience limits—just the freedom to build your creator business your way.
                  </p>
                </div>
                <Link
                  href="/dashboard/user/apply-creator"
                  className="btn-primary inline-flex shrink-0 items-center gap-2.5 rounded-xl px-7 py-3.5 text-[13px] font-bold text-white"
                  style={{
                    background: GRAD,
                    boxShadow: "0 10px 28px rgba(239,57,118,0.2)",
                    textDecoration: "none",
                  }}
                >
                  Apply to Become a Creator
                  <LineIcon d={ICON_PATHS.arrowRight} color="#ffffff" size={15} strokeWidth={2.4} />
                </Link>
              </div>
              <div className="relative mt-9 grid grid-cols-2 gap-3 border-t pt-6 sm:grid-cols-4 sm:gap-0" style={{ borderColor: BORDER_STRONG }}>
                {creatorStats.map((stat, index) => (
                  <div
                    key={stat.label}
                    className={`px-3 py-2 sm:px-5 ${index > 0 ? "sm:border-l" : ""}`}
                    style={{ borderColor: BORDER_STRONG }}
                  >
                    <p className="text-[22px] font-extrabold leading-none" style={{ color: stat.color }}>
                      {stat.value}
                    </p>
                    <p className="mt-2.5 text-[11px] font-medium" style={{ color: MUTED }}>
                      {stat.label}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </AnimatedSection>

          <AnimatedSection delay={200}>
            <div>
              <div className="mb-6 flex items-center justify-between gap-4">
                <h3 className="text-[16px] font-bold" style={{ color: TEXT }}>
                  From application to your first payout
                </h3>
                <span className="hidden text-[11px] font-medium sm:block" style={{ color: MUTED }}>
                  A simple path to get started
                </span>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {creatorSteps.map((step, index) => (
                  <div
                    key={step.n}
                    className="relative rounded-2xl border p-5"
                    style={{ background: CARD_SOLID, borderColor: BORDER }}
                  >
                    <div className="mb-5 flex items-center justify-between">
                      <span
                        className="flex h-10 w-10 items-center justify-center rounded-xl text-[11px] font-extrabold"
                        style={{
                          background: "rgba(124,58,237,0.12)",
                          border: "1px solid rgba(124,58,237,0.24)",
                          color: "#c4b5fd",
                        }}
                      >
                        {step.n}
                      </span>
                      {index < creatorSteps.length - 1 && (
                        <LineIcon d={ICON_PATHS.arrowRight} color={`${P}99`} size={16} />
                      )}
                    </div>
                    <p className="mb-2 text-[14px] font-bold" style={{ color: TEXT }}>
                      {step.title}
                    </p>
                    <p className="text-[12px] leading-[1.7]" style={{ color: MUTED }}>
                      {step.desc}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          PRICING
      ══════════════════════════════════════════════════════════════ */}
      <section id="pricing" className="px-6 py-28">
        <div className="mx-auto max-w-4xl">
          <AnimatedSection>
            <div className="mx-auto mb-16 max-w-2xl text-center">
              <SectionEyebrow>Pricing</SectionEyebrow>
              <h2 className="mb-5 text-[38px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[48px]">
                Free to join.
                <br />
                Pay to unlock more.
              </h2>
              <p className="text-[15px]" style={{ color: MUTED }}>
                Start for free. Upgrade when you&apos;re ready for the full experience.
              </p>
            </div>
          </AnimatedSection>

          <AnimatedSection delay={150}>
            <div className="grid grid-cols-1 gap-7 sm:grid-cols-2">
              {/* ── Free Plan ── */}
              <div
                className="card-hover flex h-full flex-col rounded-2xl border p-9"
                style={{ background: CARD_SOLID, borderColor: BORDER }}
              >
                <div>
                  <p className="mb-3 text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: MUTED }}>
                    Free Fan
                  </p>
                  <p className="text-[42px] font-extrabold leading-none tracking-tight" style={{ color: TEXT }}>
                    $0
                  </p>
                  <p className="mt-3 text-[12px]" style={{ color: MUTED }}>
                    Forever free
                  </p>
                </div>
                <div className="my-7 h-px" style={{ background: BORDER }} />
                <ul className="mb-9 flex flex-col gap-3.5">
                  {freeFeatures.map((feature) => (
                    <li key={feature} className="flex items-start gap-3 text-[13px]" style={{ color: MUTED }}>
                      <span className="mt-0.5 shrink-0">
                        <LineIcon d={ICON_PATHS.check} color="#4ade80" size={14} strokeWidth={2.5} />
                      </span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href="/signup"
                  className="btn-secondary mt-auto block rounded-xl border py-3.5 text-center text-[13px] font-bold"
                  style={{
                    borderColor: BORDER,
                    color: TEXT,
                    textDecoration: "none",
                    background: "rgba(255,255,255,0.02)",
                  }}
                >
                  Get Started Free
                </Link>
              </div>

              {/* ── VIP Plan ── */}
              <div
                className="card-hover relative flex h-full flex-col rounded-2xl border p-9"
                style={{
                  background: `linear-gradient(165deg, rgba(124,58,237,0.12) 0%, ${CARD_SOLID} 55%)`,
                  borderColor: "rgba(124,58,237,0.3)",
                  boxShadow: "0 24px 64px rgba(124,58,237,0.12)",
                }}
              >
                <span
                  className="absolute right-6 top-6 rounded-full px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-white"
                  style={{ background: GRAD, boxShadow: "0 4px 12px rgba(124,58,237,0.3)" }}
                >
                  Popular
                </span>

                <div>
                  <p className="mb-4 text-[11px] font-bold uppercase tracking-[0.2em]" style={{ color: "#a78bfa" }}>
                    VIP Fan Pass
                  </p>

                  {/* ── Plan Selector Tabs ── */}
                  <div
                    className="mb-6 flex rounded-xl border p-1.5"
                    style={{ background: "rgba(8,8,15,0.4)", borderColor: BORDER }}
                  >
                    {(Object.keys(VIP_PLANS) as PlanKey[]).map((key) => {
                      const plan = VIP_PLANS[key];
                      const isActive = selectedPlan === key;
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() => setSelectedPlan(key)}
                          className={`plan-tab relative flex-1 rounded-lg px-3 py-2.5 text-center text-[11px] font-bold transition-all duration-300 ${isActive ? "plan-tab-active" : ""}`}
                          style={{
                            border: `1px solid ${isActive ? "rgba(124,58,237,0.4)" : "transparent"}`,
                            color: isActive ? TEXT : MUTED,
                            cursor: "pointer",
                            background: isActive ? "rgba(124,58,237,0.12)" : "transparent",
                          }}
                        >
                          {plan.label}
                          {plan.save && (
                            <span
                              className="absolute -right-1 -top-1.5 rounded-full px-1.5 py-0.5 text-[8px] font-bold text-white"
                              style={{
                                background: key === "yearly" ? "#4ade80" : "#fbbf24",
                                color: key === "yearly" ? "#052e16" : "#451a03",
                              }}
                            >
                              {plan.save}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* ── Dynamic Price Display ── */}
                  <div key={selectedPlan} className="price-animate">
                    <div className="flex items-baseline gap-1.5">
                      <p className="text-[42px] font-extrabold leading-none tracking-tight" style={{ color: TEXT }}>
                        {activePlan.price}
                      </p>
                      <span className="text-[14px] font-medium" style={{ color: MUTED }}>
                        {activePlan.period}
                      </span>
                    </div>
                    {activePlan.total && (
                      <p className="mt-2 text-[12px]" style={{ color: MUTED }}>
                        {activePlan.total}
                      </p>
                    )}
                    {!activePlan.total && (
                      <p className="mt-2 text-[12px]" style={{ color: MUTED }}>
                        Billed monthly. Cancel anytime.
                      </p>
                    )}
                  </div>
                </div>

                <div className="my-7 h-px" style={{ background: BORDER }} />

                <ul className="mb-9 flex flex-col gap-3.5">
                  {vipFeatures.map((feature) => (
                    <li key={feature} className="flex items-start gap-3 text-[13px]" style={{ color: TEXT }}>
                      <span className="mt-0.5 shrink-0">
                        <LineIcon d={ICON_PATHS.check} color={P} size={14} strokeWidth={2.5} />
                      </span>
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="/signup"
                  className="btn-primary mt-auto block rounded-xl py-3.5 text-center text-[13px] font-bold text-white"
                  style={{
                    background: GRAD,
                    boxShadow: "0 10px 28px rgba(124,58,237,0.25)",
                    textDecoration: "none",
                  }}
                >
                  Get VIP Pass — {activePlan.price}{activePlan.period}
                </Link>
              </div>
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════════
          CTA FOOTER BANNER
      ══════════════════════════════════════════════════════════════ */}
      <section className="px-6 py-28" style={{ background: SURF }}>
        <div className="mx-auto max-w-3xl">
          <AnimatedSection>
            <div
              className="relative overflow-hidden rounded-3xl border px-7 py-16 text-center sm:px-14"
              style={{ background: CARD_SOLID, borderColor: BORDER_STRONG }}
            >
              <div
                className="pointer-events-none absolute inset-0"
                style={{ background: `radial-gradient(ellipse 70% 90% at 50% 0%, rgba(124,58,237,0.12), transparent)` }}
              />
              <div className="relative z-10">
                <h2 className="mb-5 text-[38px] font-extrabold leading-tight tracking-[-0.02em] sm:text-[48px]">
                  Ready to join <GradientText>Fanzluv?</GradientText>
                </h2>
                <p className="mb-10 text-[15px] leading-relaxed" style={{ color: MUTED }}>
                  Join thousands of fans already earning rewards and connecting with their favourite creators.
                </p>
                <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
                  <Link
                    href="/signup"
                    className="btn-primary rounded-xl px-9 py-4 text-[15px] font-bold text-white"
                    style={{
                      background: GRAD,
                      boxShadow: "0 14px 36px rgba(124,58,237,0.25)",
                      textDecoration: "none",
                    }}
                  >
                    Create Your Free Account
                  </Link>
                  <Link
                    href="/login"
                    className="btn-secondary rounded-xl border px-9 py-4 text-[15px] font-bold"
                    style={{
                      borderColor: BORDER_STRONG,
                      color: TEXT,
                      textDecoration: "none",
                      background: "rgba(255,255,255,0.02)",
                    }}
                  >
                    Sign In
                  </Link>
                </div>
              </div>
            </div>
          </AnimatedSection>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t px-6 py-12" style={{ borderColor: BORDER }}>
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-7 sm:flex-row">
          <div className="flex items-center gap-2">
            <Image src="/fanzluv-logo.png" alt="" width={80} height={59} className="h-auto w-11 shrink-0 object-contain sm:w-13 lg:w-16" />
            <span className="text-[16px] font-bold tracking-tight" style={{ color: TEXT }}>
              Fanzluv
            </span>
          </div>
          <div className="flex flex-wrap justify-center gap-7">
            {[
              { label: "Terms", href: "/terms" },
              { label: "Privacy", href: "/privacy" },
              { label: "Content Policy", href: "/content-policy" },
              { label: "Support", href: "/support" },
              { label: "Blog", href: "/blog" },
            ].map(({ label, href }) => (
              <Link
                key={href}
                href={href}
                className="text-[12px] font-medium transition-all duration-200 hover:translate-y-px"
                style={{ color: MUTED, textDecoration: "none" }}
                onMouseEnter={(e) => { e.currentTarget.style.color = TEXT; }}
                onMouseLeave={(e) => { e.currentTarget.style.color = MUTED; }}
              >
                {label}
              </Link>
            ))}
          </div>
          <p className="text-[11px]" style={{ color: "rgba(232,228,240,0.22)" }}>
            © {new Date().getFullYear()} Fanzluv
          </p>
        </div>
      </footer>
    </div>
  );
}