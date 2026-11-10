import { auth } from "@/lib/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import ShopTab from "@/components/shop/ShopTab";

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session?.user) redirect("/login");
  const params = await searchParams;

  return (
    <div className="w-full max-w-7xl mx-auto">
      <ShopTab initialCategory={params.tab} />
    </div>
  );
}