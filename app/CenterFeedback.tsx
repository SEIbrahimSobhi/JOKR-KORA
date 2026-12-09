"use client";

import { AlertCircle } from "lucide-react";

interface CenterFeedbackProps {
  message: string;
  type?: "success" | "error";
  onClose: () => void;
}

export default function CenterFeedback({ message, type = "success", onClose }: CenterFeedbackProps) {
  if (!message) return null;

  const isError =
    type === "error" ||
    /error|failed|column|invalid|خطأ|تعذر|غير صحيح|مغلق|فشل|غير مصرح/i.test(message);

  return (
    <div className="jk-center-toast-backdrop" onClick={onClose}>
      <div
        className="jk-center-toast-card"
        style={isError ? { borderColor: "var(--danger)" } : undefined}
        onClick={(e) => e.stopPropagation()}
      >
        {isError ? (
          <div
            style={{
              width: "52px",
              height: "52px",
              borderRadius: "50%",
              background: "rgba(239, 68, 68, 0.14)",
              border: "2px solid #ef4444",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 12px",
              color: "#ef4444",
            }}
          >
            <AlertCircle size={28} />
          </div>
        ) : (
          <svg className="jk-check-svg" viewBox="0 0 52 52">
            <circle className="jk-check-circle" cx="26" cy="26" r="24" />
            <path className="jk-check-mark" d="M15 27l7 7 15-15" />
          </svg>
        )}
        <div style={{ fontSize: "15px", fontWeight: 800, lineHeight: 1.45, color: "var(--text-primary)" }}>
          {message}
        </div>
      </div>
    </div>
  );
}
