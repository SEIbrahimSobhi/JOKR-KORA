"use client";

import { useEffect, useState } from "react";
import { registerPlugin } from "@capacitor/core";
import { Download, Sparkles, X } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

const CapApp = registerPlugin<any>("App");

function normalizeVer(v: string): string {
  return String(v || "1.4.0").replace(/^v/i, "").trim();
}

function compareVersions(latest: string, current: string): number {
  const a = normalizeVer(latest).split(".").map((n) => parseInt(n, 10) || 0);
  const b = normalizeVer(current).split(".").map((n) => parseInt(n, 10) || 0);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const numA = a[i] || 0;
    const numB = b[i] || 0;
    if (numA > numB) return 1;
    if (numA < numB) return -1;
  }
  return 0;
}

export function isNewerVersion(latest: string, current: string): boolean {
  return compareVersions(latest, current) > 0;
}

export async function getRealInstalledVersion(): Promise<{ version: string; build: string }> {
  try {
    if (typeof window !== "undefined" && (window as any).Capacitor?.isNativePlatform?.()) {
      const info = await CapApp.getInfo();
      if (info?.version) {
        return {
          version: normalizeVer(info.version),
          build: String(info.build || "1"),
        };
      }
    }
  } catch {
    // ignore in browser
  }
  return { version: "1.4.0", build: "19" };
}

export default function UpdateChecker() {
  const [updateInfo, setUpdateInfo] = useState<{
    version: string;
    notes: string;
    downloadUrl: string;
  } | null>(null);

  useEffect(() => {
    let active = true;

    async function check() {
      const sb = getSupabase();
      if (!sb) return;

      const installed = await getRealInstalledVersion();
      const { data } = await sb
        .from("app_releases")
        .select("version, release_notes, release_notes_ar, download_url")
        .eq("active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (!active || !data?.version) return;

      const remoteVer = normalizeVer(data.version);
      const skippedVer =
        typeof window !== "undefined" ? localStorage.getItem("jk-skipped-version") : null;

      if (compareVersions(remoteVer, installed.version) > 0 && skippedVer !== remoteVer) {
        const cleanUrl = data.download_url?.startsWith("/")
          ? `https://github.com/SEIbrahimSobhi/JOKR-KORA${data.download_url}`
          : data.download_url ||
            "https://github.com/SEIbrahimSobhi/JOKR-KORA/releases/latest/download/app-debug.apk";

        setUpdateInfo({
          version: remoteVer,
          notes:
            data.release_notes_ar ||
            data.release_notes ||
            `تحديث جديد لتطبيق JOKR KORA v${remoteVer}`,
          downloadUrl: cleanUrl,
        });
      }
    }

    check();
    return () => {
      active = false;
    };
  }, []);

  if (!updateInfo) return null;

  function dismissUpdate() {
    if (updateInfo && typeof window !== "undefined") {
      localStorage.setItem("jk-skipped-version", updateInfo.version);
    }
    setUpdateInfo(null);
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9990,
        background: "rgba(0, 0, 0, 0.72)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "18px",
      }}
    >
      <div
        className="jk-card"
        style={{
          width: "100%",
          maxWidth: "380px",
          borderColor: "var(--accent)",
          marginBottom: 0,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
          <button
            type="button"
            className="jk-btn jk-btn-secondary jk-btn-sm"
            onClick={dismissUpdate}
            aria-label="إغلاق"
          >
            <X size={15} />
          </button>
          <span className="jk-badge">
            <Sparkles size={12} /> تحديث جديد v{updateInfo.version}
          </span>
        </div>

        <h3 style={{ margin: "0 0 6px", fontSize: "18px", fontWeight: 900 }}>
          يتوفر إصدار جديد من JOKR KORA
        </h3>
        <p style={{ margin: "0 0 14px", fontSize: "13px", color: "var(--text-secondary)", whiteSpace: "pre-line" }}>
          {updateInfo.notes}
        </p>

        <a
          href={updateInfo.downloadUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="jk-btn jk-btn-primary jk-btn-full"
          style={{ textDecoration: "none", marginBottom: "8px" }}
          onClick={dismissUpdate}
        >
          <Download size={16} /> تحميل وتثبيت التحديث الآن
        </a>

        <button
          type="button"
          className="jk-btn jk-btn-secondary jk-btn-full"
          onClick={dismissUpdate}
        >
          تخطي هذا الإصدار
        </button>
      </div>
    </div>
  );
}
