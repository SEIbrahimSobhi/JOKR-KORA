"use client";

import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Banknote,
  CalendarDays,
  Check,
  Clock3,
  Copy,
  Lock,
  Pin,
  Repeat,
  Send,
  Settings,
  Share2,
  Shield,
  Shuffle,
  Smile,
  Trash2,
  Unlock,
  UserPlus,
  Users,
  Volleyball,
  X,
} from "lucide-react";
import { getSupabase } from "@/lib/supabase";

const PRODUCTION_APP_URL = "https://jokr-kora.vercel.app";

const FOOTBALL_STICKERS = [
  { code: "goal", emoji: "⚽🔥", ar: "جووول عالمي!", en: "What a Goal!" },
  { code: "onway", emoji: "🏃‍♂️💨", ar: "جاي في الطريق", en: "On my way!" },
  { code: "keeper", emoji: "🧤🧱", ar: "سد منيع يا حارس", en: "Wall Keeper!" },
  { code: "fivemin", emoji: "⏱️⚡", ar: "فاضل 5 دقايق", en: "5 mins left!" },
  { code: "pass", emoji: "🎯👏", ar: "أسيست ولا أروع", en: "Great Assist!" },
  { code: "win", emoji: "🏆💪", ar: "الفوز لينا النهاردة", en: "Victory is ours!" },
];

