import type { Metadata } from "next";
import Link from "next/link";
import { InfoPageShell, InfoSection } from "@/components/landing/InfoPageShell";

export const metadata: Metadata = {
  title: "Blog | Fanzluv",
  description: "News, creator stories, and product updates from Fanzluv.",
};

export default function BlogPage() {
  return (
    <InfoPageShell
      eyebrow="From the Fanzluv community"
      title="The Fanzluv Blog"
      description="Product news, creator stories, and ideas for building stronger fan communities."
    >
      <InfoSection title="Stories are on the way">
        <p>
          We’re getting the Fanzluv blog ready. Check back for product updates,
          creator spotlights, and practical tips for connecting with your
          community.
        </p>
        <div className="pt-2">
          <Link
            href="/signup"
            className="inline-flex rounded-xl px-5 py-3 text-sm font-semibold text-white no-underline transition-opacity hover:opacity-90"
            style={{
              background: "linear-gradient(135deg, #7c3aed 0%, #ef3976 100%)",
              boxShadow: "0 8px 24px rgba(124,58,237,0.22)",
            }}
          >
            Join Fanzluv
          </Link>
        </div>
      </InfoSection>
    </InfoPageShell>
  );
}
