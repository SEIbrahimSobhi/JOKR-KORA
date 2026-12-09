"use client";

import { useEffect, useState } from "react";
import { Ban, CheckCircle2, Rocket, ShieldAlert, Users, X } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

interface OwnerPanelProps {
  isAr: boolean;
  onClose: () => void;
  onNotify: (msg: string) => void;
}

export default function OwnerPanelModal({ isAr, onClose, onNotify }: OwnerPanelProps) {
  const [section, setSection] = useState<"releases" | "users" | "reports">("releases");
  const [users, setUsers] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [releases, setReleases] = useState<any[]>([]);

  // حقول نشر تحديث جديد
  const [version, setVersion] = useState("1.1.0");
  const [minVersion, setMinVersion] = useState("1.0.0");
  const [downloadUrl, setDownloadUrl] = useState("https://github.com/SEIbrahimSobhi/JOKR-KORA/releases");
  const [notes, setNotes] = useState("");
  const [forceUpdate, setForceUpdate] = useState(false);

  async function loadOwnerData() {
    const sb = getSupabase();
    if (!sb) return;
    const [uRes, rRes, relRes] = await Promise.all([
      sb.from("profiles").select("*").order("created_at", { ascending: false }).limit(50),
      sb.from("reports").select("*").order("created_at", { ascending: false }).limit(30),
      sb.from("app_releases").select("*").order("created_at", { ascending: false }).limit(10),
    ]);
    if (uRes.data) setUsers(uRes.data);
    if (rRes.data) setReports(rRes.data);
    if (relRes.data) setReleases(relRes.data);
  }

  useEffect(() => {
    loadOwnerData();
  }, []);

  async function publishRelease(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return;

    const { error } = await sb.from("app_releases").upsert(
      {
        version: version.trim(),
        minimum_supported_version: minVersion.trim(),
        force_update: forceUpdate,
        release_notes: notes.trim() || "تحديث جديد لتطبيق JOKR KORA",
        download_url: downloadUrl.trim(),
        active: true,
      },
      { onConflict: "version" }
    );

    if (error) {
      onNotify(isAr ? `خطأ: ${error.message}` : error.message);
      return;
    }
    onNotify(isAr ? `تم نشر التحديث ${version} لجميع المستخدمين` : `Release ${version} published`);
    loadOwnerData();
  }

  async function toggleUserBan(user: any) {
    const sb = getSupabase();
    if (!sb || user.role === "owner") return;
    const isBanned = user.banned_until && new Date(user.banned_until) > new Date();
    const nextBan = isBanned ? null : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    await sb
      .from("profiles")
      .update({
        banned_until: nextBan,
        ban_reason: isBanned ? null : "حظر إداري بواسطة مالك التطبيق",
      })
      .eq("id", user.id);
    onNotify(isAr ? (isBanned ? "تم فك الحظر" : "تم حظر المستخدم 30 يومًا") : "Updated user status");
    loadOwnerData();
  }

  async function resolveReport(reportId: string) {
    const sb = getSupabase();
    if (!sb) return;
    await sb.from("reports").update({ status: "resolved", reviewed_at: new Date().toISOString() }).eq("id", reportId);
    loadOwnerData();
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ maxWidth: "560px", maxHeight: "88vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span className="eyebrow">IBRAHIM SOBHY · OWNER CONSOLE</span>
            <h2>{isAr ? "لوحة تحكم المالك" : "Owner Administration"}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}><X /></button>
        </div>

        <div style={{ display: "flex", gap: "6px", marginBottom: "14px" }}>
          <button type="button" className={section === "releases" ? "primary" : "secondary"} onClick={() => setSection("releases")}>
            <Rocket size={15} /> {isAr ? "تحديثات APK" : "App Releases"}
          </button>
          <button type="button" className={section === "users" ? "primary" : "secondary"} onClick={() => setSection("users")}>
            <Users size={15} /> {isAr ? `المستخدمون (${users.length})` : `Users (${users.length})`}
          </button>
          <button type="button" className={section === "reports" ? "primary" : "secondary"} onClick={() => setSection("reports")}>
            <ShieldAlert size={15} /> {isAr ? `البلاغات (${reports.length})` : `Reports (${reports.length})`}
          </button>
        </div>

        {section === "releases" && (
          <div>
            <form onSubmit={publishRelease} style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "16px" }}>
              <div className="form-row">
                <label>
                  {isAr ? "رقم الإصدار الجديد" : "New Version"}
                  <input value={version} onChange={(e) => setVersion(e.target.value)} placeholder="1.1.0" required />
                </label>
                <label>
                  {isAr ? "أقل إصدار مسموح" : "Min Supported"}
                  <input value={minVersion} onChange={(e) => setMinVersion(e.target.value)} placeholder="1.0.0" required />
                </label>
              </div>
              <label>
                {isAr ? "رابط تحميل ملف الـ APK" : "APK Download URL"}
                <input value={downloadUrl} onChange={(e) => setDownloadUrl(e.target.value)} required />
              </label>
              <label>
                {isAr ? "ملاحظات التحديث للمستخدمين" : "Release Notes"}
                <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder={isAr ? "إضافة الشات ولوحة التحكم..." : "Added chat and owner console..."} />
              </label>
              <label style={{ display: "flex", flexDirection: "row", alignItems: "center", gap: "8px", cursor: "pointer" }}>
                <input type="checkbox" checked={forceUpdate} onChange={(e) => setForceUpdate(e.target.checked)} style={{ width: "auto" }} />
                <span>{isAr ? "إجبار المستخدمين على التحديث (لا يمكن تخطيه)" : "Force mandatory update"}</span>
              </label>
              <button type="submit" className="primary">{isAr ? "نشر التحديث الآن" : "Publish Release"}</button>
            </form>

            <h4>{isAr ? "الإصدارات المنشورة" : "Published Releases"}</h4>
            {releases.map((rel) => (
              <div key={rel.id} style={{ padding: "8px 10px", background: "rgba(255,255,255,0.04)", borderRadius: "8px", marginTop: "6px", display: "flex", justifyContent: "space-between" }}>
                <div>
                  <b>v{rel.version}</b> {rel.force_update && <small style={{ color: "#ef4444" }}>[إجباري]</small>}
                  <div><small style={{ opacity: 0.7 }}>{rel.release_notes}</small></div>
                </div>
                <small>{rel.active ? "نشط" : "متوقف"}</small>
              </div>
            ))}
          </div>
        )}

        {section === "users" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {users.map((u) => {
              const banned = u.banned_until && new Date(u.banned_until) > new Date();
              return (
                <div key={u.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", background: "rgba(255,255,255,0.04)", borderRadius: "8px" }}>
                  <div>
                    <b>{u.display_name}</b> {u.role === "owner" && <small style={{ color: "#10b981" }}>(المالك)</small>}
                    <div><small style={{ opacity: 0.6 }}>{banned ? "محظور" : "نشط"}</small></div>
                  </div>
                  {u.role !== "owner" && (
                    <button type="button" className="secondary" onClick={() => toggleUserBan(u)}>
                      <Ban size={14} /> {banned ? (isAr ? "فك الحظر" : "Unban") : (isAr ? "حظر" : "Ban")}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {section === "reports" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
            {reports.length === 0 && <small style={{ opacity: 0.7 }}>{isAr ? "لا توجد بلاغات حاليًا" : "No reports"}</small>}
            {reports.map((rep) => (
              <div key={rep.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", background: "rgba(255,255,255,0.04)", borderRadius: "8px" }}>
                <div>
                  <b>{rep.reason}</b>
                  <div><small>{rep.details} · ({rep.status})</small></div>
                </div>
                {rep.status === "open" && (
                  <button type="button" className="primary" onClick={() => resolveReport(rep.id)}>
                    <CheckCircle2 size={14} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
