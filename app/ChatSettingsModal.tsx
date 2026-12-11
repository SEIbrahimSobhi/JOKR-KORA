"use client";

import { useState } from "react";
import { ArrowRight, Check, Image as ImageIcon, Lock, Shield, Trash2, Unlock, Users } from "lucide-react";

interface ChatSettingsModalProps {
  match: any;
  participants: any[];
  currentUserId: string;
  isOrganizer: boolean;
  isAr: boolean;
  activeWallpaper: string;
  onSelectWallpaper: (wpId: string, scope: "me" | "all") => Promise<void>;
  onToggleChatLock?: () => Promise<void>;
  onClearChat?: () => Promise<void>;
  onClose: () => void;
}

const WALLPAPERS = [
  { id: "stadium_night", labelAr: "ليلة الأبطال (افتراضي)", labelEn: "Champions Night", preview: "linear-gradient(135deg, #064e3b, #022c22)" },
  { id: "ucl_royal", labelAr: "ملكي أزرق", labelEn: "Royal Blue", preview: "linear-gradient(135deg, #1e3a8a, #0f172a)" },
  { id: "classic_pitch", labelAr: "عشب الملعب", labelEn: "Classic Turf", preview: "linear-gradient(135deg, #15803d, #052e16)" },
  { id: "sunset_derby", labelAr: "ديربي الليل", labelEn: "Derby Night", preview: "linear-gradient(135deg, #9f1239, #451a03)" },
  { id: "minimal_dark", labelAr: "داكن هادئ", labelEn: "Minimal Dark", preview: "linear-gradient(135deg, #1f2937, #090d16)" },
];

