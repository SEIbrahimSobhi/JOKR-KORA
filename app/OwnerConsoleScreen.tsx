"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Ban,
  CheckCircle2,
  Clock,
  FileText,
  Flag,
  Rocket,
  ShieldAlert,
  Unlock,
  Users,
} from "lucide-react";
import { getSupabase } from "@/lib/supabase";

interface OwnerConsoleScreenProps {
  isAr: boolean;
  onBack: () => void;
  onNotify: (msg: string) => void;
}

export default function OwnerConsoleScreen({ isAr, onBack, onNotify }: OwnerConsoleScreenProps) {
  const [tab, setTab] = useState<"updates" | "users" | "reports" | "logs">("users");
  const [users, setUsers] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [releases, setReleases] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [searchUser, setSearchUser] = useState("");
  const [actionReason, setActionReason] = useState("");
  const [suspendHours, setSuspendHours] = useState("24");
  const [selectedUser, setSelectedUser] = useState<any>(null);

  const [version, setVersion] = useState("1.2.0");
  const [minVersion, setMinVersion] = useState("1.0.0");
  const [downloadUrl, setDownloadUrl] = useState(
    "https://github.com/SEIbrahimSobhi/JOKR-KORA/releases/latest/download/app-debug.apk"
  );
  const [notes, setNotes] = useState("");
  const [forceUpdate, setForceUpdate] = useState(false);
  const [sending, setSending] = useState(false);

  async function loadAdminData() {
    const sb = getSupabase();
    if (!sb) return;

    const [uRes, rRes, relRes, logRes] = await Promise.all([
      sb.from("profiles").select("*").order("created_at", { ascending: false }),
      sb.from("reports").select("*").order("created_at", { ascending: false }),
      sb.from("app_releases").select("*").order("created_at", { ascending: false }),
      sb
        .from("audit_logs")
        .select("*, profiles:actor_id(display_name)")
        .order("created_at", { ascending: false })
        .limit(50),
    ]);

    if (uRes.data) setUsers(uRes.data);
    if (rRes.data) setReports(rRes.data);
    if (relRes.data) setReleases(relRes.data);
    if (logRes.data) setLogs(logRes.data);
  }

  useEffect(() => {
    loadAdminData();
  }, []);

  async function executeModeration(targetId: string, action: string) {
    const sb = getSupabase();
    if (!sb) return;

    const hrs = Math.max(1, parseInt(suspendHours, 10) || 24);
    const { data, error } = await sb.rpc("admin_moderate_user", {
      p_target_id: targetId,
      p_action: action,
      p_reason: actionReason.trim() || null,
      p_duration_hours: hrs,
    });

    if (error || !data?.ok) {
      onNotify(isAr ? `فشل تنفيذ الإجراء: ${data?.error || error?.message}` : "Action failed");
      return;
    }

    const labels: Record<string, string> = {
      warn: "تم إرسال إنذار رسمي للمستخدم",
      violation: "تم تسجيل مخالفة على المستخدم",
      suspend: `تم إيقاف الحساب مؤقتًا لمدة ${hrs} ساعة`,
      ban: "تم تبنيد الحساب نهائيًا بنجاح",
      unban: "تم فك الحظر وإعادة تفعيل الحساب",
    };

    onNotify(isAr ? labels[action] || "تم تنفيذ الإجراء" : "Moderation applied");
    setActionReason("");
    setSelectedUser(null);
    loadAdminData();
  }

  async function handlePublishRelease(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return;
    setSending(true);

    const fullUrl = downloadUrl.trim().startsWith("/")
      ? `https://github.com/SEIbrahimSobhi/JOKR-KORA${downloadUrl.trim()}`
      : downloadUrl.trim();

    const { error } = await sb.from("app_releases").insert({
      version: version.trim(),
      minimum_supported_version: minVersion.trim(),
      download_url: fullUrl,
      release_notes: notes.trim() || `تحديث جديد لتطبيق JOKR KORA v${version.trim()}`,
      force_update: forceUpdate,
      active: true,
    });

    setSending(false);
    if (error) {
      onNotify(error.message);
      return;
    }

    onNotify(isAr ? `تم إرسال التحديث v${version.trim()} للجميع!` : `Update v${version.trim()} pushed!`);
    setNotes("");
    loadAdminData();
  }

  function formatActivityText(log: any) {
    const actor = log.profiles?.display_name || (isAr ? "مستخدم" : "User");
    const m = log.metadata || {};
    if (log.action === "create_match") {
      return `${actor} أنشأ حجزًا جديدًا: "${m.title || ""}" في ${m.venue || ""}`;
    }
    if (log.action === "join_match") {
      return `${m.player || actor} سجّل في مباراة (${m.status === "starter" ? "أساسي" : "انتظار"})`;
    }
    if (log.action === "withdraw_match") {
      return `${m.player || actor} اعتذر عن حضور مباراة`;
    }
    return `${actor} — ${log.action}`;
  }

  const filteredUsers = users.filter((u) =>
    (u.display_name || "").toLowerCase().includes(searchUser.toLowerCase())
  );

  return (
    <div className="jk-screen">
      <div className="jk-screen-header">
        <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={onBack}>
          {isAr ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}
          {isAr ? "رجوع" : "Back"}
        </button>
        <span className="jk-badge">Ibrahim Sobhy · Owner Control</span>
      </div>

      <div className="jk-tabs" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
        <button type="button" className={`jk-tab ${tab === "users" ? "active" : ""}`} onClick={() => setTab("users")}>
          <Users size={14} /> {isAr ? `الأعضاء (${users.length})` : "Users"}
        </button>
        <button type="button" className={`jk-tab ${tab === "logs" ? "active" : ""}`} onClick={() => setTab("logs")}>
          <FileText size={14} /> {isAr ? `النشاطات (${logs.length})` : "Activity"}
        </button>
        <button type="button" className={`jk-tab ${tab === "reports" ? "active" : ""}`} onClick={() => setTab("reports")}>
          <Flag size={14} /> {isAr ? `البلاغات (${reports.length})` : "Reports"}
        </button>
        <button type="button" className={`jk-tab ${tab === "updates" ? "active" : ""}`} onClick={() => setTab("updates")}>
          <Rocket size={14} /> {isAr ? "تحديث" : "OTA"}
        </button>
      </div>

      {tab === "users" && (
        <div className="jk-card">
          <div className="jk-field">
            <input
              className="jk-input"
              value={searchUser}
              onChange={(e) => setSearchUser(e.target.value)}
              placeholder={isAr ? "ابحث عن عضو بالاسم..." : "Search user..."}
            />
          </div>

          {selectedUser && (
            <div className="jk-card" style={{ borderColor: "var(--accent)", background: "var(--bg-primary)" }}>
              <div className="jk-match-top">
                <h4 style={{ margin: 0 }}>
                  {isAr ? `إجراءات ضد: ${selectedUser.display_name}` : `Sanction: ${selectedUser.display_name}`}
                </h4>
                <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setSelectedUser(null)}>
                  ✕
                </button>
              </div>

              <div className="jk-field">
                <label className="jk-label">{isAr ? "سبب الإنذار أو الحظر" : "Reason"}</label>
                <input
                  className="jk-input"
                  value={actionReason}
                  onChange={(e) => setActionReason(e.target.value)}
                  placeholder={isAr ? "اكتب السبب ليظهر للمستخدم..." : "Reason..."}
                />
              </div>

              <div className="jk-field">
                <label className="jk-label">
                  {isAr ? "عدد ساعات الإيقاف المؤقت (اكتب أي عدد ساعات)" : "Custom Suspension Hours"}
                </label>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <input
                    className="jk-input"
                    type="number"
                    min={1}
                    max={8760}
                    value={suspendHours}
                    onChange={(e) => setSuspendHours(e.target.value)}
                  />
                  <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setSuspendHours("1")}>1س</button>
                  <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setSuspendHours("24")}>24س</button>
                  <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setSuspendHours("168")}>أسبوع</button>
                </div>
              </div>

              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button type="button" className="jk-btn jk-btn-warn jk-btn-sm" onClick={() => executeModeration(selectedUser.id, "warn")}>
                  <AlertTriangle size={14} /> {isAr ? "إنذار رسمي" : "Warn"}
                </button>
                <button type="button" className="jk-btn jk-btn-warn jk-btn-sm" onClick={() => executeModeration(selectedUser.id, "violation")}>
                  <ShieldAlert size={14} /> {isAr ? "مخالفة" : "Violation"}
                </button>
                <button type="button" className="jk-btn jk-btn-danger jk-btn-sm" onClick={() => executeModeration(selectedUser.id, "suspend")}>
                  <Clock size={14} /> {isAr ? `إيقاف ${suspendHours} ساعة` : `Suspend ${suspendHours}h`}
                </button>
                <button type="button" className="jk-btn jk-btn-danger jk-btn-sm" onClick={() => executeModeration(selectedUser.id, "ban")}>
                  <Ban size={14} /> {isAr ? "تبنيد دائم" : "Permanent Ban"}
                </button>
                <button type="button" className="jk-btn jk-btn-primary jk-btn-sm" onClick={() => executeModeration(selectedUser.id, "unban")}>
                  <Unlock size={14} /> {isAr ? "فك الحظر" : "Unban"}
                </button>
              </div>
            </div>
          )}

          {filteredUsers.map((u) => {
            const st = u.account_status || "active";
            return (
              <div key={u.id} className="jk-list-row">
                <div>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
                    <b>{u.display_name}</b>
                    {u.role === "owner" && <span className="jk-badge">المالك</span>}
                    {st === "banned" && <span className="jk-badge danger">محظور نهائيًا</span>}
                    {st === "suspended" && <span className="jk-badge danger">موقوف مؤقتًا</span>}
                    {st === "warned" && <span className="jk-badge warn">إنذارات: {u.warnings_count}</span>}
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "2px" }}>
                    {u.ban_reason || (st === "active" ? (isAr ? "نشط" : "Active") : st)}
                  </div>
                </div>

                {u.role !== "owner" && (
                  <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setSelectedUser(u)}>
                    {isAr ? "إدارة" : "Manage"}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {tab === "logs" && (
        <div className="jk-card">
          <div className="jk-match-top">
            <h4 style={{ margin: 0 }}>{isAr ? "مراقبة تحركات ونشاط المستخدمين" : "Live User Activity"}</h4>
            <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={loadAdminData}>
              {isAr ? "تحديث" : "Refresh"}
            </button>
          </div>
          {logs.length === 0 && (
            <p className="jk-screen-subtitle">{isAr ? "لا توجد نشاطات مسجلة بعد." : "No activity yet."}</p>
          )}
          {logs.map((l) => (
            <div key={l.id} className="jk-list-row" style={{ fontSize: "12px" }}>
              <div>{formatActivityText(l)}</div>
              <span style={{ color: "var(--text-secondary)", flexShrink: 0 }}>
                {new Date(l.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === "reports" && (
        <div className="jk-card">
          <h4 style={{ margin: "0 0 12px" }}>{isAr ? "بلاغات المستخدمين" : "Reports"}</h4>
          {reports.length === 0 && (
            <p className="jk-screen-subtitle">{isAr ? "لا توجد بلاغات حاليًا." : "No reports."}</p>
          )}
          {reports.map((r) => (
            <div key={r.id} className="jk-card" style={{ background: "var(--bg-primary)" }}>
              <div className="jk-match-top">
                <b style={{ color: "var(--accent-bright)" }}>{r.reason}</b>
                <span className="jk-badge">{r.status}</span>
              </div>
              <p style={{ margin: "6px 0 10px", fontSize: "13px" }}>{r.details}</p>
              <button
                type="button"
                className="jk-btn jk-btn-primary jk-btn-sm"
                onClick={async () => {
                  const sb = getSupabase();
                  await sb?.from("reports").update({ status: "resolved", admin_response: "تمت المعالجة" }).eq("id", r.id);
                  loadAdminData();
                }}
              >
                <CheckCircle2 size={14} /> {isAr ? "إغلاق البلاغ" : "Resolve"}
              </button>
            </div>
          ))}
        </div>
      )}

      {tab === "updates" && (
        <form className="jk-card" onSubmit={handlePublishRelease}>
          <h4 style={{ margin: "0 0 12px" }}>{isAr ? "إرسال تحديث جديد للمستخدمين" : "Push OTA Update"}</h4>
          <div className="jk-row-2">
            <div className="jk-field">
              <label className="jk-label">{isAr ? "الإصدار الجديد" : "Version"}</label>
              <input className="jk-input" value={version} onChange={(e) => setVersion(e.target.value)} required />
            </div>
            <div className="jk-field">
              <label className="jk-label">{isAr ? "أقل إصدار" : "Min Version"}</label>
              <input className="jk-input" value={minVersion} onChange={(e) => setMinVersion(e.target.value)} required />
            </div>
          </div>
          <div className="jk-field">
            <label className="jk-label">{isAr ? "رابط الـ APK" : "APK URL"}</label>
            <input className="jk-input" value={downloadUrl} onChange={(e) => setDownloadUrl(e.target.value)} required />
          </div>
          <div className="jk-field">
            <label className="jk-label">{isAr ? "ملاحظات التحديث" : "Release Notes"}</label>
            <input className="jk-input" value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", marginBottom: "14px" }}>
            <input type="checkbox" checked={forceUpdate} onChange={(e) => setForceUpdate(e.target.checked)} />
            <span>{isAr ? "تحديث إجباري" : "Force update"}</span>
          </label>
          <button type="submit" className="jk-btn jk-btn-primary jk-btn-full" disabled={sending}>
            <Rocket size={16} /> {isAr ? "نشر التحديث الآن" : "Publish Update"}
          </button>
        </form>
      )}
    </div>
  );
}
