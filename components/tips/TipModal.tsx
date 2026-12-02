// components/tips/TipModal.tsx
"use client";

import { useState, useEffect } from "react";
import { showAppToast } from "@/components/ui/app-toast";

interface TipResponse {
  statusXpAwarded?: number;
  tip?: { amountCoins: number };
}

interface TipModalProps {
  creator: {
    id: string;
    name: string;
    username: string;
    avatarUrl: string | null;
  };
  postId?: string;
  messageId?: string;
  onClose: () => void;
  onSuccess: (result: TipResponse) => void;
}

export function TipModal({ creator, postId, messageId, onClose, onSuccess }: TipModalProps) {
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);

  const presetAmounts = [500, 1000, 2000, 5000, 10000];

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isProcessing) onClose();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isProcessing, onClose]);

  async function handleSendTip() {
    const amountCoins = Number(amount);
    if (!Number.isSafeInteger(amountCoins) || amountCoins < 100) {
      showAppToast("Tips must be at least 100 coins.", "error");
      return;
    }

    setIsProcessing(true);

    try {
      const response = await fetch("/api/tips/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          creatorId: creator.id,
          amountCoins,
          message: message.trim() || null,
          postId,
          messageId,
        }),
      });
      const data = await response.json() as TipResponse & { error?: string };

      if (!response.ok) {
        throw new Error(data.error ?? "Failed to send tip");
      }

      onSuccess(data);
      onClose();
    } catch (error) {
      console.error("Send tip error:", error);
      showAppToast(
        error instanceof Error ? error.message : "Failed to send tip",
        "error",
      );
    } finally {
      setIsProcessing(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isProcessing) onClose();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="tip-title"
        aria-describedby="tip-description"
        className="w-full max-w-md rounded-2xl border p-5 shadow-2xl sm:p-6"
        style={{
          background: "#17142b",
          borderColor: "rgba(124,58,237,0.28)",
          boxShadow: "0 24px 80px rgba(0,0,0,0.55)",
          color: "#f0eaff",
        }}
      >
        {/* Header */}
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="mb-1 text-[10px] font-black uppercase tracking-[0.16em] text-violet-300">
              Support
            </p>
            <h2 id="tip-title" className="text-xl font-black tracking-tight">
              Send Tip
            </h2>
            <p id="tip-description" className="mt-1 text-xs text-white/50">
              Show your appreciation with a tip.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            aria-label="Close tip modal"
            className="flex size-8 shrink-0 items-center justify-center rounded-full border border-white/10 text-lg text-white/60 transition hover:bg-white/5 hover:text-white disabled:opacity-40"
          >
            ×
          </button>
        </div>

        {/* Creator Info */}
        <div className="flex items-center gap-3 mb-5 p-3.5 rounded-xl border" style={{
          background: "rgba(255,255,255,0.025)",
          borderColor: "rgba(255,255,255,0.08)",
        }}>
          <div className="w-12 h-12 rounded-full overflow-hidden" style={{
            background: "linear-gradient(135deg,#7c3aed,#ef3976)",
          }}>
            {creator.avatarUrl ? (
              <img src={creator.avatarUrl} alt={creator.name} className="w-full h-full object-cover" />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-white font-bold">
                {creator.name.charAt(0)}
              </div>
            )}
          </div>
          <div>
            <div className="font-bold">{creator.name}</div>
            <div className="text-xs text-white/45">@{creator.username}</div>
          </div>
        </div>

        {/* Preset Amounts */}
        <div className="mb-4">
          <label className="block text-white/45 text-[11px] font-semibold mb-2.5">
            Quick Select
          </label>
          <div className="grid grid-cols-5 gap-2">
            {presetAmounts.map((preset) => {
              const isSelected = amount === preset.toString();
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAmount(preset.toString())}
                  disabled={isProcessing}
                  aria-pressed={isSelected}
                  className="flex items-center justify-center rounded-xl border py-2.5 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60"
                  style={{
                    background: isSelected ? "rgba(124,58,237,0.14)" : "rgba(255,255,255,0.025)",
                    borderColor: isSelected ? "rgba(167,139,250,0.75)" : "rgba(255,255,255,0.08)",
                    boxShadow: isSelected ? "0 0 18px rgba(124,58,237,0.12)" : "none",
                    color: isSelected ? "#f0eaff" : "rgba(240,234,255,0.45)",
                  }}
                >
                  <span title={`${preset.toLocaleString()} coins`}>
                    {preset >= 1000 ? `${preset / 1000}k` : preset}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Amount */}
        <div className="mb-4">
          <label className="block text-white/45 text-[11px] font-semibold mb-2.5">
            Tip Amount
          </label>
          <div className="relative">
            <input
              type="number"
              step="1"
              min="100"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="100"
              className="w-full rounded-xl border px-4 py-3 text-white placeholder-white/20 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              style={{
                background: "rgba(255,255,255,0.025)",
                borderColor: "rgba(255,255,255,0.08)",
              }}
              disabled={isProcessing}
            />
          </div>
          <p className="text-white/40 text-[11px] mt-1">Minimum tip: 100 coins</p>
        </div>

        {/* Message */}
        <div className="mb-5">
          <label className="block text-white/45 text-[11px] font-semibold mb-2.5">
            Message (Optional)
          </label>
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Add a nice message..."
            className="w-full rounded-xl border px-4 py-3 text-white placeholder-white/20 focus:outline-none resize-none disabled:cursor-not-allowed disabled:opacity-60"
            rows={3}
            style={{
              background: "rgba(255,255,255,0.025)",
              borderColor: "rgba(255,255,255,0.08)",
            }}
            disabled={isProcessing}
            maxLength={200}
          />
          <p className="text-white/40 text-[11px] mt-1">{message.length} / 200</p>
        </div>

        {/* Actions */}
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isProcessing}
            className="flex-1 rounded-xl px-4 py-3 text-sm font-bold transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            style={{
              background: "rgba(255,255,255,0.05)",
              color: "#f0eaff",
            }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSendTip}
            disabled={isProcessing || !Number.isSafeInteger(Number(amount)) || Number(amount) < 100}
            className="flex-1 rounded-xl px-4 py-3 text-sm font-black text-white transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            style={{
              background: "linear-gradient(135deg,#7c3aed,#ef3976)",
              boxShadow: "0 6px 20px rgba(124,58,237,0.25)",
            }}
          >
            {isProcessing ? "Sending..." : `Send ${(Number(amount) || 0).toLocaleString()} coins`}
          </button>
        </div>

        <p className="mt-4 text-center text-[11px] text-white/40">
          Tips are non-refundable and go directly to the creator
        </p>
      </section>
    </div>
  );
}