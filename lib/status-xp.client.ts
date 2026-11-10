"use client";

export const STATUS_XP_EARNED_EVENT = "status-xp-earned";

export function emitStatusXpEarned(amount: unknown) {
  if (typeof window === "undefined" || typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return;
  }

  window.dispatchEvent(new CustomEvent(STATUS_XP_EARNED_EVENT, { detail: { amount } }));
}
