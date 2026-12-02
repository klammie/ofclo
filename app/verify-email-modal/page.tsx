"use client";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { EmailVerificationModal } from "@/components/auth/EmailVerificationModal";

export default function VerifyEmailModalPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center" style={{ background: "#08080f" }}>
          <p className="text-[12px]" style={{ color: "rgba(232,228,240,0.50)" }}>
            Loading verification…
          </p>
        </div>
      }
    >
      <VerifyEmailModalContent />
    </Suspense>
  );
}

function VerifyEmailModalContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div style={{ background: "#08080f", minHeight: "100vh" }}>
      <EmailVerificationModal
        email={email}
        onComplete={() => {
          // Modal will handle redirect to dashboard
        }}
      />
    </div>
  );
}