const QUICK_REACTIONS = ["❤️", "🔥", "⚽", "👏", "😂"];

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
  const [tab, setTab] = useState<"squad" | "lineup" | "motm" | "manage">("squad");
  const [chatOpen, setChatOpen] = useState(false);
  const [chatSettingsOpen, setChatSettingsOpen] = useState(false);
  const [showStickers, setShowStickers] = useState(false);
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [confirmDeleteMsgId, setConfirmDeleteMsgId] = useState<string | null>(null);

  const [match, setMatch] = useState<any>(null);
  const [participants, setParticipants] = useState<any[]>([]);
  const [assistants, setAssistants] = useState<any[]>([]);
  const [myAssistantPerms, setMyAssistantPerms] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [votes, setVotes] = useState<any[]>([]);

  const [newMsg, setNewMsg] = useState("");
  const [pinText, setPinText] = useState("");

  // حقول تعديل الحجز
  const [editTitle, setEditTitle] = useState("");
  const [editVenue, setEditVenue] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editCost, setEditCost] = useState("0");
  const [editHome, setEditHome] = useState("6");
  const [editAway, setEditAway] = useState("6");
  const [editVisibility, setEditVisibility] = useState("organizer_only");
  const [editRecurring, setEditRecurring] = useState(true);

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const typingChannelRef = useRef<any>(null);
  const typingTimeoutRef = useRef<any>(null);

  async function loadAll(silent = false) {
    const sb = getSupabase();
    if (!sb) return;
    if (!silent) setLoading(true);

    const [mRes, pRes, msgRes, astRes, voteRes] = await Promise.all([
      sb.from("matches").select("*").eq("id", matchId).single(),
      sb
        .from("participants")
        .select("*, profile:user_id(avatar_url, position)")
        .eq("match_id", matchId)
        .neq("status", "withdrawn")
        .order("created_at", { ascending: true }),
      sb
        .from("match_messages")
        .select("*, profiles:sender_id(display_name, avatar_url)")
        .eq("match_id", matchId)
        .eq("is_deleted", false)
        .order("created_at", { ascending: true }),
      sb
        .from("match_assistants")
        .select("*, profiles:user_id(display_name)")
        .eq("match_id", matchId),
      sb.from("motm_votes").select("*").eq("match_id", matchId),
    ]);

    if (mRes.data) {
      setMatch(mRes.data);
      if (!silent) {
        setEditTitle(mRes.data.title);
        setEditVenue(mRes.data.venue_name);
        setEditCost(String(mRes.data.total_cost || 0));
        setPinText(mRes.data.pinned_message || "");
        const dt = new Date(mRes.data.starts_at);
        setEditDate(dt.toLocaleDateString("en-CA"));
        setEditTime(dt.toTimeString().slice(0, 5));
        setEditHome(String(mRes.data.home_team_size));
        setEditAway(String(mRes.data.away_team_size));
        setEditVisibility(mRes.data.visibility || "organizer_only");
        setEditRecurring(mRes.data.is_recurring ?? true);
      }
    }
    if (pRes.data) setParticipants(pRes.data);
    if (msgRes.data) setMessages(msgRes.data);
    if (voteRes.data) setVotes(voteRes.data);
    if (astRes.data) {
      setAssistants(astRes.data);
      setMyAssistantPerms(astRes.data.find((a: any) => a.user_id === currentUserId) || null);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadAll();

    const sb = getSupabase();
    if (!sb) return;

    const dbChannel = sb
      .channel(`match_live_${matchId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "matches", filter: `id=eq.${matchId}` },
        (payload) => {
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

    const typingCh = sb.channel(`typing_${matchId}`);
    typingCh
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        if (!payload?.name || payload.userId === currentUserId) return;
        setTypingUsers((prev) => Array.from(new Set([...prev, payload.name])));
        setTimeout(() => {
          setTypingUsers((prev) => prev.filter((n) => n !== payload.name));
        }, 2500);
      })
      .subscribe();

    typingChannelRef.current = typingCh;

    return () => {
      sb.removeChannel(dbChannel);
      sb.removeChannel(typingCh);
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

  const isOrganizer = isOwner || match.organizer_id === currentUserId;
  const canManagePlayers = isOrganizer || myAssistantPerms?.can_manage_participants;
  const canModerateChat = isOrganizer || myAssistantPerms?.can_moderate_chat;
  const canManageDetails = isOrganizer || myAssistantPerms?.can_manage_details;

  const starters = participants.filter((p) => p.status === "starter");
  const waitlist = participants.filter((p) => p.status === "waitlist");
  const myRecord = participants.find((p) => p.user_id === currentUserId);
  const capacity = match.home_team_size + match.away_team_size;
  const startDt = new Date(match.starts_at);
  const isMatchStartedOrEnded = Date.now() >= startDt.getTime() || match.motm_open;

  // حساب قطة الملعب تلقائيًا
  const totalCost = Number(match.total_cost || 0);
  const activeCountForSplit = starters.length > 0 ? starters.length : capacity;
  const perPlayerCost = totalCost > 0 ? Math.ceil(totalCost / activeCountForSplit) : 0;

  const dayLabel =
    match.day_of_week ||
    startDt.toLocaleDateString(isAr ? "ar-EG" : "en-US", { weekday: "long" });

  // الرابط الأزرق النظيف فقط بدون أي نص إضافي وبدون localhost
  const cleanInviteUrl = `${PRODUCTION_APP_URL}/?invite=${match.invite_token}`;

  async function handleJoin() {
    const sb = getSupabase();
    if (!sb) return;
    setBusy(true);

    const { data, error } = await sb.rpc("register_for_match", { p_match_id: matchId });
    setBusy(false);

    if (error || !data?.ok) {
      onNotify(data?.error || error?.message || (isAr ? "تعذر التسجيل" : "Failed"));
      await loadAll(true);
      return;
    }

    onNotify(
      data.status === "starter"
        ? isAr
          ? "تم تأكيد حجز مكانك في القائمة الأساسية!"
          : "Confirmed in primary squad!"
        : isAr
        ? "العدد مكتمل — تم تسجيلك في قائمة الانتظار"
        : "Match full — added to waitlist"
    );
    await loadAll(true);
    onRefresh();
  }

  async function handleWithdraw() {
    const sb = getSupabase();
    if (!sb) return;
    setBusy(true);
    const { data, error } = await sb.rpc("withdraw_from_match", { p_match_id: matchId });
    setBusy(false);
    if (error || !data?.ok) {
      onNotify(isAr ? "تعذر تنفيذ الاعتذار" : "Withdraw failed");
      return;
    }
    onNotify(isAr ? "تم تسجيل اعتذارك عن الحضور" : "Withdrawn");
    await loadAll(true);
    onRefresh();
  }

  async function splitTeams(mode: "random" | "smart") {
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
      // تقسيم متوازن حسب البرنامج (توزيع المراكز وترتيب الحضور بالتناوب A, B, B, A)
      list.sort((a, b) => (a.profile?.position || "").localeCompare(b.profile?.position || ""));
    }

    const updates = list.map((player, idx) => {
      const side = mode === "smart" ? (idx % 4 === 0 || idx % 4 === 3 ? "A" : "B") : idx % 2 === 0 ? "A" : "B";
      return sb.from("participants").update({ team_side: side }).eq("id", player.id);
    });

    await Promise.all(updates);
    onNotify(
      mode === "random"
        ? isAr
          ? "تم تقسيم الفريقين عشوائيًا!"
          : "Teams shuffled randomly!"
        : isAr
        ? "تم تقسيم الفريقين بتوازن حسب البرنامج!"
        : "Teams balanced automatically!"
    );
    loadAll(true);
  }

  async function toggleAssistantForMatch(userId: string) {
    const sb = getSupabase();
    if (!sb || !isOrganizer) return;
    const existing = assistants.find((a) => a.user_id === userId);
    if (existing) {
      await sb.from("match_assistants").delete().eq("match_id", matchId).eq("user_id", userId);
      onNotify(isAr ? "تمت إزالة صلاحية المساعد من هذا الحجز" : "Assistant removed");
    } else {
      await sb.from("match_assistants").insert({
        match_id: matchId,
        user_id: userId,
        can_manage_participants: true,
        can_manage_waitlist: true,
        can_moderate_chat: true,
        can_manage_details: false,
      });
      onNotify(isAr ? "تم تعيين اللاعب مساعدًا لإدارة هذا الحجز والشات!" : "Assigned as match admin!");
    }
    loadAll(true);
  }

  async function submitVote(candidateUserId: string) {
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

  function handleTypingBroadcast() {
    if (!typingChannelRef.current || typingTimeoutRef.current) return;
    typingChannelRef.current.send({
      type: "broadcast",
      event: "typing",
      payload: { userId: currentUserId, name: currentUserName },
    });
    typingTimeoutRef.current = setTimeout(() => {
      typingTimeoutRef.current = null;
    }, 1500);
  }

  async function sendChatMessage(e?: React.FormEvent, sticker?: typeof FOOTBALL_STICKERS[0]) {
    if (e) e.preventDefault();
    const sb = getSupabase();
    if (!sb) return;
    if (!sticker && !newMsg.trim()) return;

    const { error } = await sb.from("match_messages").insert({
      match_id: matchId,
      sender_id: currentUserId,
      content: sticker ? (isAr ? sticker.ar : sticker.en) : newMsg.trim(),
      message_type: sticker ? "sticker" : "text",
      sticker_code: sticker ? sticker.code : null,
    });

    if (!error) {
      if (!sticker) setNewMsg("");
      setShowStickers(false);
      loadAll(true);
    } else {
      onNotify(isAr ? "الشات متاح للمشاركين في الحجز فقط" : "Participants only");
    }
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
    const newStart = new Date(`${editDate}T${editTime}:00`);
    const computedDay = newStart.toLocaleDateString("ar-EG", { weekday: "long" });

    const { error } = await sb
      .from("matches")
      .update({
        title: editTitle.trim(),
        venue_name: editVenue.trim(),
        starts_at: Number.isNaN(newStart.getTime()) ? match.starts_at : newStart.toISOString(),
        day_of_week: computedDay,
        is_recurring: editRecurring,
        total_cost: Number(editCost) || 0,
        home_team_size: Number(editHome),
        away_team_size: Number(editAway),
        visibility: editVisibility,
        updated_at: new Date().toISOString(),
      })
      .eq("id", matchId);

    if (!error) {
      onNotify(isAr ? "تم حفظ تعديلات الحجز" : "Saved");
      loadAll(true);
      onRefresh();
    } else {
      onNotify(error.message);
    }
  }

  // شاشة الشات الكاملة
  if (chatOpen) {
    let lastDayHeader = "";

    return (
      <div className="jk-fullscreen-chat" dir={isAr ? "rtl" : "ltr"}>
        {/* نافذة تأكيد حذف الرسالة */}
        {confirmDeleteMsgId && (
          <div className="jk-center-toast-backdrop" onClick={() => setConfirmDeleteMsgId(null)}>
            <div className="jk-center-toast-card" onClick={(e) => e.stopPropagation()}>
              <h4 style={{ margin: "0 0 8px" }}>
                {isAr ? "تأكيد حذف الرسالة" : "Confirm Delete"}
              </h4>
              <p style={{ fontSize: "13px", color: "var(--text-secondary)", marginBottom: "16px" }}>
                {isAr
                  ? "هل أنت متأكد أنك تريد حذف هذه الرسالة نهائيًا من الشات؟"
                  : "Are you sure you want to delete this message?"}
              </p>
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  className="jk-btn jk-btn-danger"
                  style={{ flex: 1 }}
                  onClick={confirmDeleteMessage}
                >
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
            <button
              type="button"
              className="jk-btn jk-btn-secondary jk-btn-sm"
              onClick={() => setChatOpen(false)}
            >
              {isAr ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}
            </button>
            <div>
              <div style={{ fontWeight: 900, fontSize: "15px" }}>{match.title}</div>
              <div style={{ fontSize: "11px", color: "var(--accent-bright)" }}>
                {match.venue_name} · {starters.length} {isAr ? "لاعب" : "players"}
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            {canModerateChat && (
              <button
                type="button"
                className="jk-btn jk-btn-secondary jk-btn-sm"
                onClick={() => setChatSettingsOpen(!chatSettingsOpen)}
                title={isAr ? "إعدادات الشات" : "Chat Settings"}
              >
                <Settings size={15} />
              </button>
            )}
          </div>
        </div>

        {/* لوحة إعدادات الشات للمنظم والمساعدين */}
        {chatSettingsOpen && canModerateChat && (
          <div
            style={{
              padding: "12px 16px",
              background: "var(--bg-secondary)",
              borderBottom: "1px solid var(--border-color)",
            }}
          >
            <div className="jk-match-top">
              <b style={{ fontSize: "13px" }}>
                {isAr ? "إعدادات إدارة شات هذا الحجز" : "Match Chat Admin Settings"}
              </b>
              <button
                type="button"
                className="jk-btn jk-btn-secondary jk-btn-sm"
                onClick={async () => {
                  const sb = getSupabase();
                  const nextState = !match.chat_enabled;
                  await sb?.from("matches").update({ chat_enabled: nextState }).eq("id", matchId);
                  onNotify(
                    nextState
                      ? isAr
                        ? "تم فتح الشات للجميع"
                        : "Chat unlocked"
                      : isAr
                      ? "تم قفل الشات"
                      : "Chat locked"
                  );
                  loadAll(true);
                }}
              >
                {match.chat_enabled ? <Lock size={13} /> : <Unlock size={13} />}
                {match.chat_enabled
                  ? isAr
                    ? "قفل الشات"
                    : "Lock Chat"
                  : isAr
                  ? "فتح الشات"
                  : "Unlock Chat"}
              </button>
            </div>

            <div style={{ display: "flex", gap: "6px", marginTop: "8px" }}>
              <input
                className="jk-input"
                value={pinText}
                onChange={(e) => setPinText(e.target.value)}
                placeholder={isAr ? "اكتب رسالة مثبتة (مثلاً رقم فودافون كاش)..." : "Pinned note..."}
              />
              <button
                type="button"
                className="jk-btn jk-btn-primary jk-btn-sm"
                onClick={async () => {
                  const sb = getSupabase();
                  await sb
                    ?.from("matches")
                    .update({ pinned_message: pinText.trim() || null })
                    .eq("id", matchId);
                  onNotify(isAr ? "تم تحديث الرسالة المثبتة" : "Pinned updated");
                  loadAll(true);
                }}
              >
                <Pin size={14} />
              </button>
            </div>
          </div>
        )}

        {/* الرسالة المثبتة في أعلى الشات */}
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
              {isAr
                ? "لا توجد رسائل بعد. ابدأ المحادثة مع فريقك!"
                : "No messages yet."}
            </p>
          )}

          {messages.map((m) => {
            const isMine = m.sender_id === currentUserId;
            const senderName = m.profiles?.display_name || (isAr ? "لاعب" : "Player");
            const senderAvatar = m.profiles?.avatar_url;
            const dObj = new Date(m.created_at);
            const dayHeader = dObj.toLocaleDateString(isAr ? "ar-EG" : "en-US", {
              weekday: "long",
              day: "numeric",
              month: "short",
            });
            const showDateBanner = dayHeader !== lastDayHeader;
            if (showDateBanner) lastDayHeader = dayHeader;

            const msgTime = dObj.toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
              hour12: false,
            });
            const stickerObj =
              m.message_type === "sticker"
                ? FOOTBALL_STICKERS.find((s) => s.code === m.sticker_code)
                : null;
            const reactionsMap = m.reactions || {};

            return (
              <div key={m.id} style={{ display: "flex", flexDirection: "column" }}>
                {showDateBanner && <div className="jk-date-divider">{dayHeader}</div>}

                <div
                  style={{
                    display: "flex",
                    alignItems: "flex-end",
                    gap: "8px",
                    alignSelf: isMine ? "flex-end" : "flex-start",
                    maxWidth: "85%",
                  }}
                >
                  {!isMine && (
                    <div
                      style={{ cursor: "pointer", flexShrink: 0 }}
                      onClick={() => onOpenPlayer(m.sender_id)}
                    >
                      {senderAvatar ? (
                        <img
                          src={senderAvatar}
                          alt={senderName}
                          className="jk-initials-avatar"
                          style={{ width: "30px", height: "30px" }}
                        />
                      ) : (
                        <span
                          className="jk-initials-avatar"
                          style={{ width: "30px", height: "30px", fontSize: "12px" }}
                        >
                          {senderName.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </div>
                  )}

                  <div className={`jk-bubble ${isMine ? "mine" : ""}`} style={{ maxWidth: "100%" }}>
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
                        style={{
                          fontSize: "11px",
                          fontWeight: 800,
                          color: "var(--accent-bright)",
                          cursor: "pointer",
                        }}
                        onClick={() => onOpenPlayer(m.sender_id)}
                      >
                        {senderName}
                      </span>
                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span style={{ fontSize: "10px", color: "var(--text-secondary)" }}>
                          {msgTime}
                        </span>
                        {(isMine || canModerateChat) && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteMsgId(m.id)}
                            style={{
                              background: "none",
                              border: "none",
                              color: "var(--danger)",
                              cursor: "pointer",
                              padding: 0,
                            }}
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>

                    {stickerObj ? (
                      <div className="jk-sticker-card">
                        <div>{stickerObj.emoji}</div>
                        <span className="jk-sticker-label">
                          {isAr ? stickerObj.ar : stickerObj.en}
                        </span>
                      </div>
                    ) : (
                      <div style={{ fontSize: "14px", lineHeight: 1.5 }}>{m.content}</div>
                    )}

                    <div className="jk-reaction-bar">
                      {QUICK_REACTIONS.map((emoji) => {
                        const count = Array.isArray(reactionsMap[emoji])
                          ? reactionsMap[emoji].length
                          : 0;
                        return (
                          <button
                            key={emoji}
                            type="button"
                            className="jk-reaction-chip"
                            style={
                              count > 0
                                ? { borderColor: "var(--accent)", background: "var(--accent-glow)" }
                                : undefined
                            }
                            onClick={async () => {
                              const sb = getSupabase();
                              await sb?.rpc("toggle_message_reaction", {
                                p_message_id: m.id,
                                p_emoji: emoji,
                              });
                              loadAll(true);
                            }}
                          >
                            {emoji} {count > 0 ? count : ""}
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

        {showStickers && match.chat_enabled && (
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
            {FOOTBALL_STICKERS.map((st) => (
              <button
                key={st.code}
                type="button"
                className="jk-btn jk-btn-secondary"
                style={{ flexDirection: "column", padding: "8px 6px", gap: "4px" }}
                onClick={() => sendChatMessage(undefined, st)}
              >
                <span style={{ fontSize: "20px" }}>{st.emoji}</span>
                <span style={{ fontSize: "11px" }}>{isAr ? st.ar : st.en}</span>
              </button>
            ))}
          </div>
        )}

        {match.chat_enabled ? (
          <form
            onSubmit={(e) => sendChatMessage(e)}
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
              className={`jk-btn ${showStickers ? "jk-btn-primary" : "jk-btn-secondary"}`}
              onClick={() => setShowStickers(!showStickers)}
            >
              <Smile size={18} />
            </button>
            <input
              className="jk-input"
              value={newMsg}
              onChange={(e) => {
                setNewMsg(e.target.value);
                handleTypingBroadcast();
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

  return (
    <div className="jk-screen">
      <div className="jk-screen-header">
        <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={onBack}>
          {isAr ? <ArrowRight size={16} /> : <ArrowLeft size={16} />}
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
            {match.status === "open"
              ? isAr
                ? "التسجيل مفتوح"
                : "Open"
              : isAr
              ? "التسجيل مغلق"
              : "Closed"}
          </span>
          <span style={{ fontSize: "12px", fontWeight: 800, color: "var(--accent-bright)" }}>
            <Repeat size={12} style={{ verticalAlign: "middle" }} />{" "}
            {match.is_recurring ? (isAr ? `ثابت · ${dayLabel}` : dayLabel) : dayLabel}
          </span>
        </div>

        <h2 className="jk-match-title" style={{ fontSize: "20px" }}>
          {match.title}
        </h2>

        <div className="jk-meta-row">
          <span className="jk-meta-item">
            <Volleyball size={14} color="#10b981" /> {match.venue_name}
          </span>
          <span className="jk-meta-item">
            <CalendarDays size={14} /> {startDt.toLocaleDateString("en-CA")}
          </span>
          <span className="jk-meta-item">
            <Clock3 size={14} />{" "}
            {startDt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", hour12: false })}
          </span>
        </div>

        {/* عرض قطة الملعب وحساب كل لاعب تلقائيًا */}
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
              <Banknote size={15} style={{ verticalAlign: "middle", color: "#10b981" }} />{" "}
              {isAr ? `إجمالي الملعب: ${totalCost} ج.م` : `Total Pitch: ${totalCost}`}
            </span>
            <b style={{ color: "var(--accent-bright)" }}>
              {isAr ? `نصيب الفرد: ${perPlayerCost} ج.م` : `Per Player: ${perPlayerCost}`}
            </b>
          </div>
        )}

        <div className="jk-progress-bar">
          <div
            className="jk-progress-fill"
            style={{ width: `${Math.min(100, (starters.length / capacity) * 100)}%` }}
          />
        </div>

        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {!myRecord ? (
            <button
              type="button"
              className="jk-btn jk-btn-primary"
              disabled={busy || match.status !== "open"}
              onClick={handleJoin}
            >
              <UserPlus size={16} />
              {match.status !== "open"
                ? isAr
                  ? "التسجيل مغلق"
                  : "Closed"
                : starters.length < capacity
                ? isAr
                  ? "احجز مكانك الآن"
                  : "Join Squad"
                : isAr
                ? "انضم لقائمة الانتظار"
                : "Join Waitlist"}
            </button>
          ) : (
            <button
              type="button"
              className="jk-btn jk-btn-danger"
              disabled={busy}
              onClick={handleWithdraw}
            >
              {isAr
                ? `اعتذار (${myRecord.status === "starter" ? "أساسي" : "انتظار"})`
                : "Withdraw"}
            </button>
          )}

          <button
            type="button"
            className="jk-btn jk-btn-secondary"
            onClick={() => setChatOpen(true)}
          >
            <Send size={15} /> {isAr ? `الشات (${messages.length})` : `Chat (${messages.length})`}
          </button>

          {/* نسخ الرابط الأزرق النظيف فقط */}
          <button
            type="button"
            className="jk-btn jk-btn-secondary"
            onClick={() => {
              navigator.clipboard?.writeText(cleanInviteUrl);
              onNotify(isAr ? "تم نسخ رابط الدعوة الأزرق جاهزًا للمشاركة" : "Invite link copied");
            }}
          >
            <Copy size={15} /> {isAr ? "نسخ الرابط" : "Copy Link"}
          </button>

          <button
            type="button"
            className="jk-btn jk-btn-secondary"
            onClick={() =>
              window.open(`https://wa.me/?text=${encodeURIComponent(cleanInviteUrl)}`, "_system")
            }
          >
            <Share2 size={15} /> {isAr ? "إرسال الرابط" : "Share Link"}
          </button>
        </div>
      </div>

      {/* تبويبات الحجز */}
      <div
        className="jk-tabs"
        style={{
          gridTemplateColumns:
            isOrganizer || canManageDetails ? "repeat(4, 1fr)" : "repeat(3, 1fr)",
        }}
      >
        <button
          type="button"
          className={`jk-tab ${tab === "squad" ? "active" : ""}`}
          onClick={() => setTab("squad")}
        >
          <Users size={14} /> {isAr ? "اللاعبون" : "Squad"}
        </button>

        <button
          type="button"
          className={`jk-tab ${tab === "lineup" ? "active" : ""}`}
          onClick={() => setTab("lineup")}
        >
          <Shuffle size={14} /> {isAr ? "التشكيلة" : "Teams"}
        </button>

        <button
          type="button"
          className={`jk-tab ${tab === "motm" ? "active" : ""}`}
          onClick={() => setTab("motm")}
        >
          <Award size={14} /> {isAr ? "رجل المباراة" : "MOTM"}
        </button>

        {(isOrganizer || canManageDetails) && (
          <button
            type="button"
            className={`jk-tab ${tab === "manage" ? "active" : ""}`}
            onClick={() => setTab("manage")}
          >
            <Shield size={14} /> {isAr ? "الإدارة" : "Manage"}
          </button>
        )}
      </div>

      {/* 1. تبويب القائمة الأساسية والانتظار والدفع وتعيين المساعدين */}
      {tab === "squad" && (
        <div className="jk-details-grid">
          <div className="jk-card">
            <div className="jk-match-top">
              <h4 style={{ margin: 0 }}>{isAr ? "القائمة الأساسية" : "Primary Squad"}</h4>
              <span className="jk-badge">
                {starters.length} / {capacity}
              </span>
            </div>

            {starters.length === 0 && (
              <p className="jk-screen-subtitle">
                {isAr ? "لا يوجد لاعبون مسجلون بعد." : "No starters yet."}
              </p>
            )}

            {starters.map((p, i) => {
              const isAst = assistants.some((a) => a.user_id === p.user_id);
              return (
                <div key={p.id} className="jk-list-row">
                  <div
                    style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer" }}
                    onClick={() => p.user_id && onOpenPlayer(p.user_id)}
                  >
                    <span
                      className="jk-initials-avatar"
                      style={{ width: "28px", height: "28px", fontSize: "12px" }}
                    >
                      {i + 1}
                    </span>
                    <div>
                      <b style={{ display: "block" }}>
                        {p.display_name || "لاعب"} {isAst ? "🛡️" : ""}
                      </b>
                      {totalCost > 0 && (
                        <span
                          style={{
                            fontSize: "11px",
                            color: p.is_paid ? "#10b981" : "#fbbf24",
                            fontWeight: 700,
                          }}
                        >
                          {p.is_paid
                            ? isAr
                              ? `دفع (${perPlayerCost} ج.م) ✅`
                              : "Paid ✅"
                            : isAr
                            ? `مطلوب ${perPlayerCost} ج.م ⏳`
                            : `Due ${perPlayerCost} ⏳`}
                        </span>
                      )}
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "5px" }}>
                    {canManagePlayers && totalCost > 0 && (
                      <button
                        type="button"
                        className={`jk-btn ${p.is_paid ? "jk-btn-primary" : "jk-btn-secondary"} jk-btn-sm`}
                        onClick={async () => {
                          const sb = getSupabase();
                          await sb
                            ?.from("participants")
                            .update({ is_paid: !p.is_paid })
                            .eq("id", p.id);
                          loadAll(true);
                        }}
                        title={isAr ? "تأكيد الدفع" : "Toggle Paid"}
                      >
                        <Check size={13} />
                      </button>
                    )}

                    {isOrganizer && p.user_id && p.user_id !== match.organizer_id && (
                      <button
                        type="button"
                        className={`jk-btn ${isAst ? "jk-btn-warn" : "jk-btn-secondary"} jk-btn-sm`}
                        onClick={() => toggleAssistantForMatch(p.user_id)}
                        title={isAr ? "تعيين مساعد (أدمن) لهذا الحجز" : "Toggle Match Admin"}
                      >
                        <Shield size={13} />
                      </button>
                    )}

                    {canManagePlayers && (
                      <button
                        type="button"
                        className="jk-btn jk-btn-danger jk-btn-sm"
                        onClick={async () => {
                          const sb = getSupabase();
                          await sb
                            ?.from("participants")
                            .update({ status: "withdrawn" })
                            .eq("id", p.id);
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

            {waitlist.map((p, i) => (
              <div key={p.id} className="jk-list-row">
                <span>
                  <b>#{i + 1}</b> {p.display_name}
                </span>
                {canManagePlayers && (
                  <button
                    type="button"
                    className="jk-btn jk-btn-primary jk-btn-sm"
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

      {/* 2. تبويب تقسيم التشكيلة (الفريق الأخضر × الفريق الأبيض) */}
      {tab === "lineup" && (
        <div className="jk-card">
          <div className="jk-match-top">
            <h4 style={{ margin: 0 }}>{isAr ? "تقسيم الفريقين" : "Team Lineups"}</h4>
            {canManagePlayers && (
              <div style={{ display: "flex", gap: "6px" }}>
                <button
                  type="button"
                  className="jk-btn jk-btn-primary jk-btn-sm"
                  onClick={() => splitTeams("smart")}
                >
                  {isAr ? "تقسيم حسب البرنامج" : "Smart Split"}
                </button>
                <button
                  type="button"
                  className="jk-btn jk-btn-secondary jk-btn-sm"
                  onClick={() => splitTeams("random")}
                >
                  <Shuffle size={13} /> {isAr ? "عشوائي" : "Random"}
                </button>
              </div>
            )}
          </div>

          {teamA.length === 0 && teamB.length === 0 ? (
            <p className="jk-screen-subtitle" style={{ textAlign: "center", padding: "20px 0" }}>
              {isAr
                ? "لم يتم تقسيم التشكيلة بعد. يمكن للمنظم الضغط على (تقسيم حسب البرنامج) أو (عشوائي)."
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
                      {p.profile?.position || ""}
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
                      {p.profile?.position || ""}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 3. تبويب التصويت على رجل المباراة (MOTM) */}
      {tab === "motm" && (
        <div className="jk-card">
          <div className="jk-match-top">
            <h4 style={{ margin: 0 }}>
              <Award size={16} style={{ verticalAlign: "middle", color: "#fbbf24" }} />{" "}
              {isAr ? "تصويت رجل المباراة" : "Man of the Match"}
            </h4>
            {isOrganizer && !isMatchStartedOrEnded && (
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

          {!isMatchStartedOrEnded ? (
            <p className="jk-screen-subtitle" style={{ textAlign: "center", padding: "20px 0" }}>
              {isAr
                ? "يُفتح التصويت تلقائيًا بعد بداية/انتهاء موعد المباراة ليختار كل لاعب نجم الماتش."
                : "Voting opens once the match starts/ends."}
            </p>
          ) : (
            starters.map((p) => {
              const pVotes = votes.filter((v) => v.candidate_user_id === p.user_id).length;
              const isSelected = myVote?.candidate_user_id === p.user_id;
              return (
                <div key={p.id} className="jk-list-row">
                  <div>
                    <b>{p.display_name}</b>
                    <span style={{ display: "block", fontSize: "11px", color: "#fbbf24" }}>
                      {isAr ? `الأصوات: ${pVotes}` : `Votes: ${pVotes}`}
                    </span>
                  </div>
                  {p.user_id && (
                    <button
                      type="button"
                      className={`jk-btn ${isSelected ? "jk-btn-primary" : "jk-btn-secondary"} jk-btn-sm`}
                      onClick={() => submitVote(p.user_id)}
                    >
                      {isSelected ? (isAr ? "تم اختياره ⭐" : "Voted ⭐") : isAr ? "تصويت" : "Vote"}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 4. تبويب إعدادات الحجز للمنظم */}
      {tab === "manage" && (isOrganizer || canManageDetails) && (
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
                <input className="jk-input" type="date" value={editDate} onChange={(e) => setEditDate(e.target.value)} required />
              </div>
              <div className="jk-field">
                <label className="jk-label">{isAr ? "الوقت" : "Time"}</label>
                <input className="jk-input" type="time" value={editTime} onChange={(e) => setEditTime(e.target.value)} required />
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
                const nextStatus = match.status === "open" ? "closed" : "open";
                await sb?.from("matches").update({ status: nextStatus }).eq("id", matchId);
                onNotify(nextStatus === "closed" ? "تم إغلاق التسجيل" : "تم فتح التسجيل");
                loadAll(true);
                onRefresh();
              }}
            >
              {match.status === "open" ? <Lock size={15} /> : <Unlock size={15} />}
              {match.status === "open"
                ? isAr
                  ? "إغلاق باب التسجيل"
                  : "Close Registration"
                : isAr
                ? "إعادة فتح التسجيل"
                : "Reopen"}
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
