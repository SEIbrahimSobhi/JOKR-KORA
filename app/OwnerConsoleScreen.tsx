"use client";

import { useEffect, useState } from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Flame,
  Info,
  MinusCircle,
  RotateCcw,
  Sparkles,
  Trash2,
  Unlock,
  Users,
} from "lucide-react";
import { getSupabase } from "@/lib/supabase";

interface OwnerConsoleScreenProps {
  isAr: boolean;
  onBack: () => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

function suggestNextVersion(latestVer?: string): string {
  const clean = String(latestVer || "1.5.6").replace(/^v/i, "").trim();
  const parts = clean.split(".").map((n) => parseInt(n, 10) || 0);
  while (parts.length < 3) parts.push(0);
  parts[2] += 1;
  return `${parts[0]}.${parts[1]}.${parts[2]}`;
}

export default function OwnerConsoleScreen({ isAr, onBack, onNotify }: OwnerConsoleScreenProps) {
  const [tab, setTab] = useState<"users" | "logs" | "reports" | "updates">("users");
  const [users, setUsers] = useState<any[]>([]);
  const [reports, setReports] = useState<any[]>([]);
  const [selectedReportUser, setSelectedReportUser] = useState<any>(null);
  const [releases, setReleases] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [logFilter, setLogFilter] = useState<"all" | "matches" | "moderation">("all");

  const [search, setSearch] = useState("");
  const [reason, setReason] = useState("");
  const [hours, setHours] = useState("24");
  const [selectedUser, setSelectedUser] = useState<any>(null);

  const [newVersion, setNewVersion] = useState("1.6.1");
  const [minVersion, setMinVersion] = useState("1.6.0");
  const [apkUrl, setApkUrl] = useState(
    "https://github.com/SEIbrahimSobhi/JOKR-KORA/releases/latest/download/app-debug.apk"
  );
  const [notes, setNotes] = useState("");
  const [forceUpdate, setForceUpdate] = useState(false);
  const [publishing, setPublishing] = useState(false);

  async function loadAll() {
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
        .limit(80),
    ]);
    if (uRes.data) {
      setUsers(uRes.data);
      if (selectedUser) {
        const refreshed = uRes.data.find((x: any) => x.id === selectedUser.id);
        if (refreshed) setSelectedUser(refreshed);
      }
    }
    if (rRes.data) setReports(rRes.data);
    if (relRes.data) {
      setReleases(relRes.data);
      const latest = relRes.data[0];
      if (latest?.version) {
        const base = latest.version > "1.5.6" ? latest.version : "1.5.6";
        setNewVersion(suggestNextVersion(base));
        setMinVersion(base);
      }
    }
    if (logRes.data) setLogs(logRes.data);
  }

  useEffect(() => {
    loadAll();
  }, []);

  async function moderateUser(targetId: string, action: string) {
    const sb = getSupabase();
    if (!sb) return;
    const hrs = Math.max(1, parseInt(hours, 10) || 24);
    const { data, error } = await sb.rpc("admin_moderate_user", {
      p_target_id: targetId,
      p_action: action,
      p_reason: reason.trim() || null,
      p_duration_hours: hrs,
    });
    if (error || !data?.ok) {
      onNotify(isAr ? `فشل تنفيذ الإجراء: ${data?.error || error?.message}` : "Action failed", "error");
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
    setReason("");
    loadAll();
  }

  async function manageWarnings(targetId: string, clearAll: boolean) {
    const sb = getSupabase();
    if (!sb) return;
    const { data, error } = await sb.rpc("owner_manage_warnings", {
      p_target_id: targetId,
      p_clear_all: clearAll,
    });
    if (error || !data?.ok) {
      onNotify(data?.error || error?.message || (isAr ? "تعذر تعديل الإنذارات" : "Failed"), "error");
      return;
    }
    onNotify(
      clearAll
        ? isAr ? "تم تصفير جميع الإنذارات بنجاح ✅" : "All warnings cleared"
        : isAr ? "تمت إزالة إنذار واحد (-1) ✅" : "Removed 1 warning"
    );
    loadAll();
  }

  function appendNoteTemplate(prefix: string) {
    setNotes((prev) => (prev.trim() ? `${prev.trim()}\n${prefix}` : prefix));
  }

  async function publishUpdate(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return;
    setPublishing(true);
    const cleanVer = newVersion.replace(/^v/i, "").trim();
    const cleanMin = minVersion.replace(/^v/i, "").trim() || "1.5.6";
    const cleanUrl = apkUrl.trim().startsWith("/")
      ? `https://github.com/SEIbrahimSobhi/JOKR-KORA${apkUrl.trim()}`
      : apkUrl.trim();
    const finalNotes = notes.trim() || `تحديث جديد لتطبيق JOKR KORA v${cleanVer}`;

    const { error } = await sb.from("app_releases").insert({
      version: cleanVer,
      minimum_supported_version: cleanMin,
      download_url: cleanUrl,
      apk_url: cleanUrl,
      release_notes: finalNotes,
      release_notes_ar: finalNotes,
      force_update: forceUpdate,
      is_mandatory: forceUpdate,
      active: true,
    });

    setPublishing(false);
    if (error) {
      onNotify(error.message, "error");
      return;
    }
    onNotify(isAr ? `تم نشر التحديث v${cleanVer} بنجاح!` : `Update v${cleanVer} pushed!`);
    setNotes("");
    loadAll();
  }

  function formatAuditAction(item: any): string {
    const actor = item.profiles?.display_name || (isAr ? "مستخدم" : "User");
    const meta = item.metadata || {};
    const act = String(item.action || "");

    if (act === "create_match") return `${actor} أنشأ حجزًا جديدًا: "${meta.title || ""}" في ${meta.venue || ""}`;
    if (act === "join_match")
      return `${meta.player || actor} سجّل في مباراة (${meta.status === "starter" ? "أساسي" : "انتظار"})`;
    if (act === "withdraw_match") return `${meta.player || actor} اعتذر عن حضور مباراة`;
    if (act === "admin_warn") return `${actor} وجّه إنذارًا رسميًا لأحد الأعضاء`;
    if (act === "remove_warning") return `${actor} أزال إنذارًا واحدًا عن عضو`;
    if (act === "clear_warnings") return `${actor} صفّر جميع الإنذارات عن عضو`;
    if (act === "admin_violation") return `${actor} سجّل مخالفة على عضو`;
    if (act === "admin_suspend" || act === "user_suspend")
      return `${actor} أوقف حساب عضو مؤقتًا (${meta.duration_hours || 24} ساعة)`;
    if (act === "admin_ban" || act === "user_ban") return `${actor} حظر حساب عضو نهائيًا`;
    if (act === "admin_unban" || act === "user_unban") return `${actor} فك الحظر عن عضو`;
    if (act === "follow_user") return `${actor} تابع لاعبًا جديدًا`;
    if (act === "mutual_friend") return `${actor} أصبح صديقًا مع لاعب آخر`;
    return `${actor} — ${act}`;
  }

  const filteredUsers = users.filter((u) =>
    (u.display_name || "").toLowerCase().includes(search.toLowerCase()) ||
    (u.player_code || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="jk-screen">
      <div className="jk-screen-header">
        <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={onBack}>
          {isAr ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          {isAr ? "رجوع" : "Back"}
        </button>
        <span className="jk-badge">Ibrahim Sobhy · Owner Control</span>
      </div>

      <div className="jk-tabs" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
        <button type="button" className={`jk-tab ${tab === "users" ? "active" : ""}`} onClick={() => setTab("users")}>
          <Users size={13} /> {isAr ? `الأعضاء (${users.length})` : "Users"}
        </button>
        <button type="button" className={`jk-tab ${tab === "logs" ? "active" : ""}`} onClick={() => setTab("logs")}>
          <FileText size={13} /> {isAr ? `النشاطات (${logs.length})` : "Activity"}
        </button>
        <button type="button" className={`jk-tab ${tab === "reports" ? "active" : ""}`} onClick={() => setTab("reports")}>
          <Info size={13} /> {isAr ? `البلاغات (${reports.length})` : "Reports"}
        </button>
        <button type="button" className={`jk-tab ${tab === "updates" ? "active" : ""}`} onClick={() => setTab("updates")}>
          <Download size={13} /> {isAr ? "تحديث" : "OTA"}
        </button>
      </div>

      {tab === "users" && (
        <div className="jk-card">
          <div className="jk-field">
            <input
              className="jk-input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={isAr ? "ابحث عن عضو بالاسم أو الـ ID..." : "Search user by name or ID..."}
            />
          </div>

          {selectedUser && (
            <div className="jk-card" style={{ borderColor: "var(--accent)", background: "var(--bg-primary)" }}>
              <div className="jk-match-top">
                <h4 style={{ margin: 0 }}>
                  {isAr ? `إجراءات ضد: ${selectedUser.display_name}` : `Sanction: ${selectedUser.display_name}`}
                  <span style={{ fontSize: "12px", color: "#fbbf24", marginInlineStart: "8px" }}>
                    ({isAr ? `الإنذارات الحالية: ${selectedUser.warnings_count || 0}` : `Warnings: ${selectedUser.warnings_count || 0}`})
                  </span>
                </h4>
                <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setSelectedUser(null)}>
                  ✕
                </button>
              </div>
              <div className="jk-field">
                <label className="jk-label">{isAr ? "سبب الإنذار أو الحظر" : "Reason"}</label>
                <input
                  className="jk-input"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder={isAr ? "اكتب السبب ليظهر للمستخدم..." : "Reason..."}
                />
              </div>
              <div className="jk-field">
                <label className="jk-label">{isAr ? "عدد ساعات الإيقاف المؤقت" : "Suspension Hours"}</label>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <input
                    className="jk-input"
                    type="number"
                    min={1}
                    max={8760}
                    value={hours}
                    onChange={(e) => setHours(e.target.value)}
                  />
                  <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setHours("1")}>1س</button>
                  <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setHours("24")}>24س</button>
                  <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setHours("168")}>أسبوع</button>
                </div>
              </div>
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button type="button" className="jk-btn jk-btn-warn jk-btn-sm" onClick={() => moderateUser(selectedUser.id, "warn")}>
                  <AlertTriangle size={14} /> {isAr ? "إنذار رسمي (+1)" : "Warn"}
                </button>
                <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => manageWarnings(selectedUser.id, false)}>
                  <MinusCircle size={14} /> {isAr ? "إزالة إنذار (-1)" : "Remove 1 Warning"}
                </button>
                <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => manageWarnings(selectedUser.id, true)}>
                  <RotateCcw size={14} /> {isAr ? "تصفير الإنذارات (0)" : "Clear Warnings"}
                </button>
                <button type="button" className="jk-btn jk-btn-warn jk-btn-sm" onClick={() => moderateUser(selectedUser.id, "violation")}>
                  <Flame size={14} /> {isAr ? "مخالفة" : "Violation"}
                </button>
                <button type="button" className="jk-btn jk-btn-danger jk-btn-sm" onClick={() => moderateUser(selectedUser.id, "suspend")}>
                  <Clock size={14} /> {isAr ? `إيقاف ${hours} ساعة` : `Suspend ${hours}h`}
                </button>
                <button type="button" className="jk-btn jk-btn-danger jk-btn-sm" onClick={() => moderateUser(selectedUser.id, "ban")}>
                  <Ban size={14} /> {isAr ? "تبنيد دائم" : "Permanent Ban"}
                </button>
                <button type="button" className="jk-btn jk-btn-primary jk-btn-sm" onClick={() => moderateUser(selectedUser.id, "unban")}>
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
                    {u.player_code && <span className="jk-badge">{u.player_code}</span>}
                    {u.role === "owner" && <span className="jk-badge">المالك</span>}
                    {st === "banned" && <span className="jk-badge danger">محظور نهائيًا</span>}
                    {st === "suspended" && <span className="jk-badge danger">موقوف مؤقتًا</span>}
                    {(u.warnings_count || 0) > 0 && <span className="jk-badge warn">إنذارات: {u.warnings_count}</span>}
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "2px" }}>
                    {u.ban_reason || (st === "active" ? (isAr ? "نشط" : "Active") : st)}
                  </div>
                </div>
                {u.role !== "owner" && (
                  <button
                    type="button"
                    className="jk-btn jk-btn-secondary jk-btn-sm"
                    style={{ flexShrink: 0 }}
                    onClick={() => setSelectedUser(u)}
                  >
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
            <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={loadAll}>
              {isAr ? "تحديث" : "Refresh"}
            </button>
          </div>
          {logs.length === 0 && (
            <p className="jk-screen-subtitle">{isAr ? "لا توجد نشاطات مسجلة بعد." : "No activity yet."}</p>
          )}
          {logs.length > 0 && (
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "10px" }}>
              <button type="button" className={`jk-btn jk-btn-sm ${logFilter === "all" ? "jk-btn-primary" : "jk-btn-secondary"}`} onClick={() => setLogFilter("all")}>
                {isAr ? "الكل" : "All"}
              </button>
              <button type="button" className={`jk-btn jk-btn-sm ${logFilter === "matches" ? "jk-btn-primary" : "jk-btn-secondary"}`} onClick={() => setLogFilter("matches")}>
                {isAr ? "الحجوزات" : "Matches"}
              </button>
              <button type="button" className={`jk-btn jk-btn-sm ${logFilter === "moderation" ? "jk-btn-primary" : "jk-btn-secondary"}`} onClick={() => setLogFilter("moderation")}>
                {isAr ? "الأعضاء والإنذارات" : "Members"}
              </button>
            </div>
          )}
          {logs
            .filter((item) => {
              const a = String(item.action || "");
              if (logFilter === "matches") return a.includes("match");
              if (logFilter === "moderation") return a.includes("warn") || a.includes("ban") || a.includes("suspend") || a.includes("violation") || a.includes("follow") || a.includes("friend");
              return true;
            })
            .map((item) => (
            <div key={item.id} className="jk-list-row" style={{ fontSize: "12.5px" }}>
              <div>{formatAuditAction(item)}</div>
              <span style={{ color: "var(--text-secondary)", flexShrink: 0 }}>
                {new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })}
              </span>
            </div>
          ))}
        </div>
      )}

      {tab === "reports" && (
  <div>
    {reports.length === 0 ? (
      <div className="jk-card" style={{ textAlign: "center", color: "var(--text-secondary)" }}>
        {isAr ? "لا توجد بلاغات حاليًا" : "No reports"}
      </div>
    ) : (
      (() => {
        const grouped = new Map<string, any>();
        for (const r of reports) {
          const key = r.reported_user_id || r.id;
          const target = users.find((u: any) => u.id === r.reported_user_id);
          if (!grouped.has(key)) {
            grouped.set(key, { userId: r.reported_user_id, user: target, items: [] });
          }
          grouped.get(key).items.push(r);
        }
        return Array.from(grouped.values()).map((grp) => {
          const u = grp.user;
          const openCount = grp.items.filter((i: any) => i.status !== "resolved").length;
          return (
            <div
              key={grp.userId || grp.items[0].id}
              className="jk-card"
              onClick={() => setSelectedReportUser(grp)}
              style={{ cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "10px", borderColor: openCount > 0 ? "rgba(245, 158, 11, 0.5)" : "var(--border-color)" }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                {u?.avatar_url ? (
                  <img src={u.avatar_url} alt={u.display_name} className="jk-initials-avatar" style={{ width: "42px", height: "42px", objectFit: "cover" }} />
                ) : (
                  <span className="jk-initials-avatar" style={{ width: "42px", height: "42px" }}>
                    {(u?.display_name || "؟").charAt(0).toUpperCase()}
                  </span>
                )}
                <div>
                  <div style={{ fontWeight: 900, fontSize: "14.5px" }}>{u?.display_name || (isAr ? "لاعب مُبلَّغ عنه" : "Reported Player")}</div>
                  <div style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>ID: {u?.player_code || "-"} · {grp.items.length} {isAr ? "بلاغ" : "reports"}</div>
                </div>
              </div>
              <span className="jk-badge" style={{ color: openCount > 0 ? "#fbbf24" : "#34d399" }}>
                {openCount > 0 ? openCount + (isAr ? " مفتوح" : " Open") : (isAr ? "مراجَع" : "Reviewed")}
              </span>
            </div>
          );
        });
      })()
    )}
    {selectedReportUser && (
      <div style={{ position: "fixed", inset: 0, zIndex: 9999, background: "rgba(0,0,0,0.85)", backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", padding: "16px" }} onClick={() => setSelectedReportUser(null)}>
        <div className="jk-card" style={{ width: "100%", maxWidth: "440px", maxHeight: "88vh", overflowY: "auto", borderColor: "var(--accent)", marginBottom: 0 }} onClick={(e) => e.stopPropagation()}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
            <div style={{ fontWeight: 900, fontSize: "16px" }}>{selectedReportUser.user?.display_name || "تفاصيل البلاغات"} (ID: {selectedReportUser.user?.player_code || "-"})</div>
            <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setSelectedReportUser(null)}>✕</button>
          </div>
          {selectedReportUser.userId && (
            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "12px", paddingBottom: "10px", borderBottom: "1px solid var(--border-color)" }}>
              <button type="button" className="jk-btn jk-btn-warn jk-btn-sm" onClick={() => moderateUser(selectedReportUser.userId, "warn")}>⚠️ إنذار (+1)</button>
              <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => manageWarnings(selectedReportUser.userId, false)}>➖ إزالة إنذار</button>
              <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => manageWarnings(selectedReportUser.userId, true)}>🧹 تصفير</button>
              <button type="button" className="jk-btn jk-btn-warn jk-btn-sm" onClick={() => { setHours("24"); moderateUser(selectedReportUser.userId, "suspend"); }}>⏳ إيقاف 24 ساعة</button>
              <button type="button" className="jk-btn jk-btn-danger jk-btn-sm" onClick={() => moderateUser(selectedReportUser.userId, "ban")}>🚫 تبنيد دائم</button>
              <button type="button" className="jk-btn jk-btn-primary jk-btn-sm" onClick={() => moderateUser(selectedReportUser.userId, "unban")}>✅ فك الحظر</button>
            </div>
          )}
          {selectedReportUser.items.map((rep: any) => {
            const reporter = users.find((u: any) => u.id === rep.reporter_id);
            return (
              <div key={rep.id} style={{ padding: "10px", borderRadius: "12px", background: "var(--bg-primary)", border: "1px solid var(--border-color)", marginBottom: "8px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "4px" }}>
                  <strong style={{ color: "#fbbf24" }}>{rep.reason}</strong>
                  <span style={{ color: "var(--text-secondary)" }}>{isAr ? "المُبلِّغ:" : "By:"} {reporter?.display_name || "عضو"}</span>
                </div>
                <div style={{ fontSize: "12.5px", color: "var(--text-secondary)", marginBottom: "8px" }}>{rep.details}</div>
                {rep.screenshot_url && <img src={rep.screenshot_url} alt="Evidence" style={{ width: "100%", borderRadius: "10px", marginBottom: "8px", border: "1px solid var(--border-color)" }} />}
                {rep.status !== "resolved" && <button type="button" className="jk-btn jk-btn-primary jk-btn-sm" onClick={async () => {
    const sb = getSupabase();
    if (!sb) return;
    await sb.from("reports").update({ status: "resolved" }).eq("id", rep.id);
    setReports((prev: any[]) => prev.map((item) => (item.id === rep.id ? { ...item, status: "resolved" } : item)));
    setSelectedReportUser((prev: any) =>
      prev
        ? { ...prev, items: prev.items.map((item: any) => (item.id === rep.id ? { ...item, status: "resolved" } : item)) }
        : null
    );
    onNotify(isAr ? "تم إغلاق البلاغ بنجاح ✅" : "Report resolved");
  }}>{isAr ? "✓ إغلاق البلاغ" : "Resolve"}</button>}
              </div>
            );
          })}
        </div>
      </div>
    )}
  </div>
)}

      {tab === "updates" && (
        <div>
          <form className="jk-card" onSubmit={publishUpdate}>
            <div className="jk-match-top">
              <h4 style={{ margin: 0 }}>{isAr ? "إرسال تحديث جديد للاعبين" : "Push OTA Update"}</h4>
              <span className="jk-badge">
                <Sparkles size={12} /> v{newVersion.replace(/^v/i, "")}
              </span>
            </div>

            <div className="jk-row-2">
              <div className="jk-field">
                <label className="jk-label">{isAr ? "رقم الإصدار الجديد (تلقائي)" : "New Version"}</label>
                <input className="jk-input" value={newVersion} onChange={(e) => setNewVersion(e.target.value)} required />
              </div>
              <div className="jk-field">
                <label className="jk-label">{isAr ? "أقل إصدار مدعوم" : "Min Version"}</label>
                <input className="jk-input" value={minVersion} onChange={(e) => setMinVersion(e.target.value)} required />
              </div>
            </div>

            <div className="jk-field">
              <label className="jk-label">{isAr ? "رابط التحميل المباشر (جاهز تلقائيًا)" : "Direct APK URL"}</label>
              <input className="jk-input" value={apkUrl} onChange={(e) => setApkUrl(e.target.value)} required />
            </div>

            <div className="jk-field">
              <label className="jk-label">{isAr ? "إضافة سريعة لمميزات التحديث:" : "Quick Note Templates:"}</label>
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "8px" }}>
                <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => appendNoteTemplate("✨ ميزة جديدة: ")}>
                  + ميزة جديدة
                </button>
                <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => appendNoteTemplate("🛠️ إصلاح: ")}>
                  + إصلاح خطأ
                </button>
                <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => appendNoteTemplate("⚡ تحسين السرعة والتصميم: ")}>
                  + تحسين الأداء
                </button>
              </div>
              <textarea
                className="jk-input"
                rows={4}
                style={{ resize: "vertical", minHeight: "86px" }}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={isAr ? "اكتب ما الجديد في هذا الإصدار ليظهر للاعبين..." : "What is new in this release..."}
              />
            </div>

            <div
              style={{
                padding: "12px",
                borderRadius: "12px",
                background: "var(--bg-primary)",
                border: "1px dashed var(--accent)",
                marginBottom: "14px",
              }}
            >
              <div style={{ fontSize: "11px", color: "var(--accent-bright)", fontWeight: 800, marginBottom: "4px" }}>
                {isAr ? "معاينة حية لنافذة التحديث على هواتف اللاعبين:" : "Live Popup Preview:"}
              </div>
              <div style={{ fontWeight: 900, fontSize: "15px", marginBottom: "4px" }}>
                يتوفر إصدار جديد من JOKR KORA (v{newVersion.replace(/^v/i, "")})
              </div>
              <div style={{ fontSize: "12.5px", color: "var(--text-secondary)", whiteSpace: "pre-line" }}>
                {notes.trim() || `تحديث جديد لتطبيق JOKR KORA v${newVersion.replace(/^v/i, "")}`}
              </div>
            </div>

            <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "13px", marginBottom: "14px" }}>
              <input type="checkbox" checked={forceUpdate} onChange={(e) => {
    const checked = e.target.checked;
    setForceUpdate(checked);
    if (checked) {
      setMinVersion(newVersion);
    } else {
      const lastMandatory = releases.find((rel: any) => rel.active && rel.force_update)?.version || "1.5.8";
      setMinVersion(lastMandatory);
    }
  }} />
              <span>{isAr ? "تحديث إجباري (قفل التطبيق حتى يتم التحديث)" : "Force update"}</span>
            </label>

            <button type="submit" className="jk-btn jk-btn-primary jk-btn-full" disabled={publishing}>
              <Download size={16} /> {isAr ? "نشر التحديث الآن للجميع" : "Publish Update"}
            </button>
          </form>

          {releases.length > 0 && (
            <div className="jk-card">
              <h4 style={{ margin: "0 0 10px" }}>{isAr ? "الإصدارات المنشورة السابقة" : "Published Releases"}</h4>
              {releases.map((rel) => (
                <div key={rel.id} className="jk-list-row" style={{ alignItems: "flex-start" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                      <b>v{rel.version}</b>
                      <span className={`jk-badge ${rel.active ? "" : "danger"}`}>
                        {rel.active ? (isAr ? "مفعّل" : "Active") : isAr ? "متوقف" : "Inactive"}
                      </span>
                      {(rel.force_update || rel.is_mandatory) && (
                        <span className="jk-badge warn">{isAr ? "إجباري" : "Mandatory"}</span>
                      )}
                    </div>
                    <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "3px", whiteSpace: "pre-line" }}>
                      {rel.release_notes_ar || rel.release_notes}
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "5px", flexShrink: 0 }}>
                    <button
                      type="button"
                      className="jk-btn jk-btn-secondary jk-btn-sm"
                      onClick={async () => {
                        const sb = getSupabase();
                        await sb?.from("app_releases").update({ active: !rel.active }).eq("id", rel.id);
                        loadAll();
                      }}
                    >
                      {rel.active ? (isAr ? "إيقاف" : "Disable") : isAr ? "تفعيل" : "Enable"}
                    </button>
                    <button
                      type="button"
                      className="jk-btn jk-btn-danger jk-btn-sm"
                      onClick={async () => {
                        const sb = getSupabase();
                        await sb?.from("app_releases").delete().eq("id", rel.id);
                        onNotify(isAr ? "تم حذف الإصدار" : "Deleted");
                        loadAll();
                      }}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
