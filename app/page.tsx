"use client";

import { useEffect, useRef, useState } from "react";
import { registerPlugin } from "@capacitor/core";
import {
  ArrowLeft,
  ArrowRight,
  Banknote,
  Ban,
  Bell,
  CalendarDays,
  Camera,
  Clock3,
  Download,
  FileText,
  Home as HomeIcon,
  KeyRound,
  Languages,
  Lock,
  LogOut,
  Moon,
  RefreshCw,
  Repeat,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  User,
  Users,
  Volleyball,
} from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import AppVersionScreen from "./AppVersionScreen";
import AuthScreen from "./AuthScreen";
import CenterFeedback from "./CenterFeedback";
import FriendsScreen from "./FriendsScreen";
import LegalModal from "./LegalModal";
import MatchDetailsScreen from "./MatchDetailsScreen";
import OwnerConsoleScreen from "./OwnerConsoleScreen";
import PlayerProfileModal from "./PlayerProfileModal";
import { getRealInstalledVersion } from "./UpdateChecker";

const CapApp = registerPlugin<any>("App");

type ScreenName =
  | "home"
  | "create"
  | "friends"
  | "notifications"
  | "profile"
  | "match_details"
  | "owner"
  | "version";

function UserAvatar({
  name,
  avatarUrl,
  size = 32,
}: {
  name: string;
  avatarUrl?: string | null;
  size?: number;
}) {
  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        className="jk-initials-avatar"
        style={{ width: `${size}px`, height: `${size}px` }}
      />
    );
  }
  const letter = (name || "U").trim().charAt(0).toUpperCase();
  return (
    <span
      className="jk-initials-avatar"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        fontSize: `${Math.round(size * 0.44)}px`,
      }}
    >
      {letter}
    </span>
  );
}

