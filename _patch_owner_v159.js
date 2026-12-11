const fs = require("fs");
let oc = fs.readFileSync("app/OwnerConsoleScreen.tsx", "utf8");

oc = oc.replace(/const \[newVersion, setNewVersion\] = useState\("[^"]+"\);/, 'const [newVersion, setNewVersion] = useState("1.6.0");');
oc = oc.replace(/const \[minVersion, setMinVersion\] = useState\("[^"]+"\);/, 'const [minVersion, setMinVersion] = useState("1.5.9");');

if (!oc.includes("selectedReportUser")) {
  oc = oc.replace(
    /const \[reports, setReports\] = useState<any\[\]>\(\[\]\);/,
    `const [reports, setReports] = useState<any[]>([]);\n  const [selectedReportUser, setSelectedReportUser] = useState<any>(null);`
  );
}

// ربط خانة "أقل إصدار مدعوم" بخيار التحديث الإجباري تلقائيًا
oc = oc.replace(
  /onChange=\{\(e\) => setForceUpdate\(e\.target\.checked\)\}/,
  `onChange={(e) => {
    const checked = e.target.checked;
    setForceUpdate(checked);
    if (checked) {
      setMinVersion(newVersion);
    } else {
      const lastMandatory = releases.find((rel: any) => rel.active && rel.force_update)?.version || "1.5.8";
      setMinVersion(lastMandatory);
    }
  }}`
);

// استبدال قائمة البلاغات المزدحمة ببطاقات أعضاء نظيفة تفتح تفاصيل البلاغات عند الضغط عليها
oc = oc.replace(
  /\{tab === "reports" && \([\s\S]*?<\/div>\s*\)\}/,
  `{tab === "reports" && (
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
                    grouped.set(key, {
                      userId: r.reported_user_id,
                      user: target,
                      items: [],
                    });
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
                      style={{
                        cursor: "pointer",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "10px",
                        borderColor: openCount > 0 ? "rgba(245, 158, 11, 0.5)" : "var(--border-color)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        {u?.avatar_url ? (
                          <img
                            src={u.avatar_url}
                            alt={u.display_name}
                            className="jk-initials-avatar"
                            style={{ width: "42px", height: "42px", objectFit: "cover" }}
                          />
                        ) : (
                          <span className="jk-initials-avatar" style={{ width: "42px", height: "42px" }}>
                            {(u?.display_name || "؟").charAt(0).toUpperCase()}
                          </span>
                        )}
                        <div>
                          <div style={{ fontWeight: 900, fontSize: "14.5px" }}>
                            {u?.display_name || (isAr ? "لاعب مُبلَّغ عنه" : "Reported Player")}
                          </div>
                          <div style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>
                            ID: {u?.player_code || "-"} · {grp.items.length} {isAr ? "بلاغ" : "reports"}
                          </div>
                        </div>
                      </div>
                      <span className="jk-badge" style={{ color: openCount > 0 ? "#fbbf24" : "#34d399" }}>
                        {openCount > 0 ? `${openCount} ${isAr ? "مفتوح" : "Open"}` : isAr ? "مراجَع" : "Reviewed"}
                      </span>
                    </div>
                  );
                });
              })()
            )}

            {selectedReportUser && (
              <div
                style={{
                  position: "fixed",
                  inset: 0,
                  zIndex: 9999,
                  background: "rgba(0,0,0,0.85)",
                  backdropFilter: "blur(8px)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  padding: "16px",
                }}
                onClick={() => setSelectedReportUser(null)}
              >
                <div
                  className="jk-card"
                  style={{ width: "100%", maxWidth: "440px", maxHeight: "88vh", overflowY: "auto", borderColor: "var(--accent)", marginBottom: 0 }}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                    <div style={{ fontWeight: 900, fontSize: "16px" }}>
                      {selectedReportUser.user?.display_name || "تفاصيل البلاغات"} (ID: {selectedReportUser.user?.player_code || "-"})
                    </div>
                    <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setSelectedReportUser(null)}>
                      ✕
                    </button>
                  </div>

                  {selectedReportUser.userId && (
                    <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "12px", paddingBottom: "10px", borderBottom: "1px solid var(--border-color)" }}>
                      <button type="button" className="jk-btn jk-btn-warn jk-btn-sm" onClick={() => moderateUser(selectedReportUser.userId, "warn")}>
                        ⚠️ إنذار (+1)
                      </button>
                      <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => manageWarnings(selectedReportUser.userId, false)}>
                        ➖ إزالة إنذار
                      </button>
                      <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => manageWarnings(selectedReportUser.userId, true)}>
                        🧹 تصفير
                      </button>
                      <button type="button" className="jk-btn jk-btn-warn jk-btn-sm" onClick={() => { setHours("24"); moderateUser(selectedReportUser.userId, "suspend"); }}>
                        ⏳ إيقاف 24 ساعة
                      </button>
                      <button type="button" className="jk-btn jk-btn-danger jk-btn-sm" onClick={() => moderateUser(selectedReportUser.userId, "ban")}>
                        🚫 تبنيد دائم
                      </button>
                      <button type="button" className="jk-btn jk-btn-primary jk-btn-sm" onClick={() => moderateUser(selectedReportUser.userId, "unban")}>
                        ✅ فك الحظر
                      </button>
                    </div>
                  )}

                  {selectedReportUser.items.map((rep: any) => {
                    const reporter = users.find((u: any) => u.id === rep.reporter_id);
                    return (
                      <div key={rep.id} style={{ padding: "10px", borderRadius: "12px", background: "var(--bg-primary)", border: "1px solid var(--border-color)", marginBottom: "8px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px", marginBottom: "4px" }}>
                          <strong style={{ color: "#fbbf24" }}>{rep.reason}</strong>
                          <span style={{ color: "var(--text-secondary)" }}>
                            {isAr ? "المُبلِّغ:" : "By:"} {reporter?.display_name || "عضو"}
                          </span>
                        </div>
                        <div style={{ fontSize: "12.5px", color: "var(--text-secondary)", marginBottom: "8px" }}>
                          {rep.details}
                        </div>
                        {rep.screenshot_url && (
                          <img
                            src={rep.screenshot_url}
                            alt="Report evidence"
                            style={{ width: "100%", borderRadius: "10px", marginBottom: "8px", border: "1px solid var(--border-color)" }}
                          />
                        )}
                        {rep.status !== "resolved" && (
                          <button type="button" className="jk-btn jk-btn-primary jk-btn-sm" onClick={() => resolveReport(rep.id)}>
                            {isAr ? "✓ إغلاق البلاغ" : "Resolve"}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}`
);

fs.writeFileSync("app/OwnerConsoleScreen.tsx", oc);
console.log("Updated OwnerConsoleScreen.tsx for v1.5.9!");
