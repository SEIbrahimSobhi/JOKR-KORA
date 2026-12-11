"use client";

import { useEffect, useState } from "react";
import { Ban, CheckCircle2, Copy, Flag, ImagePlus, MessageCircle, MoreVertical, Phone, Shield, Unlock, X } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

interface PlayerProfileModalProps {
  userId: string;
  currentUserId: string;
  isOwner?: boolean;
  isAr: boolean;
  onClose: () => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
  onBlockChange?: (targetId: string, blocked: boolean) => void;
  onOpenDirectChat?: (targetUser: any) => void;
}

const REPORT_REASONS = [
  "سلوك غير رياضي",
  "عدم الحضور بدون اعتذار",
  "ألفاظ غير لائقة",
  "حساب وهمي أو مزعج",
];

export default function PlayerProfileModal({
  userId,
  currentUserId,
  isOwner = false,
  isAr,
  onClose,
  onNotify,
  onBlockChange,
  onOpenDirectChat,
}: PlayerProfileModalProps) {
  const [player, setPlayer] = useState<any>(null);
  const [ownerStats, setOwnerStats] = useState({ matches: 0, friends: 0 });
  const [isBlocked, setIsBlocked] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState(REPORT_REASONS[0]);
  const [reportDetails, setReportDetails] = useState("");
  const [screenshotData, setScreenshotData] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !userId) return;

    sb.from("profiles")
      .select("*")
      .eq("id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (data) setPlayer(data);
      });

    sb.from("user_blocks")
      .select("blocker_id")
      .eq("blocker_id", currentUserId)
      .eq("blocked_id", userId)
      .maybeSingle()
      .then(({ data }) => {
        setIsBlocked(Boolean(data));
      });

    if (isOwner) {
      Promise.all([
        sb.from("participants").select("id, matches!inner(status)").eq("user_id", userId).neq("matches.status", "cancelled"),
        sb.from("user_follows").select("following_id").eq("follower_id", userId),
        sb.from("user_follows").select("follower_id").eq("following_id", userId),
      ]).then(([mRes, f1, f2]) => {
        const followingSet = new Set((f1.data || []).map((r: any) => r.following_id));
        const mutualCount = (f2.data || []).filter((r: any) => followingSet.has(r.follower_id)).length;
        setOwnerStats({
          matches: (mRes.data || []).length,
          friends: mutualCount,
        });
      });
    }
  }, [userId, currentUserId, isOwner]);

  if (!player) return null;

  const isTargetOwner = player.role === "owner" || player.is_owner === true;
  const posLabel = isTargetOwner ? "جوكر (شامل)" : player.position || "عشوائي";

  function handleScreenshotFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") setScreenshotData(reader.result);
    };
    reader.readAsDataURL(file);
  }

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
      screenshot_url: screenshotData || null,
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

  async function toggleBlockPlayer() {
    const sb = getSupabase();
    if (!sb) return;
    if (isBlocked) {
      await sb.from("user_blocks").delete().eq("blocker_id", currentUserId).eq("blocked_id", player.id);
      setIsBlocked(false);
      onBlockChange?.(player.id, false);
      onNotify(isAr ? "تم رفع الحظر عن اللاعب بنجاح ✅" : "Player unblocked");
    } else {
      await sb.from("user_blocks").upsert({
        blocker_id: currentUserId,
        blocked_id: player.id,
      });
      await sb.from("user_follows").delete().eq("follower_id", currentUserId).eq("following_id", player.id);
      await sb.from("user_follows").delete().eq("follower_id", player.id).eq("following_id", currentUserId);
      setIsBlocked(true);
      onBlockChange?.(player.id, true);
      onNotify(isAr ? "تم حظر اللاعب وإزالته من الأصدقاء" : "Player blocked");
      onClose();
    }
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
          maxWidth: "410px",
          marginBottom: 0,
          position: "relative",
          borderColor: "var(--accent)",
          maxHeight: "90vh",
          overflowY: "auto",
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
                  minWidth: "170px",
                  zIndex: 30,
                  boxShadow: "0 12px 28px rgba(0,0,0,0.65)",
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
                  className={`jk-btn ${isBlocked ? "jk-btn-primary" : "jk-btn-danger"} jk-btn-sm jk-btn-full`}
                  style={{ justifyContent: "flex-start" }}
                  onClick={() => {
                    setMenuOpen(false);
                    toggleBlockPlayer();
                  }}
                >
                  {isBlocked ? <Unlock size={14} /> : <Ban size={14} />}
                  {isBlocked ? (isAr ? "رفع الحظر" : "Unblock") : isAr ? "حظر اللاعب" : "Block Player"}
                </button>
              </div>
            )}
          </div>
        </div>

        <div style={{ textAlign: "center", padding: "6px 0 10px" }}>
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

          <h3 style={{ margin: "0 0 6px", fontSize: "19px", fontWeight: 900 }}>{player.display_name}</h3>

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

          {player.id !== currentUserId && onOpenDirectChat && (
            <button
              type="button"
              className="jk-btn jk-btn-primary jk-btn-sm"
              style={{ marginBottom: "10px" }}
              onClick={() => {
                onClose();
                onOpenDirectChat(player);
              }}
            >
              <MessageCircle size={14} /> {isAr ? "إرسال رسالة خاصة" : "Private Message"}
            </button>
          )}

          {isOwner && !isTargetOwner && (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: "8px", marginTop: "10px" }}>
              <div style={{ padding: "8px 4px", borderRadius: "10px", background: "var(--bg-primary)", border: "1px solid var(--border-color)" }}>
                <div style={{ fontSize: "16px", fontWeight: 900, color: "#34d399" }}>
                  {Math.max(0, 100 - (player.warnings_count || 0) * 15)}%
                </div>
                <div style={{ fontSize: "10.5px", color: "var(--text-secondary)" }}>{isAr ? "الالتزام" : "Commitment"}</div>
              </div>
              <div style={{ padding: "8px 4px", borderRadius: "10px", background: "var(--bg-primary)", border: "1px solid var(--border-color)" }}>
                <div style={{ fontSize: "16px", fontWeight: 900, color: "var(--accent-bright)" }}>{ownerStats.matches}</div>
                <div style={{ fontSize: "10.5px", color: "var(--text-secondary)" }}>{isAr ? "المباريات" : "Matches"}</div>
              </div>
              <div style={{ padding: "8px 4px", borderRadius: "10px", background: "var(--bg-primary)", border: "1px solid var(--border-color)" }}>
                <div style={{ fontSize: "16px", fontWeight: 900, color: "#fbbf24" }}>{ownerStats.friends}</div>
                <div style={{ fontSize: "10.5px", color: "var(--text-secondary)" }}>{isAr ? "الأصدقاء" : "Friends"}</div>
              </div>
            </div>
          )}

          {player.phone_visible && player.phone && (() => {
            const digits = String(player.phone).replace(/\D/g, "");
            const waNum = digits.startsWith("0") ? "2" + digits : digits;
            return (
              <div style={{ display: "flex", justifyContent: "center", alignItems: "center", gap: "8px", marginTop: "10px" }}>
                <span style={{ fontSize: "13.5px", color: "var(--accent-bright)", fontWeight: 800 }}>
                  <Phone size={13} style={{ verticalAlign: "middle" }} /> {player.phone}
                </span>
                <a
                  href={`https://wa.me/${waNum}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="WhatsApp"
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: "4px",
                    padding: "4px 10px",
                    borderRadius: "999px",
                    background: "#25D366",
                    color: "#04130d",
                    fontWeight: 900,
                    fontSize: "11.5px",
                    textDecoration: "none",
                  }}
                >
                  💬 واتساب
                </a>
              </div>
            );
          })()}
        </div>

        {reportOpen && (
          <form
            onSubmit={submitReport}
            style={{
              padding: "12px",
              borderRadius: "14px",
              background: "var(--bg-primary)",
              border: "1px solid var(--border-color)",
              marginTop: "10px",
            }}
          >
            <div style={{ fontSize: "13px", fontWeight: 800, marginBottom: "8px", color: "var(--text-primary)" }}>
              {isAr ? "اختر سبب البلاغ:" : "Select Report Reason:"}
            </div>
            <div style={{ display: "grid", gap: "6px", marginBottom: "10px" }}>
              {REPORT_REASONS.map((r) => {
                const active = reportReason === r;
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setReportReason(r)}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "9px 12px",
                      borderRadius: "10px",
                      background: active ? "var(--accent-glow)" : "var(--bg-secondary)",
                      border: `1px solid ${active ? "var(--accent)" : "var(--border-color)"}`,
                      color: active ? "var(--accent-bright)" : "var(--text-primary)",
                      fontSize: "13px",
                      fontWeight: 700,
                      cursor: "pointer",
                      textAlign: "start",
                    }}
                  >
                    <span>{r}</span>
                    {active && <CheckCircle2 size={15} />}
                  </button>
                );
              })}
            </div>
            <div className="jk-field">
              <textarea
                className="jk-input"
                rows={2}
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
                placeholder={isAr ? "اشرح ما حدث بالتفصيل..." : "Details..."}
              />
            </div>
            <div className="jk-field">
              <label
                className="jk-btn jk-btn-secondary jk-btn-sm jk-btn-full"
                style={{ cursor: "pointer", justifyContent: "center" }}
              >
                <ImagePlus size={14} />
                {screenshotData
                  ? isAr ? "تم إرفاق اسكرين شوت ✅" : "Screenshot attached"
                  : isAr ? "إرفاق صورة / اسكرين شوت (اختياري)" : "Attach Screenshot"}
                <input type="file" accept="image/*" hidden onChange={handleScreenshotFile} />
              </label>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <button type="submit" className="jk-btn jk-btn-warn jk-btn-sm" style={{ flex: 1 }} disabled={submitting}>
                {isAr ? "إرسال البلاغ" : "Submit"}
              </button>
              <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setReportOpen(false)}>
                {isAr ? "إلغاء" : "Cancel"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
