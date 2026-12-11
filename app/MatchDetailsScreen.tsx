import ChatSettingsModal from "./ChatSettingsModal";
"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BarChart2,
  Bell,
  BellOff,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  CloudRain,
  Coins,
  Copy,
  Crown,
  Edit3,
  Flame,
  History,
  Image as ImageIcon,
  Link2,
  Lock,
  MapPin,
  MoreVertical,
  Pin,
  Repeat,
  Send,
  Settings,
  Share2,
  Shield,
  Shuffle,
  Siren,
  Smile,
  Star,
  Thermometer,
  Trash2,
  Trophy,
  Unlock,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { MatchPosterModal } from "./RoyalModals";

interface MatchDetailsScreenProps {
  matchId: string;
  currentUserId: string;
  currentUserName: string;
  isOwner: boolean;
  isAr: boolean;
  onBack: () => void;
  onOpenMatch?: (newMatchId: string) => void;
  onOpenPlayer: (userId: string) => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
  onRefresh: () => void;
}

const STICKERS = [
  { code: "goal", emoji: "⚽🔥", ar: "جووول عالمي!", en: "What a Goal!" },
  { code: "onway", emoji: "🏃‍♂️💨", ar: "جاي في الطريق", en: "On my way!" },
  { code: "keeper", emoji: "🧤🧱", ar: "سد منيع يا حارس", en: "Wall Keeper!" },
  { code: "fivemin", emoji: "⏱️⚡", ar: "فاضل 5 دقايق", en: "5 mins left!" },
  { code: "pass", emoji: "🎯👏", ar: "أسيست ولا أروع", en: "Great Assist!" },
  { code: "win", emoji: "🏆💪", ar: "الفوز لينا النهاردة", en: "Victory is ours!" },
];

const REACTIONS = ["❤️", "🔥", "⚽", "👏", "😂"];

function format12hArabic(dateStr: string, isAr: boolean) {
  const d = new Date(dateStr);
  let hours = d.getHours();
  const mins = String(d.getMinutes()).padStart(2, "0");
  const isPm = hours >= 12;
  hours = hours % 12;
  if (hours === 0) hours = 12;
  const suffix = isAr ? (isPm ? "م" : "ص") : isPm ? "PM" : "AM";
  return `${String(hours).padStart(2, "0")}:${mins} ${suffix}`;
}

