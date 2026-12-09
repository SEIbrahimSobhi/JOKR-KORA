"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Send, Share2, Shield, Trash2, UserPlus, Users, X } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

interface MatchDetailsProps {
  matchId: string;
  currentUserId: string | null;
  isOwner: boolean;
  isAr: boolean;
  onClose: () => void;
  onNotify: (msg: string) => void;
  onRefresh: () => void;
}

export default function MatchDetailsModal({
  matchId,
  currentUserId,
  isOwner,
  isAr,
  onClose,
  onNotify,
  onRefresh,
}: MatchDetailsProps) {
  const [tab, setTab] = useState<"players" | "chat" | "manage">("players");
  const [match, setMatch] = useState<any>(null);
  const [participants, setParticipants] = useState<any[]>([]);
  const [closeContacts, setCloseContacts] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [newMsg, setNewMsg] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactNote, setContactNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  async function loadAll() {
    const sb = getSupabase();
    if (!sb) return;
    setLoading(true);

    const [mRes, pRes, cRes, msgRes] = await Promise.all([
      sb.from("matches").select("*").eq("id", matchId).single(),
      sb.from("participants").select("*").eq("match_id", matchId).neq("status", "withdrawn").order("created_at", { ascending: true }),
      sb.from("close_contacts").select("*").eq("match_id", matchId).order("created_at", { ascending: true }),
      sb.from("match_messages").select("*, profiles:sender_id(display_name)").eq("match_id", matchId).eq("is_deleted", false).order("created_at", { ascending: true }),
    ]);

    if (mRes.data) setMatch(mRes.data);
    if (pRes.data) setParticipants(pRes.data);
    if (cRes.data) setCloseContacts(cRes.data);
    if (msgRes.data) setMessages(msgRes.data);
    setLoading(false);
  }

  useEffect(() => {
    loadAll();
  }, [matchId]);

  if (loading || !match) {
    return (
      <div className="modal-backdrop" onClick={onClose}>
        <div className="modal" onClick={(e) => e.stopPropagation()}>
          <p>{isAr ? "جاري تحميل تفاصيل المباراة..." : "Loading match details..."}</p>
        </div>
      </div>
    );
  }

  const canManage = isOwner || match.organizer_id === currentUserId;
  const starters = participants.filter((p) => p.status === "starter");
  const waitlist = participants.filter((p) => p.status === "waitlist");
  const myRecord = participants.find((p) => p.user_id === currentUserId);
  const capacity = match.home_team_size + match.away_team_size;

  async function handleJoin() {
    const sb = getSupabase();
    if (!sb || !currentUserId) {
      onNotify(isAr ? "سجّل الدخول أولًا للمشاركة" : "Please sign in first");
      return;
    }
    setBusy(true);
    const { data, error } = await sb.rpc("register_for_match", { p_match_id: matchId });
    setBusy(false);
    if (error || !data?.ok) {
      onNotify(isAr ? `تعذر التسجيل: ${data?.error || error?.message}` : `Failed: ${data?.error || error?.message}`);
      return;
    }
    onNotify(
      data.status === "starter"
        ? isAr ? "تم تأكيد مكانك في التشكيل الأساسي!" : "Confirmed in primary squad!"
        : isAr ? "العدد مكتمل — تم وضعك في قائمة الانتظار" : "Match full — added to waiting list"
    );
    await loadAll();
    onRefresh();
  }

  async function handleWithdraw() {
    const sb = getSupabase();
    if (!sb) return;
    setBusy(true);
    const { data, error } = await sb.rpc("withdraw_from_match", { p_match_id: matchId });
    setBusy(false);
    if (error || !data?.ok) {
      onNotify(isAr ? "حدث خطأ أثناء الاعتذار" : "Could not withdraw");
      return;
    }
    onNotify(isAr ? "تم تسجيل اعتذارك عن المباراة" : "You have withdrawn from the match");
    await loadAll();
    onRefresh();
  }

  async function promoteWaitlistPlayer(participantId: string) {
    const sb = getSupabase();
    if (!sb) return;
    if (starters.length >= capacity) {
      onNotify(isAr ? "العدد الأساسي مكتمل بالفعل" : "Primary squad is already full");
      return;
    }
    await sb.from("participants").update({ status: "starter" }).eq("id", participantId);
    onNotify(isAr ? "تم تصعيد اللاعب للقائمة الأساسية" : "Player promoted to primary list");
    await loadAll();
    onRefresh();
  }

  async function removeParticipant(participantId: string) {
    const sb = getSupabase();
    if (!sb) return;
    await sb.from("participants").update({ status: "withdrawn" }).eq("id", participantId);
    onNotify(isAr ? "تم استبعاد اللاعب" : "Player removed");
    await loadAll();
    onRefresh();
  }

  async function addCloseContact(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb || !currentUserId || !contactName.trim()) return;
    const { error } = await sb.from("close_contacts").insert({
      match_id: matchId,
      added_by: currentUserId,
      contact_name: contactName.trim(),
      note: contactNote.trim() || null,
    });
    if (!error) {
      setContactName("");
      setContactNote("");
      onNotify(isAr ? "تم إرسال ترشيح الصديق لموافقة المنظم" : "Friend submitted for organizer approval");
      loadAll();
    }
  }

  async function handleCloseContactAction(contact: any, action: "approved" | "waitlisted" | "rejected") {
    const sb = getSupabase();
    if (!sb || !currentUserId) return;
    await sb.from("close_contacts").update({ status: action, reviewed_by: currentUserId }).eq("id", contact.id);
    if (action === "approved" || action === "waitlisted") {
      const targetStatus = action === "approved" && starters.length < capacity ? "starter" : "waitlist";
      await sb.from("participants").insert({
        match_id: matchId,
        display_name: contact.contact_name,
        status: targetStatus,
        added_by: currentUserId,
      });
    }
    loadAll();
    onRefresh();
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb || !currentUserId || !newMsg.trim()) return;
    const { error } = await sb.from("match_messages").insert({
      match_id: matchId,
      sender_id: currentUserId,
      content: newMsg.trim(),
    });
    if (!error) {
      setNewMsg("");
      loadAll();
    } else {
      onNotify(isAr ? "الشات متاح للمشاركين في المباراة فقط" : "Chat is restricted to match participants");
    }
  }

  async function toggleAutoPromote() {
    const sb = getSupabase();
    if (!sb) return;
    await sb.from("matches").update({ waitlist_auto_promote: !match.waitlist_auto_promote }).eq("id", matchId);
    loadAll();
  }

  async function cancelMatch() {
    const sb = getSupabase();
    if (!sb) return;
    await sb.from("matches").update({ status: "cancelled" }).eq("id", matchId);
    onNotify(isAr ? "تم إلغاء المباراة" : "Match cancelled");
    onRefresh();
    onClose();
  }

  const inviteText = `${isAr ? "دعوة لمباراة" : "Match Invite"}: ${match.title}\n${isAr ? "الملعب" : "Venue"}: ${match.venue_name}\n${isAr ? "كود الدعوة في تطبيق JOKR KORA" : "JOKR KORA Invite Code"}:\n${match.invite_token}`;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" style={{ maxWidth: "540px", maxHeight: "88vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <span className="eyebrow">{match.venue_name}</span>
            <h2>{match.title}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose}><X /></button>
        </div>

        {/* أزرار الانضمام والاعتذار */}
        <div style={{ display: "flex", gap: "8px", marginBottom: "14px", flexWrap: "wrap" }}>
          {!myRecord ? (
            <button className="primary" disabled={busy || match.status === "cancelled"} onClick={handleJoin}>
              <UserPlus size={16} />
              {starters.length < capacity
                ? isAr ? "احجز مكانك الآن" : "Join Match"
                : isAr ? "انضم لقائمة الانتظار" : "Join Waitlist"}
            </button>
          ) : (
            <button className="secondary" disabled={busy} onClick={handleWithdraw}>
              {isAr
                ? `اعتذار عن الحضور (${myRecord.status === "starter" ? "أساسي" : "انتظار"})`
                : `Withdraw (${myRecord.status})`}
            </button>
          )}

          <button
            type="button"
            className="secondary"
            onClick={() => {
              navigator.clipboard?.writeText(match.invite_token);
              onNotify(isAr ? "تم نسخ كود الدعوة" : "Invite code copied");
            }}
          >
            <Copy size={15} /> {isAr ? "نسخ الكود" : "Copy Code"}
          </button>

          <button
            type="button"
            className="secondary"
            onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(inviteText)}`, "_system")}
          >
            <Share2 size={15} /> {isAr ? "واتساب" : "WhatsApp"}
          </button>
        </div>

        {/* التبويبات */}
        <div style={{ display: "flex", gap: "6px", borderBottom: "1px solid rgba(255,255,255,0.1)", paddingBottom: "10px", marginBottom: "14px" }}>
          <button type="button" className={tab === "players" ? "primary" : "secondary"} onClick={() => setTab("players")}>
            <Users size={15} /> {isAr ? `اللاعبون (${starters.length}/${capacity})` : `Squad (${starters.length}/${capacity})`}
          </button>
          <button type="button" className={tab === "chat" ? "primary" : "secondary"} onClick={() => setTab("chat")}>
            <Send size={15} /> {isAr ? "شات الماتش" : "Chat"}
          </button>
          {canManage && (
            <button type="button" className={tab === "manage" ? "primary" : "secondary"} onClick={() => setTab("manage")}>
              <Shield size={15} /> {isAr ? "الإدارة" : "Manage"}
            </button>
          )}
        </div>

        {/* تبويب اللاعبين والانتظار والمعارف */}
        {tab === "players" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div>
              <h4 style={{ marginBottom: "8px" }}>{isAr ? "القائمة الأساسية" : "Primary Players"}</h4>
              {starters.length === 0 && <small style={{ opacity: 0.7 }}>{isAr ? "لا يوجد لاعبون بعد" : "No players yet"}</small>}
              {starters.map((p, idx) => (
                <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", background: "rgba(255,255,255,0.04)", borderRadius: "8px", marginBottom: "6px" }}>
                  <span>{idx + 1}. {p.display_name}</span>
                  {canManage && (
                    <button type="button" className="icon-btn" onClick={() => removeParticipant(p.id)} title="إزالة">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div>
              <h4 style={{ marginBottom: "8px" }}>{isAr ? `قائمة الانتظار (${waitlist.length})` : `Waiting List (${waitlist.length})`}</h4>
              {waitlist.length === 0 && <small style={{ opacity: 0.7 }}>{isAr ? "قائمة الانتظار فارغة" : "Empty"}</small>}
              {waitlist.map((p, idx) => (
                <div key={p.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", background: "rgba(255,255,255,0.04)", borderRadius: "8px", marginBottom: "6px" }}>
                  <span>#{idx + 1} {p.display_name}</span>
                  {canManage && (
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button type="button" className="primary" style={{ padding: "4px 10px", fontSize: "12px" }} onClick={() => promoteWaitlistPlayer(p.id)}>
                        {isAr ? "تصعيد" : "Promote"}
                      </button>
                      <button type="button" className="icon-btn" onClick={() => removeParticipant(p.id)}>
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* ترشيح المعارف واللاعبين الإضافيين */}
            <div style={{ borderTop: "1px solid rgba(255,255,255,0.1)", paddingTop: "12px" }}>
              <h4 style={{ marginBottom: "8px" }}>{isAr ? "المعارف واللاعبون الإضافيون" : "Close Contacts & Extra Players"}</h4>
              <form onSubmit={addCloseContact} style={{ display: "flex", gap: "6px", marginBottom: "10px" }}>
                <input
                  placeholder={isAr ? "اسم صديقك..." : "Friend's name..."}
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  required
                />
                <input
                  placeholder={isAr ? "ملاحظة (اختياري)" : "Note"}
                  value={contactNote}
                  onChange={(e) => setContactNote(e.target.value)}
                />
                <button type="submit" className="primary">{isAr ? "ترشيح" : "Add"}</button>
              </form>

              {closeContacts.map((c) => (
                <div key={c.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 10px", background: "rgba(255,255,255,0.04)", borderRadius: "8px", marginBottom: "6px" }}>
                  <div>
                    <b>{c.contact_name}</b> {c.note && <small>({c.note})</small>}
                    <div><small style={{ opacity: 0.7 }}>{c.status}</small></div>
                  </div>
                  {canManage && c.status === "pending" && (
                    <div style={{ display: "flex", gap: "6px" }}>
                      <button type="button" className="primary" style={{ padding: "4px 8px", fontSize: "12px" }} onClick={() => handleCloseContactAction(c, "approved")}>
                        <Check size={14} />
                      </button>
                      <button type="button" className="secondary" style={{ padding: "4px 8px", fontSize: "12px" }} onClick={() => handleCloseContactAction(c, "rejected")}>
                        <X size={14} />
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* تبويب شات المباراة */}
        {tab === "chat" && (
          <div>
            <div style={{ height: "240px", overflowY: "auto", background: "rgba(0,0,0,0.25)", borderRadius: "10px", padding: "10px", marginBottom: "10px", display: "flex", flexDirection: "column", gap: "8px" }}>
              {messages.length === 0 && <small style={{ opacity: 0.6 }}>{isAr ? "لا توجد رسائل بعد. ابدأ المحادثة مع الفريق!" : "No messages yet."}</small>}
              {messages.map((m) => (
                <div key={m.id} style={{ padding: "8px 10px", borderRadius: "8px", background: m.sender_id === currentUserId ? "rgba(16, 185, 129, 0.2)" : "rgba(255,255,255,0.06)" }}>
                  <small style={{ fontWeight: "bold", color: "#10b981" }}>{m.profiles?.display_name || "لاعب"}</small>
                  <p style={{ margin: "4px 0 0", fontSize: "14px" }}>{m.content}</p>
                </div>
              ))}
            </div>
            <form onSubmit={sendMessage} style={{ display: "flex", gap: "8px" }}>
              <input
                value={newMsg}
                onChange={(e) => setNewMsg(e.target.value)}
                placeholder={isAr ? "اكتب رسالة للفريق..." : "Write a message..."}
              />
              <button type="submit" className="primary"><Send size={16} /></button>
            </form>
          </div>
        )}

        {/* تبويب إدارة الحجز للمنظم */}
        {tab === "manage" && canManage && (
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div style={{ padding: "10px", background: "rgba(255,255,255,0.04)", borderRadius: "10px" }}>
              <small style={{ opacity: 0.7 }}>{isAr ? "كود دعوة المباراة:" : "Invite Token:"}</small>
              <div style={{ fontFamily: "monospace", fontSize: "13px", marginTop: "4px", wordBreak: "break-all" }}>{match.invite_token}</div>
            </div>

            <button type="button" className="secondary" onClick={toggleAutoPromote}>
              {isAr
                ? `الترقية التلقائية من الانتظار: ${match.waitlist_auto_promote ? "مفعّلة" : "معطّلة"}`
                : `Auto-promote waitlist: ${match.waitlist_auto_promote ? "ON" : "OFF"}`}
            </button>

            <button type="button" className="secondary" style={{ borderColor: "#ef4444", color: "#ef4444" }} onClick={cancelMatch}>
              {isAr ? "إلغاء المباراة نهائيًا" : "Cancel Match"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
