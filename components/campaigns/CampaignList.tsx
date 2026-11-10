import { CampaignCard } from "./CampaignCard";

interface CampaignListProps {
  campaigns: unknown[];
  isCreator?: boolean;
  currentUserId?: string | null;
}

export function CampaignList({
  campaigns,
  isCreator = false,
  currentUserId,
}: CampaignListProps) {
  if (campaigns.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-gray-900/50 px-6 py-16 text-center backdrop-blur-sm">
        <div className="mb-4 text-5xl">🎯</div>
        <h2 className="mb-2 text-xl font-bold text-white">No campaigns yet</h2>
        <p className="text-gray-400">
          Create a campaign to give your fans a goal they can support.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
      {campaigns.map((campaign) => (
        <CampaignCard
          key={(campaign as { id: string }).id}
          campaign={campaign}
          isCreator={isCreator}
          currentUserId={currentUserId}
        />
      ))}
    </div>
  );
}

export { CampaignList as CampaignsList };