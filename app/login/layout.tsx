import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Log In | Fanzluv",
  description: "Log in to Fanzluv to connect with creators and your community.",
};

export default function LoginLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return children;
}