export default function MatchDetailsScreen({
  matchId,
  currentUserId,
  currentUserName,
  isOwner,
  isAr,
  onBack,
  onOpenMatch,
  onOpenPlayer,
  onNotify,
  onRefresh,
}: MatchDetailsScreenProps) {
  const [subTab, setSubTab] = useState<"squad" | "lineup" | "motm" | "manage">("squad");
  const [chatOpen, setChatOpen] = useState(false);
  const [onlineDrawerOpen, setOnlineDrawerOpen] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);
  const [chatAdminOpen, setChatAdminOpen] = useState(false);
  const [stickerOpen, setStickerOpen] = useState(false);
  const [pollModalOpen, setPollModalOpen] = useState(false);
  const [friendPickerOpen, setFriendPickerOpen] = useState(false);
  const [guestModalOpen, setGuestModalOpen] = useState(false);
  const [guestNameInput, setGuestNameInput] = useState("");
  const [prefModalOpen, setPrefModalOpen] = useState(false);
  const [selectedPrefs, setSelectedPrefs] = useState<string[]>([]);
  const [allPrefs, setAllPrefs] = useState<any[]>([]);
  const [h2hOpen, setH2hOpen] = useState(false);
  const [pastMatches, setPastMatches] = useState<any[]>([]);
  const [weatherCancelOpen, setWeatherCancelOpen] = useState(false);
  const [weatherCancelReason, setWeatherCancelReason] = useState(
    "تم إلغاء لعب اليوم بسبب سوء الأحوال الجوية واعتذار إدارة الملعب 🌧️"
  );
  const [weatherInfo, setWeatherInfo] = useState<{ temp: number; label: string } | null>(null);

  // تقييم اللاعبين لبعضهم 1-10 + تتويج رجل المباراة من المالك
  const [peerRatings, setPeerRatings] = useState<any[]>([]);
  const [ownerMotmTitle, setOwnerMotmTitle] = useState("رجل المباراة 👑");

  const [mutualFriends, setMutualFriends] = useState<any[]>([]);
  const [myAccessRow, setMyAccessRow] = useState<any>(null);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [onlineUsers, setOnlineUsers] = useState<Array<{ userId: string; name: string; avatar?: string }>>([]);
  const [isChatMuted, setIsChatMuted] = useState(false);

  const [activeMsgMenu, setActiveMsgMenu] = useState<any>(null);
  const [replyingTo, setReplyingTo] = useState<any>(null);
  const [editingMsg, setEditingMsg] = useState<any>(null);
  const [swipingMsgId, setSwipingMsgId] = useState<string | null>(null);
  const [swipeDeltaX, setSwipeDeltaX] = useState(0);
  const touchStartRef = useRef<{ x: number; y: number; msg: any } | null>(null);

  const [pollQuestion, setPollQuestion] = useState("");
  const [pollOpt1, setPollOpt1] = useState("أه طبعًا ✅");
  const [pollOpt2, setPollOpt2] = useState("لأ صعب ❌");
  const [pollOpt3, setPollOpt3] = useState("");
  const [mentionQuery, setMentionQuery] = useState<string | null>(null);

  const [match, setMatch] = useState<any>(null);
  const [participants, setParticipants] = useState<any[]>([]);
  const [profilesMap, setProfilesMap] = useState<Record<string, any>>({});
  const [assistants, setAssistants] = useState<any[]>([]);
  const [myAssistant, setMyAssistant] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [votes, setVotes] = useState<any[]>([]);
  const [recalledSlots, setRecalledSlots] = useState<{
    teamA: (string | null)[];
    teamB: (string | null)[];
  } | null>(null);

  const [msgText, setMsgText] = useState("");
  const [pinText, setPinText] = useState("");

  const [scoreModalOpen, setScoreModalOpen] = useState(false);
  const [homeScoreInput, setHomeScoreInput] = useState("0");
  const [awayScoreInput, setAwayScoreInput] = useState("0");

  const [editTitle, setEditTitle] = useState("");
  const [editVenue, setEditVenue] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editCost, setEditCost] = useState("240");
  const [editHomeSize, setEditHomeSize] = useState("6");
  const [editAwaySize, setEditAwaySize] = useState("6");
  const [editVisibility, setEditVisibility] = useState("organizer_only");
  const [editRecurring, setEditRecurring] = useState(true);
  const [editExternalChallenge, setEditExternalChallenge] = useState(false);

  const [loading, setLoading] = useState(true);
  const [renewPromptOpen, setRenewPromptOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const autoPublishedRef = useRef(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const typingChanRef = useRef<any>(null);
  const typingTimeoutRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsChatMuted(localStorage.getItem(`jk-mute-chat-${matchId}`) === "1");
    }
  }, [matchId]);

  // منع تجميد زر الرجوع عند فتح الشات بملء الشاشة
  function openChatSafely() {
    setChatOpen(true);
    if (typeof window !== "undefined") {
      window.history.pushState({ jkChatOpen: true }, "");
    }
  }

  function closeChatSafely() {
    setChatOpen(false);
    setOnlineDrawerOpen(false);
    setActiveMsgMenu(null);
  }

  useEffect(() => {
    function onPopState() {
      if (chatOpen) {
        setChatOpen(false);
        setOnlineDrawerOpen(false);
        setActiveMsgMenu(null);
      }
    }
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [chatOpen]);

  async function fetchAccurateWeather(isoKickoff: string) {
    try {
      const target = new Date(isoKickoff);
      const dateStr = target.toLocaleDateString("en-CA");
      const hour = target.getHours();
      const url = `https://api.open-meteo.com/v1/forecast?latitude=30.96&longitude=31.24&hourly=temperature_2m,weathercode&timezone=Africa%2FCairo&start_date=${dateStr}&end_date=${dateStr}`;
      const res = await fetch(url);
      if (!res.ok) return;
      const json = await res.json();
      const temps: number[] = json?.hourly?.temperature_2m || [];
      const codes: number[] = json?.hourly?.weathercode || [];
      if (temps[hour] !== undefined) {
        const code = codes[hour] ?? 0;
        let label = isAr ? "صافٍ ومثالي للعب ☀️" : "Clear & Ideal ☀️";
        if (code >= 51 && code <= 67) label = isAr ? "أمطار خفيفة إلى متوسطة 🌧️" : "Rain expected 🌧️";
        else if (code >= 80 && code <= 99) label = isAr ? "أمطار رعدية / جو غير مستقر ⛈️" : "Stormy ⛈️";
        else if (code >= 1 && code <= 3) label = isAr ? "غائم جزئيًا ولطيف ⛅" : "Partly Cloudy ⛅";
        else if (code >= 45 && code <= 48) label = isAr ? "شبورة وضباب 🌫️" : "Foggy 🌫️";
        setWeatherInfo({ temp: Math.round(temps[hour]), label });
      }
    } catch {}
  }

  async function loadAll(silent = false) {
    const sb = getSupabase();
    if (!sb) return;
    if (!silent) setLoading(true);

    const [mRes, pRpc, msgRes, astRes, voteRes, prefsRes, peerRateRes, accessRes] = await Promise.all([
      sb.from("matches").select("*").eq("id", matchId).single(),
      sb.rpc("get_match_participants", { p_match_id: matchId }),
      sb
        .from("match_messages")
        .select("*, profiles:sender_id(display_name, avatar_url)")
        .eq("match_id", matchId)
        .eq("is_deleted", false)
        .order("created_at", { ascending: true }),
      sb.from("match_assistants").select("*, profiles:user_id(display_name)").eq("match_id", matchId),
      sb.from("motm_votes").select("*").eq("match_id", matchId),
      sb.from("match_teammate_prefs").select("*").eq("match_id", matchId),
      sb.from("match_player_ratings").select("*").eq("match_id", matchId),
      sb.from("match_access").select("*").eq("match_id", matchId).eq("user_id", currentUserId).maybeSingle(),
    ]);

    let finalParts: any[] = Array.isArray(pRpc.data) ? pRpc.data : [];
    if (pRpc.error) {
      const fallback = await sb
        .from("participants").select("*")
        .eq("match_id", matchId)
        .order("created_at", { ascending: true });
      if (fallback.data) {
        finalParts = fallback.data.filter((r: any) => ["starter", "waitlist", "maybe"].includes(String(r.status)));
      }
    }

    setParticipants(finalParts);
    if (accessRes.data) setMyAccessRow(accessRes.data);
    if (peerRateRes.data) setPeerRatings(peerRateRes.data);

    const userIds = Array.from(new Set(finalParts.map((x: any) => x.user_id).filter(Boolean)));
    if (userIds.length > 0) {
      const { data: profs } = await sb
        .from("profiles")
        .select("id, display_name, avatar_url, position, role, is_owner, custom_title")
        .in("id", userIds);
      if (profs) {
        const map: Record<string, any> = {};
        profs.forEach((pr: any) => {
          map[pr.id] = pr;
        });
        setProfilesMap(map);
      }
    }

    // جلب الأصدقاء المتبادلين لدعوتهم أو إضافتهم
    const [fOut, fIn] = await Promise.all([
      sb
        .from("user_follows")
        .select("following_id, is_favorite, friend:following_id(id, display_name, avatar_url, position)")
        .eq("follower_id", currentUserId),
      sb.from("user_follows").select("follower_id").eq("following_id", currentUserId),
    ]);
    const inSet = new Set((fIn.data || []).map((x: any) => x.follower_id));
    setMutualFriends((fOut.data || []).filter((x: any) => inSet.has(x.following_id) && x.friend));

    if (mRes.data) {
      setMatch(mRes.data);
      fetchAccurateWeather(mRes.data.starts_at);
      if (!silent) {
        setEditTitle(mRes.data.title);
        setEditVenue(mRes.data.venue_name);
        setEditCost(String(mRes.data.total_cost ?? 240));
        setPinText(mRes.data.pinned_message || "");
        setHomeScoreInput(String(mRes.data.home_score ?? 0));
        setAwayScoreInput(String(mRes.data.away_score ?? 0));
        const d = new Date(mRes.data.starts_at);
        setEditDate(d.toLocaleDateString("en-CA"));
        setEditTime(d.toTimeString().slice(0, 5));
        setEditHomeSize(String(mRes.data.home_team_size || 6));
        setEditAwaySize(String(mRes.data.away_team_size || 6));
        setEditVisibility(mRes.data.visibility || "organizer_only");
        setEditRecurring(mRes.data.is_recurring ?? true);
        setEditExternalChallenge(Boolean(mRes.data.is_external_challenge));
      }

      const { data: hist } = await sb
        .from("matches")
        .select("id, title, starts_at, home_score, away_score, is_external_challenge, lineup_snapshot")
        .not("home_score", "is", null)
        .not("away_score", "is", null)
        .order("starts_at", { ascending: false })
        .limit(15);
      if (hist) setPastMatches(hist);
    }

    if (msgRes.data) {
      setMessages(
        msgRes.data.filter(
          (m: any) => !Array.isArray(m.hidden_for_users) || !m.hidden_for_users.includes(currentUserId)
        )
      );
    }
    if (voteRes.data) setVotes(voteRes.data);
    if (prefsRes.data) {
      setAllPrefs(prefsRes.data);
      const mineP = prefsRes.data.find((x: any) => x.user_id === currentUserId);
      if (mineP && Array.isArray(mineP.preferred_user_ids)) {
        setSelectedPrefs(mineP.preferred_user_ids);
      }
    }
    if (astRes.data) {
      setAssistants(astRes.data);
      setMyAssistant(astRes.data.find((a: any) => a.user_id === currentUserId) || null);
    }

    setLoading(false);
  }

  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    loadAll();
    const sb = getSupabase();
    if (!sb) return;

    const chan = sb
      .channel(`match_live_${matchId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "matches", filter: `id=eq.${matchId}` },
        (payload: any) => {
          if (payload.new) setMatch(payload.new);
        }
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "participants", filter: `match_id=eq.${matchId}` },
        () => loadAll(true)
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "match_messages", filter: `match_id=eq.${matchId}` },
        () => loadAll(true)
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "motm_votes", filter: `match_id=eq.${matchId}` },
        () => loadAll(true)
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "match_player_ratings", filter: `match_id=eq.${matchId}` },
        () => loadAll(true)
      )
      .subscribe();

    const typingChan = sb.channel(`typing_${matchId}`, {
      config: { presence: { key: currentUserId } },
    });

    typingChan
      .on("broadcast", { event: "typing" }, ({ payload }: any) => {
        if (payload?.name && payload.userId !== currentUserId) {
          setTypingUsers((prev) => Array.from(new Set([...prev, payload.name])));
          setTimeout(() => {
            setTypingUsers((prev) => prev.filter((n) => n !== payload.name));
          }, 2500);
        }
      })
      .on("presence", { event: "sync" }, () => {
        const state = typingChan.presenceState();
        const list: Array<{ userId: string; name: string; avatar?: string }> = [];
        Object.entries(state).forEach(([uid, presences]: [string, any]) => {
          const first = Array.isArray(presences) ? presences[0] : null;
          list.push({
            userId: uid,
            name: first?.name || (uid === currentUserId ? currentUserName : "لاعب"),
            avatar: first?.avatar,
          });
        });
        if (list.length === 0) {
          list.push({ userId: currentUserId, name: currentUserName });
        }
        setOnlineUsers(list);
      })
      .subscribe(async (status: string) => {
        if (status === "SUBSCRIBED") {
          await typingChan.track({ userId: currentUserId, name: currentUserName });
        }
      });

    typingChanRef.current = typingChan;

    return () => {
      sb.removeChannel(chan);
      sb.removeChannel(typingChan);
    };
  }, [matchId]);

  useEffect(() => {
    if (chatOpen) {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages.length, chatOpen]);

  useEffect(() => {
    autoPublishedRef.current = false;
  }, [matchId]);

  // نشر التشكيلة تلقائيًا بواسطة المنظم أو المالك فقط عند اكتمال العدد وقبل الماتش بساعتين
  useEffect(() => {
    if (!match || autoPublishedRef.current || match.lineup_published) return;
    if (!(isOwner || match.organizer_id === currentUserId)) return;
    const startersNow = participants.filter((p) => String(p.status) === "starter");
    const capNow = match.is_external_challenge
      ? Number(match.home_team_size || 6)
      : Number(match.home_team_size || 6) + Number(match.away_team_size || 6);
    const msLeft = new Date(match.starts_at).getTime() - nowMs;

    if (startersNow.length >= capNow && capNow > 0 && msLeft <= 2 * 60 * 60 * 1000 && msLeft > -90 * 60 * 1000) {
      autoPublishedRef.current = true;
      splitTeams("smart", true);
    }
  }, [match, participants, nowMs]);

  if (loading || !match) {
    return (
      <div className="jk-screen">
        <div className="jk-card" style={{ textAlign: "center", padding: "32px" }}>
          {isAr ? "جاري تحميل بيانات المباراة..." : "Loading match..."}
        </div>
      </div>
    );
  }

  const isCreator = match.organizer_id === currentUserId;
  const isOrganizer = isOwner || isCreator;
  const accessPerms = myAccessRow?.permissions || {};
  const canShareMatch = isOrganizer || Boolean(accessPerms.can_share) || Boolean(myAssistant?.can_manage_participants);
  const canManageSquad = isOrganizer || Boolean(accessPerms.can_manage_players) || Boolean(myAssistant?.can_manage_participants);
  const canModChat = isOrganizer || Boolean(accessPerms.can_manage_chat) || Boolean(myAssistant?.can_moderate_chat);
  const canManageDetails = isOrganizer || Boolean(accessPerms.can_manage_details) || Boolean(myAssistant?.can_manage_details);

  const starters = participants.filter((p) => String(p.status) === "starter");
  const waitlist = participants.filter((p) => String(p.status) === "waitlist");
  const maybeList = participants.filter((p) => String(p.status) === "maybe");
  const myRow = participants.find((p) => p.user_id === currentUserId && !p.is_guest);

  const isExternal = Boolean(match.is_external_challenge);
  const capacity = isExternal
    ? Number(match.home_team_size || 6)
    : Number(match.home_team_size || 6) + Number(match.away_team_size || 6);

  const kickoffDate = new Date(match.starts_at);
  const diffMs = kickoffDate.getTime() - nowMs;
  const canVoteMotm = nowMs >= kickoffDate.getTime() || match.motm_open;
  const totalCost = Number(match.total_cost || 0);
  const ourTeamCost = isExternal ? Math.ceil(totalCost / 2) : totalCost;
  const activeCount = starters.length > 0 ? starters.length : capacity;
  const perPlayer = ourTeamCost > 0 ? Math.ceil(ourTeamCost / activeCount) : 0;

  const dayLabel =
    match.day_of_week || kickoffDate.toLocaleDateString(isAr ? "ar-EG" : "en-US", { weekday: "long" });
  const inviteUrl = `https://jokr-kora.vercel.app/?invite=${match.invite_token}`;
  const hasFinalScore =
    match.home_score !== null &&
    match.home_score !== undefined &&
    match.away_score !== null &&
    match.away_score !== undefined;

  let motmWinnerId: string | null = match.motm_user_id || null;
  if (!motmWinnerId && votes.length > 0) {
    const counts: Record<string, number> = {};
    votes.forEach((v) => {
      counts[v.candidate_user_id] = (counts[v.candidate_user_id] || 0) + 1;
    });
    let maxVotes = 0;
    Object.entries(counts).forEach(([uid, cnt]) => {
      if (cnt > maxVotes) {
        maxVotes = cnt;
        motmWinnerId = uid;
      }
    });
  }

  function formatCountdown() {
    if (match.status === "cancelled") {
      return isAr ? "تم إلغاء اللعب اليوم 🌧️" : "Match Cancelled 🌧️";
    }
    if (diffMs > 0) {
      const totalSec = Math.floor(diffMs / 1000);
      const days = Math.floor(totalSec / 86400);
      const hours = Math.floor((totalSec % 86400) / 3600);
      const mins = Math.floor((totalSec % 3600) / 60);
      const secs = totalSec % 60;
      if (isAr) {
        return days > 0
          ? `يبدأ بعد: ${days} يوم · ${hours} س · ${mins} د`
          : `يبدأ بعد: ${hours} ساعة · ${mins} دقيقة · ${secs} ث`;
      }
      return days > 0 ? `Starts in: ${days}d ${hours}h ${mins}m` : `Starts in: ${hours}h ${mins}m ${secs}s`;
    }
    if (diffMs > -90 * 60 * 1000) {
      return isAr ? "المباراة جارية الآن ⚽🔥" : "Match is LIVE now ⚽🔥";
    }
    return isAr ? "انتهت المباراة" : "Match ended";
  }

  async function handleJoin() {
    const sb = getSupabase();
    if (!sb) return;
    setBusy(true);
    const { data, error } = await sb.rpc("register_for_match", { p_match_id: matchId });
    if (error || !data?.ok) {
      setBusy(false);
      onNotify(data?.error || error?.message || (isAr ? "تعذر التسجيل" : "Failed"), "error");
      await loadAll(true);
      return;
    }
    await loadAll(true);
    onRefresh();
    setBusy(false);
    onNotify(
      data.status === "starter"
        ? isAr ? "تم تأكيد حجز مكانك في القائمة الأساسية!" : "Confirmed in primary squad!"
        : isAr ? "العدد مكتمل — تم تسجيلك في قائمة الانتظار" : "Match full — added to waitlist",
      "success"
    );
  }

  async function handleMaybeJoin() {
    const sb = getSupabase();
    if (!sb) return;
    setBusy(true);
    const { data, error } = await sb.rpc("register_maybe_match", { p_match_id: matchId });
    setBusy(false);
    if (error || !data?.ok) {
      onNotify(data?.error || error?.message || "تعذر التسجيل", "error");
      return;
    }
    await loadAll(true);
    onNotify(isAr ? "تم تسجيلك كـ (احتياطي محتمل)" : "Added as Standby Maybe");
  }

  async function handleAddGuest(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb || !guestNameInput.trim()) return;
    const { data, error } = await sb.rpc("add_match_guest", {
      p_match_id: matchId,
      p_guest_name: guestNameInput.trim(),
    });
    if (error || !data?.ok) {
      onNotify(data?.error || error?.message || "تعذرت إضافة الضيف", "error");
      return;
    }
    setGuestNameInput("");
    setGuestModalOpen(false);
    await loadAll(true);
    onRefresh();
    onNotify(isAr ? "تمت إضافة الضيف (+1) للقائمة!" : "Guest added!");
  }

  async function handleWithdraw() {
    const sb = getSupabase();
    if (!sb) return;
    setBusy(true);
    const { data, error } = await sb.rpc("withdraw_from_match", { p_match_id: matchId });
    if (error || !data?.ok) {
      setBusy(false);
      onNotify(data?.error || error?.message || (isAr ? "تعذر تنفيذ الاعتذار" : "Withdraw failed"), "error");
      return;
    }
    await loadAll(true);
    onRefresh();
    setBusy(false);
    onNotify(isAr ? "تم تسجيل اعتذارك عن الحضور" : "Withdrawn", "success");
  }

  async function handleToggleCheckIn() {
    const sb = getSupabase();
    if (!sb || !myRow) return;
    const nextVal = !myRow.is_checked_in;
    setParticipants((prev) =>
      prev.map((p) => (p.id === myRow.id ? { ...p, is_checked_in: nextVal } : p))
    );
    await sb.from("participants").update({ is_checked_in: nextVal }).eq("id", myRow.id);
    onNotify(
      nextVal
        ? isAr ? "تم تأكيد نزولك الملعب ✅" : "Checked in! ✅"
        : isAr ? "تم إلغاء تأكيد الحضور" : "Check-in removed"
    );
  }

  async function handleInviteFriend(friendUserId: string) {
    const sb = getSupabase();
    if (!sb) return;
    const { data, error } = await sb.rpc("invite_mutual_friends_to_match", {
      p_match_id: matchId,
      p_friend_ids: [friendUserId],
    });
    if (error || !data?.ok) {
      onNotify(data?.error || "تعذرت الدعوة", "error");
      return;
    }
    onNotify(isAr ? "تم إرسال دعوة الحجز لصديقك داخل التطبيق! ✉️" : "Match invite sent!");
  }

  async function handleAddFriendToMatch(friendUserId: string) {
    const sb = getSupabase();
    if (!sb) return;
    const { data, error } = await sb.rpc("organizer_add_player", {
      p_match_id: matchId,
      p_target_user_id: friendUserId,
    });
    if (error || !data?.ok) {
      onNotify(data?.error || error?.message || (isAr ? "تعذرت الإضافة" : "Failed"), "error");
      return;
    }
    await loadAll(true);
    onRefresh();
    onNotify(
      data.status === "starter"
        ? isAr ? "تمت إضافة صديقك للقائمة الأساسية!" : "Friend added to starters!"
        : isAr ? "تمت إضافة صديقك لقائمة الانتظار" : "Friend added to waitlist"
    );
  }

  async function handleAddFavoriteSquad() {
    const sb = getSupabase();
    if (!sb) return;
    setBusy(true);
    const { data, error } = await sb.rpc("add_favorite_squad", { p_match_id: matchId });
    setBusy(false);
    if (error || !data?.ok) {
      onNotify(data?.error || error?.message || "تعذرت إضافة الشلة الثابتة", "error");
      return;
    }
    await loadAll(true);
    onRefresh();
    onNotify(
      isAr
        ? `تمت إضافة ${data.added || 0} من الشلة الثابتة إلى الحجز!`
        : `Added ${data.added || 0} favorite friends!`
    );
  }

  async function handleSendSos() {
    const sb = getSupabase();
    if (!sb) return;
    const { data, error } = await sb.rpc("send_sos_sub_alert", { p_match_id: matchId });
    if (error || !data?.ok) {
      onNotify(data?.error || error?.message || "تعذر إرسال النداء", "error");
      return;
    }
    onNotify(isAr ? "تم إرسال نداء المنقذ SOS لجميع أصدقائك 🚨" : "SOS sent!");
  }

  async function handleWeatherCancel(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return;
    const { data, error } = await sb.rpc("cancel_match_weather", {
      p_match_id: matchId,
      p_reason: weatherCancelReason,
    });
    if (error || !data?.ok) {
      onNotify(data?.error || error?.message || "تعذر الإلغاء", "error");
      return;
    }
    setWeatherCancelOpen(false);
    await loadAll(true);
    onRefresh();
    onNotify(isAr ? "تم إلغاء الحجز وإرسال تنبيه لجميع اللاعبين 🌧️" : "Cancelled & notified");
  }

  async function handleSavePrefs(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return;
    await sb.from("match_teammate_prefs").upsert({
      match_id: matchId,
      user_id: currentUserId,
      preferred_user_ids: selectedPrefs,
      updated_at: new Date().toISOString(),
    });
    setPrefModalOpen(false);
    onNotify(isAr ? "تم حفظ اختياراتك لزملاء اللعب!" : "Preferences saved!");
    loadAll(true);
  }

  async function handleRatePeer(ratedUserId: string, score: number) {
    const sb = getSupabase();
    if (!sb || ratedUserId === currentUserId) return;
    await sb.from("match_player_ratings").upsert(
      {
        match_id: matchId,
        rater_id: currentUserId,
        rated_id: ratedUserId,
        rating: score,
      },
      { onConflict: "match_id,rater_id,rated_id" }
    );
    onNotify(isAr ? `تم تقييم اللاعب بـ ${score}/10 ⭐` : `Rated ${score}/10`);
    loadAll(true);
  }

  async function handleCrownOwnerMotm(winnerUserId: string) {
    const sb = getSupabase();
    if (!sb) return;
    const { data, error } = await sb.rpc("set_owner_motm", {
      p_match_id: matchId,
      p_winner_user_id: winnerUserId,
      p_custom_title: ownerMotmTitle.trim() || "رجل المباراة 👑",
    });
    if (error || !data?.ok) {
      onNotify(data?.error || "تعذر التتويج", "error");
      return;
    }
    onNotify(isAr ? "تم تتويج رجل المباراة رسميًا 👑🏆" : "Crowned Man of the Match!");
    loadAll(true);
  }

  async function handleRepeatNextWeek() {
    const sb = getSupabase();
    if (!sb) return;
    setBusy(true);
    const { data, error } = await sb.rpc("repeat_match_next_week", { p_match_id: matchId });
    setBusy(false);
    if (error || !data?.ok) {
      onNotify(data?.error || error?.message || (isAr ? "تعذر تكرار الحجز" : "Failed"), "error");
      return;
    }
    onRefresh();
    onNotify(isAr ? "تم فتح حجز الأسبوع القادم بقائمة لاعبين جديدة!" : "Next week match created!");
    if (data.new_match_id && onOpenMatch) {
      onOpenMatch(data.new_match_id);
    }
  }

  async function handleSaveScore(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return;
    const h = Math.max(0, parseInt(homeScoreInput, 10) || 0);
    const a = Math.max(0, parseInt(awayScoreInput, 10) || 0);

    const snapshot = {
      teamA: starters.filter((p) => p.team_side === "A").map((p) => ({ user_id: p.user_id, name: p.display_name, slot: p.pitch_slot })),
      teamB: starters.filter((p) => p.team_side === "B").map((p) => ({ user_id: p.user_id, name: p.display_name, slot: p.pitch_slot })),
    };

    await sb
      .from("matches")
      .update({ home_score: h, away_score: a, lineup_snapshot: snapshot })
      .eq("id", matchId);
    setScoreModalOpen(false);
    onNotify(
      isExternal
        ? isAr ? `تم حفظ النتيجة: فريقنا ${h} - ${a} المنافس` : "Score saved"
        : isAr ? `تم حفظ النتيجة: ريال مدريد ${h} - ${a} برشلونة` : "Score saved"
    );
    loadAll(true);
    onRefresh();
  }

  async function splitTeams(mode: "smart" | "random", isAuto = false) {
    const sb = getSupabase();
    if (!sb || starters.length < 1) {
      if (!isAuto) onNotify(isAr ? "لا يوجد لاعبون في القائمة الأساسية بعد" : "No starters yet", "error");
      return;
    }

    const ownerUserId = match.organizer_id;
    const slotsOrder = ["MID", "FWD", "MID", "DEF", "DEF", "GK"];

    if (isExternal) {
      const ordered = [...starters];
      const ownerIdx = ordered.findIndex((p) => p.user_id === ownerUserId && !p.is_guest);
      if (ownerIdx > 0) {
        const [ownerItem] = ordered.splice(ownerIdx, 1);
        ordered.unshift(ownerItem);
      }
      await Promise.all(
        ordered.map((p, idx) =>
          sb
            .from("participants")
            .update({
              team_side: "A",
              pitch_slot: p.user_id === ownerUserId ? "MID" : slotsOrder[idx % slotsOrder.length],
            })
            .eq("id", p.id)
        )
      );
      await sb.from("matches").update({ lineup_published: true }).eq("id", matchId);
      setRecalledSlots(null);
      if (!isAuto) onNotify(isAr ? "تم نشر تشكيلة فريقنا لماتش التحدي!" : "External challenge lineup ready!");
      loadAll(true);
      return;
    }

    const mutualPairs: [string, string][] = [];
    const pairedIds = new Set<string>();
    allPrefs.forEach((p1) => {
      const u1 = p1.user_id;
      const list1: string[] = p1.preferred_user_ids || [];
      list1.forEach((u2) => {
        if (pairedIds.has(u1) || pairedIds.has(u2)) return;
        const p2 = allPrefs.find((x) => x.user_id === u2);
        if (p2 && Array.isArray(p2.preferred_user_ids) && p2.preferred_user_ids.includes(u1)) {
          mutualPairs.push([u1, u2]);
          pairedIds.add(u1);
          pairedIds.add(u2);
        }
      });
    });

    const teamA: any[] = [];
    const teamB: any[] = [];
    const assigned = new Set<string>();

    const ownerPart = starters.find((p) => p.user_id === ownerUserId && !p.is_guest);
    if (ownerPart) {
      teamA.push({ ...ownerPart, forcedSlot: "MID" });
      assigned.add(ownerPart.id);
    }

    mutualPairs.forEach(([u1, u2]) => {
      const p1 = starters.find((p) => p.user_id === u1 && !assigned.has(p.id));
      const p2 = starters.find((p) => p.user_id === u2 && !assigned.has(p.id));
      if (p1 && p2) {
        const target = teamA.length <= teamB.length ? teamA : teamB;
        target.push(p1, p2);
        assigned.add(p1.id);
        assigned.add(p2.id);
      }
    });

    const remaining = starters.filter((p) => !assigned.has(p.id));
    if (mode === "random") {
      for (let i = remaining.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [remaining[i], remaining[j]] = [remaining[j], remaining[i]];
      }
    } else {
      remaining.sort((a, b) =>
        (profilesMap[a.user_id]?.position || "").localeCompare(profilesMap[b.user_id]?.position || "")
      );
    }

    remaining.forEach((p) => {
      if (teamA.length <= teamB.length) {
        teamA.push(p);
      } else {
        teamB.push(p);
      }
    });

    const updates: any[] = [];
    teamA.forEach((p, idx) => {
      const slot =
        p.user_id === ownerUserId
          ? "MID"
          : p.forcedSlot || slotsOrder[idx % slotsOrder.length];
      updates.push(
        sb.from("participants").update({ team_side: "A", pitch_slot: slot }).eq("id", p.id)
      );
    });
    teamB.forEach((p, idx) => {
      const slot = slotsOrder[idx % slotsOrder.length];
      updates.push(
        sb.from("participants").update({ team_side: "B", pitch_slot: slot }).eq("id", p.id)
      );
    });

    await Promise.all(updates);
    await sb.from("matches").update({ lineup_published: true }).eq("id", matchId);
    setRecalledSlots(null);

    if (!isAuto) {
      onNotify(
        mode === "random"
          ? isAr ? "تم تقسيم ريال مدريد وبرشلونة عشوائيًا ونشر التشكيلة!" : "Teams shuffled!"
          : isAr ? "تم نشر تشكيلة ريال مدريد وبرشلونة التكتيكية!" : "Tactical lineup published!"
      );
    }
    loadAll(true);
  }

  async function handleRecallPreviousLineup() {
    const sb = getSupabase();
    if (!sb) return;
    const prevWithSnap = pastMatches.find((m) => m.id !== matchId && m.lineup_snapshot);
    if (!prevWithSnap?.lineup_snapshot) {
      onNotify(isAr ? "لا توجد تشكيلة محفوظة في حجز سابق بعد" : "No previous lineup snapshot", "error");
      return;
    }

    const snap = prevWithSnap.lineup_snapshot;
    const prevA: any[] = snap.teamA || [];
    const prevB: any[] = snap.teamB || [];
    const currentByUser: Record<string, any> = {};
    starters.forEach((p) => {
      if (p.user_id && !p.is_guest) currentByUser[p.user_id] = p;
    });

    const nextA: (string | null)[] = [];
    const nextB: (string | null)[] = [];
    const updates: any[] = [];

    await sb.from("participants").update({ team_side: null }).eq("match_id", matchId);

    prevA.forEach((slotItem) => {
      const found = slotItem.user_id ? currentByUser[slotItem.user_id] : null;
      if (found) {
        nextA.push(found.id);
        updates.push(
          sb
            .from("participants")
            .update({
              team_side: "A",
              pitch_slot: found.user_id === match.organizer_id ? "MID" : slotItem.slot || "MID",
            })
            .eq("id", found.id)
        );
      } else {
        nextA.push(null);
      }
    });

    prevB.forEach((slotItem) => {
      const found = slotItem.user_id ? currentByUser[slotItem.user_id] : null;
      if (found && found.user_id !== match.organizer_id) {
        nextB.push(found.id);
        updates.push(
          sb
            .from("participants")
            .update({ team_side: "B", pitch_slot: slotItem.slot || "MID" })
            .eq("id", found.id)
        );
      } else {
        nextB.push(null);
      }
    });

    await Promise.all(updates);
    setRecalledSlots({ teamA: nextA, teamB: nextB });
    await loadAll(true);
    onNotify(
      isAr
        ? "تم استدعاء التشكيلة السابقة وترك أماكن الغائبين شاغرة!"
        : "Recalled previous lineup with vacant spots!"
    );
  }

  async function handleFillVacantRandomly() {
    const sb = getSupabase();
    if (!sb) return;

    const lockedA = starters.filter((p) => p.team_side === "A");
    const lockedB = starters.filter((p) => p.team_side === "B");
    const unassigned = starters.filter((p) => !p.team_side);

    if (unassigned.length === 0) {
      onNotify(isAr ? "جميع اللاعبين موزعين حاليًا، اضغط تقسيم عشوائي لإعادة التوزيع" : "All assigned");
      return;
    }

    const pool = [...unassigned];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    let countA = lockedA.length;
    let countB = lockedB.length;
    const slotsOrder = ["MID", "FWD", "DEF", "GK"];
    const updates: any[] = [];

    pool.forEach((p, idx) => {
      if (p.user_id === match.organizer_id || countA <= countB) {
        countA++;
        updates.push(
          sb
            .from("participants")
            .update({
              team_side: "A",
              pitch_slot: p.user_id === match.organizer_id ? "MID" : slotsOrder[idx % slotsOrder.length],
            })
            .eq("id", p.id)
        );
      } else {
        countB++;
        updates.push(
          sb
            .from("participants")
            .update({ team_side: "B", pitch_slot: slotsOrder[idx % slotsOrder.length] })
            .eq("id", p.id)
        );
      }
    });

    await Promise.all(updates);
    await sb.from("matches").update({ lineup_published: true }).eq("id", matchId);
    await loadAll(true);
    onNotify(isAr ? "تم فرز اللاعبين الجدد في الأماكن الشاغرة عشوائيًا!" : "Vacant slots filled randomly!");
  }

  function copyLineupToWhatsApp() {
    const rm = starters.filter((p) => p.team_side === "A");
    const barca = starters.filter((p) => p.team_side === "B");
    const lines = [
      `⚽ *${match.title}*`,
      `📍 الملعب: ${match.venue_name}`,
      `⏰ الموعد: ${dayLabel} - ${format12hArabic(match.starts_at, true)}`,
      perPlayer > 0 ? `💰 نصيب الفرد: ${perPlayer} ج.م` : "",
      "",
      `👑⚪ *ريال مدريد (${rm.length}):*`,
      ...rm.map((p, i) => `${i + 1}. ${p.display_name} (${p.pitch_slot || "MID"})`),
      ...(isExternal
        ? ["", "⚔️ *ماتش تحدي ضد فرقة خارجية*"]
        : [
            "",
            `🔵🔴 *برشلونة (${barca.length}):*`,
            ...barca.map((p, i) => `${i + 1}. ${p.display_name} (${p.pitch_slot || "MID"})`),
          ]),
    ].filter(Boolean);
    navigator.clipboard?.writeText(lines.join("\n"));
    onNotify(isAr ? "تم نسخ التشكيلة جاهزة للواتساب!" : "Copied lineup for WhatsApp!");
  }

  async function toggleAssistant(targetUserId: string) {
    const sb = getSupabase();
    if (!sb || !isOrganizer) return;
    const exists = assistants.find((a) => a.user_id === targetUserId);
    if (exists) {
      await sb.from("match_assistants").delete().eq("match_id", matchId).eq("user_id", targetUserId);
      onNotify(isAr ? "تمت إزالة صلاحية المساعد" : "Assistant removed");
    } else {
      await sb.from("match_assistants").insert({
        match_id: matchId,
        user_id: targetUserId,
        can_manage_participants: true,
        can_manage_waitlist: true,
        can_moderate_chat: true,
        can_manage_details: false,
      });
      onNotify(isAr ? "تم تعيين اللاعب مساعدًا لإدارة الحجز والشات!" : "Assigned as match admin!");
    }
    loadAll(true);
  }

  async function voteMotm(candidateUserId: string) {
    const sb = getSupabase();
    if (!sb) return;
    await sb.from("motm_votes").upsert({
      match_id: matchId,
      voter_id: currentUserId,
      candidate_user_id: candidateUserId,
    });
    onNotify(isAr ? "تم تسجيل صوتك لرجل المباراة!" : "MOTM vote recorded!");
    loadAll(true);
  }

  function handleMsgInputChange(val: string) {
    setMsgText(val);
    const matchAt = val.match(/@([^\s@]*)$/);
    if (matchAt) {
      setMentionQuery(matchAt[1].toLowerCase());
    } else {
      setMentionQuery(null);
    }

    if (typingChanRef.current && !typingTimeoutRef.current) {
      typingChanRef.current.send({
        type: "broadcast",
        event: "typing",
        payload: { userId: currentUserId, name: currentUserName },
      });
      typingTimeoutRef.current = setTimeout(() => {
        typingTimeoutRef.current = null;
      }, 1500);
    }
  }

  function applyMention(playerName: string) {
    setMsgText((prev) => prev.replace(/@([^\s@]*)$/, `@${playerName} `));
    setMentionQuery(null);
    inputRef.current?.focus();
  }

  async function sendMessage(e?: React.FormEvent, sticker?: (typeof STICKERS)[0]) {
    if (e) e.preventDefault();
    const sb = getSupabase();
    if (!sb || (!sticker && !msgText.trim())) return;

    if (editingMsg && !sticker) {
      const { error } = await sb
        .from("match_messages")
        .update({ content: msgText.trim(), is_edited: true })
        .eq("id", editingMsg.id);
      if (!error) {
        setEditingMsg(null);
        setMsgText("");
        onNotify(isAr ? "تم تعديل الرسالة" : "Edited");
        loadAll(true);
      }
      return;
    }

    const cleanContent = sticker ? (isAr ? sticker.ar : sticker.en) : msgText.trim();
    const { error } = await sb.from("match_messages").insert({
      match_id: matchId,
      sender_id: currentUserId,
      content: cleanContent,
      message_type: sticker ? "sticker" : "text",
      sticker_code: sticker ? sticker.code : null,
      reply_to_id: replyingTo ? replyingTo.id : null,
    });

    if (error) {
      onNotify(isAr ? "الشات متاح للمشاركين في الحجز فقط" : "Participants only", "error");
      return;
    }

    if (replyingTo && replyingTo.sender_id && replyingTo.sender_id !== currentUserId) {
      await sb.from("notifications").insert({
        user_id: replyingTo.sender_id,
        title_ar: `ردّ ${currentUserName} على رسالتك ↩️`,
        title_en: "New Reply",
        body_ar: cleanContent.slice(0, 80),
        body_en: cleanContent.slice(0, 80),
      });
    }

    participants.forEach((p) => {
      if (p.user_id && p.user_id !== currentUserId && p.display_name && cleanContent.includes(`@${p.display_name}`)) {
        sb.from("notifications").insert({
          user_id: p.user_id,
          title_ar: `ذكرك ${currentUserName} في الشات (@) 🔔`,
          title_en: "Mentioned in Chat",
          body_ar: `"${cleanContent.slice(0, 75)}"`,
          body_en: cleanContent.slice(0, 75),
        });
      }
    });

    if (!sticker) setMsgText("");
    setReplyingTo(null);
    setMentionQuery(null);
    setStickerOpen(false);
    loadAll(true);
  }

  async function createQuickPoll(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb || !pollQuestion.trim()) return;
    const opts = [pollOpt1.trim(), pollOpt2.trim(), pollOpt3.trim()].filter(Boolean);
    if (opts.length < 2) return;

    await sb.from("match_messages").insert({
      match_id: matchId,
      sender_id: currentUserId,
      content: pollQuestion.trim(),
      message_type: "poll",
      poll_data: { question: pollQuestion.trim(), options: opts, votes: {} },
    });

    setPollQuestion("");
    setPollOpt3("");
    setPollModalOpen(false);
    loadAll(true);
  }

  async function saveMatchEdits(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb) return;
    const dt = new Date(`${editDate}T${editTime}:00`);
    const dayStr = dt.toLocaleDateString("ar-EG", { weekday: "long" });
    const { error } = await sb
      .from("matches")
      .update({
        title: editTitle.trim(),
        venue_name: editVenue.trim(),
        starts_at: Number.isNaN(dt.getTime()) ? match.starts_at : dt.toISOString(),
        day_of_week: dayStr,
        is_recurring: editRecurring,
        is_external_challenge: editExternalChallenge,
        total_cost: Number(editCost) || 0,
        home_team_size: Number(editHomeSize),
        away_team_size: Number(editAwaySize),
        visibility: editVisibility,
        updated_at: new Date().toISOString(),
      })
      .eq("id", matchId);
    if (error) {
      onNotify(error.message, "error");
      return;
    }
    onNotify(isAr ? "تم حفظ تعديلات الحجز" : "Saved");
    loadAll(true);
    onRefresh();
  }

  // ==================== شاشة الشات بملء الشاشة ====================
  if (chatOpen) {
    let lastDateStr = "";
    const msgMap: Record<string, any> = {};
    messages.forEach((item) => {
      msgMap[item.id] = item;
    });

    const mentionCandidates =
      mentionQuery !== null
        ? participants.filter(
            (p) =>
              p.user_id !== currentUserId &&
              (p.display_name || "").toLowerCase().includes(mentionQuery)
          )
        : [];

    return (
      <div className="jk-fullscreen-chat" dir={isAr ? "rtl" : "ltr"}>
        {/* نافذة المتواجدين الآن القابلة للضغط */}
        {onlineDrawerOpen && (
          <div className="jk-msg-menu-sheet" style={{ alignItems: "center" }} onClick={() => setOnlineDrawerOpen(false)}>
            <div className="jk-msg-menu-card" onClick={(e) => e.stopPropagation()}>
              <div className="jk-match-top" style={{ marginBottom: "10px" }}>
                <h4 style={{ margin: 0 }}>
                  🟢 {isAr ? `المتواجدون في الحجز الآن (${onlineUsers.length})` : `Online Now (${onlineUsers.length})`}
                </h4>
                <button
                  type="button"
                  className="jk-btn jk-btn-secondary jk-btn-sm"
                  onClick={() => setOnlineDrawerOpen(false)}
                >
                  <X size={14} />
                </button>
              </div>
              {onlineUsers.map((ou) => {
                const av = profilesMap[ou.userId]?.avatar_url || ou.avatar;
                const nm = profilesMap[ou.userId]?.display_name || ou.name;
                return (
                  <div
                    key={ou.userId}
                    className="jk-list-row"
                    style={{ cursor: "pointer" }}
                    onClick={() => {
                      setOnlineDrawerOpen(false);
                      closeChatSafely();
                      onOpenPlayer(ou.userId);
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      {av ? (
                        <img
                          src={av}
                          alt={nm}
                          className="jk-initials-avatar"
                          style={{ width: "32px", height: "32px", minWidth: "32px" }}
                        />
                      ) : (
                        <span
                          className="jk-initials-avatar"
                          style={{ width: "32px", height: "32px", minWidth: "32px", fontSize: "12px" }}
                        >
                          {nm.charAt(0).toUpperCase()}
                        </span>
                      )}
                      <b>{nm}</b>
                    </div>
                    <span className="jk-badge">🟢 {isAr ? "متصل" : "Online"}</span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* قائمة خيارات الرسالة */}
        {activeMsgMenu && (
          <div className="jk-msg-menu-sheet" onClick={() => setActiveMsgMenu(null)}>
            <div className="jk-msg-menu-card" onClick={(e) => e.stopPropagation()}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-around",
                  padding: "8px 4px 12px",
                  borderBottom: "1px solid var(--border-color)",
                  marginBottom: "10px",
                }}
              >
                {REACTIONS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    style={{
                      fontSize: "22px",
                      background: "var(--bg-primary)",
                      border: "1px solid var(--border-color)",
                      borderRadius: "50%",
                      width: "40px",
                      height: "40px",
                      cursor: "pointer",
                    }}
                    onClick={async () => {
                      const sb = getSupabase();
                      const targetId = activeMsgMenu.id;
                      setActiveMsgMenu(null);
                      await sb?.rpc("toggle_message_reaction", { p_message_id: targetId, p_emoji: em });
                      loadAll(true);
                    }}
                  >
                    {em}
                  </button>
                ))}
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                {activeMsgMenu.sender_id === currentUserId && activeMsgMenu.message_type === "text" && (
                  <button
                    type="button"
                    className="jk-btn jk-btn-secondary jk-btn-full"
                    style={{ justifyContent: "flex-start" }}
                    onClick={() => {
                      setEditingMsg(activeMsgMenu);
                      setReplyingTo(null);
                      setMsgText(activeMsgMenu.content);
                      setActiveMsgMenu(null);
                      inputRef.current?.focus();
                    }}
                  >
                    <Edit3 size={16} /> {isAr ? "تعديل الرسالة" : "Edit Message"}
                  </button>
                )}

                <button
                  type="button"
                  className="jk-btn jk-btn-secondary jk-btn-full"
                  style={{ justifyContent: "flex-start" }}
                  onClick={async () => {
                    const sb = getSupabase();
                    const targetId = activeMsgMenu.id;
                    setActiveMsgMenu(null);
                    await sb?.rpc("hide_message_for_me", { p_message_id: targetId });
                    setMessages((prev) => prev.filter((item) => item.id !== targetId));
                    onNotify(isAr ? "تم حذف الرسالة لديك فقط" : "Deleted for you");
                  }}
                >
                  <Trash2 size={16} /> {isAr ? "حذف الرسالة لديّ" : "Delete for me"}
                </button>

                {(activeMsgMenu.sender_id === currentUserId || canModChat) && (
                  <button
                    type="button"
                    className="jk-btn jk-btn-danger jk-btn-full"
                    style={{ justifyContent: "flex-start" }}
                    onClick={async () => {
                      const sb = getSupabase();
                      const targetId = activeMsgMenu.id;
                      setActiveMsgMenu(null);
                      await sb
                        ?.from("match_messages")
                        .update({ is_deleted: true, deleted_by: currentUserId })
                        .eq("id", targetId);
                      onNotify(isAr ? "تم حذف الرسالة لدى الجميع" : "Deleted for everyone");
                      loadAll(true);
                    }}
                  >
                    <Trash2 size={16} /> {isAr ? "حذف الرسالة لدى الجميع" : "Delete for everyone"}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* نافذة استطلاع الرأي السريع */}
        {pollModalOpen && (
          <div className="jk-msg-menu-sheet" style={{ alignItems: "center" }} onClick={() => setPollModalOpen(false)}>
            <form className="jk-msg-menu-card" onSubmit={createQuickPoll} onClick={(e) => e.stopPropagation()}>
              <div className="jk-match-top">
                <h4 style={{ margin: 0 }}>{isAr ? "إنشاء استطلاع رأي سريع 📊" : "Quick Poll"}</h4>
                <button
                  type="button"
                  className="jk-btn jk-btn-secondary jk-btn-sm"
                  onClick={() => setPollModalOpen(false)}
                >
                  <X size={14} />
                </button>
              </div>
              <div className="jk-field">
                <input
                  className="jk-input"
                  value={pollQuestion}
                  onChange={(e) => setPollQuestion(e.target.value)}
                  placeholder={isAr ? "سؤال التصويت (مثل: نلعب 8 ولا 9؟)..." : "Poll question..."}
                  required
                />
              </div>
              <div className="jk-field">
                <input className="jk-input" value={pollOpt1} onChange={(e) => setPollOpt1(e.target.value)} required />
              </div>
              <div className="jk-field">
                <input className="jk-input" value={pollOpt2} onChange={(e) => setPollOpt2(e.target.value)} required />
              </div>
              <div className="jk-field">
                <input
                  className="jk-input"
                  value={pollOpt3}
                  onChange={(e) => setPollOpt3(e.target.value)}
                  placeholder={isAr ? "خيار ثالث (اختياري)" : "Option 3 (optional)"}
                />
              </div>
              <button type="submit" className="jk-btn jk-btn-primary jk-btn-full">
                {isAr ? "إرسال الاستطلاع للشات" : "Send Poll"}
              </button>
            </form>
          </div>
        )}

        {/* رأس الشات */}
        <div className="jk-chat-header">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={closeChatSafely}>
              {isAr ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
            <div>
              <div style={{ fontWeight: 900, fontSize: "15px" }}>{match.title}</div>
              <div style={{ fontSize: "11px", color: "var(--accent-bright)" }}>{match.venue_name}</div>
            </div>
          </div>

          <div style={{ display: "flex", gap: "6px" }}>
            <button
              type="button"
              className="jk-btn jk-btn-secondary jk-btn-sm"
              onClick={() => {
                const next = !isChatMuted;
                setIsChatMuted(next);
                localStorage.setItem(`jk-mute-chat-${matchId}`, next ? "1" : "0");
                onNotify(
                  next
                    ? isAr ? "تم كتم إشعارات شات هذه المباراة 🔕" : "Chat muted 🔕"
                    : isAr ? "تم تفعيل إشعارات شات المباراة 🔔" : "Chat unmuted 🔔"
                );
              }}
            >
              {isChatMuted ? <BellOff size={15} color="#fbbf24" /> : <Bell size={15} />}
            </button>
            {canModChat && (
              <button
                type="button"
                className="jk-btn jk-btn-secondary jk-btn-sm"
                onClick={() => setChatAdminOpen(!chatAdminOpen)}
              >
                <Settings size={15} />
              </button>
            )}
          </div>
        </div>

        {/* شريط المتواجدين الآن القابل للضغط بالصور والعدد */}
        <div className="jk-online-bar" onClick={() => setOnlineDrawerOpen(true)}>
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <div className="jk-avatar-stack">
              {onlineUsers.slice(0, 5).map((ou) => {
                const av = profilesMap[ou.userId]?.avatar_url || ou.avatar;
                const nm = profilesMap[ou.userId]?.display_name || ou.name;
                return av ? (
                  <img
                    key={ou.userId}
                    src={av}
                    alt={nm}
                    className="jk-initials-avatar"
                    style={{ width: "24px", height: "24px", minWidth: "24px" }}
                  />
                ) : (
                  <span
                    key={ou.userId}
                    className="jk-initials-avatar"
                    style={{ width: "24px", height: "24px", minWidth: "24px", fontSize: "10px" }}
                  >
                    {nm.charAt(0).toUpperCase()}
                  </span>
                );
              })}
            </div>
            <span style={{ fontSize: "11.5px", fontWeight: 800, color: "var(--accent-bright)" }}>
              🟢 {onlineUsers.length} {isAr ? "متواجد الآن" : "online"}
            </span>
          </div>
          <span style={{ fontSize: "10.5px", color: "var(--text-secondary)" }}>
            {isAr ? "اضغط للعرض" : "Tap to view"}
          </span>
        </div>

        {/* إعدادات الشات للمنشئ والمنظمين */}
        {chatAdminOpen && canModChat && (
          <div style={{ padding: "12px 16px", background: "var(--bg-secondary)", borderBottom: "1px solid var(--border-color)" }}>
            <div className="jk-match-top" style={{ marginBottom: "8px" }}>
              <b style={{ fontSize: "13px" }}>{isAr ? "إعدادات إدارة شات الحجز" : "Match Chat Admin"}</b>
              <div style={{ display: "flex", gap: "6px" }}>
                <button
                  type="button"
                  className="jk-btn jk-btn-secondary jk-btn-sm"
                  onClick={async () => {
                    const sb = getSupabase();
                    const next = !match.chat_enabled;
                    await sb?.from("matches").update({ chat_enabled: next }).eq("id", matchId);
                    onNotify(next ? (isAr ? "تم فتح الشات" : "Chat unlocked") : (isAr ? "تم قفل الشات" : "Chat locked"));
                    loadAll(true);
                  }}
                >
                  {match.chat_enabled ? <Lock size={13} /> : <Unlock size={13} />}
                  {match.chat_enabled ? (isAr ? "قفل الشات" : "Lock") : (isAr ? "فتح الشات" : "Unlock")}
                </button>
                <button
                  type="button"
                  className="jk-btn jk-btn-danger jk-btn-sm"
                  onClick={async () => {
                    const sb = getSupabase();
                    await sb?.rpc("clear_match_chat", { p_match_id: matchId });
                    setChatAdminOpen(false);
                    onNotify(isAr ? "تم مسح جميع رسائل الشات" : "Chat cleared");
                    loadAll(true);
                  }}
                >
                  <Trash2 size={13} /> {isAr ? "حذف الشات" : "Clear Chat"}
                </button>
              </div>
            </div>
            <div style={{ display: "flex", gap: "6px" }}>
              <input
                className="jk-input"
                value={pinText}
                onChange={(e) => setPinText(e.target.value)}
                placeholder={isAr ? "اكتب رسالة مثبتة للاعبين..." : "Pinned note..."}
              />
              <button
                type="button"
                className="jk-btn jk-btn-primary jk-btn-sm"
                onClick={async () => {
                  const sb = getSupabase();
                  await sb?.from("matches").update({ pinned_message: pinText.trim() || null }).eq("id", matchId);
                  onNotify(isAr ? "تم تحديث الرسالة المثبتة" : "Pinned updated");
                  loadAll(true);
                }}
              >
                <Pin size={14} />
              </button>
            </div>
          </div>
        )}

        {match.pinned_message && (
          <div
            style={{
              padding: "7px 14px",
              background: "rgba(16, 185, 129, 0.16)",
              borderBottom: "1px solid rgba(16, 185, 129, 0.35)",
              fontSize: "12px",
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
              <Pin size={14} color="#10b981" />
              <span>{match.pinned_message}</span>
            </div>
            {canModChat && (
              <button
                type="button"
                style={{ background: "none", border: "none", color: "var(--text-secondary)", cursor: "pointer" }}
                onClick={async () => {
                  const sb = getSupabase();
                  await sb?.from("matches").update({ pinned_message: null }).eq("id", matchId);
                  loadAll(true);
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>
        )}

        <div className="jk-chat-scroll">
          {messages.length === 0 && (
            <div
              style={{
                margin: "auto",
                textAlign: "center",
                padding: "16px 20px",
                borderRadius: "16px",
                background: "rgba(0,0,0,0.34)",
                border: "1px solid var(--border-color)",
              }}
            >
              <p className="jk-screen-subtitle" style={{ margin: 0 }}>
                {isAr
                  ? "لا توجد رسائل بعد. اسحب أي رسالة للرد عليها مباشرة أو اضغط (⋮) للخيارات!"
                  : "No messages yet. Swipe any message to reply!"}
              </p>
            </div>
          )}

          {messages.map((m) => {
            const mine = m.sender_id === currentUserId;
            const senderName = m.profiles?.display_name || (isAr ? "لاعب" : "Player");
            const senderAvatar = m.profiles?.avatar_url || profilesMap[m.sender_id]?.avatar_url;
            const dt = new Date(m.created_at);
            const dateStr = dt.toLocaleDateString(isAr ? "ar-EG" : "en-US", {
              weekday: "long",
              day: "numeric",
              month: "short",
            });
            const showDivider = dateStr !== lastDateStr;
            if (showDivider) lastDateStr = dateStr;

            const timeStr12h = format12hArabic(m.created_at, isAr);
            const st = m.message_type === "sticker" ? STICKERS.find((x) => x.code === m.sticker_code) : null;
            const reacts = m.reactions || {};
            const activeReactions = REACTIONS.filter((em) => Array.isArray(reacts[em]) && reacts[em].length > 0);
            const repliedMsg = m.reply_to_id ? msgMap[m.reply_to_id] : null;
            const isBeingSwiped = swipingMsgId === m.id;

            const AvatarBadge = (
              <div
                style={{ cursor: "pointer", flexShrink: 0 }}
                onClick={() => {
                  closeChatSafely();
                  onOpenPlayer(m.sender_id);
                }}
              >
                {senderAvatar ? (
                  <img
                    src={senderAvatar}
                    alt={senderName}
                    className="jk-initials-avatar"
                    style={{ width: "28px", height: "28px", minWidth: "28px", border: "1.5px solid var(--accent)" }}
                  />
                ) : (
                  <span
                    className="jk-initials-avatar"
                    style={{ width: "28px", height: "28px", minWidth: "28px", fontSize: "11px" }}
                  >
                    {senderName.charAt(0).toUpperCase()}
                  </span>
                )}
              </div>
            );

            return (
              <div key={m.id} style={{ display: "flex", flexDirection: "column" }}>
                {showDivider && <div className="jk-date-divider">{dateStr}</div>}
                <div
                  style={{
                    position: "relative",
                    display: "flex",
                    alignItems: "flex-end",
                    gap: "7px",
                    alignSelf: mine ? "flex-end" : "flex-start",
                    maxWidth: "90%",
                    transform: isBeingSwiped ? `translateX(${swipeDeltaX}px)` : "translateX(0px)",
                    transition: isBeingSwiped ? "none" : "transform 0.18s ease",
                  }}
                  onTouchStart={(e) => {
                    touchStartRef.current = {
                      x: e.touches[0].clientX,
                      y: e.touches[0].clientY,
                      msg: m,
                    };
                  }}
                  onTouchMove={(e) => {
                    if (!touchStartRef.current) return;
                    const dx = e.touches[0].clientX - touchStartRef.current.x;
                    const dy = e.touches[0].clientY - touchStartRef.current.y;
                    if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) {
                      setSwipingMsgId(m.id);
                      const clamped = Math.max(-68, Math.min(68, dx));
                      setSwipeDeltaX(clamped);
                    }
                  }}
                  onTouchEnd={() => {
                    if (swipingMsgId === m.id && Math.abs(swipeDeltaX) >= 46) {
                      setReplyingTo(m);
                      setEditingMsg(null);
                      inputRef.current?.focus();
                    }
                    touchStartRef.current = null;
                    setSwipingMsgId(null);
                    setSwipeDeltaX(0);
                  }}
                >
                  {!mine && AvatarBadge}

                  <div className={`jk-bubble ${mine ? "mine" : ""}`}>
                    <div className="jk-bubble-header">
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 800,
                          color: mine ? "#6ee7b7" : "var(--accent-bright)",
                          cursor: "pointer",
                        }}
                        onClick={() => {
                          closeChatSafely();
                          onOpenPlayer(m.sender_id);
                        }}
                      >
                        {mine ? (isAr ? "أنت" : "You") : senderName}
                      </span>

                      <button
                        type="button"
                        onClick={() => setActiveMsgMenu(m)}
                        style={{
                          background: "none",
                          border: "none",
                          color: "var(--text-secondary)",
                          cursor: "pointer",
                          padding: "0",
                          display: "flex",
                          alignItems: "center",
                        }}
                        aria-label="خيارات الرسالة"
                      >
                        <MoreVertical size={14} />
                      </button>
                    </div>

                    {repliedMsg && (
                      <div className="jk-reply-quote" style={{ padding: "3px 7px", marginBottom: "3px" }}>
                        <div style={{ fontWeight: 800, color: "var(--accent-bright)", fontSize: "10px" }}>
                          ↩️ {repliedMsg.profiles?.display_name || (isAr ? "رسالة" : "Message")}
                        </div>
                        <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", maxWidth: "240px", fontSize: "11px" }}>
                          {repliedMsg.content}
                        </div>
                      </div>
                    )}

                    {m.message_type === "poll" && m.poll_data ? (
                      <div style={{ minWidth: "230px" }}>
                        <div style={{ fontWeight: 900, fontSize: "13px", marginBottom: "6px" }}>
                          📊 {m.poll_data.question}
                        </div>
                        {(m.poll_data.options || []).map((opt: string, idx: number) => {
                          const votesObj = m.poll_data.votes || {};
                          const totalV = Object.keys(votesObj).length;
                          const optCount = Object.values(votesObj).filter((v) => v === idx).length;
                          const pct = totalV > 0 ? Math.round((optCount / totalV) * 100) : 0;
                          const isMyChoice = votesObj[currentUserId] === idx;

                          return (
                            <button
                              key={idx}
                              type="button"
                              onClick={async () => {
                                const sb = getSupabase();
                                await sb?.rpc("vote_chat_poll", { p_message_id: m.id, p_option_index: idx });
                                loadAll(true);
                              }}
                              style={{
                                width: "100%",
                                textAlign: isAr ? "right" : "left",
                                padding: "5px 9px",
                                marginBottom: "4px",
                                borderRadius: "9px",
                                border: isMyChoice ? "1px solid var(--accent-bright)" : "1px solid var(--border-color)",
                                background: isMyChoice ? "rgba(16, 185, 129, 0.22)" : "rgba(0,0,0,0.22)",
                                color: "var(--text-primary)",
                                cursor: "pointer",
                                display: "flex",
                                justifyContent: "space-between",
                                fontSize: "12px",
                                fontWeight: 700,
                              }}
                            >
                              <span>
                                {isMyChoice ? "✅ " : ""}
                                {opt}
                              </span>
                              <span>
                                {optCount} ({pct}%)
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    ) : st ? (
                      <div className="jk-sticker-card">
                        <div style={{ fontSize: "26px" }}>{st.emoji}</div>
                        <span className="jk-sticker-label">{isAr ? st.ar : st.en}</span>
                      </div>
                    ) : (
                      <div className="jk-bubble-body">{m.content}</div>
                    )}

                    <div className="jk-bubble-footer">
                      {m.is_edited && (
                        <span style={{ fontSize: "9.5px", color: "var(--text-secondary)" }}>
                          {isAr ? "معدّلة" : "edited"}
                        </span>
                      )}
                      <span style={{ fontSize: "10px", fontWeight: 700, color: "var(--text-secondary)" }}>
                        {timeStr12h}
                      </span>
                    </div>

                    {activeReactions.length > 0 && (
                      <div className="jk-reaction-bar" style={{ marginTop: "3px" }}>
                        {activeReactions.map((em) => (
                          <button
                            key={em}
                            type="button"
                            className="jk-reaction-chip"
                            style={{ borderColor: "var(--accent)", background: "var(--accent-glow)" }}
                            onClick={async () => {
                              const sb = getSupabase();
                              await sb?.rpc("toggle_message_reaction", { p_message_id: m.id, p_emoji: em });
                              loadAll(true);
                            }}
                          >
                            {em} {reacts[em].length}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {mine && AvatarBadge}
                </div>
              </div>
            );
          })}
          <div ref={chatEndRef} />
        </div>

        {typingUsers.length > 0 && (
          <div className="jk-typing-indicator">
            <span className="jk-dots">
              <span />
              <span />
              <span />
            </span>
            <span>
              {typingUsers.join("، ")} {isAr ? "يكتب الآن..." : "is typing..."}
            </span>
          </div>
        )}

        {mentionCandidates.length > 0 && (
          <div
            style={{
              padding: "6px 12px",
              background: "var(--bg-secondary)",
              borderTop: "1px solid var(--border-color)",
              display: "flex",
              gap: "6px",
              overflowX: "auto",
            }}
          >
            {mentionCandidates.map((p) => (
              <button
                key={p.id}
                type="button"
                className="jk-btn jk-btn-secondary jk-btn-sm"
                style={{ flexShrink: 0 }}
                onClick={() => applyMention(p.display_name)}
              >
                @{p.display_name}
              </button>
            ))}
          </div>
        )}

        {(replyingTo || editingMsg) && (
          <div
            style={{
              padding: "7px 14px",
              background: "var(--bg-secondary)",
              borderTop: "1px solid var(--accent)",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
            }}
          >
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: "11px", fontWeight: 800, color: "var(--accent-bright)" }}>
                {editingMsg
                  ? isAr ? "تعديل الرسالة ✏️" : "Editing message"
                  : `${isAr ? "رد على" : "Replying to"} ${replyingTo.profiles?.display_name || "لاعب"} ↩️`}
              </div>
              <div
                style={{
                  fontSize: "12px",
                  color: "var(--text-secondary)",
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {(editingMsg || replyingTo).content}
              </div>
            </div>
            <button
              type="button"
              className="jk-btn jk-btn-secondary jk-btn-sm"
              onClick={() => {
                setReplyingTo(null);
                setEditingMsg(null);
                setMsgText("");
              }}
            >
              <X size={14} />
            </button>
          </div>
        )}

        {stickerOpen && match.chat_enabled && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, 1fr)",
              gap: "8px",
              padding: "10px 14px",
              background: "var(--bg-secondary)",
              borderTop: "1px solid var(--border-color)",
            }}
          >
            {STICKERS.map((s) => (
              <button
                key={s.code}
                type="button"
                className="jk-btn jk-btn-secondary"
                style={{ flexDirection: "column", padding: "8px 6px", gap: "4px" }}
                onClick={() => sendMessage(undefined, s)}
              >
                <span style={{ fontSize: "20px" }}>{s.emoji}</span>
                <span style={{ fontSize: "11px" }}>{isAr ? s.ar : s.en}</span>
              </button>
            ))}
          </div>
        )}

        {match.chat_enabled ? (
          <form
            onSubmit={(e) => sendMessage(e)}
            style={{
              display: "flex",
              gap: "6px",
              padding: "9px 12px",
              background: "var(--bg-secondary)",
              borderTop: "1px solid var(--border-color)",
            }}
          >
            <button
              type="button"
              className={`jk-btn ${stickerOpen ? "jk-btn-primary" : "jk-btn-secondary"} jk-btn-sm`}
              onClick={() => setStickerOpen(!stickerOpen)}
            >
              <Smile size={18} />
            </button>
            <button
              type="button"
              className="jk-btn jk-btn-secondary jk-btn-sm"
              onClick={() => setPollModalOpen(true)}
            >
              <BarChart2 size={18} />
            </button>
            <input
              ref={inputRef}
              className="jk-input"
              value={msgText}
              onChange={(e) => handleMsgInputChange(e.target.value)}
              placeholder={isAr ? "اكتب رسالة أو @ لمنشن لاعب..." : "Message or @mention..."}
            />
            <button type="submit" className="jk-btn jk-btn-primary">
              <Send size={16} />
            </button>
          </form>
        ) : (
          <div style={{ padding: "12px", textAlign: "center", color: "var(--text-secondary)", fontSize: "13px" }}>
            {isAr ? "الشات مغلق من قِبل منظم الحجز." : "Chat locked."}
          </div>
        )}
      </div>
    );
  }

  // ==================== شاشة تفاصيل المباراة ====================
  const realMadridTeam = starters.filter((p) => p.team_side === "A");
  const barcelonaTeam = starters.filter((p) => p.team_side === "B");
  const myVote = votes.find((v) => v.voter_id === currentUserId);
  const enrolledIds = new Set(participants.filter((p) => !p.is_guest).map((p) => p.user_id));
  const availableFriends = mutualFriends.filter((f) => f.friend && !enrolledIds.has(f.following_id));
  const maxSelectablePrefs = Math.max(1, Number(match.home_team_size || 6) - 1);

  let rmWins = 0;
  let barcaWins = 0;
  let totalGoalDiff = 0;
  pastMatches.forEach((pm) => {
    const hs = Number(pm.home_score ?? 0);
    const as = Number(pm.away_score ?? 0);
    totalGoalDiff += Math.abs(hs - as);
    if (hs > as) rmWins++;
    else if (as > hs) barcaWins++;
  });

  return (
    <div className="jk-screen">
      {/* بوستر المباراة والتشكيلة */}
      <MatchPosterModal
        open={posterOpen}
        onClose={() => setPosterOpen(false)}
        match={match}
        starters={starters}
        perPlayer={perPlayer}
        dayLabel={dayLabel}
        timeLabel={format12hArabic(match.starts_at, isAr)}
        inviteUrl={inviteUrl}
        isAr={isAr}
        onNotify={onNotify}
      />

      {/* نافذة إضافة ضيف (+1) */}
      {guestModalOpen && (
        <div className="jk-msg-menu-sheet" style={{ alignItems: "center" }} onClick={() => setGuestModalOpen(false)}>
          <form className="jk-msg-menu-card" onSubmit={handleAddGuest} onClick={(e) => e.stopPropagation()}>
            <div className="jk-match-top">
              <h4 style={{ margin: 0 }}>{isAr ? "إضافة ضيف (+1) لإكمال العدد ⚽" : "Add Guest (+1)"}</h4>
              <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setGuestModalOpen(false)}>
                <X size={14} />
              </button>
            </div>
            <div className="jk-field" style={{ marginTop: "10px" }}>
              <label className="jk-label">{isAr ? "اسم الضيف الذي سيحضر معك" : "Guest Name"}</label>
              <input
                className="jk-input"
                value={guestNameInput}
                onChange={(e) => setGuestNameInput(e.target.value)}
                placeholder={isAr ? "مثال: محمد صاحبي..." : "Guest name..."}
                required
              />
            </div>
            <button type="submit" className="jk-btn jk-btn-primary jk-btn-full">
              {isAr ? "إضافة الضيف للقائمة" : "Add Guest"}
            </button>
          </form>
        </div>
      )}

      {/* نافذة استبيان تفضيلات اللعب المشترك */}
      {prefModalOpen && (
        <div className="jk-msg-menu-sheet" style={{ alignItems: "center" }} onClick={() => setPrefModalOpen(false)}>
          <form className="jk-msg-menu-card" onSubmit={handleSavePrefs} onClick={(e) => e.stopPropagation()}>
            <div className="jk-match-top">
              <h4 style={{ margin: 0 }}>{isAr ? "اختر زملاءك المفضلين في الفرقة 🤝" : "Teammate Poll"}</h4>
              <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setPrefModalOpen(false)}>
                <X size={14} />
              </button>
            </div>
            <p className="jk-screen-subtitle" style={{ fontSize: "12px", marginTop: "4px" }}>
              {isAr
                ? `اختر حتى ${maxSelectablePrefs} لاعبين تحب أن تلعب معهم. عند التبادل سيتم جمعكم في نفس الفريق!`
                : `Pick up to ${maxSelectablePrefs} teammates. Mutual picks play together!`}
            </p>
            <div style={{ maxHeight: "240px", overflowY: "auto", margin: "10px 0" }}>
              {starters
                .filter((p) => p.user_id && p.user_id !== currentUserId && !p.is_guest)
                .map((p) => {
                  const checked = selectedPrefs.includes(p.user_id);
                  return (
                    <div
                      key={p.id}
                      className="jk-list-row"
                      style={{ cursor: "pointer" }}
                      onClick={() => {
                        if (checked) {
                          setSelectedPrefs((prev) => prev.filter((id) => id !== p.user_id));
                        } else if (selectedPrefs.length < maxSelectablePrefs) {
                          setSelectedPrefs((prev) => [...prev, p.user_id]);
                        } else {
                          onNotify(isAr ? `الحد الأقصى ${maxSelectablePrefs} لاعبين` : "Max reached", "error");
                        }
                      }}
                    >
                      <span style={{ fontWeight: 700 }}>{p.display_name}</span>
                      <span className={`jk-badge ${checked ? "" : "warn"}`}>
                        {checked ? "✅ تم الاختيار" : "+ اختر"}
                      </span>
                    </div>
                  );
                })}
            </div>
            <button type="submit" className="jk-btn jk-btn-primary jk-btn-full">
              {isAr ? "حفظ اختياراتي" : "Save Preferences"}
            </button>
          </form>
        </div>
      )}

      {/* نافذة إلغاء اللعب بسبب الجو */}
      {weatherCancelOpen && (
        <div className="jk-msg-menu-sheet" style={{ alignItems: "center" }} onClick={() => setWeatherCancelOpen(false)}>
          <form className="jk-msg-menu-card" onSubmit={handleWeatherCancel} onClick={(e) => e.stopPropagation()}>
            <div className="jk-match-top">
              <h4 style={{ margin: 0, color: "#ef4444" }}>
                {isAr ? "إلغاء اللعب بسبب الجو أو اعتذار الملعب 🌧️" : "Weather / Pitch Cancellation"}
              </h4>
              <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setWeatherCancelOpen(false)}>
                <X size={14} />
              </button>
            </div>
            <div className="jk-field" style={{ marginTop: "10px" }}>
              <label className="jk-label">{isAr ? "نص الرسالة التي ستصل لجميع اللاعبين" : "Message to players"}</label>
              <textarea
                className="jk-textarea"
                rows={3}
                value={weatherCancelReason}
                onChange={(e) => setWeatherCancelReason(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="jk-btn jk-btn-danger jk-btn-full">
              {isAr ? "تأكيد الإلغاء وإرسال إشعار للجميع" : "Confirm & Notify All"}
            </button>
          </form>
        </div>
      )}

      {/* نافذة تسجيل النتيجة النهائية */}
      {scoreModalOpen && (
        <div className="jk-msg-menu-sheet" style={{ alignItems: "center" }} onClick={() => setScoreModalOpen(false)}>
          <form className="jk-msg-menu-card" onSubmit={handleSaveScore} onClick={(e) => e.stopPropagation()}>
            <div className="jk-match-top">
              <h4 style={{ margin: 0 }}>{isAr ? "تسجيل نتيجة المباراة النهائية 🏆" : "Match Final Score"}</h4>
              <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setScoreModalOpen(false)}>
                <X size={14} />
              </button>
            </div>
            <div className="jk-row-2" style={{ marginTop: "10px" }}>
              <div className="jk-field">
                <label className="jk-label">{isExternal ? "👑 فريقنا" : "👑 ريال مدريد"}</label>
                <input
                  className="jk-input"
                  type="number"
                  min={0}
                  max={99}
                  value={homeScoreInput}
                  onChange={(e) => setHomeScoreInput(e.target.value)}
                />
              </div>
              <div className="jk-field">
                <label className="jk-label">{isExternal ? "⚔️ الفرقة المنافسة" : "🔵🔴 برشلونة"}</label>
                <input
                  className="jk-input"
                  type="number"
                  min={0}
                  max={99}
                  value={awayScoreInput}
                  onChange={(e) => setAwayScoreInput(e.target.value)}
                />
              </div>
            </div>
            <button type="submit" className="jk-btn jk-btn-primary jk-btn-full">
              {isAr ? "حفظ النتيجة في سجل المواجهات" : "Save Score"}
            </button>
          </form>
        </div>
      )}

      {/* نافذة سجل المواجهات المباشرة */}
      {h2hOpen && (
        <div className="jk-msg-menu-sheet" style={{ alignItems: "center" }} onClick={() => setH2hOpen(false)}>
          <div className="jk-msg-menu-card" style={{ maxHeight: "82vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div className="jk-match-top">
              <h4 style={{ margin: 0 }}>{isAr ? "سجل المواجهات المباشرة 📊🏆" : "Head-to-Head History"}</h4>
              <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setH2hOpen(false)}>
                <X size={14} />
              </button>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: "8px",
                margin: "12px 0",
                textAlign: "center",
              }}
            >
              <div className="jk-card" style={{ marginBottom: 0, padding: "10px 6px", background: "var(--bg-primary)" }}>
                <div style={{ fontSize: "18px", fontWeight: 900, color: "#fbbf24" }}>{rmWins}</div>
                <div style={{ fontSize: "11px" }}>👑 ريال مدريد</div>
              </div>
              <div className="jk-card" style={{ marginBottom: 0, padding: "10px 6px", background: "var(--bg-primary)" }}>
                <div style={{ fontSize: "18px", fontWeight: 900, color: "#10b981" }}>{totalGoalDiff}</div>
                <div style={{ fontSize: "11px" }}>{isAr ? "إجمالي فرق الأهداف" : "Goal Diff"}</div>
              </div>
              <div className="jk-card" style={{ marginBottom: 0, padding: "10px 6px", background: "var(--bg-primary)" }}>
                <div style={{ fontSize: "18px", fontWeight: 900, color: "#60a5fa" }}>{barcaWins}</div>
                <div style={{ fontSize: "11px" }}>🔵🔴 برشلونة</div>
              </div>
            </div>

            {pastMatches.length === 0 ? (
              <p className="jk-screen-subtitle" style={{ textAlign: "center" }}>
                {isAr ? "لا توجد نتائج مسجلة بعد." : "No recorded scores yet."}
              </p>
            ) : (
              pastMatches.map((pm) => {
                const diff = Math.abs(Number(pm.home_score) - Number(pm.away_score));
                return (
                  <div
                    key={pm.id}
                    className="jk-card"
                    style={{ background: "var(--bg-primary)", padding: "10px 12px", marginBottom: "8px" }}
                  >
                    <div className="jk-match-top" style={{ marginBottom: "4px" }}>
                      <b style={{ fontSize: "13px" }}>
                        {pm.is_external_challenge ? "فريقنا" : "👑 ريال مدريد"} ({pm.home_score}) - ({pm.away_score}){" "}
                        {pm.is_external_challenge ? "المنافس" : "برشلونة 🔵🔴"}
                      </b>
                      <span className="jk-badge">
                        {diff === 0 ? (isAr ? "تعادل" : "Draw") : isAr ? `فرق ${diff} جول` : `+${diff} GD`}
                      </span>
                    </div>
                    <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                      {pm.title} · {new Date(pm.starts_at).toLocaleDateString("en-CA")}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* شريط العنوان */}
      <div className="jk-screen-header">
        <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={onBack}>
          {isAr ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          {isAr ? "رجوع" : "Back"}
        </button>
        <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
          <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setH2hOpen(true)}>
            <History size={14} /> {isAr ? "المواجهات" : "H2H"}
          </button>
          <span className={`jk-badge ${starters.length >= capacity ? "full" : ""}`}>
            {starters.length} / {capacity}
          </span>
        </div>
      </div>

      {/* تنبيه إلغاء اللعب بسبب الجو إن وجد */}
      {match.status === "cancelled" && (
        <div
          className="jk-card"
          style={{
            borderColor: "#ef4444",
            background: "rgba(239, 68, 68, 0.16)",
            marginBottom: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", color: "#f87171", fontWeight: 900 }}>
            <AlertTriangle size={18} />
            <span>{isAr ? "تنبيه هام: اللعب ملغي اليوم" : "Match Cancelled"}</span>
          </div>
          <p style={{ margin: "6px 0 0", fontSize: "13px", lineHeight: 1.5 }}>
            {match.cancel_reason || (isAr ? "تم إلغاء الحجز بسبب سوء الأحوال الجوية." : "Cancelled due to weather.")}
          </p>
        </div>
      )}

      {/* بطاقة تفاصيل الحجز */}
      <div className="jk-hero-banner">
        <div className="jk-match-top">
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
            <span className={`jk-badge ${match.status !== "open" ? "full" : ""}`}>
              {match.status === "open"
                ? isAr ? "التسجيل مفتوح" : "Open"
                : match.status === "cancelled"
                ? isAr ? "ملغي" : "Cancelled"
                : isAr ? "مغلق" : "Closed"}
            </span>
            {isExternal && (
              <span className="jk-badge warn">{isAr ? "⚔️ تحدي ضد فرقة خارجية" : "External Challenge"}</span>
            )}
          </div>
          <span style={{ fontSize: "12px", fontWeight: 800, color: "var(--accent-bright)" }}>
            <Flame size={12} style={{ verticalAlign: "middle" }} />{" "}
            {match.is_recurring && isAr ? `ثابت · ${dayLabel}` : dayLabel}
          </span>
        </div>

        <h2 className="jk-match-title" style={{ fontSize: "20px" }}>
          {match.title}
        </h2>

        <div className="jk-meta-row">
          <span className="jk-meta-item">
            <MapPin size={14} color="#10b981" /> {match.venue_name}
          </span>
          <span className="jk-meta-item">
            <Calendar size={14} /> {kickoffDate.toLocaleDateString("en-CA")}
          </span>
          <span className="jk-meta-item">
            <Clock size={14} /> {format12hArabic(match.starts_at, isAr)}
          </span>
        </div>

        {weatherInfo && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "8px 12px",
              borderRadius: "12px",
              background: "rgba(56, 189, 248, 0.1)",
              border: "1px solid rgba(56, 189, 248, 0.28)",
              marginBottom: "10px",
              fontSize: "12px",
            }}
          >
            <span style={{ display: "flex", alignItems: "center", gap: "6px", fontWeight: 700 }}>
              <Thermometer size={14} color="#38bdf8" />
              {isAr ? `الطقس وقت الماتش: ${weatherInfo.temp}°C — ${weatherInfo.label}` : `${weatherInfo.temp}°C · ${weatherInfo.label}`}
            </span>
            {isOrganizer && match.status !== "cancelled" && (
              <button
                type="button"
                className="jk-btn jk-btn-danger jk-btn-sm"
                style={{ padding: "4px 8px", fontSize: "11px" }}
                onClick={() => setWeatherCancelOpen(true)}
              >
                <CloudRain size={13} /> {isAr ? "إلغاء (مطر/عذر)" : "Rain Cancel"}
              </button>
            )}
          </div>
        )}

        {hasFinalScore && (
          <div
            style={{
              padding: "10px 14px",
              borderRadius: "12px",
              background: "linear-gradient(135deg, rgba(251, 191, 36, 0.16), rgba(16, 185, 129, 0.14))",
              border: "1px solid rgba(251, 191, 36, 0.4)",
              marginBottom: "10px",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              fontWeight: 900,
              fontSize: "14px",
            }}
          >
            <span>{isExternal ? `👑 فريقنا (${match.home_score})` : `👑 ريال مدريد (${match.home_score})`}</span>
            <span style={{ color: "#fbbf24" }}>VS</span>
            <span>{isExternal ? `(${match.away_score}) المنافس ⚔️` : `(${match.away_score}) برشلونة 🔵🔴`}</span>
          </div>
        )}

        <div className="jk-countdown-pill">
          <span style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--accent-bright)" }}>
            <Clock size={15} /> {formatCountdown()}
          </span>
          <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
            {Math.round((starters.length / Math.max(1, capacity)) * 100)}%
          </span>
        </div>

        {totalCost > 0 && (
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              padding: "10px 12px",
              borderRadius: "12px",
              background: "rgba(16, 185, 129, 0.12)",
              border: "1px solid rgba(16, 185, 129, 0.28)",
              marginBottom: "12px",
              fontSize: "13px",
            }}
          >
            <span>
              <Coins size={15} style={{ verticalAlign: "middle", color: "#10b981" }} />{" "}
              {isExternal
                ? isAr ? `نصيب فريقنا: ${ourTeamCost} ج.م (من ${totalCost})` : `Our Half: ${ourTeamCost}`
                : isAr ? `إجمالي الملعب: ${totalCost} ج.م` : `Total Pitch: ${totalCost}`}
            </span>
            <b style={{ color: "var(--accent-bright)" }}>
              {isAr ? `نصيب الفرد: ${perPlayer} ج.م` : `Per Player: ${perPlayer}`}
            </b>
          </div>
        )}

        <div className="jk-progress-bar">
          <div
            className="jk-progress-fill"
            style={{ width: `${Math.min(100, (starters.length / Math.max(1, capacity)) * 100)}%` }}
          />
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {myRow && (myRow.status === "starter" || myRow.status === "waitlist") ? (
            <>
              <button type="button" className="jk-btn jk-btn-danger" disabled={busy} onClick={handleWithdraw}>
                {isAr ? `اعتذار (${myRow.status === "starter" ? "أساسي" : "انتظار"})` : "Withdraw"}
              </button>
              {myRow.status === "starter" && (
                <button
                  type="button"
                  className={`jk-btn ${myRow.is_checked_in ? "jk-btn-primary" : "jk-btn-secondary"}`}
                  onClick={handleToggleCheckIn}
                >
                  <CheckCircle2 size={15} />
                  {myRow.is_checked_in
                    ? isAr ? "تم تأكيد الحضور ✅" : "Checked In ✅"
                    : isAr ? "أنا نازل الملعب ✅" : "Check-In ✅"}
                </button>
              )}
              {match.status === "open" && (
                <button type="button" className="jk-btn jk-btn-secondary" onClick={() => setGuestModalOpen(true)}>
                  <UserPlus size={15} /> {isAr ? "+1 ضيف" : "+1 Guest"}
                </button>
              )}
            </>
          ) : (
            <>
              <button
                type="button"
                className="jk-btn jk-btn-primary"
                disabled={busy || match.status !== "open"}
                onClick={handleJoin}
              >
                <UserPlus size={16} />
                {match.status !== "open"
                  ? isAr ? "التسجيل مغلق" : "Closed"
                  : starters.length < capacity
                  ? isAr ? "احجز مكانك الآن" : "Join Squad"
                  : isAr ? "انضم لقائمة الانتظار" : "Join Waitlist"}
              </button>
              {match.status === "open" && (
                <button type="button" className="jk-btn jk-btn-secondary" disabled={busy} onClick={handleMaybeJoin}>
                  {myRow?.status === "maybe"
                    ? isAr ? "مسجل: احتمال أجي ⏳" : "Standby ✓"
                    : isAr ? "احتمال أجي" : "Maybe"}
                </button>
              )}
            </>
          )}

          <button type="button" className="jk-btn jk-btn-secondary" onClick={openChatSafely}>
            <Send size={15} /> {isAr ? `الشات (${messages.length})` : `Chat (${messages.length})`}
          </button>

          <button type="button" className="jk-btn jk-btn-secondary" onClick={() => setPosterOpen(true)}>
            <ImageIcon size={15} color="#fbbf24" /> {isAr ? "بوستر المباراة" : "Poster"}
          </button>

          {isOrganizer && (
            <button type="button" className="jk-btn jk-btn-secondary" onClick={() => setScoreModalOpen(true)}>
              <Trophy size={15} color="#fbbf24" /> {isAr ? "نتيجة الماتش" : "Score"}
            </button>
          )}

          {canShareMatch && (
            <>
              <button
                type="button"
                className="jk-btn jk-btn-secondary"
                onClick={() => {
                  navigator.clipboard?.writeText(inviteUrl);
                  onNotify(isAr ? "تم نسخ رابط الدعوة المباشر للمشاركة" : "Invite link copied");
                }}
              >
                <Link2 size={15} /> {isAr ? "نسخ الرابط" : "Copy Link"}
              </button>

              <button
                type="button"
                className="jk-btn jk-btn-secondary"
                onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(inviteUrl)}`, "_system")}
              >
                <Share2 size={15} /> {isAr ? "واتساب" : "WhatsApp"}
              </button>
            </>
          )}
        </div>
      </div>

      {/* التشكيلة المنشورة في قلب الحجز */}
      {(match.lineup_published || realMadridTeam.length > 0 || barcelonaTeam.length > 0) && subTab !== "lineup" && (
        <div
          className="jk-card"
          style={{
            borderColor: "#fbbf24",
            background: "linear-gradient(135deg, rgba(16, 185, 129, 0.12), rgba(251, 191, 36, 0.08))",
            cursor: "pointer",
          }}
          onClick={() => setSubTab("lineup")}
        >
          <div className="jk-match-top" style={{ marginBottom: "4px" }}>
            <b style={{ fontSize: "14px", color: "#fbbf24" }}>
              ⚽ {isExternal ? (isAr ? "تشكيلة فريقنا جاهزة في الملعب!" : "Our Lineup Ready!") : (isAr ? "تشكيلة الكلاسيكو نزلت في الملعب!" : "El Clasico Lineup Live!")}
            </b>
            <span className="jk-badge">{isAr ? "عرض الملعب التكتيكي" : "View Pitch"}</span>
          </div>
          <div style={{ fontSize: "12px", color: "var(--text-secondary)" }}>
            👑⚪ {realMadridTeam.map((p) => p.display_name).join(" · ")}
            {!isExternal && barcelonaTeam.length > 0 && (
              <>
                <br />
                🔵🔴 {barcelonaTeam.map((p) => p.display_name).join(" · ")}
              </>
            )}
          </div>
        </div>
      )}

      {/* التبويبات */}
      <div
        className="jk-tabs"
        style={{ gridTemplateColumns: isOrganizer || canManageDetails ? "repeat(4, 1fr)" : "repeat(3, 1fr)" }}
      >
        <button
          type="button"
          className={`jk-tab ${subTab === "squad" ? "active" : ""}`}
          onClick={() => setSubTab("squad")}
        >
          <Users size={13} /> {isAr ? "اللاعبون" : "Squad"}
        </button>
        <button
          type="button"
          className={`jk-tab ${subTab === "lineup" ? "active" : ""}`}
          onClick={() => setSubTab("lineup")}
        >
          <Shuffle size={13} /> {isAr ? "التشكيلة" : "Teams"}
        </button>
        <button
          type="button"
          className={`jk-tab ${subTab === "motm" ? "active" : ""}`}
          onClick={() => setSubTab("motm")}
        >
          <Trophy size={13} /> {isAr ? "التقييم والنجم" : "MOTM & Rate"}
        </button>
        {(isOrganizer || canManageDetails) && (
          <button
            type="button"
            className={`jk-tab ${subTab === "manage" ? "active" : ""}`}
            onClick={() => setSubTab("manage")}
          >
            <Shield size={13} /> {isAr ? "الإدارة" : "Manage"}
          </button>
        )}
      </div>

      {/* تبويب اللاعبين */}
      {subTab === "squad" && (
        <div className="jk-details-grid">
          <div className="jk-card">
            <div className="jk-match-top" style={{ flexWrap: "wrap", gap: "8px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <h4 style={{ margin: 0 }}>{isAr ? "القائمة الأساسية" : "Primary Squad"}</h4>
                <span className="jk-badge">
                  {starters.length} / {capacity}
                </span>
              </div>
              <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                {isCreator && (
                  <button
                    type="button"
                    className="jk-btn jk-btn-secondary jk-btn-sm"
                    onClick={handleAddFavoriteSquad}
                  >
                    <Star size={13} color="#fbbf24" /> {isAr ? "الشلة الثابتة" : "Favorites"}
                  </button>
                )}
                {(canManageSquad || canShareMatch) && (
                  <button
                    type="button"
                    className="jk-btn jk-btn-primary jk-btn-sm"
                    onClick={() => setFriendPickerOpen(!friendPickerOpen)}
                  >
                    <UserPlus size={13} /> {isAr ? "دعوة / إضافة صديق" : "Invite Friend"}
                  </button>
                )}
                {isCreator && starters.length < capacity && match.status === "open" && (
                  <button
                    type="button"
                    className="jk-btn jk-btn-danger jk-btn-sm"
                    onClick={handleSendSos}
                  >
                    <Siren size={13} /> SOS
                  </button>
                )}
              </div>
            </div>

            {(canManageSquad || canShareMatch) && friendPickerOpen && (
              <div
                style={{
                  padding: "10px",
                  borderRadius: "12px",
                  background: "var(--bg-primary)",
                  border: "1px solid var(--accent)",
                  marginBottom: "12px",
                }}
              >
                <div className="jk-match-top" style={{ marginBottom: "6px" }}>
                  <b style={{ fontSize: "12.5px", color: "var(--accent-bright)" }}>
                    {isAr ? "أصدقاؤك المتبادلون (دعوة أو إضافة مباشرة):" : "Mutual Friends:"}
                  </b>
                  <button
                    type="button"
                    className="jk-btn jk-btn-secondary jk-btn-sm"
                    onClick={() => setFriendPickerOpen(false)}
                  >
                    <X size={13} />
                  </button>
                </div>
                {availableFriends.length === 0 ? (
                  <p className="jk-screen-subtitle" style={{ margin: 0, fontSize: "12px" }}>
                    {isAr
                      ? "جميع أصدقائك مسجلون بالفعل أو أضف أصدقاء جدد بكود اللاعب من صفحتك."
                      : "All mutual friends already joined."}
                  </p>
                ) : (
                  availableFriends.map((row) => (
                    <div key={row.following_id} className="jk-list-row" style={{ padding: "6px 0" }}>
                      <span style={{ fontSize: "13px", fontWeight: 700 }}>{row.friend.display_name}</span>
                      <div style={{ display: "flex", gap: "6px" }}>
                        {canShareMatch && (
                          <button
                            type="button"
                            className="jk-btn jk-btn-secondary jk-btn-sm"
                            onClick={() => handleInviteFriend(row.following_id)}
                          >
                            {isAr ? "دعوة ✉️" : "Invite"}
                          </button>
                        )}
                        {canManageSquad && (
                          <button
                            type="button"
                            className="jk-btn jk-btn-primary jk-btn-sm"
                            onClick={() => handleAddFriendToMatch(row.following_id)}
                          >
                            {isAr ? "+ إضافة" : "+ Add"}
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {starters.length === 0 && (
              <p className="jk-screen-subtitle">
                {isAr ? "لا يوجد لاعبون مسجلون بعد. اضغط على (احجز مكانك الآن)!" : "No starters yet."}
              </p>
            )}

            {starters.map((p, idx) => {
              const isAst = assistants.some((a) => a.user_id === p.user_id);
              const isMotmCrown = motmWinnerId && p.user_id === motmWinnerId;
              return (
                <div key={p.id} className="jk-list-row">
                  <div
                    style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", minWidth: 0, flex: 1 }}
                    onClick={() => p.user_id && !p.is_guest && onOpenPlayer(p.user_id)}
                  >
                    <span
                      className="jk-initials-avatar"
                      style={{ width: "28px", height: "28px", minWidth: "28px", fontSize: "12px" }}
                    >
                      {idx + 1}
                    </span>
                    <div style={{ minWidth: 0 }}>
                      <b style={{ display: "block", fontSize: "13.5px" }}>
                        {p.display_name || profilesMap[p.user_id]?.display_name || "لاعب"}{" "}
                        {isMotmCrown ? "👑" : ""} {isAst ? "🛡️" : ""}
                      </b>
                      <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
                        {p.is_checked_in && (
                          <span style={{ fontSize: "10.5px", color: "#10b981", fontWeight: 800 }}>
                            {isAr ? "نازل الملعب ✅" : "Checked-in ✅"}
                          </span>
                        )}
                        {ourTeamCost > 0 && (
                          <span style={{ fontSize: "11px", color: p.is_paid ? "#10b981" : "#fbbf24", fontWeight: 700 }}>
                            {p.is_paid
                              ? isAr ? `دفع (${perPlayer} ج.م) ✅` : "Paid ✅"
                              : isAr ? `مطلوب ${perPlayer} ج.م ⏳` : `Due ${perPlayer} ⏳`}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "5px", flexShrink: 0 }}>
                    {canManageSquad && ourTeamCost > 0 && (
                      <button
                        type="button"
                        className={`jk-btn ${p.is_paid ? "jk-btn-primary" : "jk-btn-secondary"} jk-btn-sm`}
                        onClick={async () => {
                          const sb = getSupabase();
                          await sb?.from("participants").update({ is_paid: !p.is_paid }).eq("id", p.id);
                          loadAll(true);
                        }}
                      >
                        <Coins size={13} />
                      </button>
                    )}
                    {isOrganizer && p.user_id && p.user_id !== match.organizer_id && !p.is_guest && (
                      <button
                        type="button"
                        className={`jk-btn ${isAst ? "jk-btn-warn" : "jk-btn-secondary"} jk-btn-sm`}
                        onClick={() => toggleAssistant(p.user_id)}
                      >
                        <Shield size={13} />
                      </button>
                    )}
                    {isOrganizer && p.user_id && p.user_id !== match.organizer_id && !p.is_guest && (
                      <button
                        type="button"
                        className="jk-btn jk-btn-warn jk-btn-sm"
                        onClick={async () => {
                          const sb = getSupabase();
                          if (!sb) return;
                          const { data } = await sb.rpc("mark_player_no_show", { p_participant_id: p.id });
                          if (data?.ok) {
                            onNotify(isAr ? "تم تسجيل غياب بدون اعتذار" : "No-show recorded");
                            loadAll(true);
                            onRefresh();
                          }
                        }}
                      >
                        <UserX size={13} />
                      </button>
                    )}
                    {canManageSquad && (
                      <button
                        type="button"
                        className="jk-btn jk-btn-danger jk-btn-sm"
                        onClick={async () => {
                          const sb = getSupabase();
                          await sb?.from("participants").update({ status: "withdrawn" }).eq("id", p.id);
                          loadAll(true);
                          onRefresh();
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="jk-card">
            <div className="jk-match-top">
              <h4 style={{ margin: 0 }}>{isAr ? "قائمة الانتظار والاحتياطي" : "Waitlist & Standby"}</h4>
              <span className="jk-badge warn">{waitlist.length + maybeList.length}</span>
            </div>
            {waitlist.length === 0 && maybeList.length === 0 && (
              <p className="jk-screen-subtitle">{isAr ? "قائمة الانتظار فارغة." : "Empty."}</p>
            )}
            {waitlist.map((p, idx) => (
              <div key={p.id} className="jk-list-row">
                <span>
                  <b>#{idx + 1}</b> {p.display_name || profilesMap[p.user_id]?.display_name}
                </span>
                {canManageSquad && (
                  <button
                    type="button"
                    className="jk-btn jk-btn-primary jk-btn-sm"
                    style={{ flexShrink: 0 }}
                    onClick={async () => {
                      if (starters.length >= capacity) {
                        onNotify(isAr ? "القائمة الأساسية مكتملة" : "Full", "error");
                        return;
                      }
                      const sb = getSupabase();
                      await sb?.from("participants").update({ status: "starter" }).eq("id", p.id);
                      loadAll(true);
                      onRefresh();
                    }}
                  >
                    {isAr ? "تصعيد" : "Promote"}
                  </button>
                )}
              </div>
            ))}
            {maybeList.map((p) => (
              <div key={p.id} className="jk-list-row">
                <span style={{ color: "#fbbf24" }}>
                  ⏳ {p.display_name} <small>({isAr ? "احتمال ييجي" : "Maybe"})</small>
                </span>
                {canManageSquad && starters.length < capacity && (
                  <button
                    type="button"
                    className="jk-btn jk-btn-secondary jk-btn-sm"
                    onClick={async () => {
                      const sb = getSupabase();
                      await sb?.from("participants").update({ status: "starter" }).eq("id", p.id);
                      loadAll(true);
                      onRefresh();
                    }}
                  >
                    {isAr ? "تثبيت أساسي" : "Confirm"}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* تبويب التشكيلة */}
      {subTab === "lineup" && (
        <div className="jk-card">
          <div style={{ marginBottom: "12px" }}>
            <div className="jk-match-top" style={{ marginBottom: "8px" }}>
              <h4 style={{ margin: 0 }}>
                {isExternal
                  ? isAr ? "التشكيلة التكتيكية لفريقنا 👑⚪" : "Our Tactical Pitch Lineup"
                  : isAr ? "ملعب التشكيلة: ريال مدريد vs برشلونة" : "Tactical Pitch: Real Madrid vs Barcelona"}
              </h4>
              <div style={{ display: "flex", gap: "6px" }}>
                <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setPosterOpen(true)}>
                  <ImageIcon size={13} /> {isAr ? "بوستر" : "Poster"}
                </button>
                {(realMadridTeam.length > 0 || barcelonaTeam.length > 0) && (
                  <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={copyLineupToWhatsApp}>
                    <Copy size={13} /> {isAr ? "واتساب" : "WhatsApp"}
                  </button>
                )}
              </div>
            </div>

            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
              {myRow?.status === "starter" && !isExternal && (
                <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setPrefModalOpen(true)}>
                  <UserCheck size={13} /> {isAr ? `استبيان الزملاء (${selectedPrefs.length})` : "Teammate Poll"}
                </button>
              )}

              {canManageSquad && (
                <>
                  <button type="button" className="jk-btn jk-btn-primary jk-btn-sm" onClick={() => splitTeams("smart")}>
                    {isAr ? "نشر التشكيلة الذكية" : "Smart Lineup"}
                  </button>
                  <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => splitTeams("random")}>
                    <Shuffle size={13} /> {isAr ? "تقسيم عشوائي" : "Random"}
                  </button>
                  {!isExternal && (
                    <>
                      <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={handleRecallPreviousLineup}>
                        <History size={13} /> {isAr ? "استدعاء تشكيلة سابقة" : "Recall Last"}
                      </button>
                      <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={handleFillVacantRandomly}>
                        <Shuffle size={13} /> {isAr ? "فرز الأماكن الشاغرة" : "Fill Vacant"}
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="jk-tactical-pitch">
            <div style={{ textAlign: "center", marginBottom: "8px" }}>
              <span
                style={{
                  background: "rgba(255,255,255,0.92)",
                  color: "#0f172a",
                  padding: "3px 12px",
                  borderRadius: "999px",
                  fontSize: "11.5px",
                  fontWeight: 900,
                  border: "1.5px solid #fbbf24",
                }}
              >
                👑⚪ {isExternal ? (isAr ? "فريقنا (طقم ريال مدريد الأبيض)" : "Our Squad") : (isAr ? "ريال مدريد — الطقم الأبيض الملكي" : "Real Madrid — Home White")}
              </span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: "10px",
                padding: "8px 4px",
              }}
            >
              {realMadridTeam.map((p) => (
                <div
                  key={p.id}
                  className="jk-jersey-node"
                  onClick={async () => {
                    if (!canManageSquad || isExternal || p.user_id === match.organizer_id) return;
                    const sb = getSupabase();
                    await sb?.from("participants").update({ team_side: "B" }).eq("id", p.id);
                    onNotify(isAr ? `تم نقل ${p.display_name} إلى برشلونة 🔵🔴` : "Moved to Team B");
                    loadAll(true);
                  }}
                >
                  <div className="jk-jersey-badge jk-jersey-rm-home">
                    {(p.display_name || "P").charAt(0).toUpperCase()}
                  </div>
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 800,
                      color: "#fff",
                      background: "rgba(0,0,0,0.55)",
                      padding: "1px 6px",
                      borderRadius: "6px",
                      maxWidth: "88px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    {p.display_name}
                  </span>
                  <span style={{ fontSize: "9.5px", color: "#fde68a", fontWeight: 800 }}>
                    {p.user_id === match.organizer_id ? "MID 👑" : p.pitch_slot || "MID"}
                  </span>
                </div>
              ))}

              {recalledSlots?.teamA
                .filter((id) => id === null)
                .map((_, idx) => (
                  <div key={`vac-a-${idx}`} className="jk-jersey-node">
                    <div className="jk-jersey-badge jk-jersey-vacant">؟</div>
                    <span style={{ fontSize: "10px", color: "#e2e8f0" }}>
                      {isAr ? "مكان شاغر" : "Vacant"}
                    </span>
                  </div>
                ))}
            </div>

            {!isExternal && (
              <>
                <div className="jk-pitch-midline">
                  <div className="jk-pitch-circle" />
                </div>

                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(3, 1fr)",
                    gap: "10px",
                    padding: "8px 4px",
                  }}
                >
                  {barcelonaTeam.map((p) => (
                    <div
                      key={p.id}
                      className="jk-jersey-node"
                      onClick={async () => {
                        if (!canManageSquad) return;
                        const sb = getSupabase();
                        await sb?.from("participants").update({ team_side: "A" }).eq("id", p.id);
                        onNotify(isAr ? `تم نقل ${p.display_name} إلى ريال مدريد 👑⚪` : "Moved to Team A");
                        loadAll(true);
                      }}
                    >
                      <div className="jk-jersey-badge jk-jersey-rm-away">
                        {(p.display_name || "P").charAt(0).toUpperCase()}
                      </div>
                      <span
                        style={{
                          fontSize: "11px",
                          fontWeight: 800,
                          color: "#fff",
                          background: "rgba(0,0,0,0.55)",
                          padding: "1px 6px",
                          borderRadius: "6px",
                          maxWidth: "88px",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {p.display_name}
                      </span>
                      <span style={{ fontSize: "9.5px", color: "#7dd3fc", fontWeight: 800 }}>
                        {p.pitch_slot || "MID"}
                      </span>
                    </div>
                  ))}

                  {recalledSlots?.teamB
                    .filter((id) => id === null)
                    .map((_, idx) => (
                      <div key={`vac-b-${idx}`} className="jk-jersey-node">
                        <div className="jk-jersey-badge jk-jersey-vacant">؟</div>
                        <span style={{ fontSize: "10px", color: "#e2e8f0" }}>
                          {isAr ? "مكان شاغر" : "Vacant"}
                        </span>
                      </div>
                    ))}
                </div>

                <div style={{ textAlign: "center", marginTop: "8px" }}>
                  <span
                    style={{
                      background: "rgba(15, 23, 42, 0.92)",
                      color: "#f8fafc",
                      padding: "3px 12px",
                      borderRadius: "999px",
                      fontSize: "11.5px",
                      fontWeight: 900,
                      border: "1.5px solid #38bdf8",
                    }}
                  >
                    🔵🔴 {isAr ? "برشلونة — الطقم الأسود الاحتياطي" : "Barcelona — Away Dark Kit"}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* تبويب رجل المباراة وتقييم اللاعبين لبعضهم (1-10) */}
      {subTab === "motm" && (
        <div className="jk-details-grid">
          <div className="jk-card">
            <div className="jk-match-top">
              <h4 style={{ margin: 0 }}>
                <Trophy size={16} style={{ verticalAlign: "middle", color: "#fbbf24" }} />{" "}
                {isAr ? "رجل المباراة والتتويج الملكي" : "Man of the Match"}
              </h4>
              {isOrganizer && !canVoteMotm && (
                <button
                  type="button"
                  className="jk-btn jk-btn-secondary jk-btn-sm"
                  onClick={async () => {
                    const sb = getSupabase();
                    await sb?.from("matches").update({ motm_open: true }).eq("id", matchId);
                    onNotify(isAr ? "تم فتح التصويت على رجل المباراة" : "Voting opened");
                    loadAll(true);
                  }}
                >
                  {isAr ? "فتح التصويت الآن" : "Open Voting"}
                </button>
              )}
            </div>

            {match.motm_user_id && (
              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: "12px",
                  background: "linear-gradient(135deg, rgba(251, 191, 36, 0.2), rgba(16, 185, 129, 0.14))",
                  border: "1px solid #fbbf24",
                  marginBottom: "12px",
                  fontSize: "13px",
                  fontWeight: 900,
                  color: "#fde68a",
                }}
              >
                👑 {match.motm_custom_title || "رجل المباراة"}:{" "}
                {profilesMap[match.motm_user_id]?.display_name ||
                  starters.find((s) => s.user_id === match.motm_user_id)?.display_name ||
                  "نجم المباراة"}
              </div>
            )}

            {isOrganizer && (
              <div style={{ marginBottom: "12px" }}>
                <label className="jk-label">{isAr ? "لقب التتويج من المالك (يظهر بجانب اسم الفائز):" : "Owner Crown Title:"}</label>
                <input
                  className="jk-input"
                  value={ownerMotmTitle}
                  onChange={(e) => setOwnerMotmTitle(e.target.value)}
                  placeholder="رجل المباراة 👑 / هداف الليلة ⚽"
                />
              </div>
            )}

            {canVoteMotm ? (
              starters
                .filter((p) => !p.is_guest && p.user_id)
                .map((p) => {
                  const cnt = votes.filter((v) => v.candidate_user_id === p.user_id).length;
                  const votedMe = myVote?.candidate_user_id === p.user_id;
                  const isLeader = motmWinnerId && p.user_id === motmWinnerId;
                  return (
                    <div key={p.id} className="jk-list-row">
                      <div>
                        <b>
                          {p.display_name} {isLeader ? "👑" : ""}
                        </b>
                        <span style={{ display: "block", fontSize: "11px", color: "#fbbf24" }}>
                          {isAr ? `الأصوات: ${cnt}` : `Votes: ${cnt}`}
                        </span>
                      </div>
                      <div style={{ display: "flex", gap: "6px" }}>
                        {isOrganizer && (
                          <button
                            type="button"
                            className="jk-btn jk-btn-warn jk-btn-sm"
                            onClick={() => handleCrownOwnerMotm(p.user_id)}
                            title={isAr ? "تتويج رسمي من المالك" : "Crown MOTM"}
                          >
                            <Crown size={14} /> {isAr ? "تتويج" : "Crown"}
                          </button>
                        )}
                        <button
                          type="button"
                          className={`jk-btn ${votedMe ? "jk-btn-primary" : "jk-btn-secondary"} jk-btn-sm`}
                          onClick={() => voteMotm(p.user_id)}
                        >
                          {votedMe ? (isAr ? "صوّتّ له ⭐" : "Voted ⭐") : isAr ? "تصويت" : "Vote"}
                        </button>
                      </div>
                    </div>
                  );
                })
            ) : (
              <p className="jk-screen-subtitle" style={{ textAlign: "center", padding: "16px 0" }}>
                {isAr
                  ? "يُفتح التصويت وتقييم اللاعبين تلقائيًا عند بداية موعد المباراة."
                  : "Voting & peer ratings open once the match starts."}
              </p>
            )}
          </div>

          {/* تقييم اللاعبين لبعضهم بعد الماتش (من 6 إلى 10) */}
          {canVoteMotm && (
            <div className="jk-card">
              <h4 style={{ margin: "0 0 8px" }}>
                <Star size={16} style={{ verticalAlign: "middle", color: "#fbbf24" }} />{" "}
                {isAr ? "تقييم مستوى اللاعبين في الماتش (من 10)" : "Post-Match Player Ratings (/10)"}
              </h4>
              {starters
                .filter((p) => !p.is_guest && p.user_id && p.user_id !== currentUserId)
                .map((p) => {
                  const pRates = peerRatings.filter((r) => r.rated_id === p.user_id);
                  const avg =
                    pRates.length > 0
                      ? (pRates.reduce((acc, r) => acc + Number(r.rating), 0) / pRates.length).toFixed(1)
                      : null;
                  const myGiven = pRates.find((r) => r.rater_id === currentUserId)?.rating;

                  return (
                    <div key={`rate-${p.id}`} className="jk-list-row" style={{ flexDirection: "column", alignItems: "stretch", gap: "6px" }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <b>{p.display_name}</b>
                        <span className="jk-badge">
                          {avg ? `⭐ ${avg}/10 (${pRates.length})` : isAr ? "لم يُقيّم بعد" : "No ratings"}
                        </span>
                      </div>
                      <div style={{ display: "flex", gap: "5px", flexWrap: "wrap" }}>
                        {[6, 7, 8, 9, 10].map((sc) => (
                          <button
                            key={sc}
                            type="button"
                            className={`jk-btn ${Number(myGiven) === sc ? "jk-btn-primary" : "jk-btn-secondary"} jk-btn-sm`}
                            style={{ flex: 1, minWidth: "42px" }}
                            onClick={() => handleRatePeer(p.user_id, sc)}
                          >
                            {sc}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      {/* تبويب الإدارة */}
      {subTab === "manage" && (isOrganizer || canManageDetails) && (
        <div className="jk-details-grid">
          <form className="jk-card" onSubmit={saveMatchEdits}>
            <h4 style={{ margin: "0 0 12px" }}>{isAr ? "تعديل الحجز والقطة" : "Edit Match & Fee"}</h4>
            <div className="jk-field">
              <label className="jk-label">{isAr ? "اسم المباراة" : "Match Title"}</label>
              <input className="jk-input" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} required />
            </div>
            <div className="jk-field">
              <label className="jk-label">{isAr ? "الملعب" : "Stadium"}</label>
              <input className="jk-input" value={editVenue} onChange={(e) => setEditVenue(e.target.value)} required />
            </div>
            <div className="jk-field">
              <label className="jk-label">
                {isAr ? "إجمالي حساب الملعب بالجنيه (الافتراضي 240)" : "Total Pitch Fee"}
              </label>
              <input
                className="jk-input"
                type="number"
                min={0}
                value={editCost}
                onChange={(e) => setEditCost(e.target.value)}
              />
            </div>
            <div className="jk-field">
              <label className="jk-label">{isAr ? "نظام المواجهة" : "Match Mode"}</label>
              <select
                className="jk-select"
                value={editExternalChallenge ? "external" : "internal"}
                onChange={(e) => setEditExternalChallenge(e.target.value === "external")}
              >
                <option value="internal">{isAr ? "تقسيمة داخلية (ريال مدريد vs برشلونة)" : "Internal Split"}</option>
                <option value="external">{isAr ? "تحدي ضد فرقة خارجية (فريقنا فقط)" : "External Challenge"}</option>
              </select>
            </div>
            <div className="jk-row-2">
              <div className="jk-field">
                <label className="jk-label">{isAr ? "التاريخ" : "Date"}</label>
                <input
                  className="jk-input"
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  required
                />
              </div>
              <div className="jk-field">
                <label className="jk-label">{isAr ? "الوقت" : "Time"}</label>
                <input
                  className="jk-input"
                  type="time"
                  value={editTime}
                  onChange={(e) => setEditTime(e.target.value)}
                  required
                />
              </div>
            </div>
            <div className="jk-row-2">
              <div className="jk-field">
                <label className="jk-label">{isAr ? "نوع الحجز" : "Schedule"}</label>
                <select
                  className="jk-select"
                  value={editRecurring ? "fixed" : "once"}
                  onChange={(e) => setEditRecurring(e.target.value === "fixed")}
                >
                  <option value="fixed">{isAr ? "ثابت أسبوعيًا" : "Fixed Weekly"}</option>
                  <option value="once">{isAr ? "مرة واحدة" : "One-Time"}</option>
                </select>
              </div>
              <div className="jk-field">
                <label className="jk-label">{isAr ? "الخصوصية" : "Visibility"}</label>
                <select
                  className="jk-select"
                  value={editVisibility}
                  onChange={(e) => setEditVisibility(e.target.value)}
                >
                  <option value="organizer_only">{isAr ? "خاص بالرابط والدعوات" : "Private"}</option>
                  <option value="everyone">{isAr ? "عام للأصدقاء" : "Friends"}</option>
                </select>
              </div>
            </div>
            <button type="submit" className="jk-btn jk-btn-primary jk-btn-full">
              {isAr ? "حفظ التعديلات" : "Save Changes"}
            </button>
          </form>

          <div className="jk-card">
            <h4 style={{ margin: "0 0 12px" }}>{isAr ? "التحكم في الحجز والتجديد الأسبوعي" : "Controls & Repeat"}</h4>

            {isCreator && (
              <button
                type="button"
                className="jk-btn jk-btn-primary jk-btn-full"
                style={{ marginBottom: "10px" }}
                disabled={busy}
                onClick={handleRepeatNextWeek}
              >
                <Repeat size={15} />{" "}
                {isAr ? "تكرار الحجز للأسبوع القادم (قائمة جديدة)" : "Repeat Next Week (Fresh List)"}
              </button>
            )}

            {isCreator && match.status !== "cancelled" && (
              <button
                type="button"
                className="jk-btn jk-btn-warn jk-btn-full"
                style={{ marginBottom: "10px" }}
                onClick={() => setWeatherCancelOpen(true)}
              >
                <CloudRain size={15} />{" "}
                {isAr ? "إلغاء اللعب بسبب الجو / اعتذار الملعب" : "Cancel (Weather / Pitch)"}
              </button>
            )}

            <button
              type="button"
              className="jk-btn jk-btn-secondary jk-btn-full"
              style={{ marginBottom: "10px" }}
              onClick={async () => {
                const sb = getSupabase();
                const next = match.status === "open" ? "closed" : "open";
                await sb?.from("matches").update({ status: next }).eq("id", matchId);
                onNotify(next === "closed" ? "تم إغلاق التسجيل" : "تم فتح التسجيل");
                loadAll(true);
                onRefresh();
              }}
            >
              {match.status === "open" ? <Lock size={15} /> : <Unlock size={15} />}
              {match.status === "open" ? (isAr ? "إغلاق باب التسجيل" : "Close Registration") : isAr ? "إعادة فتح التسجيل" : "Reopen"}
            </button>
            <button
              type="button"
              className="jk-btn jk-btn-danger jk-btn-full"
              onClick={async () => {
                const sb = getSupabase();
                await sb?.from("matches").update({ status: "cancelled" }).eq("id", matchId);
                onNotify(isAr ? "تم إلغاء الحجز" : "Cancelled");
                onRefresh();
                onBack();
              }}
            >
              {isAr ? "إلغاء الحجز نهائيًا" : "Cancel Match"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
