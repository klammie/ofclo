import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign Up | Fanzluv",
  description: "Join Fanzluv to connect with creators and their communities.",
};

export default function SignupLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