export default function AppShell() {
  const [lang, setLang] = useState("ar");
  const [theme, setTheme] = useState("dark");
  const [initializing, setInitializing] = useState(true);
  const [sessionUser, setSessionUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [appVersion, setAppVersion] = useState("1.3.0");

  const [screen, setScreen] = useState<ScreenName>("home");
  const [selectedMatchId, setSelectedMatchId] = useState<string | null>(null);
  const [inspectPlayerId, setInspectPlayerId] = useState<string | null>(null);
  const [pendingInviteMatch, setPendingInviteMatch] = useState<any>(null);
  const [showLegal, setShowLegal] = useState(false);
  const [latestApkUrl, setLatestApkUrl] = useState(
    "https://github.com/SEIbrahimSobhi/JOKR-KORA/releases/latest/download/app-debug.apk"
  );

  const [matches, setMatches] = useState<any[]>([]);
  const [venues, setVenues] = useState<string[]>(["ملعب أبو قلب", "ملعب الجديد"]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [inviteCode, setInviteCode] = useState("");
  const [toast, setToast] = useState("");

  // حقول إنشاء الحجز
  const [title, setTitle] = useState("ماتش الخميس");
  const [venue, setVenue] = useState("ملعب أبو قلب");
  const [customVenue, setCustomVenue] = useState("");
  const [customInviteCode, setCustomInviteCode] = useState("");
  const [totalCost, setTotalCost] = useState("300");
  const [date, setDate] = useState("2026-12-10");
  const [time, setTime] = useState("19:00");
  const [isRecurring, setIsRecurring] = useState(true);
  const [homeSize, setHomeSize] = useState("6");
  const [awaySize, setAwaySize] = useState("6");
  const [visibility, setVisibility] = useState("organizer_only");
  const [autoPromote, setAutoPromote] = useState(true);

  // حقول الحساب والأمان
  const [editName, setEditName] = useState("");
  const [editPosition, setEditPosition] = useState("جوكر");
  const [editPhone, setEditPhone] = useState("");
  const [phoneVisible, setPhoneVisible] = useState(false);
  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const avatarInputRef = useRef<HTMLInputElement | null>(null);

  // مكدس سجل الشاشات الحقيقي (History Stack) لإيماءات وزر الرجوع في الأندرويد
  const historyStackRef = useRef<ScreenName[]>(["home"]);
  const showLegalRef = useRef<boolean>(false);
  const inspectPlayerRef = useRef<string | null>(null);
  const isArRef = useRef<boolean>(true);
  const lastBackPressRef = useRef<number>(0);

  const isAr = lang === "ar";
  const isOwner = profile?.role === "owner";
  const unreadNotifs = notifications.filter((n) => !n.is_read).length;

  useEffect(() => {
    showLegalRef.current = showLegal;
  }, [showLegal]);

  useEffect(() => {
    inspectPlayerRef.current = inspectPlayerId;
  }, [inspectPlayerId]);

  useEffect(() => {
    isArRef.current = isAr;
  }, [isAr]);

  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(""), 2300);
  }

  function pushScreen(next: ScreenName) {
    const stack = historyStackRef.current;
    if (stack[stack.length - 1] !== next) {
      stack.push(next);
      if (typeof window !== "undefined") {
        window.history.pushState({ jkScreen: next }, "");
      }
    }
    setScreen(next);
  }

  function goBackOneStep() {
    if (inspectPlayerRef.current) {
      setInspectPlayerId(null);
      return;
    }
    if (showLegalRef.current) {
      setShowLegal(false);
      return;
    }

    const stack = historyStackRef.current;
    if (stack.length > 1) {
      stack.pop();
      const prev = stack[stack.length - 1] || "home";
      if (prev !== "match_details") setSelectedMatchId(null);
      setScreen(prev);
      return;
    }

    const now = Date.now();
    if (now - lastBackPressRef.current < 2000) {
      CapApp?.exitApp?.();
    } else {
      lastBackPressRef.current = now;
      showToast(
        isArRef.current
          ? "اضغط رجوع مرة أخرى للخروج من التطبيق"
          : "Press back again to exit"
      );
    }
  }

  // ربط إيماءات السحب للخلف وزر الرجوع في الأندرويد والمتصفح
  useEffect(() => {
    if (typeof window === "undefined") return;

    window.history.replaceState({ jkScreen: "home" }, "");

    const onPopState = () => {
      goBackOneStep();
    };
    window.addEventListener("popstate", onPopState);

    let listenerHandle: any = null;
    if (CapApp?.addListener) {
      CapApp.addListener("backButton", () => {
        goBackOneStep();
      })
        .then((h: any) => {
          listenerHandle = h;
        })
        .catch(() => {});
    }

    return () => {
      window.removeEventListener("popstate", onPopState);
      listenerHandle?.remove?.();
    };
  }, []);

  async function openInviteTokenDirectly(token: string) {
    const sb = getSupabase();
    if (!sb || !token) return;
    const { data } = await sb.rpc("claim_match_invite", { p_token: token.trim() });
    const found = Array.isArray(data) ? data[0] : data;
    if (found?.id) {
      localStorage.removeItem("jk-pending-invite");
      setPendingInviteMatch(null);
      setSelectedMatchId(found.id);
      pushScreen("match_details");
    }
  }

  async function loadUserData(user: any) {
    const sb = getSupabase();
    if (!sb || !user) return;

    const [profRes, venueRes, matchRes, notifRes] = await Promise.all([
      sb.from("profiles").select("*").eq("id", user.id).maybeSingle(),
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
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(25),
    ]);

    if (profRes.data) {
      setProfile(profRes.data);
      setEditName(profRes.data.display_name || "");
      setEditPosition(profRes.data.position || "جوكر");
      setEditPhone(profRes.data.phone || "");
      setPhoneVisible(Boolean(profRes.data.phone_visible));
      if (profRes.data.preferred_language) setLang(profRes.data.preferred_language);
      if (profRes.data.theme) setTheme(profRes.data.theme);
    }

    if (venueRes.data && venueRes.data.length > 0) {
      setVenues(
        Array.from(
          new Set([
            "ملعب أبو قلب",
            "ملعب الجديد",
            ...venueRes.data.map((v: any) => v.name),
          ])
        )
      );
    }

    if (matchRes.data) setMatches(matchRes.data);
    if (notifRes.data) setNotifications(notifRes.data);

    const savedInvite = localStorage.getItem("jk-pending-invite");
    if (savedInvite) {
      await openInviteTokenDirectly(savedInvite);
    }
  }

  useEffect(() => {
    const savedLang = localStorage.getItem("jk-lang");
    const savedTheme = localStorage.getItem("jk-theme");
    if (savedLang) setLang(savedLang);
    if (savedTheme) setTheme(savedTheme);

    getRealInstalledVersion().then((info) => setAppVersion(info.version));

    const sb = getSupabase();

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const urlInvite = params.get("invite") || params.get("code");
      if (urlInvite) {
        const cleanToken = urlInvite.trim();
        localStorage.setItem("jk-pending-invite", cleanToken);

        const isNative = Boolean((window as any).Capacitor?.isNativePlatform?.());
        if (!isNative) {
          window.location.href = `jokrkora://invite?code=${encodeURIComponent(cleanToken)}`;
        }

        sb?.rpc("claim_match_invite", { p_token: cleanToken }).then(({ data }) => {
          const found = Array.isArray(data) ? data[0] : data;
          if (found) setPendingInviteMatch(found);
        });
      }
    }

    sb?.from("app_releases")
      .select("download_url")
      .eq("active", true)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle()
      .then(({ data }) => {
        if (data?.download_url) {
          const fixedUrl = data.download_url.startsWith("/")
            ? `https://github.com/SEIbrahimSobhi/JOKR-KORA${data.download_url}`
            : data.download_url;
          setLatestApkUrl(fixedUrl);
        }
      });

    if (!sb) {
      setInitializing(false);
      return;
    }

    sb.auth.getSession().then(async ({ data: { session } }) => {
      const u = session?.user ?? null;
      setSessionUser(u);
      if (u) await loadUserData(u);
      setInitializing(false);
    });

    const { data: listener } = sb.auth.onAuthStateChange(async (_event, session) => {
      const u = session?.user ?? null;
      setSessionUser(u);
      if (u) {
        await loadUserData(u);
      } else {
        setProfile(null);
        setMatches([]);
        setNotifications([]);
        historyStackRef.current = ["home"];
        setScreen("home");
      }
    });

    return () => {
      listener.subscription.unsubscribe();
    };
  }, []);

  async function handleAvatarUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const sb = getSupabase();
    if (!file || !sb || !sessionUser) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const canvas = document.createElement("canvas");
        const maxSide = 220;
        const scale = Math.min(maxSide / img.width, maxSide / img.height, 1);
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.82);

        const { error } = await sb
          .from("profiles")
          .update({ avatar_url: dataUrl })
          .eq("id", sessionUser.id);

        if (!error) {
          showToast(isAr ? "تم تحديث صورتك الشخصية" : "Photo updated");
          loadUserData(sessionUser);
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  }

  async function handleRemoveAvatar() {
    const sb = getSupabase();
    if (!sb || !sessionUser) return;
    await sb.from("profiles").update({ avatar_url: null }).eq("id", sessionUser.id);
    showToast(isAr ? "تم حذف الصورة الشخصية" : "Photo removed");
    loadUserData(sessionUser);
  }

  async function handleCreateMatch(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb || !sessionUser) return;

    const finalVenue = venue === "__custom__" ? customVenue.trim() : venue;
    if (!finalVenue) {
      showToast(isAr ? "اكتب اسم الملعب" : "Enter stadium name");
      return;
    }

    if (venue === "__custom__") {
      await sb.from("venues").insert({ name: finalVenue, created_by: sessionUser.id });
    }

    const startsAt = new Date(`${date}T${time}:00`);
    if (Number.isNaN(startsAt.getTime()) || startsAt.getTime() <= Date.now()) {
      showToast(isAr ? "اختر موعدًا في المستقبل" : "Choose a future date");
      return;
    }

    const dayName = startsAt.toLocaleDateString("ar-EG", { weekday: "long" });
    const insertPayload: any = {
      organizer_id: sessionUser.id,
      title: title.trim(),
      venue_name: finalVenue,
      starts_at: startsAt.toISOString(),
      day_of_week: dayName,
      is_recurring: isRecurring,
      total_cost: Number(totalCost) || 0,
      home_team_size: Number(homeSize),
      away_team_size: Number(awaySize),
      visibility,
      waitlist_auto_promote: autoPromote,
      registration_deadline: new Date(startsAt.getTime() - 30 * 60 * 1000).toISOString(),
    };

    if (customInviteCode.trim()) {
      insertPayload.invite_token = customInviteCode.trim();
    }

    const { data, error } = await sb
      .from("matches")
      .insert(insertPayload)
      .select("id")
      .single();

    if (error) {
      showToast(error.message);
      return;
    }

    showToast(isAr ? "تم إنشاء الحجز بنجاح!" : "Match created!");
    setCustomInviteCode("");
    await loadUserData(sessionUser);
    if (data?.id) {
      setSelectedMatchId(data.id);
      pushScreen("match_details");
    } else {
      pushScreen("home");
    }
  }

  async function handleJoinByCode(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb || !inviteCode.trim()) return;

    let raw = inviteCode.trim();
    if (raw.includes("invite=")) raw = raw.split("invite=")[1].split("&")[0];
    if (raw.includes("code=")) raw = raw.split("code=")[1].split("&")[0];

    const { data, error } = await sb.rpc("claim_match_invite", { p_token: raw });
    const found = Array.isArray(data) ? data[0] : data;
    if (error || !found) {
      showToast(isAr ? "رابط أو كود الدعوة غير صحيح" : "Invalid invite");
      return;
    }

    setInviteCode("");
    await loadUserData(sessionUser);
    setSelectedMatchId(found.id);
    pushScreen("match_details");
  }

  async function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb || !sessionUser?.email) return;

    if (!oldPassword) {
      showToast(isAr ? "اكتب كلمة المرور القديمة أولًا" : "Enter old password");
      return;
    }
    if (newPassword.length < 6) {
      showToast(isAr ? "كلمة المرور الجديدة 6 أحرف على الأقل" : "Min 6 chars");
      return;
    }

    const { error: verifyErr } = await sb.auth.signInWithPassword({
      email: sessionUser.email,
      password: oldPassword,
    });

    if (verifyErr) {
      showToast(isAr ? "كلمة المرور القديمة غير صحيحة!" : "Incorrect old password!");
      return;
    }

    const { error } = await sb.auth.updateUser({ password: newPassword });
    if (error) {
      showToast(error.message);
      return;
    }
    setOldPassword("");
    setNewPassword("");
    showToast(isAr ? "تم تغيير كلمة المرور بنجاح" : "Password updated");
  }

  if (initializing) {
    return (
      <main className={theme === "light" ? "jk-app light" : "jk-app"} dir={isAr ? "rtl" : "ltr"}>
        <div style={{ margin: "auto", textAlign: "center" }}>
          <Volleyball size={44} color="#10b981" />
          <p style={{ marginTop: "10px", fontWeight: 700 }}>JOKR KORA</p>
        </div>
      </main>
    );
  }

  if (
    sessionUser &&
    (profile?.account_status === "banned" || profile?.account_status === "suspended")
  ) {
    return (
      <main className="jk-app" dir={isAr ? "rtl" : "ltr"}>
        <div className="jk-screen" style={{ margin: "auto", maxWidth: "440px" }}>
          <div className="jk-card" style={{ borderColor: "var(--danger)", textAlign: "center", padding: "28px 20px" }}>
            <Ban size={44} color="#ef4444" style={{ marginBottom: "10px" }} />
            <h2 style={{ margin: "0 0 8px" }}>
              {profile.account_status === "banned"
                ? isAr
                  ? "تم حظر حسابك نهائيًا"
                  : "Account Banned"
                : isAr
                ? "تم إيقاف حسابك مؤقتًا"
                : "Account Suspended"}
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

  if (!sessionUser) {
    return (
      <main className={theme === "light" ? "jk-app light" : "jk-app"} dir={isAr ? "rtl" : "ltr"}>
        <CenterFeedback message={toast} onClose={() => setToast("")} />

        {pendingInviteMatch && (
          <div style={{ maxWidth: "460px", margin: "16px auto 0", padding: "0 16px" }}>
            <div className="jk-hero-banner" style={{ marginBottom: 0 }}>
              <span className="jk-badge">{isAr ? "دعوة خاصة لمباراة" : "Private Match Invite"}</span>
              <h3 style={{ margin: "8px 0 4px" }}>{pendingInviteMatch.title}</h3>
              <p className="jk-screen-subtitle" style={{ marginBottom: "12px" }}>
                {pendingInviteMatch.venue_name} ·{" "}
                {isAr
                  ? "حمّل التطبيق الآن، وبعد الدخول سيُفتح الحجز تلقائيًا"
                  : "Download the app now; after login the match opens automatically"}
              </p>
              <a
                href={latestApkUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="jk-btn jk-btn-primary jk-btn-full"
                style={{ textDecoration: "none" }}
              >
                <Download size={16} /> {isAr ? "تحميل تطبيق JOKR KORA (APK)" : "Download App (APK)"}
              </a>
            </div>
          </div>
        )}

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
            getSupabase()?.auth.getUser().then(({ data }) => {
              if (data.user) {
                setSessionUser(data.user);
                loadUserData(data.user);
              }
            });
          }}
          onNotify={showToast}
        />
      </main>
    );
  }

  const displayName = profile?.display_name || sessionUser.email?.split("@")[0] || "لاعب";
  const selectedDayPreview = date
    ? new Date(`${date}T12:00:00`).toLocaleDateString(isAr ? "ar-EG" : "en-US", { weekday: "long" })
    : "";
  const previewTotalPlayers = Math.max(1, Number(homeSize || 6) + Number(awaySize || 6));
  const previewPerPlayer = Number(totalCost) > 0 ? Math.ceil(Number(totalCost) / previewTotalPlayers) : 0;

  return (
    <main className={theme === "light" ? "jk-app light" : "jk-app"} dir={isAr ? "rtl" : "ltr"}>
      <header className="jk-appbar">
        <div
          className="jk-brand"
          onClick={() => pushScreen("home")}
          style={{ cursor: "pointer" }}
        >
          <div className="jk-brand-icon">
            <Volleyball size={22} />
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
                  pushScreen("version");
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
                v{appVersion}
              </button>
            </div>
            <span className="jk-brand-sub">
              {isOwner
                ? isAr
                  ? "حساب المالك · إبراهيم صبحي"
                  : "Owner · Ibrahim Sobhy"
                : isAr
                ? "إدارة المباريات والفرق"
                : "Match & Squad Manager"}
            </span>
          </div>
        </div>

        <button type="button" className="jk-user-pill" onClick={() => pushScreen("profile")}>
          <UserAvatar name={displayName} avatarUrl={profile?.avatar_url} size={28} />
          <span>{displayName}</span>
        </button>
      </header>

      {/* رسالة التأكيد المتحركة في منتصف الشاشة */}
      <CenterFeedback message={toast} onClose={() => setToast("")} />

      {/* نافذة بطاقة اللاعب */}
      {inspectPlayerId && (
        <PlayerProfileModal
          userId={inspectPlayerId}
          currentUserId={sessionUser.id}
          isAr={isAr}
          onClose={() => setInspectPlayerId(null)}
          onNotify={showToast}
        />
      )}

      {showLegal && <LegalModal isAr={isAr} onClose={() => setShowLegal(false)} />}

      <div className="jk-shell-body">
        <aside className="jk-side-nav">
          <button
            type="button"
            className={`jk-side-btn ${screen === "home" || screen === "match_details" ? "active" : ""}`}
            onClick={() => pushScreen("home")}
          >
            <HomeIcon size={18} />
            <span>{isAr ? "الرئيسية" : "Home"}</span>
          </button>

          <button
            type="button"
            className={`jk-side-btn ${screen === "friends" ? "active" : ""}`}
            onClick={() => pushScreen("friends")}
          >
            <Users size={18} />
            <span>{isAr ? "أصدقائي" : "Friends"}</span>
          </button>

          <button
            type="button"
            className={`jk-side-btn ${screen === "notifications" ? "active" : ""}`}
            onClick={() => pushScreen("notifications")}
          >
            <Bell size={18} />
            <span>
              {isAr ? "الإشعارات" : "Notifications"} {unreadNotifs > 0 ? `(${unreadNotifs})` : ""}
            </span>
          </button>

          <button
            type="button"
            className={`jk-side-btn ${
              screen === "profile" || screen === "owner" || screen === "version" ? "active" : ""
            }`}
            onClick={() => pushScreen("profile")}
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

              <form onSubmit={handleJoinByCode} style={{ display: "flex", gap: "8px" }}>
                <input
                  className="jk-input"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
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
              <button
                type="button"
                className="jk-btn jk-btn-primary jk-btn-sm"
                onClick={() => pushScreen("create")}
              >
                + {isAr ? "حجز جديد" : "New Match"}
              </button>
            </div>

            {matches.length === 0 ? (
              <div className="jk-card" style={{ textAlign: "center", padding: "28px 16px" }}>
                <p className="jk-screen-subtitle" style={{ marginBottom: "14px" }}>
                  {isAr
                    ? "لا توجد حجوزات خاصة بك حاليًا. أنشئ حجزًا أو الصق رابط الدعوة."
                    : "No bookings yet."}
                </p>
                <button
                  type="button"
                  className="jk-btn jk-btn-primary"
                  onClick={() => pushScreen("create")}
                >
                  {isAr ? "إنشاء حجز الآن" : "Create Match"}
                </button>
              </div>
            ) : (
              <div className="jk-matches-grid">
                {matches.map((m) => {
                  const capacity = m.home_team_size + m.away_team_size;
                  const joined = m.participants?.[0]?.count || 0;
                  const d = new Date(m.starts_at);
                  const dayTxt =
                    m.day_of_week ||
                    d.toLocaleDateString(isAr ? "ar-EG" : "en-US", { weekday: "long" });

                  return (
                    <div key={m.id} className="jk-match-card" style={{ marginBottom: 0 }}>
                      <div className="jk-match-top">
                        <span className={`jk-badge ${m.status !== "open" ? "full" : ""}`}>
                          {m.status === "open"
                            ? isAr
                              ? "مفتوح"
                              : "Open"
                            : isAr
                            ? "مغلق"
                            : "Closed"}
                        </span>
                        <span className="jk-badge">
                          <Repeat size={11} />{" "}
                          {m.is_recurring ? (isAr ? `ثابت · ${dayTxt}` : "Fixed") : dayTxt}
                        </span>
                      </div>

                      <h4 className="jk-match-title">{m.title}</h4>

                      <div className="jk-meta-row">
                        <span className="jk-meta-item">
                          <Volleyball size={14} color="#10b981" /> {m.venue_name}
                        </span>
                        <span className="jk-meta-item">
                          <CalendarDays size={14} /> {d.toLocaleDateString("en-CA")}
                        </span>
                        <span className="jk-meta-item">
                          <Clock3 size={14} />{" "}
                          {d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })}
                        </span>
                      </div>

                      <div style={{ display: "flex", justifyContent: "space-between", fontSize: "12px" }}>
                        <span>
                          {joined} / {capacity} {isAr ? "لاعب" : "players"}
                        </span>
                        <b>{Math.round((joined / capacity) * 100)}%</b>
                      </div>
                      <div className="jk-progress-bar">
                        <div
                          className="jk-progress-fill"
                          style={{ width: `${Math.min(100, (joined / capacity) * 100)}%` }}
                        />
                      </div>

                      <button
                        type="button"
                        className="jk-btn jk-btn-secondary jk-btn-full"
                        onClick={() => {
                          setSelectedMatchId(m.id);
                          pushScreen("match_details");
                        }}
                      >
                        {isAr ? "فتح الحجز والتسجيل والشات" : "Open Match & Chat"}
                        {isAr ? <ArrowLeft size={16} /> : <ArrowRight size={16} />}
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
            currentUserId={sessionUser.id}
            myMatches={matches}
            isAr={isAr}
            onOpenPlayer={(uid) => setInspectPlayerId(uid)}
            onNotify={showToast}
          />
        )}

        {screen === "create" && (
          <div className="jk-screen">
            <div className="jk-screen-header">
              <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={goBackOneStep}>
                {isAr ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}
                {isAr ? "رجوع" : "Back"}
              </button>
              <h2 className="jk-screen-title">{isAr ? "إنشاء حجز جديد" : "Create Match"}</h2>
            </div>

            <form className="jk-card" onSubmit={handleCreateMatch}>
              <div className="jk-field">
                <label className="jk-label">{isAr ? "اسم المباراة" : "Match Title"}</label>
                <input className="jk-input" value={title} onChange={(e) => setTitle(e.target.value)} required />
              </div>

              <div className="jk-field">
                <label className="jk-label">{isAr ? "اختيار الملعب" : "Stadium"}</label>
                <select className="jk-select" value={venue} onChange={(e) => setVenue(e.target.value)}>
                  {venues.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                  <option value="__custom__">{isAr ? "+ إضافة ملعب جديد..." : "+ Custom stadium..."}</option>
                </select>
              </div>

              {venue === "__custom__" && (
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "اسم الملعب الجديد" : "New Stadium"}</label>
                  <input className="jk-input" value={customVenue} onChange={(e) => setCustomVenue(e.target.value)} required />
                </div>
              )}

              <div className="jk-row-2">
                <div className="jk-field">
                  <label className="jk-label">
                    {isAr ? `التاريخ (${selectedDayPreview})` : `Date (${selectedDayPreview})`}
                  </label>
                  <input className="jk-input" type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
                </div>
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "وقت البداية" : "Start Time"}</label>
                  <input className="jk-input" type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
                </div>
              </div>

              <div className="jk-row-2">
                <div className="jk-field">
                  <label className="jk-label">
                    <Banknote size={13} style={{ verticalAlign: "middle" }} />{" "}
                    {isAr ? "مبلغ الملعب بالكامل (ج.م)" : "Total Pitch Fee"}
                  </label>
                  <input
                    className="jk-input"
                    type="number"
                    min={0}
                    value={totalCost}
                    onChange={(e) => setTotalCost(e.target.value)}
                    placeholder="300"
                  />
                </div>
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "نصيب كل لاعب تقريبًا" : "Per Player"}</label>
                  <div
                    className="jk-input"
                    style={{ display: "flex", alignItems: "center", fontWeight: 800, color: "var(--accent-bright)" }}
                  >
                    {previewPerPlayer} {isAr ? "ج.م" : "EGP"}
                  </div>
                </div>
              </div>

              <div className="jk-row-2">
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "عدد الفريق الأول" : "Home Size"}</label>
                  <input className="jk-input" type="number" min={1} max={30} value={homeSize} onChange={(e) => setHomeSize(e.target.value)} required />
                </div>
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "عدد الفريق الثاني" : "Away Size"}</label>
                  <input className="jk-input" type="number" min={1} max={30} value={awaySize} onChange={(e) => setAwaySize(e.target.value)} required />
                </div>
              </div>

              <div className="jk-row-2">
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "نوع الحجز" : "Schedule"}</label>
                  <select
                    className="jk-select"
                    value={isRecurring ? "fixed" : "once"}
                    onChange={(e) => setIsRecurring(e.target.value === "fixed")}
                  >
                    <option value="fixed">{isAr ? "ثابت أسبوعيًا" : "Fixed Weekly"}</option>
                    <option value="once">{isAr ? "مرة واحدة" : "One-Time"}</option>
                  </select>
                </div>
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "كود دعوة مخصص (اختياري)" : "Custom Code"}</label>
                  <input
                    className="jk-input"
                    value={customInviteCode}
                    onChange={(e) => setCustomInviteCode(e.target.value)}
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

        {screen === "match_details" && selectedMatchId && (
          <MatchDetailsScreen
            matchId={selectedMatchId}
            currentUserId={sessionUser.id}
            currentUserName={displayName}
            isOwner={isOwner}
            isAr={isAr}
            onBack={goBackOneStep}
            onOpenPlayer={(uid) => setInspectPlayerId(uid)}
            onNotify={showToast}
            onRefresh={() => loadUserData(sessionUser)}
          />
        )}

        {screen === "notifications" && (
          <div className="jk-screen">
            <div className="jk-screen-header">
              <h2 className="jk-screen-title">{isAr ? "الإشعارات والتنبيهات" : "Notifications"}</h2>
              {unreadNotifs > 0 && (
                <button
                  type="button"
                  className="jk-btn jk-btn-secondary jk-btn-sm"
                  onClick={async () => {
                    await getSupabase()
                      ?.from("notifications")
                      .update({ is_read: true })
                      .eq("user_id", sessionUser.id);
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
                  style={{ borderColor: !n.is_read ? "var(--accent)" : "var(--border-color)" }}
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
                onClick={() => pushScreen("version")}
              >
                <Smartphone size={13} /> v{appVersion} · {isAr ? "تفاصيل الإصدار" : "Version"}
              </button>
            </div>

            <div className="jk-card">
              <div style={{ display: "flex", alignItems: "center", gap: "14px", marginBottom: "14px" }}>
                <UserAvatar name={displayName} avatarUrl={profile?.avatar_url} size={58} />
                <div style={{ flex: 1 }}>
                  <h3 style={{ margin: 0, fontSize: "17px" }}>{displayName}</h3>
                  <span style={{ fontSize: "12px", color: "var(--text-secondary)" }}>{sessionUser.email}</span>
                  <div style={{ display: "flex", gap: "8px", marginTop: "8px", flexWrap: "wrap" }}>
                    <input
                      ref={avatarInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: "none" }}
                      onChange={handleAvatarUpload}
                    />
                    <button
                      type="button"
                      className="jk-btn jk-btn-secondary jk-btn-sm"
                      onClick={() => avatarInputRef.current?.click()}
                    >
                      <Camera size={14} /> {isAr ? "تغيير / إضافة صورة" : "Upload Photo"}
                    </button>
                    {profile?.avatar_url && (
                      <button
                        type="button"
                        className="jk-btn jk-btn-danger jk-btn-sm"
                        onClick={handleRemoveAvatar}
                      >
                        <Trash2 size={14} /> {isAr ? "حذف الصورة" : "Remove Photo"}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {isOwner && (
                <button
                  type="button"
                  className="jk-btn jk-btn-primary jk-btn-full"
                  onClick={() => pushScreen("owner")}
                >
                  <ShieldCheck size={18} />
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
                  const { error } = await sb!
                    .from("profiles")
                    .update({
                      display_name: editName.trim(),
                      position: editPosition,
                      phone: editPhone.trim() || null,
                      phone_visible: phoneVisible,
                    })
                    .eq("id", sessionUser.id);
                  if (!error) {
                    showToast(isAr ? "تم حفظ إعدادات الحساب" : "Saved");
                    loadUserData(sessionUser);
                  }
                }}
              >
                <h4 style={{ margin: "0 0 12px" }}>{isAr ? "البيانات الشخصية" : "Personal Info"}</h4>
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "الاسم الظاهر" : "Display Name"}</label>
                  <input className="jk-input" value={editName} onChange={(e) => setEditName(e.target.value)} required />
                </div>
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "مركز اللعب المفضل" : "Favorite Position"}</label>
                  <select className="jk-select" value={editPosition} onChange={(e) => setEditPosition(e.target.value)}>
                    <option value="جوكر">جوكر (شامل)</option>
                    <option value="مهاجم">مهاجم</option>
                    <option value="صانع ألعاب">صانع ألعاب / وسط</option>
                    <option value="مدافع">مدافع</option>
                    <option value="حارس مرمى">حارس مرمى</option>
                  </select>
                </div>
                <div className="jk-field">
                  <label className="jk-label">{isAr ? "رقم الهاتف (اختياري)" : "Phone"}</label>
                  <input className="jk-input" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="01xxxxxxxxx" />
                </div>
                <button type="submit" className="jk-btn jk-btn-secondary jk-btn-full">
                  {isAr ? "حفظ البيانات" : "Save Info"}
                </button>
              </form>

              <div>
                <form className="jk-card" onSubmit={handleChangePassword}>
                  <h4 style={{ margin: "0 0 10px" }}>
                    <Lock size={15} style={{ verticalAlign: "middle" }} />{" "}
                    {isAr ? "الأمان وتغيير كلمة المرور" : "Security & Password"}
                  </h4>
                  <div className="jk-field">
                    <input
                      className="jk-input"
                      type="password"
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      placeholder={isAr ? "كلمة المرور القديمة..." : "Current password..."}
                      required
                    />
                  </div>
                  <div className="jk-field">
                    <input
                      className="jk-input"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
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
                      <Languages size={17} /> {isAr ? "اللغة" : "Language"}
                    </span>
                    <button
                      type="button"
                      className="jk-btn jk-btn-secondary jk-btn-sm"
                      onClick={async () => {
                        const next = isAr ? "en" : "ar";
                        setLang(next);
                        localStorage.setItem("jk-lang", next);
                        await getSupabase()?.from("profiles").update({ preferred_language: next }).eq("id", sessionUser.id);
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
                        await getSupabase()?.from("profiles").update({ theme: next }).eq("id", sessionUser.id);
                      }}
                    >
                      {theme === "dark" ? (isAr ? "داكن" : "Dark") : isAr ? "فاتح" : "Light"}
                    </button>
                  </div>

                  <button
                    type="button"
                    className="jk-btn jk-btn-secondary jk-btn-full"
                    style={{ marginTop: "6px" }}
                    onClick={() => pushScreen("version")}
                  >
                    <RefreshCw size={15} />{" "}
                    {isAr
                      ? `إصدار التطبيق وسجل التحديثات (v${appVersion})`
                      : `App Version (v${appVersion})`}
                  </button>

                  <button
                    type="button"
                    className="jk-btn jk-btn-secondary jk-btn-full"
                    style={{ marginTop: "8px" }}
                    onClick={() => setShowLegal(true)}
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
          <AppVersionScreen isAr={isAr} onBack={goBackOneStep} onNotify={showToast} />
        )}

        {screen === "owner" && isOwner && (
          <OwnerConsoleScreen isAr={isAr} onBack={goBackOneStep} onNotify={showToast} />
        )}
      </div>

      {/* الشريط السفلي المحدّث: الرئيسية | أصدقائي | الإشعارات | حسابي */}
      <nav className="jk-bottom-nav">
        <button
          type="button"
          className={`jk-nav-item ${screen === "home" || screen === "match_details" ? "active" : ""}`}
          onClick={() => pushScreen("home")}
        >
          <HomeIcon size={20} />
          <span>{isAr ? "الرئيسية" : "Home"}</span>
        </button>

        <button
          type="button"
          className={`jk-nav-item ${screen === "friends" ? "active" : ""}`}
          onClick={() => pushScreen("friends")}
        >
          <Users size={20} />
          <span>{isAr ? "أصدقائي" : "Friends"}</span>
        </button>

        <button
          type="button"
          className={`jk-nav-item ${screen === "notifications" ? "active" : ""}`}
          onClick={() => pushScreen("notifications")}
        >
          <Bell size={20} />
          {unreadNotifs > 0 && <span className="jk-nav-dot" />}
          <span>{isAr ? "الإشعارات" : "Alerts"}</span>
        </button>

        <button
          type="button"
          className={`jk-nav-item ${
            screen === "profile" || screen === "owner" || screen === "version" ? "active" : ""
          }`}
          onClick={() => pushScreen("profile")}
        >
          <User size={20} />
          <span>{isAr ? "حسابي" : "Profile"}</span>
        </button>
      </nav>
    </main>
  );
}
