"use client";

import { useEffect } from "react";
import { CREATOR_SUBSCRIPTION_PLANS, type CreatorSubscriptionPlan, getPlanPrice } from "@/lib/creator-subscription-pricing";

interface CreatorSubscriptionPlanDialogProps {
  open: boolean;
  selectedPlan: CreatorSubscriptionPlan;
  basePrice: number;
  isPurchasing: boolean;
  onSelectPlan: (plan: CreatorSubscriptionPlan) => void;
  onPurchase: () => void;
  onClose: () => void;
}

export function CreatorSubscriptionPlanDialog({
  open,
  selectedPlan,
  basePrice,
  isPurchasing,
  onSelectPlan,
  onPurchase,
  onClose,
}: CreatorSubscriptionPlanDialogProps) {
  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isPurchasing) onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isPurchasing, onClose]);

  if (!open) return null;

  const plan = getPlanPrice(basePrice, selectedPlan);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isPurchasing) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="creator-subscription-title"
        aria-describedby="creator-subscription-description"
        className="w-full max-w-md rounded-2xl border p-5 shadow-2xl sm:p-6"
        style={{
          background: "#17142b",
          borderColor: "rgba(124,58,237,0.28)",
          boxShadow: "0 24px 80px rgba(0,0,0,0.55)",
          color: "#f0eaff",
        }}
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="mb-1 text-[10px] font-black uppercase tracking-[0.16em] text-violet-300">
              Subscription
            </p>
            <h2 id="creator-subscription-title" className="text-xl font-black tracking-tight">
              Choose your plan
            </h2>
            <p id="creator-subscription-description" className="mt-1 text-xs text-white/50">
              Select your subscription term for better value.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isPurchasing}
            aria-label="Close subscription plan selection"
            className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/10 text-lg text-white/60 transition hover:bg-white/5 hover:text-white disabled:opacity-40"
          >
            ×
          </button>
        </div>

        <div className="space-y-2.5">
          {CREATOR_SUBSCRIPTION_PLANS.map((item) => {
            const isSelected = selectedPlan === item.id;
            const itemPlan = getPlanPrice(basePrice, item.id);
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => onSelectPlan(item.id)}
                disabled={isPurchasing}
                aria-pressed={isSelected}
                className="flex w-full items-center justify-between gap-4 rounded-xl border p-3.5 text-left transition disabled:cursor-not-allowed disabled:opacity-60"
                style={{
                  background: isSelected ? "rgba(124,58,237,0.14)" : "rgba(255,255,255,0.025)",
                  borderColor: isSelected ? "rgba(167,139,250,0.75)" : "rgba(255,255,255,0.08)",
                  boxShadow: isSelected ? "0 0 18px rgba(124,58,237,0.12)" : "none",
                }}
              >
                <span className="flex items-center gap-3">
                  <span
                    className="flex size-4 items-center justify-center rounded-full border"
                    style={{
                      borderColor: isSelected ? "#a78bfa" : "rgba(255,255,255,0.3)",
                      background: isSelected ? "#7c3aed" : "transparent",
                    }}
                  >
                    {isSelected && <span className="size-1.5 rounded-full bg-white" />}
                  </span>
                  <span>
                    <span className="block text-sm font-bold">{item.label}</span>
                    <span className="mt-0.5 block text-[11px] text-white/45">
                      {itemPlan.totalPrice} coins total
                    </span>
                  </span>
                </span>
                <span className="text-right">
                  <span className="block text-sm font-black">
                    {itemPlan.monthlyPrice} coins
                  </span>
                  <span className="mt-0.5 block text-[11px] text-white/45">per month</span>
                  {item.discount > 0 && (
                    <span className="block text-[11px] text-emerald-400 font-bold">
                      Save {item.discount}%
                    </span>
                  )}
                </span>
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-center text-[11px] text-white/40">
          One-time purchase · Does not auto-renew
        </p>
        <button
          type="button"
          onClick={onPurchase}
          disabled={isPurchasing}
          className="mt-4 w-full rounded-xl px-4 py-3 text-sm font-black text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
          style={{
            background: "linear-gradient(135deg,#7c3aed,#ef3976)",
            boxShadow: "0 6px 20px rgba(124,58,237,0.25)",
          }}
        >
          {isPurchasing ? "Processing..." : `Subscribe for ${plan.totalPrice} coins`}
        </button>
      </section>
    </div>
  );
}
