// app/page.tsx
import { getFeaturedCreators } from "@/lib/queries/featured-creators";
import LandingPage from "@/components/landing/LandingPageShell";

// Refresh the landing page regularly so newly activated creators appear promptly.
export const revalidate = 60;

export default async function HomePage() {
  const featuredCreators = await getFeaturedCreators();

  return <LandingPage featuredCreators={featuredCreators} />;
}