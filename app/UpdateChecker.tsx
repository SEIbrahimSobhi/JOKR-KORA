"use client";

import { useEffect, useState } from "react";
import { Download, RefreshCw, Sparkles, X } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

export const CURRENT_APP_VERSION = "1.5.8";
export const CURRENT_APP_BUILD = "38";
export const LATEST_APK_URL = "https://github.com/SEIbrahimSobhi/JOKR-KORA/releases/latest/download/app-debug.apk";

export function isNewerVersion(remote: string, local: string): boolean {
  const r = String(remote || "0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  const l = String(local || "0").replace(/^v/i, "").split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(r.length, l.length); i++) {
    const rv = r[i] || 0;
    const lv = l[i] || 0;
    if (rv > lv) return true;
    if (rv < lv) return false;
  }
  return false;
}

export async function getRealInstalledVersion(): Promise<{ version: string; build: string }> {
  try {
    const cap = (window as any)?.Capacitor;
    if (cap?.isNativePlatform?.() && cap?.Plugins?.App?.getInfo) {
      const info = await cap.Plugins.App.getInfo();
      if (info?.version) {
        return {
          version: String(info.version),
          build: String(info.build || CURRENT_APP_BUILD),
        };
      }
    }
  } catch {}
  return { version: CURRENT_APP_VERSION, build: CURRENT_APP_BUILD };
}

export default function UpdateChecker({ isAr = true }: { isAr?: boolean }) {
  const [release, setRelease] = useState<any>(null);
  const [dismissed, setDismissed] = useState(false);
  const [installedVer, setInstalledVer] = useState(CURRENT_APP_VERSION);

  useEffect(() => {
    let active = true;
    const sb = getSupabase();
    if (!sb) return;

    async function checkRelease() {
      try {
        const info = await getRealInstalledVersion();
        const ver = info.version;
        if (active) setInstalledVer(ver);

        const { data } = await sb!
          .from("app_releases")
          .select("*")
          .eq("active", true)
          .order("created_at", { ascending: false })
          .limit(5);

        if (!active || !data || data.length === 0) return;

        const latest = data[0];
        const minVer = latest.min_supported_version || latest.minimum_supported_version || ver;
        const belowMin = isNewerVersion(minVer, ver);
        const hasNewer = isNewerVersion(latest.version, ver);

        if (hasNewer || belowMin) {
          setRelease({
            ...latest,
            force_update: Boolean(latest.force_update || latest.is_mandatory || belowMin),
          });
          setDismissed(false);
        } else {
          setRelease(null);
        }
      } catch {}
    }

    checkRelease();

    let channel: any = null;
    try {
      const uniqueChannel = `live_app_releases_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      channel = sb
        .channel(uniqueChannel)
        .on("postgres_changes", { event: "*", schema: "public", table: "app_releases" }, () => {
          checkRelease();
        })
        .subscribe();
    } catch {}

    return () => {
      active = false;
      if (channel) {
        try {
          sb.removeChannel(channel);
        } catch {}
      }
    };
  }, []);

  if (!release || (dismissed && !release.force_update)) return null;

  const rawUrl = String(release.download_url || release.apk_url || "").replace("app-release.apk", "app-debug.apk");
  const downloadUrl = rawUrl.startsWith("http") ? rawUrl : LATEST_APK_URL;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99998,
        background: "rgba(0,0,0,0.85)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "18px",
      }}
    >
      <div className="jk-card" style={{ maxWidth: "400px", width: "100%", borderColor: "var(--accent)", marginBottom: 0 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
          <span className="jk-badge">
            <Sparkles size={13} /> {isAr ? `تحديث جديد v${release.version}` : `Update v${release.version}`}
          </span>
          {!release.force_update && (
            <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setDismissed(true)}>
              <X size={14} />
            </button>
          )}
        </div>

        <h3 style={{ margin: "0 0 6px", fontSize: "18px", fontWeight: 900 }}>
          {isAr ? `يتوفر إصدار جديد من JOKR KORA` : "New JOKR KORA Version Available"}
        </h3>
        <p style={{ margin: "0 0 12px", fontSize: "13px", color: "var(--text-secondary)", whiteSpace: "pre-line" }}>
          {release.release_notes_ar || release.release_notes || (isAr ? "تحسينات في الأداء وإصلاحات مهمة." : "Performance improvements and fixes.")}
        </p>

        <div style={{ fontSize: "11.5px", color: "var(--text-secondary)", marginBottom: "14px" }}>
          {isAr ? `إصدارك الحالي: v${installedVer}` : `Current version: v${installedVer}`}
        </div>

        <a
          href={downloadUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="jk-btn jk-btn-primary jk-btn-full"
          style={{ textDecoration: "none", marginBottom: release.force_update ? 0 : "8px" }}
        >
          <Download size={16} /> {isAr ? "تنزيل وتثبيت التحديث الآن" : "Download Update Now"}
        </a>

        {!release.force_update && (
          <button type="button" className="jk-btn jk-btn-secondary jk-btn-full jk-btn-sm" onClick={() => setDismissed(true)}>
            <RefreshCw size={13} /> {isAr ? "لاحقًا" : "Later"}
          </button>
        )}
      </div>
    </div>
  );
}
