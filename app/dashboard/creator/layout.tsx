// app/dashboard/creator/layout.tsx
import { requireRole } from "@/lib/auth/guard";
import { getCreatorByUserId } from "@/lib/queries/creator";
import { getTotalUnreadCount } from "@/lib/queries/message";
import { redirect } from "next/navigation";
import { CreatorSidebar } from "@/components/creator/CreatorSidebar";

export default async function CreatorDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireRole("creator");
  const creator = await getCreatorByUserId(user.id);
  if (!creator) redirect("/onboarding/creator");

  const unreadCount = await getTotalUnreadCount(user.id);

  return (
    <div className="min-h-dvh bg-zinc-950 text-zinc-100 antialiased">
      <CreatorSidebar subscriberCount={creator.subscriberCount} unreadCount={unreadCount} />
      <div className="lg:pl-64">{children}</div>
    </div>
  );
}