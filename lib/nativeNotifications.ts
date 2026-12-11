"use client";

import { getSupabase } from "@/lib/supabase";

const PUSHED_KEY = "jk_pushed_notif_ids_v1";

function getPushedSet(): Set<string> {
  try {
    const raw = localStorage.getItem(PUSHED_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function savePushedSet(set: Set<string>) {
  try {
    const arr = Array.from(set).slice(-150);
    localStorage.setItem(PUSHED_KEY, JSON.stringify(arr));
  } catch {}
}

export async function requestNativeNotificationPermission() {
  try {
    const bridge = (window as any)?.JokrNativeNotify;
    if (bridge?.requestPermission) {
      bridge.requestPermission();
    }
    if (typeof Notification !== "undefined" && Notification.permission === "default") {
      await Notification.requestPermission();
    }
  } catch {}
}

export function triggerTopSystemNotification(id: string, title: string, body: string) {
  if (!id) return;
  const pushed = getPushedSet();
  if (pushed.has(id)) return;
  pushed.add(id);
  savePushedSet(pushed);

  try {
    const bridge = (window as any)?.JokrNativeNotify;
    if (bridge?.show) {
      bridge.show(title || "JOKR KORA ⚽", body || "", id);
      return;
    }
  } catch {}

  try {
    if (typeof Notification !== "undefined" && Notification.permission === "granted") {
      new Notification(title || "JOKR KORA ⚽", { body: body || "" });
    }
  } catch {}
}

export function startGlobalNotificationWatcher(userId: string, onNewNotification?: () => void) {
  const sb = getSupabase();
  if (!sb || !userId) return () => {};

  requestNativeNotificationPermission();

  async function syncUnread(isInitial = false) {
    try {
      const { data } = await sb!
        .from("notifications")
        .select("id, title_ar, body_ar, is_read, created_at")
        .eq("user_id", userId)
        .eq("is_read", false)
        .order("created_at", { ascending: false })
        .limit(10);

      if (!data) return;
      if (isInitial) {
        const pushed = getPushedSet();
        data.forEach((n: any) => pushed.add(String(n.id)));
        savePushedSet(pushed);
        return;
      }

      for (const n of data) {
        triggerTopSystemNotification(String(n.id), n.title_ar || "JOKR KORA ⚽", n.body_ar || "");
      }
      if (data.length > 0) onNewNotification?.();
    } catch {}
  }

  syncUnread(true);

  const channelName = `user_notifs_top_${userId}_${Date.now()}`;
  const channel = sb
    .channel(channelName)
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
      (payload: any) => {
        const n = payload?.new;
        if (n) {
          triggerTopSystemNotification(String(n.id), n.title_ar || "JOKR KORA ⚽", n.body_ar || "");
          onNewNotification?.();
        }
      }
    )
    .on(
      "postgres_changes",
      { event: "INSERT", schema: "public", table: "direct_messages", filter: `receiver_id=eq.${userId}` },
      (payload: any) => {
        const dm = payload?.new;
        if (dm) {
          triggerTopSystemNotification(`dm_${dm.id}`, "رسالة خاصة جديدة 💬", dm.content || "لديك رسالة جديدة");
          onNewNotification?.();
        }
      }
    )
    .subscribe();

  const timer = setInterval(() => syncUnread(false), 12000);

  return () => {
    clearInterval(timer);
    try {
      sb.removeChannel(channel);
    } catch {}
  };
}
