"use client";

import { useEffect, useState } from "react";
import { Download, ShieldAlert, Sparkles, X } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

export const CURRENT_APP_VERSION = "1.5.0";
export const CURRENT_APP_BUILD = "27";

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

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;

    (async () => {
      const { version } = await getRealInstalledVersion();
      const { data } = await sb
        .from("app_releases")
        .select("*")
        .eq("active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (data && data.version && isNewerVersion(data.version, version)) {
        setRelease(data);
      }
    })();
  }, []);

  useEffect(() => {
    if (!release?.is_mandatory || dismissed || typeof window === "undefined") return;
    const appPlugin = (window as any)?.Capacitor?.Plugins?.App;
    let handle: any = null;
    if (appPlugin?.addListener) {
      handle = appPlugin.addListener("backButton", () => {});
    }
    return () => {
      if (handle?.remove) handle.remove();
    };
  }, [release, dismissed]);

  if (!release || dismissed) return null;

  const isMandatory = Boolean(release.is_mandatory);
  const apkUrl =
    release.apk_url ||
    "https://github.com/SEIbrahimSobhi/JOKR-KORA/releases/latest/download/app-debug.apk";

  return (
    <div
      className="jk-msg-menu-sheet"
      style={{
        alignItems: "center",
        zIndex: 99999,
        background: isMandatory ? "rgba(3, 8, 6, 0.94)" : "rgba(0, 0, 0, 0.78)",
        backdropFilter: "blur(8px)",
      }}
      onClick={() => {
        if (!isMandatory) setDismissed(true);
      }}
    >
      <div
        className="jk-msg-menu-card"
        style={{
          width: "92%",
          maxWidth: "420px",
          border: isMandatory ? "2px solid #ef4444" : "1.5px solid #10b981",
          boxShadow: "0 24px 60px rgba(0,0,0,0.85)",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="jk-match-top" style={{ marginBottom: "10px" }}>
          <span className={`jk-badge ${isMandatory ? "full" : ""}`}>
            {isMandatory ? (
              <>
                <ShieldAlert size={13} /> {isAr ? "تحديث إجباري مطلوب" : "Mandatory Update"}
              </>
            ) : (
              <>
                <Sparkles size={13} /> {isAr ? "تحديث جديد متاح" : "New Update"}
              </>
            )}
          </span>
          {!isMandatory && (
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

        <p style={{ fontSize: "13px", color: "var(--text-secondary)", lineHeight: 1.55, whiteSpace: "pre-line" }}>
          {isAr ? release.release_notes_ar || release.release_notes : release.release_notes}
        </p>

        {isMandatory && (
          <div
            style={{
              padding: "8px 10px",
              borderRadius: "10px",
              background: "rgba(239, 68, 68, 0.14)",
              border: "1px solid rgba(239, 68, 68, 0.35)",
              color: "#fca5a5",
              fontSize: "12px",
              fontWeight: 700,
              marginBottom: "12px",
            }}
          >
            {isAr
              ? "⚠️ هذا التحديث إجباري لمواصلة استخدام التطبيق بأمان."
              : "⚠️ You must update to continue using the app."}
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
          {!isMandatory && (
            <button type="button" className="jk-btn jk-btn-secondary" onClick={() => setDismissed(true)}>
              {isAr ? "لاحقًا" : "Later"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
