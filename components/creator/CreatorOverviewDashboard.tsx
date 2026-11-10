// components/creator/CreatorOverviewDashboard.tsx
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Line } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler, // required for `fill: true` area charts
  Title,
  Tooltip,
  Legend,
} from "chart.js";
import type { LucideIcon } from "lucide-react";
import {
  BarChart3, CalendarClock, CalendarDays, Clock, Crown, DollarSign,
  Image as ImageIcon, Percent, Plus, Target, TrendingDown, TrendingUp,
  UserMinus, Users, Video,
} from "lucide-react";
import { CreateCampaignButton } from "@/components/campaigns/CreateCampaignButton";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Title, Tooltip, Legend);

// ─── Types ────────────────────────────────────────────────────────────────────

type GrowthPoint = { date: string; new_subs: number; cancellations: number };

type ScheduledPost = {
  id: string;
  title: string;
  media_type: string;
  scheduled_for: string;
  status: string;
};

type OverviewStats = {
  basicStats: {
    total_subscribers: number | string;
    vip_subscribers: number | string;
    total_revenue: number | string;
    total_posts: number | string;
  };
  growth: GrowthPoint[];
  scheduledPosts: ScheduledPost[];
  retention: {
    avg_subscription_days: number | string;
    total_cancelled: number | string;
    cancellation_rate: number | string;
  };
};

// ─── Helpers ──────────────────────────────────────────────────────────────────

function daysLeft(deadline: string | Date): number {
  return Math.max(0, Math.ceil((new Date(deadline).getTime() - Date.now()) / 86_400_000));
}

