"use client";

import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Download,
  RefreshCw,
  Smartphone,
  Sparkles,
  Volleyball,
} from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { getRealInstalledVersion, isNewerVersion } from "./UpdateChecker";

interface AppVersionScreenProps {
  isAr: boolean;
  onBack: () => void;
  onNotify: (msg: string) => void;
}

export default function AppVersionScreen({ isAr, onBack, onNotify }: AppVersionScreenProps) {
  const [installed, setInstalled] = useState({ version: "1.2.0", build: "14" });
  const [releases, setReleases] = useState<any[]>([]);
  const [checking, setChecking] = useState(false);

  async function loadVersionInfo() {
    setChecking(true);
    const info = await getRealInstalledVersion();
    setInstalled(info);

    const sb = getSupabase();
    if (sb) {
      const { data } = await sb
        .from("app_releases")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(15);
      if (data) setReleases(data);
    }
    setChecking(false);
  }

  useEffect(() => {
    loadVersionInfo();
  }, []);

  const activeRelease = releases.find((r) => r.active) || releases[0];
  const hasUpdate =
    activeRelease && isNewerVersion(activeRelease.version, installed.version);

  const latestHref = activeRelease?.download_url?.startsWith("/")
    ? `https://github.com/SEIbrahimSobhi/JOKR-KORA${activeRelease.download_url}`
    : activeRelease?.download_url ||
      "https://github.com/SEIbrahimSobhi/JOKR-KORA/releases/latest/download/app-debug.apk";

  return (
    <div className="jk-screen">
      <div className="jk-screen-header">
        <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={onBack}>
          {isAr ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}
          {isAr ? "رجوع" : "Back"}
        </button>
        <span className="jk-badge">
          <Smartphone size={13} /> {isAr ? "معلومات الإصدار" : "App Version"}
        </span>
      </div>

      {/* بطاقة الإصدار الحالي المثبت على هاتف المستخدم */}
      <div className="jk-hero-banner" style={{ textAlign: "center" }}>
        <div
          className="jk-brand-icon"
          style={{ width: "56px", height: "56px", margin: "0 auto 12px", borderRadius: "16px" }}
        >
          <Volleyball size={30} />
        </div>

        <h2 style={{ margin: "0 0 4px", fontSize: "22px", fontWeight: 900 }}>
          JOKR <span style={{ color: "var(--accent-bright)" }}>KORA</span>
        </h2>

        <div style={{ display: "flex", justifyContent: "center", gap: "8px", margin: "10px 0 14px" }}>
          <span className="jk-badge" style={{ fontSize: "13px", padding: "5px 12px" }}>
            {isAr ? `الإصدار الحالي: v${installed.version}` : `Installed: v${installed.version}`}
          </span>
          <span className="jk-badge" style={{ fontSize: "12px" }}>
            Build #{installed.build}
          </span>
        </div>

        {hasUpdate ? (
          <div style={{ marginTop: "10px" }}>
            <p style={{ fontSize: "13px", color: "#fbbf24", fontWeight: 700, marginBottom: "10px" }}>
              {isAr
                ? `يتوفر إصدار أحدث (v${activeRelease.version}) جاهز للتثبيت`
                : `Newer version (v${activeRelease.version}) is available`}
            </p>
            <a
              href={latestHref}
              target="_blank"
              rel="noopener noreferrer"
              className="jk-btn jk-btn-primary jk-btn-full"
              style={{ textDecoration: "none" }}
              onClick={() => window.open(latestHref, "_system")}
            >
              <Download size={16} /> {isAr ? `تحميل التحديث v${activeRelease.version}` : "Download Update"}
            </a>
          </div>
        ) : (
          <div
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "6px",
              color: "var(--accent-bright)",
              fontSize: "13px",
              fontWeight: 800,
              marginBottom: "12px",
            }}
          >
            <CheckCircle2 size={17} />
            <span>
              {isAr ? "أنت تستخدم أحدث إصدار من التطبيق" : "Your app is up to date"}
            </span>
          </div>
        )}

        <div style={{ marginTop: "10px" }}>
          <button
            type="button"
            className="jk-btn jk-btn-secondary jk-btn-sm"
            disabled={checking}
            onClick={async () => {
              await loadVersionInfo();
              onNotify(isAr ? "تم فحص حالة التحديثات" : "Checked for updates");
            }}
          >
            <RefreshCw size={14} /> {isAr ? "فحص التحديثات الآن" : "Check Now"}
          </button>
        </div>
      </div>

      {/* سجل التحديثات والمميزات لكل إصدار */}
      <div className="jk-card">
        <h4 style={{ margin: "0 0 12px" }}>
          <Sparkles size={15} style={{ verticalAlign: "middle", color: "#10b981" }} />{" "}
          {isAr ? "سجل إصدارات وتحديثات التطبيق" : "Release Notes & Changelog"}
        </h4>

        {releases.length === 0 && (
          <p className="jk-screen-subtitle">
            {isAr ? "الإصدار الرسمي v1.2.0" : "Official release v1.2.0"}
          </p>
        )}

        {releases.map((r) => (
          <div key={r.id} className="jk-list-row" style={{ alignItems: "flex-start" }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <b>v{r.version}</b>
                {r.version === installed.version && (
                  <span className="jk-badge">{isAr ? "مثبّت لديك" : "Installed"}</span>
                )}
                {r.active && r.version !== installed.version && (
                  <span className="jk-badge warn">{isAr ? "الأحدث" : "Latest"}</span>
                )}
              </div>
              <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
                {r.release_notes || "تحسينات عامة في الأداء والاستقرار"}
              </div>
            </div>
            <span style={{ fontSize: "11px", color: "var(--text-secondary)", flexShrink: 0 }}>
              {new Date(r.created_at).toLocaleDateString("en-CA")}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
