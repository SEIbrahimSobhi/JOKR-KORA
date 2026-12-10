"use client";

import { useEffect, useState } from "react";
import { Download, ShieldAlert, Sparkles, X } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

export const CURRENT_APP_VERSION = "1.5.2";
export const CURRENT_APP_BUILD = "31";

export function incrementPatchVersion(ver?: string | null): string {
  const clean = String(ver || CURRENT_APP_VERSION).replace(/^v/i, "").trim();
  const parts = clean.split(".").map((n) => parseInt(n, 10) || 0);
  while (parts.length < 3) parts.push(0);
  parts[parts.length - 1] = parts[parts.length - 1] + 1;
  return parts.join(".");
}

export async function getRealInstalledVersion(): Promise<{ version: string; build: string }> {
  try {
    const appPlugin = (window as any)?.Capacitor?.Plugins?.App;
    if (appPlugin?.getInfo) {
      const info = await appPlugin.getInfo();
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

export function isNewerVersion(remoteVer?: string | null, localVer?: string | null): boolean {
  if (!remoteVer) return false;
  const parse = (v: string) =>
    String(v)
      .replace(/^v/i, "")
      .trim()
      .split(".")
      .map((n) => parseInt(n, 10) || 0);

  const r = parse(remoteVer);
  const l = parse(localVer || CURRENT_APP_VERSION);
  const len = Math.max(r.length, l.length);
  for (let i = 0; i < len; i++) {
    const rv = r[i] || 0;
    const lv = l[i] || 0;
    if (rv > lv) return true;
    if (rv < lv) return false;
  }
  return false;
}

export default function UpdateChecker({ isAr = true }: { isAr?: boolean }) {
  const [release, setRelease] = useState<any>(null);
  const [dismissed, setDismissed] = useState(false);
  const [forceLocked, setForceLocked] = useState(false);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;

    async function checkReleases() {
      const { version } = await getRealInstalledVersion();
      const { data } = await sb!
        .from("app_releases")
        .select("*")
        .eq("active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!data) return;

      const minVer = data.min_supported_version || data.minimum_supported_version;
      const isMandatory = Boolean(data.is_mandatory ?? data.force_update);
      const belowMin = Boolean(minVer) && isNewerVersion(minVer, version);
      const hasNewer = Boolean(data.version) && isNewerVersion(data.version, version);

      if (belowMin || hasNewer) {
        const mustForce = isMandatory || belowMin;
        setForceLocked(mustForce);
        setRelease(data);
        if (mustForce) setDismissed(false);
      }
    }

    checkReleases();

    // مراقبة لحظية لأي تحديث إجباري يُنشر أثناء فتح التطبيق
    const chan = sb
      .channel("live_app_releases_watch")
      .on("postgres_changes", { event: "*", schema: "public", table: "app_releases" }, () => {
        checkReleases();
      })
      .subscribe();

    return () => {
      sb.removeChannel(chan);
    };
  }, []);

  // قفل زر الرجوع في الهاتف تمامًا عند تفعيل التحديث الإجباري
  useEffect(() => {
    if (!release || !forceLocked || dismissed || typeof window === "undefined") return;
    window.history.pushState({ jkForceUpdate: true }, "");
    const onPop = () => {
      window.history.pushState({ jkForceUpdate: true }, "");
    };
    window.addEventListener("popstate", onPop);

    const appPlugin = (window as any)?.Capacitor?.Plugins?.App;
    let handle: any = null;
    if (appPlugin?.addListener) {
      handle = appPlugin.addListener("backButton", () => {
        // منع الخروج أو الرجوع نهائيًا
      });
    }

    return () => {
      window.removeEventListener("popstate", onPop);
      if (handle?.remove) handle.remove();
    };
  }, [release, forceLocked, dismissed]);

  if (!release || (dismissed && !forceLocked)) return null;

  const rawApkUrl = release.apk_url || release.download_url || "";
  const apkUrl = rawApkUrl
    ? rawApkUrl.startsWith("/")
      ? `https://github.com/SEIbrahimSobhi/JOKR-KORA${rawApkUrl}`
      : rawApkUrl
    : "https://github.com/SEIbrahimSobhi/JOKR-KORA/releases/latest/download/app-debug.apk";

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 999999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
        background: forceLocked ? "rgba(2, 6, 5, 0.97)" : "rgba(0, 0, 0, 0.8)",
        backdropFilter: "blur(10px)",
      }}
      onClick={() => {
        if (!forceLocked) setDismissed(true);
      }}
    >
      <div
        className="jk-msg-menu-card"
        style={{
          width: "100%",
          maxWidth: "420px",
          border: forceLocked ? "2px solid #ef4444" : "1.5px solid #10b981",
          boxShadow: "0 28px 70px rgba(0,0,0,0.9)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="jk-match-top" style={{ marginBottom: "10px" }}>
          <span className={`jk-badge ${forceLocked ? "full" : ""}`}>
            {forceLocked ? (
              <>
                <ShieldAlert size={13} /> {isAr ? "تحديث إجباري مطلوب" : "Mandatory Update"}
              </>
            ) : (
              <>
                <Sparkles size={13} /> {isAr ? "تحديث جديد متاح" : "New Update"}
              </>
            )}
          </span>
          {!forceLocked && (
            <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setDismissed(true)}>
              <X size={14} />
            </button>
          )}
        </div>

        <h3 style={{ margin: "0 0 8px", fontSize: "18px", color: "#fff" }}>
          {isAr
            ? `يتوفر إصدار جديد من JOKR-KORA (v${release.version})`
            : `JOKR-KORA v${release.version} Available`}
        </h3>

        <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: 1.6, whiteSpace: "pre-line" }}>
          {isAr ? release.release_notes_ar || release.release_notes : release.release_notes}
        </p>

        {forceLocked && (
          <div
            style={{
              padding: "9px 12px",
              borderRadius: "10px",
              background: "rgba(239, 68, 68, 0.16)",
              border: "1px solid rgba(239, 68, 68, 0.4)",
              color: "#fca5a5",
              fontSize: "12px",
              fontWeight: 800,
              marginBottom: "12px",
            }}
          >
            {isAr
              ? "⛔ تم إيقاف الإصدار القديم. يجب تحديث التطبيق الآن للمتابعة."
              : "⛔ This version is no longer supported. Update now to continue."}
          </div>
        )}

        <div style={{ display: "flex", gap: "8px", marginTop: "12px" }}>
          <a
            href={apkUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="jk-btn jk-btn-primary"
            style={{ flex: 1, justifyContent: "center", textDecoration: "none" }}
          >
            <Download size={16} /> {isAr ? "تحديث التطبيق الآن" : "Update Now"}
          </a>
          {!forceLocked && (
            <button type="button" className="jk-btn jk-btn-secondary" onClick={() => setDismissed(true)}>
              {isAr ? "لاحقًا" : "Later"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
