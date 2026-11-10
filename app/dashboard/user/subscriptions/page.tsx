// app/dashboard/user/subscriptions/page.tsx
import { requireRole } from "@/lib/auth/guard";
import { getUserSubscriptions, getUserStats } from "@/lib/queries/user";
import { SubscriptionsList } from "@/components/user/SubscriptionList";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V}, ${P})`;
const CARD = "#121222";
const BORDER = "rgba(124,58,237,0.10)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.50)";

const STAT_META: Record<string, { color: string; d: string }> = {
  "Active Subscriptions": {
    color: "#a78bfa",
    d: "M11.48 3.5a.56.56 0 011.04 0l2.13 5.11a.56.56 0 00.47.35l5.52.44c.5.04.7.66.32.99l-4.2 3.6a.56.56 0 00-.18.56l1.28 5.38a.56.56 0 01-.84.61l-4.72-2.88a.56.56 0 00-.59 0l-4.72 2.88a.56.56 0 01-.84-.61l1.28-5.38a.56.56 0 00-.18-.56l-4.2-3.6a.56.56 0 01.32-.99l5.52-.44a.56.56 0 00.47-.35L11.48 3.5z",
  },
  "Total Spent": {
    color: "#4ade80",
    d: "M12 6v12m-3-2.82l.88.66c1.17.88 3.07.88 4.24 0 1.17-.88 1.17-2.3 0-3.18C13.54 12.22 12.77 12 12 12c-.73 0-1.45-.22-2-.66-1.11-.88-1.11-2.3 0-3.18s2.9-.88 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  },
  "Content Unlocked": {
    color: "#fbbf24",
    d: "M13.5 10.5V6.75a4.5 4.5 0 119 0v3.75M3.75 21.75h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H3.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z",
  },
  "Tips Sent": {
    color: "#ef3976",
    d: "M21 8.25c0-2.48-2.1-4.5-4.69-4.5-1.93 0-3.6 1.13-4.31 2.73-.72-1.6-2.38-2.73-4.31-2.73C5.1 3.75 3 5.77 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z",
  },
};

export default async function UserSubscriptionsPage() {
  const { user } = await requireRole("user", "creator", "agency");
  const subscriptions = await getUserSubscriptions(user.id);
  const stats = await getUserStats(user.id);

  return (
    // ── Shared page container — identical width/padding on every page ──
    <div
      className="mx-auto flex w-full max-w-6xl flex-col gap-9"
      style={{ fontFamily: "'Inter', 'Be Vietnam Pro', -apple-system, sans-serif" }}
    >
      {/* ── Header — shared pattern ── */}
      <div className="flex flex-col gap-2.5">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em]" style={{ color: V }}>
          Membership
        </p>
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-[30px] font-extrabold leading-tight tracking-[-0.02em]" style={{ color: TEXT }}>
            My{" "}
            <span
              style={{
                background: GRAD,
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                backgroundClip: "text",
              }}
            >
              Subscriptions
            </span>
          </h1>
          <span
            className="rounded-full border px-3 py-1 text-[10px] font-bold tabular-nums"
            style={{ background: "rgba(124,58,237,0.08)", borderColor: "rgba(124,58,237,0.18)", color: "#a78bfa" }}
          >
            {subscriptions.length} total
          </span>
        </div>
        <p className="text-[14px] leading-relaxed" style={{ color: MUTED }}>
          Manage your active subscriptions and view creator content
        </p>
      </div>

      {/* ── Stats overview ── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Object.keys(STAT_META).map((label) => {
          const meta = STAT_META[label];
          const value = stats.find((s) => s.label === label)?.value || "0";
          return (
            <div key={label} className="stat-card rounded-2xl border p-5" style={{ background: CARD, borderColor: BORDER }}>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl border" style={{ background: `${meta.color}0c`, borderColor: `${meta.color}1e` }}>
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke={meta.color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <path d={meta.d} />
                </svg>
              </div>
              <p className="text-[24px] font-extrabold leading-none tracking-tight" style={{ color: TEXT }}>{value}</p>
              <p className="mt-2.5 text-[10px] font-bold uppercase tracking-[0.16em]" style={{ color: MUTED }}>{label}</p>
            </div>
          );
        })}
      </div>

      {/* ── Subscriptions list ── */}
      <SubscriptionsList subscriptions={subscriptions} />
    </div>
  );
}

export const metadata = {
  title: "My Subscriptions - Fanzluv",
  description: "Manage your subscriptions",
};