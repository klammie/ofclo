import { requireRole } from "@/lib/auth/guard";
import { getAgencyDashboardData } from "@/lib/queries/agency";
import { AgencyMessagesPage } from "@/components/agency/AgencyMessagesPage";

export default async function AgencyMessagesRoute({
	searchParams,
}: {
	searchParams: Promise<{ creator?: string }>;
}) {
	const { user } = await requireRole("agency");
	const { creator } = await searchParams;
	const data = await getAgencyDashboardData(user.id);

	return <AgencyMessagesPage creators={data.creators} initialCreatorId={creator} />;
}

export const metadata = {
	title: "Messages - FanVault",
	description: "Manage creator conversations",
};