export default function ChatSettingsModal({
  match,
  participants,
  isOrganizer,
  isAr,
  activeWallpaper,
  onSelectWallpaper,
  onToggleChatLock,
  onClearChat,
  onClose,
}: ChatSettingsModalProps) {
  const [subTab, setSubTab] = useState<"members" | "settings">("settings");
  const [selectedWp, setSelectedWp] = useState<string>(activeWallpaper || "stadium_night");
  const [savingWp, setSavingWp] = useState(false);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "var(--bg-primary)",
        overflowY: "auto",
        padding: "16px",
      }}
    >
      <div style={{ maxWidth: "620px", margin: "0 auto" }}>
        {/* Top Bar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
          <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={onClose}>
            <ArrowRight size={15} /> {isAr ? "رجوع للشات" : "Back to Chat"}
          </button>
          <span className="jk-badge">
            <Shield size={12} /> {isAr ? "معلومات وإعدادات الشات" : "Chat Info & Settings"}
          </span>
        </div>

        {/* Group Header Card */}
        <div className="jk-card" style={{ textAlign: "center", padding: "20px 14px" }}>
          <div
            style={{
              width: "68px",
              height: "68px",
              borderRadius: "50%",
              margin: "0 auto 10px",
              background: "var(--accent-glow)",
              border: "2px solid var(--accent)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "28px",
            }}
          >
            ⚽
          </div>
          <h2 style={{ margin: "0 0 4px", fontSize: "19px", fontWeight: 900 }}>{match?.title || "شات المباراة"}</h2>
          <div style={{ fontSize: "12.5px", color: "var(--text-secondary)" }}>
            {match?.venue_name} · {participants.length} {isAr ? "أعضاء" : "Members"}
          </div>
        </div>

        {/* Tabs: الأعضاء | الإعدادات */}
        <div className="jk-tabs" style={{ marginBottom: "14px" }}>
          <button
            type="button"
            className={`jk-tab ${subTab === "settings" ? "active" : ""}`}
            onClick={() => setSubTab("settings")}
          >
            <ImageIcon size={14} style={{ verticalAlign: "middle", marginInlineEnd: "5px" }} />
            {isAr ? "الإعدادات والخلفيات" : "Settings & Wallpapers"}
          </button>
          <button
            type="button"
            className={`jk-tab ${subTab === "members" ? "active" : ""}`}
            onClick={() => setSubTab("members")}
          >
            <Users size={14} style={{ verticalAlign: "middle", marginInlineEnd: "5px" }} />
            {isAr ? `الأعضاء (${participants.length})` : `Members (${participants.length})`}
          </button>
        </div>

        {subTab === "settings" ? (
          <div>
            {/* Wallpaper Selector */}
            <div className="jk-card">
              <div style={{ fontWeight: 900, fontSize: "14.5px", marginBottom: "4px" }}>
                🎨 {isAr ? "خلفية الشات" : "Chat Wallpaper"}
              </div>
              <p style={{ fontSize: "12px", color: "var(--text-secondary)", margin: "0 0 12px" }}>
                {isAr
                  ? "اختر الخلفية المناسبة، ثم حدد هل تريد تطبيقها لحسابك فقط أم لجميع أعضاء الشات."
                  : "Choose a wallpaper and apply it for yourself or for everyone."}
              </p>

              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))", gap: "8px", marginBottom: "12px" }}>
                {WALLPAPERS.map((wp) => {
                  const active = selectedWp === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => setSelectedWp(wp.id)}
                      style={{
                        padding: "8px",
                        borderRadius: "12px",
                        background: wp.preview,
                        border: active ? "2px solid var(--accent-bright)" : "1px solid var(--border-color)",
                        color: "#fff",
                        cursor: "pointer",
                        textAlign: "center",
                        minHeight: "68px",
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        alignItems: "center",
                      }}
                    >
                      <span style={{ alignSelf: "flex-end" }}>{active ? <Check size={14} /> : null}</span>
                      <span style={{ fontSize: "11px", fontWeight: 800, textShadow: "0 1px 4px rgba(0,0,0,0.8)" }}>
                        {isAr ? wp.labelAr : wp.labelEn}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div style={{ display: "grid", gridTemplateColumns: isOrganizer ? "1fr 1fr" : "1fr", gap: "8px" }}>
                <button
                  type="button"
                  className="jk-btn jk-btn-secondary jk-btn-sm"
                  disabled={savingWp}
                  onClick={async () => {
                    setSavingWp(true);
                    await onSelectWallpaper(selectedWp, "me");
                    setSavingWp(false);
                  }}
                >
                  {isAr ? "👤 تعيين لي أنا فقط" : "Apply For Me Only"}
                </button>
                {isOrganizer && (
                  <button
                    type="button"
                    className="jk-btn jk-btn-primary jk-btn-sm"
                    disabled={savingWp}
                    onClick={async () => {
                      setSavingWp(true);
                      await onSelectWallpaper(selectedWp, "all");
                      setSavingWp(false);
                    }}
                  >
                    {isAr ? "🌍 تعيين للجميع" : "Apply For Everyone"}
                  </button>
                )}
              </div>
            </div>

            {/* Organizer Controls */}
            {isOrganizer && (
              <div className="jk-card">
                <div style={{ fontWeight: 900, fontSize: "14.5px", marginBottom: "10px" }}>
                  🛡️ {isAr ? "إدارة الدردشة (المنظم)" : "Chat Controls"}
                </div>
                <div style={{ display: "grid", gap: "8px" }}>
                  {onToggleChatLock && (
                    <button type="button" className="jk-btn jk-btn-warn jk-btn-sm jk-btn-full" onClick={onToggleChatLock}>
                      {match?.chat_enabled === false ? <Unlock size={14} /> : <Lock size={14} />}
                      {match?.chat_enabled === false
                        ? isAr ? "فتح الشات للجميع" : "Unlock Chat"
                        : isAr ? "قفل الشات (للمنظم فقط)" : "Lock Chat"}
                    </button>
                  )}
                  {onClearChat && (
                    <button type="button" className="jk-btn jk-btn-danger jk-btn-sm jk-btn-full" onClick={onClearChat}>
                      <Trash2 size={14} /> {isAr ? "مسح محتوى الدردشة بالكامل" : "Clear All Messages"}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="jk-card">
            {participants.length === 0 ? (
              <div style={{ textAlign: "center", color: "var(--text-secondary)", fontSize: "13px" }}>
                {isAr ? "لا يوجد أعضاء مسجلون بعد" : "No members yet"}
              </div>
            ) : (
              participants.map((pt: any, idx: number) => (
                <div
                  key={pt.id || idx}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "8px 0",
                    borderBottom: idx < participants.length - 1 ? "1px solid var(--border-color)" : "none",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                    {pt.avatar_url ? (
                      <img
                        src={pt.avatar_url}
                        alt={pt.display_name}
                        className="jk-initials-avatar"
                        style={{ width: "38px", height: "38px", objectFit: "cover" }}
                      />
                    ) : (
                      <span className="jk-initials-avatar" style={{ width: "38px", height: "38px" }}>
                        {(pt.display_name || "P").charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div>
                      <div style={{ fontWeight: 800, fontSize: "13.5px" }}>{pt.display_name}</div>
                      <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                        {pt.position || "عشوائي"}
                      </div>
                    </div>
                  </div>
                  {pt.user_id === match?.organizer_id && (
                    <span className="jk-badge">{isAr ? "المنظم" : "Organizer"}</span>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
