"use client";

import { toast } from "react-hot-toast";

type AppToastType = "success" | "error" | "neutral";

const GRAD = "linear-gradient(135deg, #7c3aed, #ef3976)";
const CARD = "#1a1635";
const BORDER = "rgba(124,58,237,0.15)";
const TEXT = "#f0eaff";

export function showAppToast(
  message: string,
  type: AppToastType = "success",
  icon?: string,
) {
  const isSuccess = type === "success";

  toast.custom(
    (t) => (
      <div
        role={type === "error" ? "alert" : "status"}
        className={`flex items-center gap-3 rounded-2xl px-4 py-3 shadow-xl transition-all duration-300 ${
          t.visible ? "opacity-100" : "opacity-0"
        }`}
        style={{
          background: isSuccess ? GRAD : CARD,
          border:
            type === "error"
              ? "1px solid rgba(239,57,118,0.4)"
              : `1px solid ${BORDER}`,
          color: TEXT,
          fontFamily: "'Be Vietnam Pro', sans-serif",
          minWidth: 180,
        }}
      >
        <span className="text-[18px]">
          {icon ?? (type === "error" ? "⚠️" : type === "success" ? "✨" : "ℹ️")}
        </span>
        <p
          className="text-[13px] font-black"
          style={{ color: type === "error" ? "#ef3976" : TEXT }}
        >
          {message}
        </p>
      </div>
    ),
    { duration: 2500, position: "bottom-left" },
  );
}
