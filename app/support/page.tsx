import type { Metadata } from "next";
import Link from "next/link";
import { InfoPageShell, InfoSection } from "@/components/landing/InfoPageShell";

export const metadata: Metadata = {
  title: "Support | Fanzluv",
  description: "Find help with your Fanzluv account, subscriptions, and creator features.",
};

export default function SupportPage() {
  return (
    <InfoPageShell
      eyebrow="We’re here to help"
      title="Support"
      description="Find a quick next step for common account, subscription, and creator questions."
    >
      <InfoSection title="Account access">
        <p>
          If you can’t sign in, try resetting your password and make sure
          you’re using the email address connected to your account.
        </p>
        <Link className="text-sm font-semibold text-pink-300 hover:text-pink-200" href="/forgot-password">
          Reset your password →
        </Link>
      </InfoSection>
      <InfoSection title="Subscriptions and payments">
        <p>
          Review your active subscriptions and account details after signing
          in. If a purchase or payment does not look right, keep the relevant
          transaction details available when seeking help.
        </p>
        <Link className="text-sm font-semibold text-pink-300 hover:text-pink-200" href="/login">
          Sign in to your account →
        </Link>
      </InfoSection>
      <InfoSection title="Creator features">
        <p>
          Creator tools and payout options are available from the creator
          dashboard for eligible accounts. Check your account status and the
          details shown in the relevant feature before taking action.
        </p>
        <Link className="text-sm font-semibold text-pink-300 hover:text-pink-200" href="/creator/apply">
          Creator information →
        </Link>
      </InfoSection>
      <InfoSection title="Safety and content reports">
        <p>
          To report a policy concern, use the reporting controls available
          in the app and include the profile or content details needed to
          identify it. See our policies for more information.
        </p>
        <Link className="text-sm font-semibold text-pink-300 hover:text-pink-200" href="/content-policy">
          Read the Content Policy →
        </Link>
      </InfoSection>
      <p className="px-2 text-center text-xs leading-6" style={{ color: "rgba(232,228,240,0.45)" }}>
        For personal assistance, use the support contact listed in official
        Fanzluv communications. Never share your password or sign-in codes.
      </p>
    </InfoPageShell>
  );
}
