"use client";

import { useEffect, useRef, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  Flame,
  Link2,
  Lock,
  MapPin,
  Pin,
  Send,
  Settings,
  Share2,
  Shield,
  Shuffle,
  Smile,
  Trash2,
  Trophy,
  Unlock,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { getSupabase } from "@/lib/supabase";

interface MatchDetailsScreenProps {
  matchId: string;
  currentUserId: string;
  currentUserName: string;
  isOwner: boolean;
  isAr: boolean;
  onBack: () => void;
  onOpenPlayer: (userId: string) => void;
  onNotify: (msg: string) => void;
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

export default function MatchDetailsScreen({
  matchId,
  currentUserId,
  currentUserName,
  isOwner,
  isAr,
  onBack,
  onOpenPlayer,
  onNotify,
  onRefresh,
}: MatchDetailsScreenProps) {
  const [subTab, setSubTab] = useState<"squad" | "lineup" | "motm" | "manage">("squad");
  const [chatOpen, setChatOpen] = useState(false);
  const [chatAdminOpen, setChatAdminOpen] = useState(false);
  const [stickerOpen, setStickerOpen] = useState(false);
  const [friendPickerOpen, setFriendPickerOpen] = useState(false);
  const [myFriends, setMyFriends] = useState<any[]>([]);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [confirmDeleteMsgId, setConfirmDeleteMsgId] = useState<string | null>(null);

  const [match, setMatch] = useState<any>(null);
  const [participants, setParticipants] = useState<any[]>([]);
  const [profilesMap, setProfilesMap] = useState<Record<string, any>>({});
  const [assistants, setAssistants] = useState<any[]>([]);
  const [myAssistant, setMyAssistant] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [votes, setVotes] = useState<any[]>([]);

  const [msgText, setMsgText] = useState("");
  const [pinText, setPinText] = useState("");

  const [editTitle, setEditTitle] = useState("");
  const [editVenue, setEditVenue] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editCost, setEditCost] = useState("0");
  const [editHomeSize, setEditHomeSize] = useState("6");
  const [editAwaySize, setEditAwaySize] = useState("6");
  const [editVisibility, setEditVisibility] = useState("organizer_only");
  const [editRecurring, setEditRecurring] = useState(true);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const typingChanRef = useRef<any>(null);
  const typingTimeoutRef = useRef<any>(null);

  async function loadAll(silent = false) {
    const sb = getSupabase();
    if (!sb) return;
    if (!silent) setLoading(true);

    const [mRes, pRes, msgRes, astRes, voteRes] = await Promise.all([
      sb.from("matches").select("*").eq("id", matchId).single(),
      sb
        .from("participants")
        .select("*")
        .eq("match_id", matchId)
        .neq("status", "withdrawn")
        .order("created_at", { ascending: true }),
      sb
        .from("match_messages")
        .select("*, profiles:sender_id(display_name, avatar_url)")
        .eq("match_id", matchId)
        .eq("is_deleted", false)
        .order("created_at", { ascending: true }),
      sb.from("match_assistants").select("*, profiles:user_id(display_name)").eq("match_id", matchId),
      sb.from("motm_votes").select("*").eq("match_id", matchId),
    ]);

    if (mRes.data) {
      setMatch(mRes.data);
      if (!silent) {
        setEditTitle(mRes.data.title);
        setEditVenue(mRes.data.venue_name);
        setEditCost(String(mRes.data.total_cost || 0));
        setPinText(mRes.data.pinned_message || "");
        const d = new Date(mRes.data.starts_at);
        setEditDate(d.toLocaleDateString("en-CA"));
        setEditTime(d.toTimeString().slice(0, 5));
        setEditHomeSize(String(mRes.data.home_team_size));
        setEditAwaySize(String(mRes.data.away_team_size));
        setEditVisibility(mRes.data.visibility || "organizer_only");
        setEditRecurring(mRes.data.is_recurring ?? true);
      }

      if (mRes.data.organizer_id === currentUserId) {
        const { data: fData } = await sb
          .from("user_friends")
          .select("*, friend:friend_id(id, display_name, avatar_url, position)")
          .eq("user_id", currentUserId)
          .order("is_favorite", { ascending: false });
        if (fData) setMyFriends(fData);
      }
    }

    if (pRes.data) {
      setParticipants(pRes.data);
      const userIds = Array.from(new Set(pRes.data.map((x: any) => x.user_id).filter(Boolean)));
      if (userIds.length > 0) {
        const { data: profs } = await sb
          .from("profiles")
          .select("id, display_name, avatar_url, position")
          .in("id", userIds);
        if (profs) {
          const map: Record<string, any> = {};
          profs.forEach((pr: any) => {
            map[pr.id] = pr;
          });
          setProfilesMap(map);
        }
      }
    }

    if (msgRes.data) setMessages(msgRes.data);
    if (voteRes.data) setVotes(voteRes.data);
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
      .subscribe();

    const typingChan = sb.channel(`typing_${matchId}`);
    typingChan
      .on("broadcast", { event: "typing" }, ({ payload }: any) => {
        if (payload?.name && payload.userId !== currentUserId) {
          setTypingUsers((prev) => Array.from(new Set([...prev, payload.name])));
          setTimeout(() => {
            setTypingUsers((prev) => prev.filter((n) => n !== payload.name));
          }, 2500);
        }
      })
      .subscribe();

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
  }, [messages, chatOpen]);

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
  const canManageSquad = isOrganizer || Boolean(myAssistant?.can_manage_participants);
  const canModChat = isOrganizer || Boolean(myAssistant?.can_moderate_chat);
  const canManageDetails = isOrganizer || Boolean(myAssistant?.can_manage_details);

  const starters = participants.filter((p) => p.status === "starter");
  const waitlist = participants.filter((p) => p.status === "waitlist");
  const myRow = participants.find((p) => p.user_id === currentUserId);
  const capacity = match.home_team_size + match.away_team_size;

  const kickoffDate = new Date(match.starts_at);
  const diffMs = kickoffDate.getTime() - nowMs;
  const canVoteMotm = nowMs >= kickoffDate.getTime() || match.motm_open;
  const totalCost = Number(match.total_cost || 0);
  const activeCount = starters.length > 0 ? starters.length : capacity;
  const perPlayer = totalCost > 0 ? Math.ceil(totalCost / activeCount) : 0;
  const dayLabel =
    match.day_of_week || kickoffDate.toLocaleDateString(isAr ? "ar-EG" : "en-US", { weekday: "long" });
  const inviteUrl = `https://jokr-kora.vercel.app/?invite=${match.invite_token}`;

  // حساب الفائز بلقب رجل المباراة لإظهار التاج الذهبي
  let motmWinnerId: string | null = null;
  if (votes.length > 0) {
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
      onNotify(data?.error || error?.message || (isAr ? "تعذر التسجيل" : "Failed"));
      await loadAll(true);
      return;
    }
    await loadAll(true);
    onRefresh();
    setBusy(false);
    onNotify(
      data.status === "starter"
        ? isAr ? "تم تأكيد حجز مكانك في القائمة الأساسية!" : "Confirmed in primary squad!"
        : isAr ? "العدد مكتمل — تم تسجيلك في قائمة الانتظار" : "Match full — added to waitlist"
    );
  }

  async function handleWithdraw() {
    const sb = getSupabase();
    if (!sb) return;
    setBusy(true);
    const { data, error } = await sb.rpc("withdraw_from_match", { p_match_id: matchId });
    if (error || !data?.ok) {
      setBusy(false);
      onNotify(data?.error || error?.message || (isAr ? "تعذر تنفيذ الاعتذار" : "Withdraw failed"));
      return;
    }
    await loadAll(true);
    onRefresh();
    setBusy(false);
    onNotify(isAr ? "تم تسجيل اعتذارك عن الحضور" : "Withdrawn");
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

  async function handleAddFriendToMatch(friendUserId: string) {
    const sb = getSupabase();
    if (!sb) return;
    const { data, error } = await sb.rpc("organizer_add_player", {
      p_match_id: matchId,
      p_target_user_id: friendUserId,
    });
    if (error || !data?.ok) {
      onNotify(data?.error || error?.message || (isAr ? "تعذرت الإضافة" : "Failed"));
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

  async function splitTeams(mode: "smart" | "random") {
    const sb = getSupabase();
    if (!sb || starters.length < 2) {
      onNotify(isAr ? "يجب وجود لاعبين على الأقل لتقسيم التشكيلة" : "Need at least 2 starters");
      return;
    }
    const list = [...starters];
    if (mode === "random") {
      for (let i = list.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [list[i], list[j]] = [list[j], list[i]];
      }
    } else {
      list.sort((a, b) =>
        (profilesMap[a.user_id]?.position || "").localeCompare(profilesMap[b.user_id]?.position || "")
      );
    }

    await Promise.all(
      list.map((p, idx) =>
        sb
          .from("participants")
          .update({
            team_side: mode === "smart" ? (idx % 4 === 0 || idx % 4 === 3 ? "A" : "B") : idx % 2 === 0 ? "A" : "B",
          })
          .eq("id", p.id)
      )
    );
    onNotify(
      mode === "random"
        ? isAr ? "تم تقسيم الفريقين عشوائيًا!" : "Teams shuffled randomly!"
        : isAr ? "تم تقسيم الفريقين بتوازن حسب البرنامج!" : "Teams balanced automatically!"
    );
    loadAll(true);
  }

  async function toggleAssistant(targetUserId: string) {
    const sb = getSupabase();
    if (!sb || !isOrganizer) return;
    const exists = assistants.find((a) => a.user_id === targetUserId);
    if (exists) {
      await sb.from("match_assistants").delete().eq("match_id", matchId).eq("user_id", targetUserId);
      onNotify(isAr ? "تمت إزالة صلاحية المساعد من هذا الحجز" : "Assistant removed");
    } else {
      await sb.from("match_assistants").insert({
        match_id: matchId,
        user_id: targetUserId,
        can_manage_participants: true,
        can_manage_waitlist: true,
        can_moderate_chat: true,
        can_manage_details: false,
      });
      onNotify(isAr ? "تم تعيين اللاعب مساعدًا لإدارة هذا الحجز والشات!" : "Assigned as match admin!");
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

  async function sendMessage(e?: React.FormEvent, sticker?: (typeof STICKERS)[0]) {
    if (e) e.preventDefault();
    const sb = getSupabase();
    if (!sb || (!sticker && !msgText.trim())) return;
    const { error } = await sb.from("match_messages").insert({
      match_id: matchId,
      sender_id: currentUserId,
      content: sticker ? (isAr ? sticker.ar : sticker.en) : msgText.trim(),
      message_type: sticker ? "sticker" : "text",
      sticker_code: sticker ? sticker.code : null,
    });
    if (error) {
      onNotify(isAr ? "الشات متاح للمشاركين في الحجز فقط" : "Participants only");
      return;
    }
    if (!sticker) setMsgText("");
    setStickerOpen(false);
    loadAll(true);
  }

  async function confirmDeleteMessage() {
    const sb = getSupabase();
    if (!sb || !confirmDeleteMsgId) return;
    await sb
      .from("match_messages")
      .update({ is_deleted: true, deleted_by: currentUserId })
      .eq("id", confirmDeleteMsgId);
    setConfirmDeleteMsgId(null);
    onNotify(isAr ? "تم حذف الرسالة" : "Message deleted");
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
        total_cost: Number(editCost) || 0,
        home_team_size: Number(editHomeSize),
        away_team_size: Number(editAwaySize),
        visibility: editVisibility,
        updated_at: new Date().toISOString(),
      })
      .eq("id", matchId);
    if (error) {
      onNotify(error.message);
      return;
    }
    onNotify(isAr ? "تم حفظ تعديلات الحجز" : "Saved");
    loadAll(true);
    onRefresh();
  }

  if (chatOpen) {
    let lastDateStr = "";
    return (
      <div className="jk-fullscreen-chat" dir={isAr ? "rtl" : "ltr"}>
        {confirmDeleteMsgId && (
          <div className="jk-center-toast-backdrop" onClick={() => setConfirmDeleteMsgId(null)}>
            <div className="jk-center-toast-card" onClick={(e) => e.stopPropagation()}>
              <h4 style={{ margin: "0 0 8px" }}>{isAr ? "تأكيد حذف الرسالة" : "Confirm Delete"}</h4>
              <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "16px" }}>
                {isAr
                  ? "هل أنت متأكد أنك تريد حذف هذه الرسالة نهائيًا من الشات؟"
                  : "Are you sure you want to delete this message?"}
              </p>
              <div style={{ display: "flex", gap: "8px" }}>
                <button type="button" className="jk-btn jk-btn-danger" style={{ flex: 1 }} onClick={confirmDeleteMessage}>
                  {isAr ? "نعم، احذف" : "Delete"}
                </button>
                <button
                  type="button"
                  className="jk-btn jk-btn-secondary"
                  style={{ flex: 1 }}
                  onClick={() => setConfirmDeleteMsgId(null)}
                >
                  {isAr ? "إلغاء" : "Cancel"}
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="jk-chat-header">
          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setChatOpen(false)}>
              {isAr ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
            <div>
              <div style={{ fontWeight: 900, fontSize: "15px" }}>{match.title}</div>
              <div style={{ fontSize: "11px", color: "var(--accent-bright)" }}>
                {match.venue_name} · {starters.length} {isAr ? "لاعب" : "players"}
              </div>
            </div>
          </div>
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

        {chatAdminOpen && canModChat && (
          <div style={{ padding: "12px 16px", background: "var(--bg-secondary)", borderBottom: "1px solid var(--border-color)" }}>
            <div className="jk-match-top">
              <b style={{ fontSize: "13px" }}>{isAr ? "إعدادات إدارة شات هذا الحجز" : "Match Chat Admin Settings"}</b>
              <button
                type="button"
                className="jk-btn jk-btn-secondary jk-btn-sm"
                onClick={async () => {
                  const sb = getSupabase();
                  const next = !match.chat_enabled;
                  await sb?.from("matches").update({ chat_enabled: next }).eq("id", matchId);
                  onNotify(next ? (isAr ? "تم فتح الشات للجميع" : "Chat unlocked") : (isAr ? "تم قفل الشات" : "Chat locked"));
                  loadAll(true);
                }}
              >
                {match.chat_enabled ? <Lock size={13} /> : <Unlock size={13} />}
                {match.chat_enabled ? (isAr ? "قفل الشات" : "Lock Chat") : (isAr ? "فتح الشات" : "Unlock Chat")}
              </button>
            </div>
            <div style={{ display: "flex", gap: "6px", marginTop: "8px" }}>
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
              padding: "8px 14px",
              background: "rgba(16, 185, 129, 0.14)",
              borderBottom: "1px solid rgba(16, 185, 129, 0.3)",
              fontSize: "12px",
              fontWeight: 700,
              display: "flex",
              alignItems: "center",
              gap: "6px",
            }}
          >
            <Pin size={14} color="#10b981" />
            <span>{match.pinned_message}</span>
          </div>
        )}

        <div className="jk-chat-scroll">
          {messages.length === 0 && (
            <p className="jk-screen-subtitle" style={{ textAlign: "center", margin: "auto" }}>
              {isAr ? "لا توجد رسائل بعد. ابدأ المحادثة مع فريقك!" : "No messages yet."}
            </p>
          )}
          {messages.map((m) => {
            const mine = m.sender_id === currentUserId;
            const senderName = m.profiles?.display_name || (isAr ? "لاعب" : "Player");
            const senderAvatar = m.profiles?.avatar_url;
            const dt = new Date(m.created_at);
            const dateStr = dt.toLocaleDateString(isAr ? "ar-EG" : "en-US", {
              weekday: "long",
              day: "numeric",
              month: "short",
            });
            const showDivider = dateStr !== lastDateStr;
            if (showDivider) lastDateStr = dateStr;

            const timeStr = dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false });
            const st = m.message_type === "sticker" ? STICKERS.find((x) => x.code === m.sticker_code) : null;
            const reacts = m.reactions || {};

            return (
              <div key={m.id} style={{ display: "flex", flexDirection: "column" }}>
                {showDivider && <div className="jk-date-divider">{dateStr}</div>}
                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-end",
                    gap: "8px",
                    alignSelf: mine ? "flex-end" : "flex-start",
                    maxWidth: "85%",
                  }}
                >
                  {!mine && (
                    <div style={{ cursor: "pointer", flexShrink: 0 }} onClick={() => onOpenPlayer(m.sender_id)}>
                      {senderAvatar ? (
                        <img
                          src={senderAvatar}
                          alt={senderName}
                          className="jk-initials-avatar"
                          style={{ width: "30px", height: "30px", minWidth: "30px" }}
                        />
                      ) : (
                        <span
                          className="jk-initials-avatar"
                          style={{ width: "30px", height: "30px", minWidth: "30px", fontSize: "12px" }}
                        >
                          {senderName.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                  )}
                  <div className={`jk-bubble ${mine ? "mine" : ""}`} style={{ maxWidth: "100%" }}>
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: "12px",
                        marginBottom: "4px",
                      }}
                    >
                      <span
                        style={{ fontSize: "11px", fontWeight: 800, color: "var(--accent-bright)", cursor: "pointer" }}
                        onClick={() => onOpenPlayer(m.sender_id)}
                      >
                        {senderName}
                      </span>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ fontSize: "10px", color: "var(--text-secondary)" }}>{timeStr}</span>
                        {(mine || canModChat) && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteMsgId(m.id)}
                            style={{ background: "none", border: "none", color: "var(--danger)", cursor: "pointer", padding: 0 }}
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>

                    {st ? (
                      <div className="jk-sticker-card">
                        <div>{st.emoji}</div>
                        <span className="jk-sticker-label">{isAr ? st.ar : st.en}</span>
                      </div>
                    ) : (
                      <div style={{ fontSize: "14px", lineHeight: 1.5 }}>{m.content}</div>
                    )}

                    <div className="jk-reaction-bar">
                      {REACTIONS.map((em) => {
                        const cnt = Array.isArray(reacts[em]) ? reacts[em].length : 0;
                        return (
                          <button
                            key={em}
                            type="button"
                            className="jk-reaction-chip"
                            style={cnt > 0 ? { borderColor: "var(--accent)", background: "var(--accent-glow)" } : undefined}
                            onClick={async () => {
                              const sb = getSupabase();
                              await sb?.rpc("toggle_message_reaction", { p_message_id: m.id, p_emoji: em });
                              loadAll(true);
                            }}
                          >
                            {em} {cnt > 0 ? cnt : ""}
                          </button>
                        );
                      })}
                    </div>
                  </div>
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
              gap: "8px",
              padding: "10px 14px",
              background: "var(--bg-secondary)",
              borderTop: "1px solid var(--border-color)",
            }}
          >
            <button
              type="button"
              className={`jk-btn ${stickerOpen ? "jk-btn-primary" : "jk-btn-secondary"}`}
              onClick={() => setStickerOpen(!stickerOpen)}
            >
              <Smile size={18} />
            </button>
            <input
              className="jk-input"
              value={msgText}
              onChange={(e) => {
                setMsgText(e.target.value);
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
              }}
              placeholder={isAr ? "اكتب رسالة..." : "Message..."}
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

  const teamA = starters.filter((p) => p.team_side === "A");
  const teamB = starters.filter((p) => p.team_side === "B");
  const myVote = votes.find((v) => v.voter_id === currentUserId);
  const enrolledIds = new Set(participants.map((p) => p.user_id));
  const availableFriends = myFriends.filter((f) => f.friend && !enrolledIds.has(f.friend_id));

  return (
    <div className="jk-screen">
      <div className="jk-screen-header">
        <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={onBack}>
          {isAr ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          {isAr ? "رجوع" : "Back"}
        </button>
        <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
          <span className="jk-badge">#{match.invite_token}</span>
          <span className={`jk-badge ${starters.length >= capacity ? "full" : ""}`}>
            {starters.length} / {capacity}
          </span>
        </div>
      </div>

      <div className="jk-hero-banner">
        <div className="jk-match-top">
          <span className={`jk-badge ${match.status !== "open" ? "full" : ""}`}>
            {match.status === "open" ? (isAr ? "التسجيل مفتوح" : "Open") : isAr ? "التسجيل مغلق" : "Closed"}
          </span>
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
            <Clock size={14} /> {kickoffDate.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })}
          </span>
        </div>

        {/* العداد التنازلي الحي لموعد المباراة */}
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
              {isAr ? `إجمالي الملعب: ${totalCost} ج.م` : `Total Pitch: ${totalCost}`}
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
          {myRow ? (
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
            </>
          ) : (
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
          )}

          <button type="button" className="jk-btn jk-btn-secondary" onClick={() => setChatOpen(true)}>
            <Send size={15} /> {isAr ? `الشات (${messages.length})` : `Chat (${messages.length})`}
          </button>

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
            <Share2 size={15} /> {isAr ? "إرسال الرابط" : "Share Link"}
          </button>
        </div>
      </div>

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
          <Trophy size={13} /> {isAr ? "رجل المباراة" : "MOTM"}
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
              {/* زر إضافة الأصدقاء لمنشئ الحجز فقط */}
              {isCreator && (
                <button
                  type="button"
                  className="jk-btn jk-btn-primary jk-btn-sm"
                  onClick={() => setFriendPickerOpen(!friendPickerOpen)}
                >
                  <UserPlus size={13} /> {isAr ? "إضافة من أصدقائي" : "Add Friends"}
                </button>
              )}
            </div>

            {isCreator && friendPickerOpen && (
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
                    {isAr ? "اختر صديقًا لإضافته مباشرة:" : "Select friend to add:"}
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
                      ? "جميع أصدقائك مسجلون بالفعل أو قائمة أصدقائك فارغة."
                      : "All friends already joined or list empty."}
                  </p>
                ) : (
                  availableFriends.map((row) => (
                    <div key={row.friend_id} className="jk-list-row" style={{ padding: "6px 0" }}>
                      <span style={{ fontSize: "13px", fontWeight: 700 }}>{row.friend.display_name}</span>
                      <button
                        type="button"
                        className="jk-btn jk-btn-primary jk-btn-sm"
                        style={{ flexShrink: 0 }}
                        onClick={() => handleAddFriendToMatch(row.friend_id)}
                      >
                        {isAr ? "+ إضافة" : "+ Add"}
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {starters.length === 0 && (
              <p className="jk-screen-subtitle">
                {isAr ? "لا يوجد لاعبون مسجلون بعد." : "No starters yet."}
              </p>
            )}

            {starters.map((p, idx) => {
              const isAst = assistants.some((a) => a.user_id === p.user_id);
              const isMotmCrown = motmWinnerId && p.user_id === motmWinnerId;
              return (
                <div key={p.id} className="jk-list-row">
                  <div
                    style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", minWidth: 0, flex: 1 }}
                    onClick={() => p.user_id && onOpenPlayer(p.user_id)}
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
                        {totalCost > 0 && (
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
                    {canManageSquad && totalCost > 0 && (
                      <button
                        type="button"
                        className={`jk-btn ${p.is_paid ? "jk-btn-primary" : "jk-btn-secondary"} jk-btn-sm`}
                        onClick={async () => {
                          const sb = getSupabase();
                          await sb?.from("participants").update({ is_paid: !p.is_paid }).eq("id", p.id);
                          loadAll(true);
                        }}
                        title={isAr ? "تأكيد الدفع" : "Toggle Paid"}
                      >
                        <Coins size={13} />
                      </button>
                    )}
                    {isOrganizer && p.user_id && p.user_id !== match.organizer_id && (
                      <button
                        type="button"
                        className={`jk-btn ${isAst ? "jk-btn-warn" : "jk-btn-secondary"} jk-btn-sm`}
                        onClick={() => toggleAssistant(p.user_id)}
                        title={isAr ? "تعيين مساعد (أدمن) لهذا الحجز" : "Toggle Match Admin"}
                      >
                        <Shield size={13} />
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
              <h4 style={{ margin: 0 }}>{isAr ? "قائمة الانتظار" : "Waiting List"}</h4>
              <span className="jk-badge warn">{waitlist.length}</span>
            </div>
            {waitlist.length === 0 && (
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
                        onNotify(isAr ? "القائمة الأساسية مكتملة" : "Full");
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
          </div>
        </div>
      )}

      {subTab === "lineup" && (
        <div className="jk-card">
          <div style={{ marginBottom: "12px" }}>
            <h4 style={{ margin: "0 0 8px" }}>{isAr ? "تقسيم الفريقين" : "Team Lineups"}</h4>
            {canManageSquad && (
              <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                <button type="button" className="jk-btn jk-btn-primary jk-btn-sm" onClick={() => splitTeams("smart")}>
                  {isAr ? "تقسيم حسب المراكز" : "Smart Split"}
                </button>
                <button
                  type="button"
                  className="jk-btn jk-btn-secondary jk-btn-sm"
                  onClick={() => splitTeams("random")}
                >
                  <Shuffle size={13} /> {isAr ? "تقسيم عشوائي" : "Random"}
                </button>
              </div>
            )}
          </div>

          {teamA.length === 0 && teamB.length === 0 ? (
            <p className="jk-screen-subtitle" style={{ textAlign: "center", padding: "20px 0" }}>
              {isAr
                ? "لم يتم تقسيم التشكيلة بعد. اضغط على (تقسيم حسب المراكز) أو (تقسيم عشوائي)."
                : "Teams not split yet."}
            </p>
          ) : (
            <div className="jk-team-grid">
              <div className="jk-card" style={{ background: "var(--bg-primary)", borderColor: "#10b981", marginBottom: 0 }}>
                <h4 style={{ margin: "0 0 10px", color: "#34d399" }}>
                  🟢 {isAr ? `الفريق الأخضر (${teamA.length})` : `Green Team (${teamA.length})`}
                </h4>
                {teamA.map((p, idx) => (
                  <div key={p.id} className="jk-list-row">
                    <span>
                      <b>{idx + 1}.</b> {p.display_name}
                    </span>
                    <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                      {profilesMap[p.user_id]?.position || ""}
                    </span>
                  </div>
                ))}
              </div>
              <div className="jk-card" style={{ background: "var(--bg-primary)", borderColor: "#e2e8f0", marginBottom: 0 }}>
                <h4 style={{ margin: "0 0 10px", color: "#f8fafc" }}>
                  ⚪ {isAr ? `الفريق الأبيض (${teamB.length})` : `White Team (${teamB.length})`}
                </h4>
                {teamB.map((p, idx) => (
                  <div key={p.id} className="jk-list-row">
                    <span>
                      <b>{idx + 1}.</b> {p.display_name}
                    </span>
                    <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                      {profilesMap[p.user_id]?.position || ""}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {subTab === "motm" && (
        <div className="jk-card">
          <div className="jk-match-top">
            <h4 style={{ margin: 0 }}>
              <Trophy size={16} style={{ verticalAlign: "middle", color: "#fbbf24" }} />{" "}
              {isAr ? "تصويت رجل المباراة" : "Man of the Match"}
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

          {canVoteMotm ? (
            starters.map((p) => {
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
                  {p.user_id && (
                    <button
                      type="button"
                      className={`jk-btn ${votedMe ? "jk-btn-primary" : "jk-btn-secondary"} jk-btn-sm`}
                      style={{ flexShrink: 0 }}
                      onClick={() => voteMotm(p.user_id)}
                    >
                      {votedMe ? (isAr ? "تم اختياره ⭐" : "Voted ⭐") : isAr ? "تصويت" : "Vote"}
                    </button>
                  )}
                </div>
              );
            })
          ) : (
            <p className="jk-screen-subtitle" style={{ textAlign: "center", padding: "20px 0" }}>
              {isAr
                ? "يُفتح التصويت تلقائيًا عند بداية موعد المباراة ليختار كل لاعب نجم الماتش."
                : "Voting opens once the match starts."}
            </p>
          )}
        </div>
      )}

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
                {isAr ? "إجمالي حساب الملعب بالجنيه (يُقسّم تلقائيًا)" : "Total Pitch Fee"}
              </label>
              <input
                className="jk-input"
                type="number"
                min={0}
                value={editCost}
                onChange={(e) => setEditCost(e.target.value)}
              />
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
                  <option value="organizer_only">{isAr ? "خاص بالرابط" : "Private"}</option>
                  <option value="everyone">{isAr ? "عام للجميع" : "Public"}</option>
                </select>
              </div>
            </div>
            <button type="submit" className="jk-btn jk-btn-primary jk-btn-full">
              {isAr ? "حفظ التعديلات" : "Save Changes"}
            </button>
          </form>

          <div className="jk-card">
            <h4 style={{ margin: "0 0 12px" }}>{isAr ? "التحكم في التسجيل" : "Controls"}</h4>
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
