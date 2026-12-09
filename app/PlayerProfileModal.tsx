"use client";

import { useEffect, useState } from "react";
import { Check, Shield, Star, Trophy, UserPlus, X } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

interface PlayerProfileModalProps {
  userId: string;
  currentUserId: string;
  isAr: boolean;
  onClose: () => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export default function PlayerProfileModal({
  userId,
  currentUserId,
  isAr,
  onClose,
  onNotify,
}: PlayerProfileModalProps) {
  const [profile, setProfile] = useState<any>(null);
  const [matchesCount, setMatchesCount] = useState(0);
  const [motmCount, setMotmCount] = useState(0);
  const [friendRow, setFriendRow] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    const sb = getSupabase();
    if (!sb) return;
    setLoading(true);
    const [pRes, mRes, vRes, fRes] = await Promise.all([
      sb.from("profiles").select("*").eq("id", userId).maybeSingle(),
      sb
        .from("participants")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("status", "starter"),
      sb
        .from("motm_votes")
        .select("match_id", { count: "exact", head: true })
        .eq("candidate_user_id", userId),
      sb
        .from("user_friends")
        .select("*")
        .eq("user_id", currentUserId)
        .eq("friend_id", userId)
        .maybeSingle(),
    ]);
    if (pRes.data) setProfile(pRes.data);
    setMatchesCount(mRes.count || 0);
    setMotmCount(vRes.count || 0);
    setFriendRow(fRes.data || null);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, [userId]);

  async function toggleFriend() {
    const sb = getSupabase();
    if (!sb || userId === currentUserId) return;
    if (friendRow) {
      await sb.from("user_friends").delete().eq("user_id", currentUserId).eq("friend_id", userId);
      setFriendRow(null);
      onNotify(isAr ? "تمت الإزالة من قائمة الأصدقاء" : "Removed from friends");
    } else {
      const { data } = await sb
        .from("user_friends")
        .insert({ user_id: currentUserId, friend_id: userId, is_favorite: false })
        .select("*")
        .single();
      setFriendRow(data);
      onNotify(isAr ? "تمت إضافة اللاعب إلى أصدقائك" : "Added to friends");
    }
  }

  async function toggleFav() {
    const sb = getSupabase();
    if (!sb || userId === currentUserId) return;
    if (!friendRow) {
      const { data } = await sb
        .from("user_friends")
        .insert({ user_id: currentUserId, friend_id: userId, is_favorite: true })
        .select("*")
        .single();
      setFriendRow(data);
      onNotify(isAr ? "تمت الإضافة إلى الأصدقاء المفضلين ⭐" : "Added to favorites");
      return;
    }
    const next = !friendRow.is_favorite;
    await sb
      .from("user_friends")
      .update({ is_favorite: next })
      .eq("user_id", currentUserId)
      .eq("friend_id", userId);
    setFriendRow({ ...friendRow, is_favorite: next });
    onNotify(next ? (isAr ? "تم تعيين الصديق كمفضل ⭐" : "Marked as favorite") : (isAr ? "تمت الإزالة من المفضلين" : "Unfavorited"));
  }

  const noShows = Number(profile?.no_shows_count || 0);
  const totalCommitted = matchesCount + noShows;
  const commitment = totalCommitted > 0 ? Math.max(0, Math.round((matchesCount / totalCommitted) * 100)) : 100;

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 95,
        background: "rgba(0,0,0,0.78)",
        backdropFilter: "blur(4px)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
      onClick={onClose}
    >
      <div
        className="jk-card"
        style={{ width: "100%", maxWidth: "400px", borderColor: "var(--accent)", textAlign: "center" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
          <span className="jk-badge">{isAr ? "بطاقة اللاعب" : "Player Card"}</span>
          <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        {loading || !profile ? (
          <p className="jk-screen-subtitle" style={{ padding: "24px 0" }}>
            {isAr ? "جاري تحميل بيانات اللاعب..." : "Loading player..."}
          </p>
        ) : (
          <>
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.display_name}
                className="jk-initials-avatar"
                style={{ width: "74px", height: "74px", minWidth: "74px", margin: "0 auto 10px" }}
              />
            ) : (
              <div
                className="jk-initials-avatar"
                style={{ width: "74px", height: "74px", minWidth: "74px", fontSize: "30px", margin: "0 auto 10px" }}
              >
                {(profile.display_name || "P").charAt(0).toUpperCase()}
              </div>
            )}

            <h3 style={{ margin: "0 0 6px", fontSize: "19px", fontWeight: 900 }}>
              {profile.display_name} {motmCount > 0 ? "👑" : ""}
            </h3>

            <div style={{ display: "flex", justifyContent: "center", gap: "6px", flexWrap: "wrap", marginBottom: "10px" }}>
              <span className="jk-badge">
                <Shield size={12} /> {profile.position || (isAr ? "جوكر" : "All-Rounder")}
              </span>
              {motmCount > 0 && (
                <span className="jk-badge warn">
                  👑 {isAr ? "نجم المباريات" : "MOTM Star"}
                </span>
              )}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(3, 1fr)",
                gap: "8px",
                margin: "12px 0 16px",
              }}
            >
              <div className="jk-card" style={{ marginBottom: 0, padding: "10px 6px", background: "var(--bg-primary)" }}>
                <div style={{ fontSize: "18px", fontWeight: 900, color: "var(--accent-bright)" }}>{matchesCount}</div>
                <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                  {isAr ? "مباريات" : "Matches"}
                </div>
              </div>
              <div className="jk-card" style={{ marginBottom: 0, padding: "10px 6px", background: "var(--bg-primary)" }}>
                <div style={{ fontSize: "18px", fontWeight: 900, color: "#fbbf24" }}>
                  <Trophy size={14} style={{ verticalAlign: "middle" }} /> {motmCount}
                </div>
                <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                  {isAr ? "رجل المباراة" : "MOTM"}
                </div>
              </div>
              <div className="jk-card" style={{ marginBottom: 0, padding: "10px 6px", background: "var(--bg-primary)" }}>
                <div style={{ fontSize: "18px", fontWeight: 900, color: commitment >= 80 ? "#34d399" : "#ef4444" }}>
                  {commitment}%
                </div>
                <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                  {isAr ? "الالتزام" : "Commit"}
                </div>
              </div>
            </div>

            {userId !== currentUserId && (
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  className={`jk-btn ${friendRow ? "jk-btn-secondary" : "jk-btn-primary"}`}
                  style={{ flex: 1 }}
                  onClick={toggleFriend}
                >
                  {friendRow ? <Check size={16} /> : <UserPlus size={16} />}
                  {friendRow ? (isAr ? "صديق ✓" : "Friend ✓") : isAr ? "إضافة صديق" : "Add Friend"}
                </button>
                <button
                  type="button"
                  className="jk-btn jk-btn-secondary"
                  style={friendRow?.is_favorite ? { borderColor: "#fbbf24", color: "#fbbf24" } : undefined}
                  onClick={toggleFav}
                  title={isAr ? "تعيين كمفضل" : "Favorite"}
                >
                  <Star size={17} fill={friendRow?.is_favorite ? "#fbbf24" : "none"} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
