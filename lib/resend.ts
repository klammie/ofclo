import { Resend } from "resend";
import type { CreateEmailOptions } from "resend";

export const resend = new Resend(process.env.RESEND_API_KEY!);

export async function sendEmail(
  email: Omit<CreateEmailOptions, "from">,
) {
  if (!process.env.RESEND_API_KEY) {
    throw new Error("RESEND_API_KEY must be configured to send email.");
  }

  const from = process.env.RESEND_FROM_EMAIL;
  if (!from) {
    throw new Error(
      "RESEND_FROM_EMAIL must be set to an email address on a verified Resend domain.",
    );
  }

  const { data, error } = await resend.emails.send({ ...email, from } as CreateEmailOptions);
  if (error) {
    throw new Error(`Resend failed to send email (${error.name}): ${error.message}`);
  }

  return data;
}

export const SUPPORT_EMAIL = "support@yourdomain.com";
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
export const APP_NAME = "Fanzluv";