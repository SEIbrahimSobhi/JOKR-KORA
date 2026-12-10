"use client";

import { useEffect, useRef, useState } from "react";
import { registerPlugin } from "@capacitor/core";
import { LocalNotifications } from "@capacitor/local-notifications";
import {
  Ban,
  Bell,
  Calendar,
  Camera,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Download,
  FileText,
  Flame,
  Globe,
  Home,
  KeyRound,
  Lock,
  LogOut,
  MapPin,
  Moon,
  RefreshCw,
  Shield,
  Sun,
  Trash2,
  Trophy,
  User,
  Users,
} from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { subscribeToExternalNotifications, requestAppNotificationPermission } from "@/lib/nativeNotifications";
import AuthScreen from "./AuthScreen";
import CenterFeedback from "./CenterFeedback";
import FriendsScreen from "./FriendsScreen";
import LegalModal from "./LegalModal";
import MatchDetailsScreen from "./MatchDetailsScreen";
import { FriendsCodeModal, NotificationsBulkModal } from "./RoyalModals";
import OwnerConsoleScreen from "./OwnerConsoleScreen";
import PlayerProfileModal from "./PlayerProfileModal";
import AppVersionScreen from "./AppVersionScreen";
import { getRealInstalledVersion } from "./UpdateChecker";

const CapApp = registerPlugin<any>("App");

function UserAvatar({ name, avatarUrl, size = 32 }: { name: string; avatarUrl?: string | null; size?: number }) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className="jk-initials-avatar"
        style={{ width: `${size}px`, height: `${size}px`, minWidth: `${size}px` }}
      />
    );
  }
  const initial = (name || "U").trim().charAt(0).toUpperCase();
  return (
    <span
      className="jk-initials-avatar"
      style={{ width: `${size}px`, height: `${size}px`, minWidth: `${size}px`, fontSize: `${Math.round(size * 0.44)}px` }}
    >
      {initial}
    </span>
  );
}

