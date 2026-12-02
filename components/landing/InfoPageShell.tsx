import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { LandingNav } from "./LandingNav";

const BORDER = "rgba(124,58,237,0.14)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.62)";

const FOOTER_LINKS = [
  { label: "Terms", href: "/terms" },
  { label: "Privacy", href: "/privacy" },
  { label: "Content Policy", href: "/content-policy" },
  { label: "Support", href: "/support" },
  { label: "Blog", href: "/blog" },
];

export function InfoPageShell({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <div
      className="fp-bg-mesh min-h-screen"
      style={{ backgroundColor: "#08080f", color: TEXT }}
    >
      <LandingNav anchored={false} />
      <main className="relative overflow-hidden px-6 pb-20 pt-36 sm:pt-40">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-20 h-80 w-80 -translate-x-1/2 rounded-full blur-3xl"
          style={{ background: "rgba(124,58,237,0.12)" }}
        />
        <div className="relative mx-auto max-w-4xl">
          <div className="mb-10 text-center">
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.2em] text-pink-400">
              {eyebrow}
            </p>
            <h1 className="grad-text text-4xl font-extrabold tracking-tight sm:text-6xl">
              {title}
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-sm leading-7 sm:text-base" style={{ color: MUTED }}>
              {description}
            </p>
          </div>
          <div className="space-y-5">{children}</div>
        </div>
      </main>
      <footer className="border-t px-6 py-10" style={{ borderColor: BORDER }}>
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 sm:flex-row">
          <Link href="/" className="flex items-center gap-2 no-underline">
            <Image
              src="/fanzluv-logo.png"
              alt=""
              width={52}
              height={38}
              className="h-auto w-11 object-contain"
            />
            <span className="text-base font-bold tracking-tight" style={{ color: TEXT }}>
              Fanzluv
            </span>
          </Link>
          <nav aria-label="Footer" className="flex flex-wrap justify-center gap-x-6 gap-y-3">
            {FOOTER_LINKS.map(({ label, href }) => (
              <Link
                key={href}
                href={href}
                className="text-xs font-medium no-underline transition-colors hover:text-white"
                style={{ color: MUTED }}
              >
                {label}
              </Link>
            ))}
          </nav>
          <p className="text-[11px]" style={{ color: "rgba(232,228,240,0.35)" }}>
            © {new Date().getFullYear()} Fanzluv
          </p>
        </div>
      </footer>
    </div>
  );
}

export function InfoSection({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      className="rounded-2xl border p-6 sm:p-8"
      style={{
        background: "rgba(18,18,34,0.82)",
        borderColor: BORDER,
        boxShadow: "0 16px 48px rgba(0,0,0,0.12)",
      }}
    >
      <h2 className="mb-3 text-lg font-bold text-white">{title}</h2>
      <div className="space-y-3 text-sm leading-7" style={{ color: MUTED }}>
        {children}
      </div>
    </section>
  );
}
