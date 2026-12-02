import type { Metadata } from "next";
import { InfoPageShell, InfoSection } from "@/components/landing/InfoPageShell";

export const metadata: Metadata = {
  title: "Privacy Policy | Fanzluv",
  description: "Learn what information Fanzluv uses and how it supports the service.",
};

export default function PrivacyPage() {
  return (
    <InfoPageShell
      eyebrow="Your information, your trust"
      title="Privacy Policy"
      description="A clear overview of the information involved when you use Fanzluv and the choices available to you."
    >
      <InfoSection title="Information you provide">
        <p>
          We may process information you submit, such as your email address,
          account and profile details, content, messages, support requests,
          preferences, and information needed to provide creator or payment
          features.
        </p>
      </InfoSection>
      <InfoSection title="Information from using the service">
        <p>
          When you use Fanzluv, we may receive activity and device information
          such as interactions with features, approximate timestamps, browser
          and device details, and technical logs. This helps us operate the
          service, protect accounts, troubleshoot problems, and improve
          reliability.
        </p>
      </InfoSection>
      <InfoSection title="How information is used">
        <p>
          We use information to provide and personalize Fanzluv, process
          account and creator features, communicate service updates, respond
          to requests, prevent fraud and abuse, meet legal obligations, and
          understand how the service is working.
        </p>
      </InfoSection>
      <InfoSection title="Sharing and retention">
        <p>
          Information may be shared with service providers that help us host,
          secure, and operate Fanzluv; with other users as part of features you
          choose to use; or when required to comply with law, protect people,
          or enforce our policies. We do not describe information as
          “anonymous” when it can identify you.
        </p>
        <p>
          We keep information for as long as needed for the purposes described
          here, including providing the service, resolving disputes, and
          meeting legal requirements. Retention can depend on the type of
          information and the reason it was collected.
        </p>
      </InfoSection>
      <InfoSection title="Your choices">
        <p>
          You can review and update some profile and account information in
          settings. Depending on where you live, you may also have rights to
          access, correct, delete, or restrict certain uses of your
          information. We’ll handle requests as required by applicable law.
        </p>
        <p>
          Fanzluv is intended for adults. We do not knowingly seek personal
          information from anyone under 18. If you believe a minor has
          provided information, do not share it publicly and report it through
          the available safety channels.
        </p>
      </InfoSection>
    </InfoPageShell>
  );
}
