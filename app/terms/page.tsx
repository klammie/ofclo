import type { Metadata } from "next";
import { InfoPageShell, InfoSection } from "@/components/landing/InfoPageShell";

export const metadata: Metadata = {
  title: "Terms of Service | Fanzluv",
  description: "The terms that apply when you use Fanzluv.",
};

export default function TermsPage() {
  return (
    <InfoPageShell
      eyebrow="The ground rules"
      title="Terms of Service"
      description="These terms explain the basics of using Fanzluv, whether you’re here to support creators or share your work."
    >
      <InfoSection title="Using Fanzluv">
        <p>
          By accessing Fanzluv, you agree to these terms and our Privacy Policy
          and Content Policy. You must be at least 18 years old to use the
          service. If you do not agree, do not create an account or use Fanzluv.
        </p>
        <p>
          You are responsible for keeping your account credentials secure and
          for activity carried out through your account. Keep your account
          information accurate, and tell us promptly if you believe someone
          else has accessed your account.
        </p>
      </InfoSection>
      <InfoSection title="Your content and conduct">
        <p>
          You keep ownership of content you create. When you upload or share
          content, you give Fanzluv permission to host, store, display, and
          distribute it as needed to operate the features you choose, such as
          profiles, feeds, subscriptions, and messages.
        </p>
        <p>
          Only share content you have the right to use. You may not use Fanzluv
          to break the law, infringe someone else’s rights, deceive or harass
          people, or bypass account, payment, or safety controls. The Content
          Policy explains additional restrictions.
        </p>
      </InfoSection>
      <InfoSection title="Creator and payment features">
        <p>
          Creators are responsible for the accuracy of their offers and for
          meeting any legal, tax, and disclosure obligations that apply to
          them. Prices, fees, payout eligibility, and feature availability are
          shown in the relevant product flow and may vary by feature or region.
        </p>
        <p>
          Purchases and subscriptions are subject to the terms shown when you
          make them. Manage or cancel a subscription through the account or
          payment controls made available for that purchase.
        </p>
      </InfoSection>
      <InfoSection title="Enforcement and changes">
        <p>
          We may remove content or restrict or close accounts when needed to
          protect people, comply with law, enforce these terms, or keep the
          service safe and reliable. Where appropriate, we’ll provide notice
          and an opportunity to appeal.
        </p>
        <p>
          We may update these terms as Fanzluv changes. Continued use after
          updated terms take effect means you accept them. Nothing in these
          terms limits rights that cannot be limited under applicable law.
        </p>
      </InfoSection>
    </InfoPageShell>
  );
}
