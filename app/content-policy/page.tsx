import type { Metadata } from "next";
import { InfoPageShell, InfoSection } from "@/components/landing/InfoPageShell";

export const metadata: Metadata = {
  title: "Content Policy | Fanzluv",
  description: "The safety and content standards for the Fanzluv community.",
};

export default function ContentPolicyPage() {
  return (
    <InfoPageShell
      eyebrow="Keep the community safe"
      title="Content Policy"
      description="Fanzluv is for adults to connect with creators. These standards apply to profiles, posts, messages, and other content shared on the platform."
    >
      <InfoSection title="Never allowed">
        <ul className="list-disc space-y-2 pl-5 marker:text-pink-400">
          <li>
            Any sexual or exploitative content involving minors, or content
            that sexualizes, endangers, or attempts to identify a minor.
          </li>
          <li>
            Intimate content shared without the consent of everyone depicted,
            including threats to publish or distribute such content.
          </li>
          <li>
            Human trafficking, sexual exploitation, credible threats of
            violence, or instructions that facilitate serious harm.
          </li>
          <li>
            Content that violates another person’s privacy, intellectual
            property, or other legal rights.
          </li>
        </ul>
      </InfoSection>
      <InfoSection title="Community expectations">
        <p>
          Treat other members respectfully. Do not stalk, threaten, target,
          impersonate, defraud, or repeatedly contact someone who has asked
          you to stop. Do not use automation, spam, or deceptive tactics to
          manipulate engagement, subscriptions, or payments.
        </p>
      </InfoSection>
      <InfoSection title="Creator responsibilities">
        <p>
          Creators must be adults and may only publish content they have the
          rights and consent to share. Be clear about paid offers, deliver
          what you promise, and do not misrepresent subscriptions, identity,
          or access to content.
        </p>
      </InfoSection>
      <InfoSection title="Reporting and enforcement">
        <p>
          If you encounter content that may violate this policy, use the
          reporting options available in the app. Include enough detail for
          us to locate the content, but do not repost or redistribute
          harmful material as part of a report.
        </p>
        <p>
          We review reports and may remove content, limit features, or suspend
          accounts based on the circumstances. Serious or repeated violations
          may result in permanent account removal.
        </p>
      </InfoSection>
    </InfoPageShell>
  );
}
