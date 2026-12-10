"use client";

import { useEffect, useState } from "react";
import { Ban, Copy, Flag, MoreVertical, Phone, Shield, X } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

interface PlayerProfileModalProps {
  userId: string;
  currentUserId: string;
  isAr: boolean;
  onClose: () => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export default function PlayerProfileModal({
  userId,
  currentUserId,
  isAr,
  onClose,
  onNotify,
}: PlayerProfileModalProps) {
  const [player, setPlayer] = useState<any>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState("سلوك غير رياضي");
  const [reportDetails, setReportDetails] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !userId) return;
    sb.from("profiles")
      .select("id, display_name, avatar_url, position, player_code, phone, phone_visible, role, is_owner")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setPlayer(data);
      });
  }, [userId]);

  if (!player) return null;

  const isTargetOwner = player.role === "owner" || player.is_owner === true;
  const posLabel = isTargetOwner ? "جوكر (شامل)" : player.position || "عشوائي";

  async function submitReport(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return;
    setSubmitting(true);
    const { error } = await sb.from("reports").insert({
      reporter_id: currentUserId,
      reported_user_id: player.id,
      reason: reportReason,
      details: reportDetails.trim() || `بلاغ ضد اللاعب ${player.display_name} (ID: ${player.player_code || "-"})`,
      status: "open",
    });
    setSubmitting(false);
    if (error) {
      onNotify(error.message, "error");
      return;
    }
    onNotify(isAr ? "تم إرسال البلاغ لمالك التطبيق بنجاح ✅" : "Report submitted");
    setReportOpen(false);
    onClose();
  }

  async function blockPlayer() {
    const sb = getSupabase();
    if (!sb) return;
    await sb.from("user_blocks").insert({
      blocker_id: currentUserId,
      blocked_id: player.id,
    });
    await sb.from("user_follows").delete().eq("follower_id", currentUserId).eq("following_id", player.id);
    onNotify(isAr ? "تم حظر اللاعب بنجاح" : "Player blocked");
    onClose();
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(0,0,0,0.82)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      onClick={onClose}
    >
      <div
        className="jk-card"
        style={{
          width: "100%",
          maxWidth: "400px",
          marginBottom: 0,
          position: "relative",
          borderColor: "var(--accent)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
          <span className="jk-badge">
            <Shield size={12} /> {isAr ? "بطاقة اللاعب" : "Player Card"}
          </span>

          <div style={{ display: "flex", gap: "6px", position: "relative" }}>
            {player.id !== currentUserId && !isTargetOwner && (
              <button
                type="button"
                className="jk-btn jk-btn-secondary jk-btn-sm"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="More options"
              >
                <MoreVertical size={15} />
              </button>
            )}
            <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={onClose}>
              <X size={15} />
            </button>

            {menuOpen && (
              <div
                style={{
                  position: "absolute",
                  top: "38px",
                  insetInlineEnd: 0,
                  background: "var(--bg-secondary)",
                  border: "1px solid var(--border-color)",
                  borderRadius: "12px",
                  padding: "6px",
                  minWidth: "165px",
                  zIndex: 30,
                  boxShadow: "0 12px 28px rgba(0,0,0,0.6)",
                }}
              >
                <button
                  type="button"
                  className="jk-btn jk-btn-warn jk-btn-sm jk-btn-full"
                  style={{ justifyContent: "flex-start", marginBottom: "6px" }}
                  onClick={() => {
                    setMenuOpen(false);
                    setReportOpen(true);
                  }}
                >
                  <Flag size={14} /> {isAr ? "إبلاغ عن اللاعب" : "Report Player"}
                </button>
                <button
                  type="button"
                  className="jk-btn jk-btn-danger jk-btn-sm jk-btn-full"
                  style={{ justifyContent: "flex-start" }}
                  onClick={() => {
                    setMenuOpen(false);
                    blockPlayer();
                  }}
                >
                  <Ban size={14} /> {isAr ? "حظر اللاعب" : "Block Player"}
                </button>
              </div>
            )}
          </div>
        </div>

        <div style={{ textAlign: "center", padding: "8px 0 14px" }}>
          {player.avatar_url ? (
            <img
              src={player.avatar_url}
              alt={player.display_name}
              className="jk-initials-avatar"
              style={{ width: "76px", height: "76px", margin: "0 auto 10px", objectFit: "cover" }}
            />
          ) : (
            <span
              className="jk-initials-avatar"
              style={{ width: "76px", height: "76px", fontSize: "30px", margin: "0 auto 10px" }}
            >
              {(player.display_name || "P").charAt(0).toUpperCase()}
            </span>
          )}

          <h3 style={{ margin: "0 0 6px", fontSize: "19px", fontWeight: 900 }}>
            {player.display_name}
          </h3>

          <div style={{ display: "flex", justifyContent: "center", gap: "8px", flexWrap: "wrap", marginBottom: "10px" }}>
            <span className="jk-badge">{posLabel}</span>
            {player.player_code && (
              <button
                type="button"
                className="jk-badge"
                style={{ cursor: "pointer", border: "1px solid rgba(251,191,36,0.45)", color: "#fde68a" }}
                onClick={() => {
                  navigator.clipboard?.writeText(player.player_code);
                  onNotify(isAr ? `تم نسخ الـ ID: ${player.player_code}` : `Copied ID: ${player.player_code}`);
                }}
              >
                <Copy size={11} /> ID: {player.player_code}
              </button>
            )}
          </div>

          {player.phone_visible && player.phone && (
            <div style={{ fontSize: "13px", color: "var(--accent-bright)", fontWeight: 700 }}>
              <Phone size={13} style={{ verticalAlign: "middle" }} /> {player.phone}
            </div>
          )}
        </div>

        {reportOpen && (
          <form
            onSubmit={submitReport}
            style={{
              padding: "12px",
              borderRadius: "12px",
              background: "var(--bg-primary)",
              border: "1px solid var(--border-color)",
              marginTop: "8px",
            }}
          >
            <div className="jk-field">
              <label className="jk-label">{isAr ? "سبب البلاغ" : "Report Reason"}</label>
              <select className="jk-select" value={reportReason} onChange={(e) => setReportReason(e.target.value)}>
                <option value="سلوك غير رياضي">سلوك غير رياضي</option>
                <option value="عدم الحضور بدون اعتذار">عدم الحضور بدون اعتذار</option>
                <option value="ألفاظ غير لائقة">ألفاظ غير لائقة</option>
                <option value="حساب وهمي أو مزعج">حساب وهمي أو مزعج</option>
              </select>
            </div>
            <div className="jk-field">
              <textarea
                className="jk-input"
                rows={2}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder={isAr ? "تفاصيل إضافية (اختياري)..." : "Details..."}
              />
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button type="submit" className="jk-btn jk-btn-warn jk-btn-sm" style={{ flex: 1 }} disabled={submitting}>
                {isAr ? "إرسال البلاغ" : "Submit"}
              </button>
              <button
                type="button"
                className="jk-btn jk-btn-secondary jk-btn-sm"
                onClick={() => setReportOpen(false)}
              >
                {isAr ? "إلغاء" : "Cancel"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
