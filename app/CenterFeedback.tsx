"use client";

interface CenterFeedbackProps {
  message: string;
  onClose: () => void;
}

export default function CenterFeedback({ message, onClose }: CenterFeedbackProps) {
  if (!message) return null;

  return (
    <div className="jk-center-toast-backdrop" onClick={onClose}>
      <div className="jk-center-toast-card" onClick={(e) => e.stopPropagation()}>
        <svg className="jk-check-svg" viewBox="0 0 52 52">
          <circle className="jk-check-circle" cx="26" cy="26" r="24" />
          <path className="jk-check-mark" d="M15 27l7 7 15-15" />
        </svg>
        <div style={{ fontSize: "15px", fontWeight: 800, lineHeight: 1.45, color: "var(--text-primary)" }}>
          {message}
        </div>
      </div>
    </div>
  );
}
