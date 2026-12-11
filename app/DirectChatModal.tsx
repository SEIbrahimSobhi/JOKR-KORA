"use client";

import { useEffect, useRef, useState } from "react";
import { Lock, Send, X } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

interface DirectChatModalProps {
  currentUserId: string;
  targetUser: { id: string; display_name: string; avatar_url?: string };
  isAr: boolean;
  onClose: () => void;
}

export default function DirectChatModal({
  currentUserId,
  targetUser,
  isAr,
  onClose,
}: DirectChatModalProps) {
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !currentUserId || !targetUser?.id) return;

    async function loadMessages() {
      const { data } = await sb!
        .from("direct_messages")
        .select("*")
        .or(
          `and(sender_id.eq.${currentUserId},receiver_id.eq.${targetUser.id}),and(sender_id.eq.${targetUser.id},receiver_id.eq.${currentUserId})`
        )
        .order("created_at", { ascending: true })
        .limit(100);
      if (data) setMessages(data);
    }

    loadMessages();

    const ch = sb
      .channel(`dm_${currentUserId}_${targetUser.id}_${Date.now()}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "direct_messages" }, (payload: any) => {
        const msg = payload?.new;
        if (
          msg &&
          ((msg.sender_id === currentUserId && msg.receiver_id === targetUser.id) ||
            (msg.sender_id === targetUser.id && msg.receiver_id === currentUserId))
        ) {
          setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
        }
      })
      .subscribe();

    return () => {
      try {
        sb.removeChannel(ch);
      } catch {}
    };
  }, [currentUserId, targetUser?.id]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    const content = text.trim();
    if (!content) return;
    const sb = getSupabase();
    if (!sb) return;
    setSending(true);
    setText("");
    const { data } = await sb
      .from("direct_messages")
      .insert({
        sender_id: currentUserId,
        receiver_id: targetUser.id,
        content,
      })
      .select()
      .single();
    setSending(false);
    if (data) {
      setMessages((prev) => (prev.some((m) => m.id === data.id) ? prev : [...prev, data]));
    }
  }

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(0,0,0,0.85)",
        backdropFilter: "blur(8px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "14px",
      }}
      onClick={onClose}
    >
      <div
        className="jk-card"
        style={{
          width: "100%",
          maxWidth: "430px",
          height: "76vh",
          display: "flex",
          flexDirection: "column",
          marginBottom: 0,
          borderColor: "var(--accent)",
          padding: "12px",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            paddingBottom: "10px",
            borderBottom: "1px solid var(--border-color)",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span className="jk-initials-avatar" style={{ width: "34px", height: "34px", fontSize: "14px" }}>
              {(targetUser.display_name || "P").charAt(0).toUpperCase()}
            </span>
            <div>
              <div style={{ fontWeight: 900, fontSize: "14.5px" }}>{targetUser.display_name}</div>
              <div style={{ fontSize: "11px", color: "var(--accent-bright)", display: "flex", alignItems: "center", gap: "4px" }}>
                <Lock size={10} /> {isAr ? "محادثة خاصة ومحمية" : "Private Encrypted Chat"}
              </div>
            </div>
          </div>
          <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        <div
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "10px 4px",
            display: "flex",
            flexDirection: "column",
            gap: "8px",
          }}
        >
          {messages.length === 0 ? (
            <div style={{ margin: "auto", textAlign: "center", color: "var(--text-secondary)", fontSize: "12.5px" }}>
              {isAr ? "ابدأ محادثة خاصة الآن — لا يراها أي طرف ثالث" : "Start a private message"}
            </div>
          ) : (
            messages.map((m) => {
              const mine = m.sender_id === currentUserId;
              return (
                <div
                  key={m.id}
                  style={{
                    alignSelf: mine ? "flex-start" : "flex-end",
                    maxWidth: "80%",
                    padding: "8px 12px",
                    borderRadius: "14px",
                    background: mine ? "var(--accent)" : "var(--bg-primary)",
                    color: mine ? "#04130d" : "var(--text-primary)",
                    fontWeight: mine ? 700 : 500,
                    fontSize: "13px",
                    border: mine ? "none" : "1px solid var(--border-color)",
                  }}
                >
                  <div>{m.content}</div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        <form onSubmit={sendMessage} style={{ display: "flex", gap: "8px", paddingTop: "8px", borderTop: "1px solid var(--border-color)" }}>
          <input
            className="jk-input"
            style={{ flex: 1 }}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={isAr ? "اكتب رسالتك الخاصة..." : "Write a private message..."}
          />
          <button type="submit" className="jk-btn jk-btn-primary jk-btn-sm" disabled={sending || !text.trim()}>
            <Send size={15} />
          </button>
        </form>
      </div>
    </div>
  );
}
