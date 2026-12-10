"use client";

import { getSupabase } from "./supabase";

export async function requestAppNotificationPermission(): Promise<boolean> {
  try {
    const cap = (window as any).Capacitor;
    if (cap?.isNativePlatform?.()) {
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      const perm = await LocalNotifications.requestPermissions();
      return perm.display === "granted";
    }
    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "granted") return true;
      const res = await Notification.requestPermission();
      return res === "granted";
    }
  } catch {}
  return false;
}

export async function fireSystemNotification(title: string, body: string) {
  try {
    const cap = (window as any).Capacitor;
    if (cap?.isNativePlatform?.()) {
      const { LocalNotifications } = await import("@capacitor/local-notifications");
      await LocalNotifications.schedule({
        notifications: [
          {
            id: Math.floor(Date.now() % 2147483647),
            title,
            body,
            schedule: { at: new Date(Date.now() + 150) },
            smallIcon: "ic_launcher_fg",
            iconColor: "#10B981",
          },
        ],
      });
      return;
    }
    if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") {
      new Notification(title, { body, icon: "/icon-512.svg" });
    }
  } catch {}
}

export function subscribeToExternalNotifications(userId: string) {
  const sb = getSupabase();
  if (!sb || !userId) return () => {};

  requestAppNotificationPermission();

  const channel = sb
    .channel(`external_os_notifs_${userId}`)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
      (payload: any) => {
        const row = payload?.new;
        if (!row) return;
        fireSystemNotification(row.title_ar || "JOKR-KORA ⚽", row.body_ar || "لديك إشعار جديد");
      }
    )
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "match_messages" },
      async (payload: any) => {
        const msg = payload?.new;
        if (!msg || msg.sender_id === userId) return;
        if (typeof window !== "undefined" && localStorage.getItem(`jk-mute-chat-${msg.match_id}`) === "1") return;
        const { data: part } = await sb
          .from("participants")
          .select("id")
          .eq("match_id", msg.match_id)
          .eq("user_id", userId)
          .maybeSingle();
        if (part) {
          fireSystemNotification("رسالة جديدة في شات الحجز 💬", String(msg.content || "").slice(0, 90));
        }
      }
    )
    .subscribe();

  return () => {
    sb.removeChannel(channel);
  };
}