function fmtMoney(n: number | string): string {
  return `$${Number(n).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

// Real trend: second half of the series vs first half.
// Replaces the previously hard-coded "+12%" labels.
function computeTrend(values: number[]): number | null {
  if (values.length < 4) return null;
  const half = Math.floor(values.length / 2);
  const prev = values.slice(0, half).reduce((a, b) => a + b, 0);
  const curr = values.slice(half).reduce((a, b) => a + b, 0);
  if (prev === 0) return null;
  return ((curr - prev) / prev) * 100;
}

// ─── MAIN ─────────────────────────────────────────────────────────────────────

export function CreatorOverviewDashboard({
  creatorId,
  stats,
}: {
  creatorId: string;
  stats: OverviewStats;
}) {
  const [campaigns, setCampaigns] = useState<any[]>([]);
  const [campsLoading, setCampsLoading] = useState(true);

  useEffect(() => {
    fetch(`/api/campaigns?creatorId=${creatorId}`)
      .then((r) => r.json())
      .then((d) => setCampaigns(d.campaigns ?? []))
      .catch(() => {})
      .finally(() => setCampsLoading(false));
  }, [creatorId]);

  const growth: GrowthPoint[] = stats.growth ?? [];
  const subscriberTrend = computeTrend(growth.map((d) => Number(d.new_subs) || 0));

  const activeCampaigns = campaigns.filter((c) => c.status === "active");
  const totalRaised = campaigns.reduce(
    (s, c) => s + Number(c.raisedAmount ?? c.raised_amount ?? 0),
    0
  );

  const chartData = {
    labels: growth.map((d) =>
      new Date(d.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })
    ),
    datasets: [
      {
        label: "New subscribers",
        data: growth.map((d) => Number(d.new_subs) || 0),
        borderColor: "#ec4899",
        backgroundColor: "rgba(236, 72, 153, 0.12)",
        fill: true,
        tension: 0.4,
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 4,
        pointBackgroundColor: "#ec4899",
      },
      {
        label: "Cancellations",
        data: growth.map((d) => Number(d.cancellations) || 0),
        borderColor: "#f87171",
        backgroundColor: "rgba(248, 113, 113, 0.08)",
        fill: true,
        tension: 0.4,
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 4,
        pointBackgroundColor: "#f87171",
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: "index" as const, intersect: false },
    plugins: {
      legend: {
        position: "top" as const,
        align: "end" as const,
        labels: {
          color: "#a1a1aa",
          usePointStyle: true,
          pointStyle: "circle",
          boxWidth: 6,
          boxHeight: 6,
          padding: 16,
          font: { size: 11 },
        },
      },
      tooltip: {
        backgroundColor: "#18181b",
        borderColor: "rgba(255,255,255,0.08)",
        borderWidth: 1,
        titleColor: "#fafafa",
        bodyColor: "#a1a1aa",
        padding: 10,
        cornerRadius: 8,
        boxPadding: 4,
      },
    },
    scales: {
      x: {
        ticks: { color: "#71717a", maxTicksLimit: 8, font: { size: 11 } },
        grid: { display: false },
        border: { color: "rgba(255,255,255,0.06)" },
      },
      y: {
        beginAtZero: true,
        ticks: { color: "#71717a", font: { size: 11 }, precision: 0 },
        grid: { color: "rgba(255,255,255,0.04)" },
        border: { display: false },
      },
    },
  };

  return (
    <div className="space-y-6">
      {/* ── Quick stats ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <OverviewStatCard
          icon={Users}
          label="Total subscribers"
          value={stats.basicStats.total_subscribers}
          trend={subscriberTrend}
        />
        <OverviewStatCard icon={Crown} label="VIP subscribers" value={stats.basicStats.vip_subscribers} />
        <OverviewStatCard icon={DollarSign} label="Total revenue" value={fmtMoney(stats.basicStats.total_revenue)} />
        <OverviewStatCard icon={ImageIcon} label="Total posts" value={stats.basicStats.total_posts} />
      </div>

      {/* ── Subscriber growth chart ─────────────────────────────────────── */}
      <section className="rounded-xl border border-white/[0.06] bg-zinc-900/60 p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-white">Subscriber growth</h3>
          <p className="mt-0.5 text-xs text-zinc-500">
            New subscribers vs cancellations · last 30 days
          </p>
        </div>
        {growth.length > 0 ? (
          <div className="h-72">
            <Line data={chartData} options={chartOptions} />
          </div>
        ) : (
          <div className="flex h-40 flex-col items-center justify-center text-center">
            <BarChart3 className="h-6 w-6 text-zinc-600" />
            <p className="mt-2 text-sm text-zinc-500">Not enough data yet</p>
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* ── Campaigns ──────────────────────────────────────────────────── */}
        <section className="flex flex-col gap-4 rounded-xl border border-white/[0.06] bg-zinc-900/60 p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-white">Campaigns</h3>
              {campaigns.length > 0 && (
                <p className="mt-0.5 text-xs tabular-nums text-zinc-500">
                  {activeCampaigns.length} active · {fmtMoney(totalRaised)} raised total
                </p>
              )}
            </div>
            <CreateCampaignButton
              onCreated={(campaign) => setCampaigns((prev) => [campaign, ...prev])}
            />
          </div>

          {campsLoading ? (
            <div className="flex animate-pulse flex-col gap-3">
              {[0, 1].map((i) => (
                <div key={i} className="h-28 rounded-xl bg-white/[0.03]" />
              ))}
            </div>
          ) : campaigns.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-10 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-white/[0.04] text-zinc-500">
                <Target className="h-6 w-6" />
              </span>
              <div>
                <p className="text-sm font-semibold text-white">No campaigns yet</p>
                <p className="mt-1 text-xs text-zinc-500">
                  Start a crowdfunding campaign to raise funds from your subscribers.
                </p>
              </div>
              <CreateCampaignButton
                onCreated={(campaign) => setCampaigns((prev) => [campaign, ...prev])}
              />
            </div>
          ) : (
            <div className="flex max-h-80 flex-col gap-3 overflow-y-auto pr-1">
              {campaigns.map((c) => (
                <CampaignCard key={c.id} campaign={c} />
              ))}
            </div>
          )}
        </section>

        {/* ── Upcoming posts ─────────────────────────────────────────────── */}
        <section className="rounded-xl border border-white/[0.06] bg-zinc-900/60 p-5">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-white">Upcoming posts</h3>
              <p className="mt-0.5 text-xs tabular-nums text-zinc-500">
                {stats.scheduledPosts.length} scheduled
              </p>
            </div>
            <Link
              href="/dashboard/creator/posts/create"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-pink-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-pink-600"
            >
              <Plus className="h-3.5 w-3.5" />
              Schedule post
            </Link>
          </div>

          {stats.scheduledPosts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-xl bg-white/[0.04] text-zinc-500">
                <CalendarDays className="h-6 w-6" />
              </span>
              <p className="mt-3 text-sm text-zinc-400">No scheduled posts</p>
            </div>
          ) : (
            <div className="space-y-3">
              {stats.scheduledPosts.map((post) => (
                <ScheduledPostCard key={post.id} post={post} />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* ── Retention ────────────────────────────────────────────────────── */}
      <section className="rounded-xl border border-white/[0.06] bg-zinc-900/60 p-5">
        <h3 className="text-sm font-semibold text-white">Retention</h3>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
          <RetentionStat
            icon={CalendarClock}
            label="Avg. subscription length"
            value={stats.retention.avg_subscription_days}
            unit="days"
          />
          <RetentionStat icon={UserMinus} label="Total cancellations" value={stats.retention.total_cancelled} />
          <RetentionStat
            icon={Percent}
            label="Cancellation rate"
            value={`${Number(stats.retention.cancellation_rate).toFixed(1)}%`}
          />
        </div>
      </section>
    </div>
  );
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function OverviewStatCard({
  icon: Icon,
  label,
  value,
  trend,
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  trend?: number | null;
}) {
  const positive = (trend ?? 0) >= 0;
  return (
    <div className="rounded-xl border border-white/[0.06] bg-zinc-900/60 p-5 transition-colors hover:border-white/10">
      <div className="flex items-center justify-between gap-3">
        <p className="truncate text-sm text-zinc-400">{label}</p>
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/[0.04] text-zinc-400">
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-3 text-2xl font-semibold tracking-tight tabular-nums text-white">{value}</p>
      {typeof trend === "number" && (
        <p
          className={`mt-1 inline-flex items-center gap-1 text-xs font-medium tabular-nums ${
            positive ? "text-emerald-400" : "text-rose-400"
          }`}
        >
          {positive ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
          {positive ? "+" : ""}
          {trend.toFixed(1)}% vs prior period
        </p>
      )}
    </div>
  );
}

function RetentionStat({
  icon: Icon,
  label,
  value,
  unit,
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  unit?: string;
}) {
  return (
    <div className="rounded-lg border border-white/[0.06] bg-white/[0.02] p-4">
      <div className="flex items-center gap-2 text-zinc-500">
        <Icon className="h-4 w-4" />
        <p className="text-xs">{label}</p>
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight tabular-nums text-white">
        {value}
        {unit ? <span className="ml-1 text-sm font-normal text-zinc-500">{unit}</span> : null}
      </p>
    </div>
  );
}

function CampaignCard({ campaign }: { campaign: any }) {
  const goal = Number(campaign.goalAmount ?? campaign.goal_amount ?? 0);
  const raised = Number(campaign.raisedAmount ?? campaign.raised_amount ?? 0);
  const pct = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;
  const dl = daysLeft(campaign.deadline);
  const isFunded = campaign.status === "funded" || pct >= 100;
  const isExpired = campaign.status === "expired" || (dl === 0 && !isFunded);

  const statusStyles = isFunded
    ? "bg-emerald-400/10 text-emerald-300"
    : isExpired
    ? "bg-rose-400/10 text-rose-300"
    : "bg-pink-400/10 text-pink-300";

  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 transition-colors hover:border-white/10">
      <div className="mb-2 flex items-start justify-between gap-2">
        <h4 className="truncate text-sm font-semibold text-white">{campaign.title}</h4>
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${statusStyles}`}>
          {isFunded ? "Funded" : isExpired ? "Expired" : "Active"}
        </span>
      </div>

      <div className="mb-2 flex items-baseline justify-between gap-2">
        <span className="text-base font-semibold tabular-nums text-white">{fmtMoney(raised)}</span>
        <span className="text-xs tabular-nums text-zinc-500">
          of {fmtMoney(goal)} · {pct}%
        </span>
      </div>

      <div className="mb-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
        <div
          className={`h-full rounded-full transition-all duration-500 ${
            isFunded ? "bg-emerald-400" : "bg-pink-500"
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>

      <div className="flex items-center justify-between text-xs text-zinc-500">
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <Users className="h-3.5 w-3.5" />
          {campaign.pledgerCount ?? campaign.pledger_count ?? 0} pledgers
        </span>
        {!isExpired && !isFunded && (
          <span className="inline-flex items-center gap-1.5 tabular-nums">
            <Clock className="h-3.5 w-3.5" />
            {dl}d left
          </span>
        )}
        {isExpired && !isFunded && <span className="text-rose-400">Ended</span>}
      </div>
    </div>
  );
}

function ScheduledPostCard({ post }: { post: ScheduledPost }) {
  const scheduledDate = new Date(post.scheduled_for);
  const isToday = scheduledDate.toDateString() === new Date().toDateString();
  const isVideo = post.media_type === "video";

  return (
    <div className="flex items-center gap-3 rounded-lg border border-white/[0.06] bg-white/[0.02] p-3 transition-colors hover:border-white/10">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-white/[0.04] text-zinc-400">
        {isVideo ? <Video className="h-4 w-4" /> : <ImageIcon className="h-4 w-4" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium text-white">{post.title}</p>
        <p className="text-xs tabular-nums text-zinc-500">
          {isToday ? "Today" : scheduledDate.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          {" at "}
          {scheduledDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
        </p>
      </div>
      <span
        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${
          post.status === "scheduled" ? "bg-sky-400/10 text-sky-300" : "bg-white/[0.06] text-zinc-400"
        }`}
      >
        {post.status}
      </span>
    </div>
  );
}