"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";

// ─── Theme ────────────────────────────────────────────────────────────────────
const V = "#7c3aed";
const P = "#ef3976";
const GRAD = `linear-gradient(135deg, ${V} 0%, ${P} 100%)`;
const BORDER = "rgba(124,58,237,0.12)";
const BORDER_HOVER = "rgba(124,58,237,0.35)";
const TEXT = "#e8e4f0";
const MUTED = "rgba(232,228,240,0.55)";
const NAV_ITEMS = ["Features", "Creators", "Fan Pass", "Pricing"];

interface LandingNavProps {
  anchored?: boolean;
}

export function LandingNav({ anchored = true }: LandingNavProps) {
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const handler = () => setScrolled(window.scrollY > 24);
    window.addEventListener("scroll", handler, { passive: true });
    handler();
    return () => window.removeEventListener("scroll", handler);
  }, []);

  const solid = scrolled || menuOpen;

  const navHref = (item: string) => {
    const hash = `#${item.toLowerCase().replace(" ", "-")}`;
    return anchored ? hash : `/${hash}`;
  };

  return (
    <>
      <style>{`
        @keyframes navFadeIn {
          from { opacity: 0; transform: translateY(-8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes navLinkUnderline {
          from { width: 0; }
          to { width: 100%; }
        }
        @keyframes mobileSlideDown {
          from { opacity: 0; transform: translateY(-12px) scale(0.98); }
          to { opacity: 1; transform: translateY(0) scale(1); }
        }
        .nav-link {
          position: relative;
          transition: color 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .nav-link::after {
          content: '';
          position: absolute;
          bottom: -4px;
          left: 0;
          height: 1.5px;
          width: 0;
          background: ${GRAD};
          border-radius: 2px;
          transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .nav-link:hover::after {
          width: 100%;
        }
        .nav-link:hover {
          color: ${TEXT} !important;
        }
        .nav-cta-btn {
          position: relative;
          overflow: hidden;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .nav-cta-btn::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(135deg, rgba(255,255,255,0.15) 0%, transparent 50%);
          opacity: 0;
          transition: opacity 0.3s ease;
        }
        .nav-cta-btn:hover::before {
          opacity: 1;
        }
        .nav-cta-btn:hover {
          transform: translateY(-1px);
          box-shadow: 0 14px 32px rgba(124,58,237,0.28);
        }
        .nav-cta-btn:active {
          transform: translateY(0) scale(0.97);
        }
        .nav-signin-btn {
          transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
        }
        .nav-signin-btn:hover {
          border-color: ${BORDER_HOVER} !important;
          color: ${TEXT} !important;
          background: rgba(124,58,237,0.06) !important;
        }
        .nav-signin-btn:active {
          transform: scale(0.97);
        }
      `}</style>

      <nav
        className="fixed inset-x-0 top-0 z-50 transition-all duration-500 ease-out"
        style={{
          background: solid ? "rgba(8,8,15,0.92)" : "transparent",
          backdropFilter: solid ? "blur(24px) saturate(180%)" : "none",
          WebkitBackdropFilter: solid ? "blur(24px) saturate(180%)" : "none",
          borderBottom: solid ? `1px solid ${BORDER}` : "1px solid transparent",
          boxShadow: solid ? "0 4px 40px rgba(8,8,15,0.4)" : "none",
          animation: "navFadeIn 0.6s ease-out",
        }}
      >
        <div className="mx-auto flex h-19 max-w-6xl items-center justify-between px-6 lg:px-8">
          {/* Logo */}
          <Link
            href="/"
            className="group flex items-center gap-2"
            style={{ textDecoration: "none" }}
          >
            <Image
              src="/fanzluv-logo.png"
              alt=""
              width={44}
              height={32}
              className="h-auto w-11 shrink-0 object-contain transition-transform duration-300 group-hover:scale-105"
            />
            <span
              className="text-[17px] font-bold tracking-tight"
              style={{ color: TEXT, letterSpacing: "-0.02em" }}
            >
              Fanzluv
            </span>
          </Link>

          {/* Desktop nav links */}
          <div className="hidden items-center gap-9 md:flex">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item}
                href={navHref(item)}
                className="nav-link text-[13.5px] font-medium"
                style={{ color: MUTED, textDecoration: "none", letterSpacing: "0.01em" }}
              >
                {item}
              </Link>
            ))}
          </div>

          {/* Desktop CTA */}
          <div className="hidden items-center gap-3.5 md:flex">
            <Link
              href="/login"
              className="nav-signin-btn rounded-xl border px-5 py-2.5 text-[13px] font-semibold"
              style={{
                borderColor: BORDER,
                color: MUTED,
                textDecoration: "none",
                background: "transparent",
              }}
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              className="nav-cta-btn rounded-xl px-5 py-2.5 text-[13px] font-semibold text-white"
              style={{
                background: GRAD,
                textDecoration: "none",
                boxShadow: "0 8px 24px rgba(124,58,237,0.22)",
              }}
            >
              Get Started
            </Link>
          </div>

          {/* Mobile hamburger */}
          <button
            type="button"
            aria-label="Toggle navigation"
            aria-expanded={menuOpen}
            className="flex items-center justify-center rounded-xl border p-2.5 transition-all duration-200 hover:scale-105 active:scale-95 md:hidden"
            style={{
              color: TEXT,
              background: "rgba(255,255,255,0.03)",
              borderColor: BORDER,
              cursor: "pointer",
            }}
            onClick={() => setMenuOpen((o) => !o)}
          >
            {menuOpen ? (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>

        {/* Mobile dropdown */}
        {menuOpen && (
          <div
            className="border-t md:hidden"
            style={{
              background: "rgba(8,8,15,0.98)",
              backdropFilter: "blur(24px)",
              borderColor: BORDER,
              animation: "mobileSlideDown 0.3s ease-out",
            }}
          >
            <div className="mx-auto flex max-w-6xl flex-col gap-1.5 px-6 pb-7 pt-5">
              {NAV_ITEMS.map((item, i) => (
                <Link
                  key={item}
                  href={navHref(item)}
                  className="rounded-xl px-4 py-3 text-[14px] font-medium transition-colors"
                  style={{
                    color: MUTED,
                    textDecoration: "none",
                    animation: `mobileSlideDown 0.3s ease-out ${i * 0.05}s both`,
                  }}
                  onClick={() => setMenuOpen(false)}
                  onMouseEnter={(e) => { e.currentTarget.style.color = TEXT; e.currentTarget.style.background = "rgba(124,58,237,0.06)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.color = MUTED; e.currentTarget.style.background = "transparent"; }}
                >
                  {item}
                </Link>
              ))}
              <div className="mt-5 grid grid-cols-2 gap-3">
                <Link
                  href="/login"
                  className="rounded-xl border py-3 text-center text-[13px] font-semibold transition-all active:scale-[0.97]"
                  style={{
                    borderColor: BORDER,
                    color: TEXT,
                    textDecoration: "none",
                    background: "rgba(255,255,255,0.02)",
                  }}
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="nav-cta-btn rounded-xl py-3 text-center text-[13px] font-semibold text-white"
                  style={{
                    background: GRAD,
                    textDecoration: "none",
                  }}
                >
                  Get Started
                </Link>
              </div>
            </div>
          </div>
        )}
      </nav>
    </>
  );
}