export default function JokrKoraApp() {
  const [lang, setLang] = useState<"ar" | "en">("ar");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [appVer, setAppVer] = useState("1.5.1");

  const [screen, setScreen] = useState<
    "home" | "friends" | "create" | "match_details" | "notifications" | "profile" | "owner" | "version"
  >("home");
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [inspectPlayerId, setInspectPlayerId] = useState<string | null>(null);
  const [guestInviteMatch, setGuestInviteMatch] = useState<any>(null);
  const [legalOpen, setLegalOpen] = useState(false);
  const [latestApkUrl, setLatestApkUrl] = useState(
    "https://github.com/SEIbrahimSobhi/JOKR-KORA/releases/latest/download/app-debug.apk"
  );

  const [matches, setMatches] = useState<any[]>([]);
  const [venues, setVenues] = useState<string[]>(["ملعب أبو قلب", "ملعب الجديد"]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [myStats, setMyStats] = useState({ matches: 0, motm: 0, commitment: 100 });
  const [inviteInput, setInviteInput] = useState("");
  const [toastMsg, setToastMsg] = useState("");
  const [toastType, setToastType] = useState<"success" | "error">("success");
  const [friendsModalOpen, setFriendsModalOpen] = useState(false);
  const [notifModalOpen, setNotifModalOpen] = useState(false);
  const [myRealMatchesCount, setMyRealMatchesCount] = useState<number>(0);
  const [ghPendingRelease, setGhPendingRelease] = useState<{ version: string; url: string; notes: string } | null>(null);

  // حقول إنشاء حجز
  const [mTitle, setMTitle] = useState("ماتش الخميس");
  const [mVenue, setMVenue] = useState("ملعب أبو قلب");
  const [customVenue, setCustomVenue] = useState("");
  const [customToken, setCustomToken] = useState("");
  const [mCost, setMCost] = useState("240");
  const [mDate, setMDate] = useState("2026-12-10");
  const [mTime, setMTime] = useState("19:00");
  const [mRecurring, setMRecurring] = useState(true);
  const [mHomeSize, setMHomeSize] = useState("6");
  const [mAwaySize, setMAwaySize] = useState("6");
  const [mVisibility] = useState("organizer_only");
  const [mAutoPromote] = useState(true);

  // حقول الملف الشخصي وكلمة المرور
  const [pName, setPName] = useState("");
  const [pPos, setPPos] = useState("جوكر");
  const [pPhone, setPPhone] = useState("");
  const [pPhoneVis, setPPhoneVis] = useState(false);
  const [oldPass, setOldPass] = useState("");
  const [newPass, setNewPass] = useState("");

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const navStackRef = useRef<string[]>(["home"]);
  const legalOpenRef = useRef(false);
  const inspectPlayerRef = useRef<string | null>(null);
  const isArRef = useRef(true);
  const lastBackPressRef = useRef(0);

  const isAr = lang === "ar";
  const isOwner = profile?.role === "owner";
  const unreadCount = notifications.filter((n) => !n.is_read).length;

  function showToast(msg: string, type: "success" | "error" = "success") {
    setToastType(type);
    setToastMsg(msg);
    setTimeout(() => setToastMsg(""), 1400);
  }

  function navigateTo(
    next: "home" | "friends" | "create" | "match_details" | "notifications" | "profile" | "owner" | "version"
  ) {
    const stack = navStackRef.current;
    if (stack[stack.length - 1] !== next) {
      stack.push(next);
      window.history.pushState({ jkScreen: next }, "");
    }
    setScreen(next);
  }

  function handleBackNavigation() {
    if (inspectPlayerRef.current) {
      setInspectPlayerId(null);
      return;
    }
    if (legalOpenRef.current) {
      setLegalOpen(false);
      return;
    }
    const stack = navStackRef.current;
    if (stack.length > 1) {
      stack.pop();
      const prev = (stack[stack.length - 1] || "home") as any;
      if (prev !== "match_details") setActiveMatchId(null);
      setScreen(prev);
      return;
    }
    const now = Date.now();
    if (now - lastBackPressRef.current < 2000) {
      CapApp?.exitApp?.();
    } else {
      lastBackPressRef.current = now;
      showToast(isArRef.current ? "اضغط رجوع مرة أخرى للخروج من التطبيق" : "Press back again to exit");
    }
  }

  async function processInviteToken(rawToken: string) {
    const sb = getSupabase();
    if (!sb || !rawToken) return;
    let token = rawToken.trim();
    if (token.includes("invite=")) token = token.split("invite=")[1].split("&")[0];
    if (token.includes("code=")) token = token.split("code=")[1].split("&")[0];
    if (!token) return;

    const { data } = await sb.rpc("claim_match_invite", { p_token: token });
    const row = Array.isArray(data) ? data[0] : data;
    if (row?.id) {
      localStorage.removeItem("jk-pending-invite");
      setGuestInviteMatch(null);
      setActiveMatchId(row.id);
      navigateTo("match_details");
    }
  }

  async function loadUserWorkspace(currentUser: any) {
    const sb = getSupabase();
    if (!sb || !currentUser) return;

    const [profRes, venRes, matchRes, notifRes, startCountRes, allPartRes, motmRes] = await Promise.all([
      sb.from("profiles").select("*").eq("id", currentUser.id).maybeSingle(),
      sb.from("venues").select("name").eq("is_active", true),
      sb
        .from("matches")
        .select(
          "id,organizer_id,title,venue_name,starts_at,day_of_week,is_recurring,total_cost,home_team_size,away_team_size,status,participants(count)"
        )
        .neq("status", "cancelled")
        .order("starts_at", { ascending: true }),
      sb
        .from("notifications")
        .select("*")
        .eq("user_id", currentUser.id)
        .order("created_at", { ascending: false })
        .limit(25),
      sb
        .from("participants")
        .select("id", { count: "exact", head: true })
        .eq("user_id", currentUser.id)
        .eq("status", "starter"),
      sb.from("participants").select("id", { count: "exact", head: true }).eq("user_id", currentUser.id),
      sb
        .from("motm_votes")
        .select("match_id", { count: "exact", head: true })
        .eq("candidate_user_id", currentUser.id),
    ]);

    if (profRes.data) {
      setProfile(profRes.data);
      setPName(profRes.data.display_name || "");
      setPPos(profRes.data.position || "جوكر");
      setPPhone(profRes.data.phone || "");
      setPPhoneVis(Boolean(profRes.data.phone_visible));
      if (profRes.data.preferred_language) setLang(profRes.data.preferred_language);
      if (profRes.data.theme) setTheme(profRes.data.theme);
    }

    if (venRes.data && venRes.data.length > 0) {
      setVenues(Array.from(new Set(["ملعب أبو قلب", "ملعب الجديد", ...venRes.data.map((v: any) => v.name)])));
    }
    if (matchRes.data) setMatches(matchRes.data);
    if (notifRes.data) setNotifications(notifRes.data);

    const sCnt = startCountRes.count || 0;
    const totalCnt = allPartRes.count || 0;
    const noShowCnt = Number(profRes.data?.no_shows_count || 0);
    const denom = Math.max(totalCnt, sCnt + noShowCnt);
    const commitRate = denom > 0 ? Math.max(0, Math.round((sCnt / denom) * 100)) : 100;
    setMyStats({
      matches: sCnt,
      motm: motmRes.count || 0,
      commitment: commitRate,
    });

    const pending = localStorage.getItem("jk-pending-invite");
    if (pending) await processInviteToken(pending);
  }

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const sb = getSupabase();
    if (!file || !sb || !user) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement("canvas");
        const scale = Math.min(220 / img.width, 220 / img.height, 1);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);
        const { error } = await sb.from("profiles").update({ avatar_url: dataUrl }).eq("id", user.id);
        if (!error) {
          showToast(isAr ? "تم تحديث صورتك الشخصية" : "Photo updated");
          loadUserWorkspace(user);
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  async function handleRemoveAvatar() {
    const sb = getSupabase();
    if (!sb || !user) return;
    await sb.from("profiles").update({ avatar_url: null }).eq("id", user.id);
    showToast(isAr ? "تم حذف الصورة الشخصية" : "Photo removed");
    loadUserWorkspace(user);
  }

  async function handleCreateMatch(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb || !user) return;

    const finalVenue = mVenue === "__custom__" ? customVenue.trim() : mVenue;
    if (!finalVenue) {
      showToast(isAr ? "اكتب اسم الملعب" : "Enter stadium name");
      return;
    }
    if (mVenue === "__custom__") {
      await sb.from("venues").insert({ name: finalVenue, created_by: user.id });
    }

    const dt = new Date(`${mDate}T${mTime}:00`);
    if (Number.isNaN(dt.getTime()) || dt.getTime() <= Date.now()) {
      showToast(isAr ? "اختر موعدًا في المستقبل" : "Choose a future date");
      return;
    }

    const dayStr = dt.toLocaleDateString("ar-EG", { weekday: "long" });
    const payload: any = {
      organizer_id: user.id,
      title: mTitle.trim(),
      venue_name: finalVenue,
      starts_at: dt.toISOString(),
      day_of_week: dayStr,
      is_recurring: mRecurring,
      total_cost: Number(mCost) || 0,
      home_team_size: Number(mHomeSize),
      away_team_size: Number(mAwaySize),
      visibility: mVisibility,
      waitlist_auto_promote: mAutoPromote,
      registration_deadline: new Date(dt.getTime() - 30 * 60 * 1000).toISOString(),
    };
    if (customToken.trim()) payload.invite_token = customToken.trim();

    const { data, error } = await sb.from("matches").insert(payload).select("id").single();
    if (error) {
      showToast(error.message);
      return;
    }
    showToast(isAr ? "تم إنشاء الحجز بنجاح!" : "Match created!");
    setCustomToken("");
    await loadUserWorkspace(user);
    if (data?.id) {
      setActiveMatchId(data.id);
      navigateTo("match_details");
    } else {
      navigateTo("home");
    }
  }

  async function handleClaimInvite(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb || !inviteInput.trim()) return;
    let token = inviteInput.trim();
    if (token.includes("invite=")) token = token.split("invite=")[1].split("&")[0];
    if (token.includes("code=")) token = token.split("code=")[1].split("&")[0];

    const { data, error } = await sb.rpc("claim_match_invite", { p_token: token });
    const row = Array.isArray(data) ? data[0] : data;
    if (error || !row) {
      showToast(isAr ? "رابط أو كود الدعوة غير صحيح" : "Invalid invite");
      return;
    }
    setInviteInput("");
    await loadUserWorkspace(user);
    setActiveMatchId(row.id);
    navigateTo("match_details");
  }

  async function handlePasswordChange(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb || !user?.email) return;
    if (!oldPass) {
      showToast(isAr ? "اكتب كلمة المرور القديمة أولًا" : "Enter old password");
      return;
    }
    if (newPass.length < 6) {
      showToast(isAr ? "كلمة المرور الجديدة 6 أحرف على الأقل" : "Min 6 chars");
      return;
    }
    const { error: verifyErr } = await sb.auth.signInWithPassword({ email: user.email, password: oldPass });
    if (verifyErr) {
      showToast(isAr ? "كلمة المرور القديمة غير صحيحة!" : "Incorrect old password!");
      return;
    }
    const { error } = await sb.auth.updateUser({ password: newPass });
    if (error) {
      showToast(error.message);
      return;
    }
    setOldPass("");
    setNewPass("");
    showToast(isAr ? "تم تغيير كلمة المرور بنجاح" : "Password updated");
  }

  useEffect(() => {
    legalOpenRef.current = legalOpen;
  }, [legalOpen]);
  useEffect(() => {
    inspectPlayerRef.current = inspectPlayerId;
  }, [inspectPlayerId]);
  useEffect(() => {
    isArRef.current = isAr;
  }, [isAr]);

  useEffect(() => {
    window.history.replaceState({ jkScreen: "home" }, "");
    const onPop = () => handleBackNavigation();
    window.addEventListener("popstate", onPop);

    let backListener: any = null;
    let urlListener: any = null;

    if (CapApp?.addListener) {
      CapApp.addListener("backButton", () => handleBackNavigation())
        .then((l: any) => {
          backListener = l;
        })
        .catch(() => {});

      CapApp.addListener("appUrlOpen", (event: any) => {
        if (event?.url) {
          localStorage.setItem("jk-pending-invite", event.url);
          processInviteToken(event.url);
        }
      })
        .then((l: any) => {
          urlListener = l;
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener("popstate", onPop);
      backListener?.remove?.();
      urlListener?.remove?.();
    };
  }, []);

  useEffect(() => {
    const savedLang = localStorage.getItem("jk-lang") as "ar" | "en" | null;
    const savedTheme = localStorage.getItem("jk-theme") as "dark" | "light" | null;
    if (savedLang) setLang(savedLang);
    if (savedTheme) setTheme(savedTheme);
    getRealInstalledVersion().then((v) => setAppVer(v.version));

    const sb = getSupabase();

    const params = new URLSearchParams(window.location.search);
    const inviteCode = params.get("invite") || params.get("code");
    if (inviteCode) {
      const clean = inviteCode.trim();
      localStorage.setItem("jk-pending-invite", clean);
      sb?.rpc("claim_match_invite", { p_token: clean }).then(({ data }: any) => {
        const row = Array.isArray(data) ? data[0] : data;
        if (row) setGuestInviteMatch(row);
      });
    }

    sb?.from("app_releases")
      .select("download_url")
      .eq("active", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }: any) => {
        if (data?.download_url) {
          setLatestApkUrl(
            data.download_url.startsWith("/")
              ? `https://github.com/SEIbrahimSobhi/JOKR-KORA${data.download_url}`
              : data.download_url
          );
        }
      });

    if (!sb) {
      setBooting(false);
      return;
    }

    sb.auth.getSession().then(async ({ data: { session } }: any) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) await loadUserWorkspace(u);
      setBooting(false);
    });

    const { data: authSub } = sb.auth.onAuthStateChange(async (_event: any, session: any) => {
      const u = session?.user ?? null;
      setUser(u);
      if (u) {
        await loadUserWorkspace(u);
      } else {
        setProfile(null);
        setMatches([]);
        setNotifications([]);
        navStackRef.current = ["home"];
        setScreen("home");
      }
    });

    return () => authSub.subscription.unsubscribe();
  }, []);


  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !user?.id) return;

    LocalNotifications.requestPermissions().catch(() => {});
    LocalNotifications.createChannel({
      id: "jokr_kora_alerts",
      name: "JOKR KORA Alerts",
      importance: 5,
      visibility: 1,
      vibration: true,
    }).catch(() => {});

    const notifChan = sb
      .channel(`user_notifs_${user.id}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` },
        async (payload: any) => {
          const n = payload.new;
          if (!n) return;
          setNotifications((prev) => [n, ...prev]);
          const title = isArRef.current ? n.title_ar : n.title_en;
          const body = isArRef.current ? n.body_ar : n.body_en;

          try {
            const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(880, ctx.currentTime);
            gain.gain.setValueAtTime(0.08, ctx.currentTime);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.14);
          } catch {}

          LocalNotifications.schedule({
            notifications: [
              {
                id: Math.floor(Math.random() * 1000000),
                title: title || "JOKR KORA",
                body: body || "",
                channelId: "jokr_kora_alerts",
                schedule: { at: new Date(Date.now() + 200) },
              },
            ],
          }).catch(() => {});
        }
      )
      .subscribe();

    return () => {
      sb.removeChannel(notifChan);
    };
  }, [user?.id]);

  
  useEffect(() => {
    if (typeof window === "undefined") return;
    window.history.pushState({ jkRoot: true }, "");

    const handleBackStep = () => {
      if (typeof setFriendsModalOpen === "function" && friendsModalOpen) {
        setFriendsModalOpen(false);
        return true;
      }
      if (typeof setNotifModalOpen === "function" && notifModalOpen) {
        setNotifModalOpen(false);
        return true;
      }
      if (typeof setSelectedMatchId === "function" && selectedMatchId) {
        setSelectedMatchId(null);
        return true;
      }
      if (typeof setViewingPlayerId === "function" && viewingPlayerId) {
        setViewingPlayerId(null);
        return true;
      }
      if (typeof setCreateOpen === "function" && createOpen) {
        setCreateOpen(false);
        return true;
      }
      if (typeof setActiveTab === "function" && typeof activeTab === "string" && activeTab !== "home") {
        setActiveTab("home");
        return true;
      }
      return false;
    };

    const onPopState = () => {
      const handled = handleBackStep();
      if (handled) {
        window.history.pushState({ jkRoot: true }, "");
      }
    };

    window.addEventListener("popstate", onPopState);

    const appPlugin = (window as any)?.Capacitor?.Plugins?.App;
    let capHandle: any = null;
    if (appPlugin?.addListener) {
      capHandle = appPlugin.addListener("backButton", ({ canGoBack }: any) => {
        const handled = handleBackStep();
        if (!handled) {
          if (canGoBack) {
            window.history.back();
          } else if (appPlugin.minimizeApp) {
            appPlugin.minimizeApp();
          }
        }
      });
    }

    return () => {
      window.removeEventListener("popstate", onPopState);
      if (capHandle?.remove) capHandle.remove();
    };
  });

  if (booting) {
    return (
      <main className={theme === "light" ? "jk-app light" : "jk-app"} dir={isAr ? "rtl" : "ltr"}>
        <div style={{ margin: "auto", textAlign: "center" }}>
          <Trophy size={44} color="#10b981" />
          <p style={{ marginTop: "10px", fontWeight: 700 }}>JOKR KORA</p>
        </div>
      </main>
    );
  }

  if (user && (profile?.account_status === "banned" || profile?.account_status === "suspended")) {
    return (
      <main className="jk-app" dir={isAr ? "rtl" : "ltr"}>
        <div className="jk-screen" style={{ margin: "auto", maxWidth: "440px" }}>
          <div className="jk-card" style={{ borderColor: "var(--danger)", textAlign: "center", padding: "28px 20px" }}>
            <Ban size={44} color="#ef4444" style={{ marginBottom: "10px" }} />
            <h2 style={{ margin: "0 0 8px" }}>
              {profile.account_status === "banned"
                ? isAr ? "تم حظر حسابك نهائيًا" : "Account Banned"
                : isAr ? "تم إيقاف حسابك مؤقتًا" : "Account Suspended"}
            </h2>
            <p className="jk-screen-subtitle" style={{ marginBottom: "16px" }}>
              {profile.ban_reason || (isAr ? "لمخالفة قواعد التطبيق." : "Policy violation.")}
            </p>
            <button
              type="button"
              className="jk-btn jk-btn-secondary jk-btn-full"
              onClick={async () => {
                await getSupabase()?.auth.signOut();
              }}
            >
              <LogOut size={16} /> {isAr ? "تسجيل الخروج" : "Sign Out"}
            </button>
          </div>
        </div>
      </main>
    );
  }

  // واجهة زوار الويب المحسّنة + رسالة تحميل التطبيق
  if (!user) {
    return (
      <main className={theme === "light" ? "jk-app light" : "jk-app"} dir={isAr ? "rtl" : "ltr"}>
        <CenterFeedback message={toastMsg} type={toastType} onClose={() => setToastMsg("")} />

        <div style={{ maxWidth: "460px", margin: "16px auto 0", padding: "0 16px" }}>
          {guestInviteMatch ? (
            <div className="jk-hero-banner" style={{ marginBottom: "12px" }}>
              <div className="jk-match-top">
                <span className="jk-badge">
                  ⚽ {isAr ? "دعوة خاصة لمباراة" : "Private Match Invite"}
                </span>
                <span className="jk-badge">#{guestInviteMatch.invite_token}</span>
              </div>
              <h3 style={{ margin: "8px 0 6px", fontSize: "20px", fontWeight: 900 }}>
                {guestInviteMatch.title}
              </h3>
              <div className="jk-meta-row" style={{ marginBottom: "10px" }}>
                <span className="jk-meta-item">
                  <MapPin size={14} color="#10b981" /> {guestInviteMatch.venue_name}
                </span>
                {guestInviteMatch.starts_at && (
                  <span className="jk-meta-item">
                    <Calendar size={14} /> {new Date(guestInviteMatch.starts_at).toLocaleDateString("en-CA")}
                  </span>
                )}
              </div>
              <p className="jk-screen-subtitle" style={{ marginBottom: "12px", lineHeight: 1.6 }}>
                {isAr
                  ? "حمّل تطبيق JOKR KORA للأندرويد للانضمام السريع للمباراة والشات، أو سجّل الدخول بالأسفل."
                  : "Download JOKR KORA Android app to join and chat, or sign in below."}
              </p>
              <a
                href={latestApkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="jk-btn jk-btn-primary jk-btn-full"
                style={{ textDecoration: "none" }}
              >
                <Download size={16} />{" "}
                {isAr ? "تحميل تطبيق JOKR KORA للأندرويد (APK)" : "Download JOKR KORA App (APK)"}
              </a>
            </div>
          ) : (
            <div
              className="jk-card"
              style={{
                marginBottom: "12px",
                borderColor: "rgba(16, 185, 129, 0.35)",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "10px",
                padding: "12px 14px",
              }}
            >
              <div>
                <div style={{ fontSize: "13px", fontWeight: 900, color: "var(--accent-bright)" }}>
                  {isAr ? "تطبيق JOKR KORA للأندرويد" : "JOKR KORA Android App"}
                </div>
                <div style={{ fontSize: "11.5px", color: "var(--text-secondary)" }}>
                  {isAr ? "تجربة أسرع وإشعارات فورية للمباريات" : "Faster experience & live alerts"}
                </div>
              </div>
              <a
                href={latestApkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="jk-btn jk-btn-primary jk-btn-sm"
                style={{ textDecoration: "none", flexShrink: 0 }}
              >
                <Download size={14} /> {isAr ? "تنزيل التطبيق" : "Download"}
              </a>
            </div>
          )}
        </div>

        <AuthScreen
          isAr={isAr}
          theme={theme}
          onToggleLang={() => {
            const next = isAr ? "en" : "ar";
            setLang(next);
            localStorage.setItem("jk-lang", next);
          }}
          onToggleTheme={() => {
            const next = theme === "dark" ? "light" : "dark";
            setTheme(next);
            localStorage.setItem("jk-theme", next);
          }}
          onAuthenticated={() => {
            getSupabase()?.auth.getUser().then(({ data }: any) => {
              if (data.user) {
                setUser(data.user);
                loadUserWorkspace(data.user);
              }
            });
          }}
          onNotify={showToast}
        />
      </main>
    );
  }

  const displayName = profile?.display_name || user.email?.split("@")[0] || "لاعب";
  const computedDay = mDate
    ? new Date(`${mDate}T12:00:00`).toLocaleDateString(isAr ? "ar-EG" : "en-US", { weekday: "long" })
    : "";
  const totalSlots = Math.max(1, Number(mHomeSize || 6) + Number(mAwaySize || 6));
  const estPerPlayer = Number(mCost) > 0 ? Math.ceil(Number(mCost) / totalSlots) : 0;

  return (
    <main className={theme === "light" ? "jk-app light" : "jk-app"} dir={isAr ? "rtl" : "ltr"}>
      <header className="jk-appbar">
        <div className="jk-brand" onClick={() => navigateTo("home")} style={{ cursor: "pointer" }}>
          <div className="jk-brand-icon">
            <Trophy size={22} />
          </div>
          <div>
            <div className="jk-brand-title" style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <span>
                JOKR <span>KORA</span>
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigateTo("version");
                }}
                style={{
                  fontSize: "10px",
                  fontWeight: 800,
                  padding: "2px 6px",
                  borderRadius: "999px",
                  background: "var(--accent-glow)",
                  color: "var(--accent-bright)",
                  border: "1px solid rgba(16, 185, 129, 0.35)",
                  cursor: "pointer",
                }}
              >
                v{appVer}
              </button>
            </div>
            <span className="jk-brand-sub">
              {isOwner
                ? isAr ? "حساب المالك · إبراهيم صبحي" : "Owner · Ibrahim Sobhy"
                : isAr ? "إدارة المباريات والفرق" : "Match & Squad Manager"}
            </span>
          </div>
        </div>

        <button type="button" className="jk-user-pill" onClick={() => navigateTo("profile")}>
          <UserAvatar name={displayName} avatarUrl={profile?.avatar_url} size={28} />
          <span>{displayName}</span>
        </button>
      </header>

      <CenterFeedback message={toastMsg} type={toastType} onClose={() => setToastMsg("")} />

      {inspectPlayerId && (
        <PlayerProfileModal
          userId={inspectPlayerId}
          currentUserId={user.id}
          isAr={isAr}
          onClose={() => setInspectPlayerId(null)}
          onNotify={showToast}
        />
      )}

      {legalOpen && <LegalModal isAr={isAr} onClose={() => setLegalOpen(false)} />}

      <div className="jk-shell-body">
        <aside className="jk-side-nav">
          <button
            type="button"
            className={`jk-side-btn ${screen === "home" || screen === "match_details" ? "active" : ""}`}
            onClick={() => navigateTo("home")}
          >
            <Home size={18} />
            <span>{isAr ? "الرئيسية" : "Home"}</span>
          </button>
          <button
            type="button"
            className={`jk-side-btn ${screen === "friends" ? "active" : ""}`}
            onClick={() => navigateTo("friends")}
          >
            <Users size={18} />
            <span>{isAr ? "أصدقائي" : "Friends"}</span>
          </button>
          <button
            type="button"
            className={`jk-side-btn ${screen === "notifications" ? "active" : ""}`}
            onClick={() => navigateTo("notifications")}
          >
            <Bell size={18} />
            <span>
              {isAr ? "الإشعارات" : "Notifications"} {unreadCount > 0 ? `(${unreadCount})` : ""}
            </span>
          </button>
          <button
            type="button"
            className={`jk-side-btn ${
              screen === "profile" || screen === "owner" || screen === "version" ? "active" : ""
            }`}
            onClick={() => navigateTo("profile")}
          >
            <User size={18} />
            <span>{isAr ? "حسابي" : "Profile"}</span>
          </button>
        </aside>

        {screen === "home" && (
          <div className="jk-screen">
            <div className="jk-hero-banner">
              <div style={{ fontSize: "12px", color: "var(--accent-bright)", fontWeight: 700 }}>
                {isAr ? "أهلاً بك،" : "Welcome back,"}
              </div>
              <h2 style={{ margin: "2px 0 6px", fontSize: "21px", fontWeight: 900 }}>{displayName}</h2>
              <p style={{ margin: "0 0 14px", fontSize: "13px", color: "var(--text-secondary)" }}>
                {isAr
                  ? "تظهر هنا حجوزاتك والمباريات التي تمت دعوتك إليها فقط."
                  : "Your private bookings and invited matches."}
              </p>

              <form onSubmit={handleClaimInvite} style={{ display: "flex", gap: "8px" }}>
                <input
                  className="jk-input"
                  value={inviteInput}
                  onChange={(e) => setInviteInput(e.target.value)}
                  placeholder={isAr ? "الصق رابط الدعوة أو الكود البسيط (مثل kora-482)..." : "Paste link or code..."}
                />
                <button type="submit" className="jk-btn jk-btn-primary">
                  <KeyRound size={17} />
                </button>
              </form>
            </div>

            <div className="jk-screen-header">
              <h3 className="jk-screen-title" style={{ fontSize: "17px" }}>
                {isAr ? "مبارياتي والدعوات الخاصة" : "My Matches & Invites"}
              </h3>
              <button type="button" className="jk-btn jk-btn-primary jk-btn-sm" onClick={() => navigateTo("create")}>
                + {isAr ? "حجز جديد" : "New Match"}
          </button>
          
            </div>

            {matches.length === 0 ? (
              <div className="jk-card" style={{ textAlign: "center", padding: "28px 16px" }}>
                <p className="jk-screen-subtitle" style={{ marginBottom: "14px" }}>
                  {isAr ? "لا توجد حجوزات خاصة بك حاليًا. أنشئ حجزًا أو الصق رابط الدعوة." : "No bookings yet."}
                </p>
                <button type="button" className="jk-btn jk-btn-primary" onClick={() => navigateTo("create")}>
                  {isAr ? "إنشاء حجز الآن" : "Create Match"}
                </button>
              </div>
            ) : (
              <div className="jk-matches-grid">
                {matches.map((m) => {
                  const cap = m.home_team_size + m.away_team_size;
                  const count = m.participants?.[0]?.count || 0;
                  const dt = new Date(m.starts_at);
                  const dName = m.day_of_week || dt.toLocaleDateString(isAr ? "ar-EG" : "en-US", { weekday: "long" });

                  return (
                    <div key={m.id} className="jk-match-card" style={{ marginBottom: 0 }}>
                      <div className="jk-match-top">
                        <span className={`jk-badge ${m.status !== "open" ? "full" : ""}`}>
                          {m.status === "open" ? (isAr ? "مفتوح" : "Open") : isAr ? "مغلق" : "Closed"}
                        </span>
                        <span className="jk-badge">
                          <Flame size={11} /> {m.is_recurring ? (isAr ? `ثابت · ${dName}` : "Fixed") : dName}
                        </span>
                      </div>

                      <h4 className="jk-match-title">{m.title}</h4>
                      <div className="jk-meta-row">
                        <span className="jk-meta-item">
                          <MapPin size={14} color="#10b981" /> {m.venue_name}
                        </span>
                        <span className="jk-meta-item">
                          <Calendar size={14} /> {dt.toLocaleDateString("en-CA")}
                        </span>
                        <span className="jk-meta-item">
                          <Clock size={14} /> {dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })}
                        </span>
                      </div>

                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                        <span>
                          {count} / {cap} {isAr ? "لاعب" : "players"}
                        </span>
                        <b>{Math.round((count / Math.max(1, cap)) * 100)}%</b>
                      </div>
                      <div className="jk-progress-bar">
                        <div className="jk-progress-fill" style={{ width: `${Math.min(100, (count / Math.max(1, cap)) * 100)}%` }} />
                      </div>

                      <button
                        type="button"
                        className="jk-btn jk-btn-secondary jk-btn-full"
                        onClick={() => {
                          setActiveMatchId(m.id);
                          navigateTo("match_details");
                        }}
                      >
                        {isAr ? "فتح الحجز والتسجيل والشات" : "Open Match & Chat"}
                        {isAr ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {screen === "friends" && (
          <FriendsScreen
            currentUserId={user.id}
            myMatches={matches}
            isAr={isAr}
            onOpenPlayer={(id) => setInspectPlayerId(id)}
            onNotify={showToast}
          />
        )}

        {screen === "create" && (
          <div className="jk-screen">
            <div className="jk-screen-header">
              <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={handleBackNavigation}>
                {isAr ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                {isAr ? "رجوع" : "Back"}
              </button>
              <h2 className="jk-screen-title">{isAr ? "إنشاء حجز جديد" : "Create Match"}</h2>
            </div>

            <form className="jk-card" onSubmit={handleCreateMatch}>
              <div className="jk-field">
                <label className="jk-label">{isAr ? "اسم المباراة" : "Match Title"}</label>
                <input className="jk-input" value={mTitle} onChange={(e) => setMTitle(e.target.value)} required />
              </div>

              <div className="jk-field">
                <label className="jk-label">{isAr ? "اختيار الملعب" : "Stadium"}</label>
                <select className="jk-select" value={mVenue} onChange={(e) => setMVenue(e.target.value)}>
                  {venues.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                  <option value="__custom__">{isAr ? "+ إضافة ملعب جديد..." : "+ Custom stadium..."}</option>
                </select>
              </div>

              {mVenue === "__custom__" && (
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "اسم الملعب الجديد" : "New Stadium"}</label>
                  <input
                    className="jk-input"
                    value={customVenue}
                    onChange={(e) => setCustomVenue(e.target.value)}
                    required
                  />
                </div>
              )}

              <div className="jk-row-2">
                <div className="jk-field">
                  <label className="jk-label">{isAr ? `التاريخ (${computedDay})` : `Date (${computedDay})`}</label>
                  <input className="jk-input" type="date" value={mDate} onChange={(e) => setMDate(e.target.value)} required />
                </div>
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "وقت البداية" : "Start Time"}</label>
                  <input className="jk-input" type="time" value={mTime} onChange={(e) => setMTime(e.target.value)} required />
                </div>
              </div>

              <div className="jk-row-2">
                <div className="jk-field">
                  <label className="jk-label">
                    <Coins size={13} style={{ verticalAlign: "middle" }} />{" "}
                    {isAr ? "مبلغ الملعب بالكامل (ج.م)" : "Total Pitch Fee"}
                  </label>
                  <input
                    className="jk-input"
                    type="number"
                    min={0}
                    value={mCost}
                    onChange={(e) => setMCost(e.target.value)}
                    placeholder="240"
                  />
                </div>
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "نصيب كل لاعب تقريبًا" : "Per Player"}</label>
                  <div
                    className="jk-input"
                    style={{ display: "flex", alignItems: "center", fontWeight: 800, color: "var(--accent-bright)" }}
                  >
                    {estPerPlayer} {isAr ? "ج.م" : "EGP"}
                  </div>
                </div>
              </div>

              <div className="jk-row-2">
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "عدد الفريق الأول" : "Home Size"}</label>
                  <input
                    className="jk-input"
                    type="number"
                    min={1}
                    max={30}
                    value={mHomeSize}
                    onChange={(e) => setMHomeSize(e.target.value)}
                    required
                  />
                </div>
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "عدد الفريق الثاني" : "Away Size"}</label>
                  <input
                    className="jk-input"
                    type="number"
                    min={1}
                    max={30}
                    value={mAwaySize}
                    onChange={(e) => setMAwaySize(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="jk-row-2">
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "نوع الحجز" : "Schedule"}</label>
                  <select
                    className="jk-select"
                    value={mRecurring ? "fixed" : "once"}
                    onChange={(e) => setMRecurring(e.target.value === "fixed")}
                  >
                    <option value="fixed">{isAr ? "ثابت أسبوعيًا" : "Fixed Weekly"}</option>
                    <option value="once">{isAr ? "مرة واحدة" : "One-Time"}</option>
                  </select>
                </div>
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "كود دعوة مخصص (اختياري)" : "Custom Code"}</label>
                  <input
                    className="jk-input"
                    value={customToken}
                    onChange={(e) => setCustomToken(e.target.value)}
                    placeholder="ibrahim-7"
                  />
                </div>
              </div>

              <button type="submit" className="jk-btn jk-btn-primary jk-btn-full">
                {isAr ? "تأكيد وإنشاء الحجز" : "Confirm & Create"}
              </button>
            </form>
          </div>
        )}

        {screen === "match_details" && activeMatchId && (
          <MatchDetailsScreen
            matchId={activeMatchId}
            currentUserId={user.id}
            currentUserName={displayName}
            isOwner={isOwner}
            isAr={isAr}
            onBack={handleBackNavigation}
            onOpenMatch={(newId) => { setActiveMatchId(newId); loadUserWorkspace(user); }}
            onOpenPlayer={(id) => setInspectPlayerId(id)}
            onNotify={showToast}
            onRefresh={() => loadUserWorkspace(user)}
          />
        )}

        {screen === "notifications" && (
          <div className="jk-screen">
            <div className="jk-screen-header">
              <h2 className="jk-screen-title">{isAr ? "الإشعارات والتنبيهات" : "Notifications"}</h2>
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="jk-btn jk-btn-secondary jk-btn-sm"
                  onClick={async () => {
                    await getSupabase()?.from("notifications").update({ is_read: true }).eq("user_id", user.id);
                    setNotifications(notifications.map((n) => ({ ...n, is_read: true })));
                  }}
                >
                  {isAr ? "تحديد الكل كمقروء" : "Mark read"}
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <div className="jk-card" style={{ textAlign: "center", padding: "28px" }}>
                <p className="jk-screen-subtitle">{isAr ? "لا توجد إشعارات حاليًا." : "No notifications."}</p>
              </div>
            ) : (
              notifications.map((n) => (
                <div
                  key={n.id}
                  className="jk-card"
                  style={{ borderColor: n.is_read ? "var(--border-color)" : "var(--accent)" }}
                >
                  <div style={{ fontWeight: 800, fontSize: "14px", color: "var(--accent-bright)" }}>
                    {isAr ? n.title_ar : n.title_en}
                  </div>
                  <p style={{ margin: "6px 0 0", fontSize: "13px", color: "var(--text-secondary)" }}>
                    {isAr ? n.body_ar : n.body_en}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {screen === "profile" && (
          <div className="jk-screen">
            <div className="jk-screen-header">
              <h2 className="jk-screen-title">{isAr ? "حسابي والإعدادات" : "Profile & Settings"}</h2>
              <button
                type="button"
                className="jk-badge"
                style={{ border: "none", cursor: "pointer" }}
                onClick={() => navigateTo("version")}
              >
                <Shield size={13} /> v{appVer} · {isAr ? "تفاصيل الإصدار" : "Version"}
              </button>
            </div>

            {/* بطاقة اللاعب + ملخص الإحصائيات */}
            <div className="jk-card">
              <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "14px" }}>
                <UserAvatar name={displayName} avatarUrl={profile?.avatar_url} size={58} />
                <div style={{ flex: 1 }}>
                  <h3 style={{ margin: 0, fontSize: "17px" }}>
                    {displayName} {myStats.motm > 0 ? "👑" : ""}
                  </h3>
                  <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{user.email}</span>
                  <div style={{ display: "flex", gap: "8px", marginTop: "8px", flexWrap: "wrap" }}>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={handleAvatarUpload}
                    />
                    <button
                      type="button"
                      className="jk-btn jk-btn-secondary jk-btn-sm"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      <Camera size={14} /> {isAr ? "تغيير / إضافة صورة" : "Upload Photo"}
                    </button>
                    {profile?.avatar_url && (
                      <button type="button" className="jk-btn jk-btn-danger jk-btn-sm" onClick={handleRemoveAvatar}>
                        <Trash2 size={14} /> {isAr ? "حذف الصورة" : "Remove Photo"}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* ملخص إحصائيات اللاعب */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(3, 1fr)",
                  gap: "8px",
                  marginBottom: isOwner ? "14px" : 0,
                }}
              >
                <div
                  style={{
                    padding: "10px 6px",
                    borderRadius: "12px",
                    background: "var(--bg-primary)",
                    textAlign: "center",
                    border: "1px solid var(--border-color)",
                  }}
                >
                  <div style={{ fontSize: "18px", fontWeight: 900, color: "var(--accent-bright)" }}>
                    {myStats.matches}
                  </div>
                  <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                    {isAr ? "مبارياتي" : "Matches"}
                  </div>
                </div>
                <div
                  style={{
                    padding: "10px 6px",
                    borderRadius: "12px",
                    background: "var(--bg-primary)",
                    textAlign: "center",
                    border: "1px solid var(--border-color)",
                  }}
                >
                  <div style={{ fontSize: "18px", fontWeight: 900, color: "#fbbf24" }}>
                    👑 {myStats.motm}
                  </div>
                  <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                    {isAr ? "رجل المباراة" : "MOTM"}
                  </div>
                </div>
                <div
                  style={{
                    padding: "10px 6px",
                    borderRadius: "12px",
                    background: "var(--bg-primary)",
                    textAlign: "center",
                    border: "1px solid var(--border-color)",
                  }}
                >
                  <div style={{ fontSize: "18px", fontWeight: 900, color: "#34d399" }}>
                    {myStats.commitment}%
                  </div>
                  <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                    {isAr ? "نسبة الالتزام" : "Commitment"}
                  </div>
                </div>
              </div>

              {isOwner && (
                <button type="button" className="jk-btn jk-btn-primary jk-btn-full" onClick={() => navigateTo("owner")}>
                  <Flame size={18} />
                  {isAr ? "فتح لوحة تحكم المالك ومراقبة النشاط" : "Open Owner Console"}
                </button>
              )}
            </div>

            <div className="jk-settings-grid">
              <form
                className="jk-card"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const sb = getSupabase();
                  if (!sb) return;
                  const { error } = await sb
                    .from("profiles")
                    .update({
                      display_name: pName.trim(),
                      position: pPos,
                      phone: pPhone.trim() || null,
                      phone_visible: pPhoneVis,
                    })
                    .eq("id", user.id);
                  if (!error) {
                    showToast(isAr ? "تم حفظ إعدادات الحساب" : "Saved");
                    loadUserWorkspace(user);
                  }
                }}
              >
                <h4 style={{ margin: "0 0 12px" }}>{isAr ? "البيانات الشخصية" : "Personal Info"}</h4>
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "الاسم الظاهر" : "Display Name"}</label>
                  <input className="jk-input" value={pName} onChange={(e) => setPName(e.target.value)} required />
                </div>
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "مركز اللعب المفضل" : "Favorite Position"}</label>
                  <select className="jk-select" value={pPos} onChange={(e) => setPPos(e.target.value)}>
                    <option value="جوكر">جوكر (شامل)</option>
                    <option value="مهاجم">مهاجم</option>
                    <option value="صانع ألعاب">صانع ألعاب / وسط</option>
                    <option value="مدافع">مدافع</option>
                    <option value="حارس مرمى">حارس مرمى</option>
                  </select>
                </div>
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "رقم الهاتف (اختياري)" : "Phone"}</label>
                  <input
                    className="jk-input"
                    value={pPhone}
                    onChange={(e) => setPPhone(e.target.value)}
                    placeholder="01xxxxxxxxx"
                  />
                </div>
                <button type="submit" className="jk-btn jk-btn-secondary jk-btn-full">
                  {isAr ? "حفظ البيانات" : "Save Info"}
                </button>
              </form>

              <div>
                <form className="jk-card" onSubmit={handlePasswordChange}>
                  <h4 style={{ margin: "0 0 10px" }}>
                    <Lock size={15} style={{ verticalAlign: "middle" }} />{" "}
                    {isAr ? "الأمان وتغيير كلمة المرور" : "Security & Password"}
                  </h4>
                  <div className="jk-field">
                    <input
                      className="jk-input"
                      type="password"
                      value={oldPass}
                      onChange={(e) => setOldPass(e.target.value)}
                      placeholder={isAr ? "كلمة المرور القديمة..." : "Current password..."}
                      required
                    />
                  </div>
                  <div className="jk-field">
                    <input
                      className="jk-input"
                      type="password"
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      placeholder={isAr ? "كلمة المرور الجديدة..." : "New password..."}
                      required
                    />
                  </div>
                  <button type="submit" className="jk-btn jk-btn-secondary jk-btn-full">
                    {isAr ? "تحديث كلمة المرور" : "Update Password"}
                  </button>
                </form>

                <div className="jk-card">
                  <div className="jk-list-row">
                    <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <Globe size={17} /> {isAr ? "اللغة" : "Language"}
                    </span>
                    <button
                      type="button"
                      className="jk-btn jk-btn-secondary jk-btn-sm"
                      onClick={async () => {
                        const next = isAr ? "en" : "ar";
                        setLang(next);
                        localStorage.setItem("jk-lang", next);
                        await getSupabase()?.from("profiles").update({ preferred_language: next }).eq("id", user.id);
                      }}
                    >
                      {isAr ? "العربية (EN)" : "English (AR)"}
                    </button>
                  </div>

                  <div className="jk-list-row">
                    <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      {theme === "dark" ? <Moon size={17} /> : <Sun size={17} />}
                      {isAr ? "المظهر" : "Theme"}
                    </span>
                    <button
                      type="button"
                      className="jk-btn jk-btn-secondary jk-btn-sm"
                      onClick={async () => {
                        const next = theme === "dark" ? "light" : "dark";
                        setTheme(next);
                        localStorage.setItem("jk-theme", next);
                        await getSupabase()?.from("profiles").update({ theme: next }).eq("id", user.id);
                      }}
                    >
                      {theme === "dark" ? (isAr ? "داكن" : "Dark") : isAr ? "فاتح" : "Light"}
                    </button>
                  </div>

                  <button
                    type="button"
                    className="jk-btn jk-btn-secondary jk-btn-full"
                    style={{ marginTop: "6px" }}
                    onClick={() => navigateTo("version")}
                  >
                    <RefreshCw size={15} /> {isAr ? `إصدار التطبيق وسجل التحديثات (v${appVer})` : `App Version (v${appVer})`}
                  </button>

                  <button
                    type="button"
                    className="jk-btn jk-btn-secondary jk-btn-full"
                    style={{ marginTop: "8px" }}
                    onClick={() => setLegalOpen(true)}
                  >
                    <FileText size={15} /> {isAr ? "سياسة الخصوصية وشروط الاستخدام" : "Privacy & Terms"}
                  </button>
                </div>
              </div>
            </div>

            <div className="jk-founder-card">
              <img src="/founder-ibrahim.jpg" alt="Ibrahim Sobhy" className="jk-founder-avatar" />
              <div>
                <div style={{ fontSize: "14px", fontWeight: 800 }}>Ibrahim Sobhy · إبراهيم صبحي</div>
                <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "2px" }}>
                  {isAr
                    ? "مؤسس ومالك منصة JOKR KORA لتنظيم مباريات كرة القدم."
                    : "Founder & Owner of JOKR KORA Football Match Manager."}
                </div>
              </div>
            </div>

            <button
              type="button"
              className="jk-btn jk-btn-secondary jk-btn-full"
              onClick={async () => {
                await getSupabase()?.auth.signOut();
              }}
            >
              <LogOut size={17} /> {isAr ? "تسجيل الخروج" : "Sign Out"}
            </button>
          </div>
        )}

        {screen === "version" && (
          <AppVersionScreen isAr={isAr} onBack={handleBackNavigation} onNotify={showToast} />
        )}

        {screen === "owner" && isOwner && (
          <OwnerConsoleScreen isAr={isAr} onBack={handleBackNavigation} onNotify={showToast} />
        )}
      </div>

      <nav className="jk-bottom-nav">
        <button
          type="button"
          className={`jk-nav-item ${screen === "home" || screen === "match_details" ? "active" : ""}`}
          onClick={() => navigateTo("home")}
        >
          <Home size={20} />
          <span>{isAr ? "الرئيسية" : "Home"}</span>
        </button>
        <button
          type="button"
          className={`jk-nav-item ${screen === "friends" ? "active" : ""}`}
          onClick={() => navigateTo("friends")}
        >
          <Users size={20} />
          <span>{isAr ? "أصدقائي" : "Friends"}</span>
        </button>
        <button
          type="button"
          className={`jk-nav-item ${screen === "notifications" ? "active" : ""}`}
          onClick={() => navigateTo("notifications")}
        >
          <Bell size={20} />
          {unreadCount > 0 && <span className="jk-nav-dot" />}
          <span>{isAr ? "الإشعارات" : "Alerts"}</span>
        </button>
        <button
          type="button"
          className={`jk-nav-item ${
            screen === "profile" || screen === "owner" || screen === "version" ? "active" : ""
          }`}
          onClick={() => navigateTo("profile")}
        >
          <User size={20} />
          <span>{isAr ? "حسابي" : "Profile"}</span>
        </button>
      </nav>
    </main>
  );
}
