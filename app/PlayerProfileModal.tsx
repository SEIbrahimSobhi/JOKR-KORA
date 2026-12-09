"use client";

import { useEffect, useState } from "react";
import { Award, Shield, Star, UserCheck, UserPlus, X } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

interface PlayerProfileModalProps {
  userId: string;
  currentUserId: string;
  isAr: boolean;
  onClose: () => void;
  onNotify: (msg: string) => void;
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
  const [friendRecord, setFriendRecord] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  async function loadPlayer() {
    const sb = getSupabase();
    if (!sb) return;
    setLoading(true);

    const [profRes, partRes, motmRes, frRes] = await Promise.all([
      sb.from("profiles").select("*").eq("id", userId).maybeSingle(),
      sb.from("participants").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("status", "starter"),
      sb.from("motm_votes").select("match_id", { count: "exact", head: true }).eq("candidate_user_id", userId),
      sb.from("user_friends").select("*").eq("user_id", currentUserId).eq("friend_id", userId).maybeSingle(),
    ]);

    if (profRes.data) setProfile(profRes.data);
    setMatchesCount(partRes.count || 0);
    setMotmCount(motmRes.count || 0);
    setFriendRecord(frRes.data || null);
    setLoading(false);
  }

  useEffect(() => {
    loadPlayer();
  }, [userId]);

  async function toggleFriend() {
    const sb = getSupabase();
    if (!sb || userId === currentUserId) return;

    if (friendRecord) {
      await sb.from("user_friends").delete().eq("user_id", currentUserId).eq("friend_id", userId);
      setFriendRecord(null);
      onNotify(isAr ? "تمت الإزالة من قائمة الأصدقاء" : "Removed from friends");
    } else {
      const { data } = await sb
        .from("user_friends")
        .insert({ user_id: currentUserId, friend_id: userId, is_favorite: false })
        .select("*")
        .single();
      setFriendRecord(data);
      onNotify(isAr ? "تمت إضافة اللاعب إلى أصدقائك" : "Added to friends");
    }
  }

  async function toggleFavorite() {
    const sb = getSupabase();
    if (!sb || userId === currentUserId) return;

    if (!friendRecord) {
      const { data } = await sb
        .from("user_friends")
        .insert({ user_id: currentUserId, friend_id: userId, is_favorite: true })
        .select("*")
        .single();
      setFriendRecord(data);
      onNotify(isAr ? "تمت الإضافة إلى الأصدقاء المفضلين" : "Added to favorites");
      return;
    }

    const nextFav = !friendRecord.is_favorite;
    await sb
      .from("user_friends")
      .update({ is_favorite: nextFav })
      .eq("user_id", currentUserId)
      .eq("friend_id", userId);
    setFriendRecord({ ...friendRecord, is_favorite: nextFav });
    onNotify(
      nextFav
        ? isAr
          ? "تم تعيين الصديق كمفضل ⭐"
          : "Marked as favorite"
        : isAr
        ? "تمت الإزالة من المفضلين"
        : "Unfavorited"
    );
  }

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
          <button
            type="button"
            className="jk-btn jk-btn-secondary jk-btn-sm"
            onClick={onClose}
          >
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
                style={{ width: "74px", height: "74px", margin: "0 auto 10px" }}
              />
            ) : (
              <div
                className="jk-initials-avatar"
                style={{ width: "74px", height: "74px", fontSize: "30px", margin: "0 auto 10px" }}
              >
                {(profile.display_name || "P").charAt(0).toUpperCase()}
              </div>
            )}

            <h3 style={{ margin: "0 0 4px", fontSize: "19px", fontWeight: 900 }}>
              {profile.display_name}
            </h3>
            <span className="jk-badge" style={{ marginBottom: "10px" }}>
              <Shield size={12} /> {profile.position || (isAr ? "جوكر" : "All-Rounder")}
            </span>

            {profile.bio && (
              <p style={{ fontSize: "12px", color: "var(--text-secondary)", margin: "6px 0 12px" }}>
                {profile.bio}
              </p>
            )}

            <div className="jk-row-2" style={{ margin: "12px 0 16px" }}>
              <div className="jk-card" style={{ marginBottom: 0, padding: "10px", background: "var(--bg-primary)" }}>
                <div style={{ fontSize: "20px", fontWeight: 900, color: "var(--accent-bright)" }}>
                  {matchesCount}
                </div>
                <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                  {isAr ? "مباراة مسجلة" : "Matches"}
                </div>
              </div>

              <div className="jk-card" style={{ marginBottom: 0, padding: "10px", background: "var(--bg-primary)" }}>
                <div style={{ fontSize: "20px", fontWeight: 900, color: "#fbbf24" }}>
                  <Award size={16} style={{ verticalAlign: "middle" }} /> {motmCount}
                </div>
                <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                  {isAr ? "أصوات رجل المباراة" : "MOTM Votes"}
                </div>
              </div>
            </div>

            {userId !== currentUserId && (
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  className={`jk-btn ${friendRecord ? "jk-btn-secondary" : "jk-btn-primary"}`}
                  style={{ flex: 1 }}
                  onClick={toggleFriend}
                >
                  {friendRecord ? <UserCheck size={16} /> : <UserPlus size={16} />}
                  {friendRecord
                    ? isAr
                      ? "صديق ✓"
                      : "Friend ✓"
                    : isAr
                    ? "إضافة صديق"
                    : "Add Friend"}
                </button>

                <button
                  type="button"
                  className="jk-btn jk-btn-secondary"
                  style={
                    friendRecord?.is_favorite
                      ? { borderColor: "#fbbf24", color: "#fbbf24" }
                      : undefined
                  }
                  onClick={toggleFavorite}
                  title={isAr ? "تعيين كمفضل" : "Favorite"}
                >
                  <Star size={17} fill={friendRecord?.is_favorite ? "#fbbf24" : "none"} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
