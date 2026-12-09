"use client";

import { useEffect, useState } from "react";
import { Check, Star, Trash2, UserCheck, UserPlus, Users } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

interface FriendsScreenProps {
  currentUserId: string;
  myMatches: any[];
  isAr: boolean;
  onOpenPlayer: (userId: string) => void;
  onNotify: (msg: string) => void;
}

export default function FriendsScreen({
  currentUserId,
  myMatches,
  isAr,
  onOpenPlayer,
  onNotify,
}: FriendsScreenProps) {
  const [tab, setTab] = useState<"friends" | "favorites" | "discover">("friends");
  const [friends, setFriends] = useState<any[]>([]);
  const [allPlayers, setAllPlayers] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [pickingFriend, setPickingFriend] = useState<any>(null);

  async function loadData() {
    const sb = getSupabase();
    if (!sb) return;
    const [fRes, pRes] = await Promise.all([
      sb
        .from("user_friends")
        .select("*, friend:friend_id(id, display_name, avatar_url, position)")
        .eq("user_id", currentUserId)
        .order("is_favorite", { ascending: false }),
      sb
        .from("profiles")
        .select("id, display_name, avatar_url, position")
        .neq("id", currentUserId)
        .order("display_name", { ascending: true })
        .limit(80),
    ]);
    if (fRes.data) setFriends(fRes.data);
    if (pRes.data) setAllPlayers(pRes.data);
  }

  useEffect(() => {
    loadData();
  }, [currentUserId]);

  const friendIds = new Set(friends.map((f) => f.friend_id));
  const myCreatedMatches = myMatches.filter(
    (m) => m.organizer_id === currentUserId && m.status === "open"
  );

  async function addFriend(targetId: string) {
    const sb = getSupabase();
    if (!sb) return;
    await sb.from("user_friends").insert({
      user_id: currentUserId,
      friend_id: targetId,
      is_favorite: false,
    });
    onNotify(isAr ? "تمت إضافة اللاعب إلى مجموعتك" : "Friend added");
    loadData();
  }

  async function toggleFavorite(friendId: string, currentFav: boolean) {
    const sb = getSupabase();
    if (!sb) return;
    await sb
      .from("user_friends")
      .update({ is_favorite: !currentFav })
      .eq("user_id", currentUserId)
      .eq("friend_id", friendId);
    onNotify(
      currentFav
        ? isAr ? "تمت الإزالة من المفضلين" : "Removed favorite"
        : isAr ? "تم التعيين في المفضلين ⭐" : "Marked favorite"
    );
    loadData();
  }

  async function removeFriend(friendId: string) {
    const sb = getSupabase();
    if (!sb) return;
    await sb
      .from("user_friends")
      .delete()
      .eq("user_id", currentUserId)
      .eq("friend_id", friendId);
    onNotify(isAr ? "تم حذف الصديق من القائمة" : "Friend removed");
    loadData();
  }

  async function inviteToMatch(matchId: string, targetUserId: string) {
    const sb = getSupabase();
    if (!sb) return;
    const { data, error } = await sb.rpc("organizer_add_player", {
      p_match_id: matchId,
      p_target_user_id: targetUserId,
    });
    if (error || !data?.ok) {
      onNotify(data?.error || error?.message || (isAr ? "تعذرت الإضافة" : "Failed"));
      return;
    }
    setPickingFriend(null);
    onNotify(
      data.status === "starter"
        ? isAr ? "تمت إضافة صديقك إلى القائمة الأساسية للمباراة!" : "Added to match starters!"
        : isAr ? "تمت إضافة صديقك إلى قائمة الانتظار" : "Added to waitlist"
    );
  }

  const filteredFriends = friends.filter((row) => {
    if (tab === "favorites" && !row.is_favorite) return false;
    const name = row.friend?.display_name || "";
    return name.toLowerCase().includes(search.toLowerCase());
  });

  const filteredPlayers = allPlayers.filter((p) =>
    (p.display_name || "").toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="jk-screen">
      <div className="jk-screen-header">
        <div>
          <h2 className="jk-screen-title">{isAr ? "أصدقائي ومجموعتي" : "My Friends & Squad"}</h2>
          <p className="jk-screen-subtitle">
            {isAr
              ? "أضف لاعبي فريقك المفضلين وادعُهم لحجوزاتك بضغطة واحدة"
              : "Manage favorite teammates and add them to matches"}
          </p>
        </div>
        <span className="jk-badge">
          <Users size={13} /> {friends.length}
        </span>
      </div>

      {pickingFriend && (
        <div className="jk-card" style={{ borderColor: "var(--accent)", background: "var(--bg-primary)" }}>
          <div className="jk-match-top">
            <h4 style={{ margin: 0 }}>
              {isAr ? `إضافة ${pickingFriend.display_name} إلى حجز:` : `Add ${pickingFriend.display_name} to:`}
            </h4>
            <button
              type="button"
              className="jk-btn jk-btn-secondary jk-btn-sm"
              onClick={() => setPickingFriend(null)}
            >
              ✕
            </button>
          </div>
          {myCreatedMatches.length === 0 ? (
            <p className="jk-screen-subtitle">
              {isAr ? "ليس لديك حجز مفتوح حاليًا لإضافة اللاعب إليه." : "No open matches organized by you."}
            </p>
          ) : (
            myCreatedMatches.map((m) => (
              <div key={m.id} className="jk-list-row">
                <span style={{ fontSize: "13px" }}>
                  <b>{m.title}</b> ({m.venue_name})
                </span>
                <button
                  type="button"
                  className="jk-btn jk-btn-primary jk-btn-sm"
                  style={{ flexShrink: 0 }}
                  onClick={() => inviteToMatch(m.id, pickingFriend.id)}
                >
                  {isAr ? "إضافة الآن" : "Add Now"}
                </button>
              </div>
            ))
          )}
        </div>
      )}

      <div className="jk-tabs" style={{ gridTemplateColumns: "repeat(3, 1fr)" }}>
        <button
          type="button"
          className={`jk-tab ${tab === "friends" ? "active" : ""}`}
          onClick={() => setTab("friends")}
        >
          {isAr ? `أصدقائي (${friends.length})` : `Friends (${friends.length})`}
        </button>
        <button
          type="button"
          className={`jk-tab ${tab === "favorites" ? "active" : ""}`}
          onClick={() => setTab("favorites")}
        >
          ⭐ {isAr ? "المفضلون" : "Favorites"}
        </button>
        <button
          type="button"
          className={`jk-tab ${tab === "discover" ? "active" : ""}`}
          onClick={() => setTab("discover")}
        >
          <UserPlus size={13} /> {isAr ? "بحث عن لاعبين" : "Find Players"}
        </button>
      </div>

      <div className="jk-field">
        <input
          className="jk-input"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={isAr ? "ابحث عن لاعب بالاسم..." : "Search player by name..."}
        />
      </div>

      {(tab === "friends" || tab === "favorites") && (
        <div className="jk-card">
          {filteredFriends.length === 0 ? (
            <div style={{ textAlign: "center", padding: "20px 10px" }}>
              <p className="jk-screen-subtitle" style={{ marginBottom: "12px" }}>
                {tab === "favorites"
                  ? isAr
                    ? "لا يوجد أصدقاء في قائمة المفضلين بعد. اضغط على النجمة بجانب أي صديق."
                    : "No favorite friends yet."
                  : isAr
                  ? "قائمة أصدقائك فارغة. ابحث عن لاعبين وأضفهم لمجموعتك."
                  : "Your friends list is empty."}
              </p>
              <button
                type="button"
                className="jk-btn jk-btn-primary jk-btn-sm"
                onClick={() => setTab("discover")}
              >
                <UserCheck size={14} /> {isAr ? "استكشاف اللاعبين" : "Discover Players"}
              </button>
            </div>
          ) : (
            filteredFriends.map((row) => {
              const p = row.friend;
              if (!p) return null;
              return (
                <div key={row.friend_id} className="jk-list-row">
                  <div
                    style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", minWidth: 0, flex: 1 }}
                    onClick={() => onOpenPlayer(p.id)}
                  >
                    {p.avatar_url ? (
                      <img
                        src={p.avatar_url}
                        alt={p.display_name}
                        className="jk-initials-avatar"
                        style={{ width: "40px", height: "40px", minWidth: "40px", borderRadius: "50%", objectFit: "cover" }}
                      />
                    ) : (
                      <span
                        className="jk-initials-avatar"
                        style={{ width: "40px", height: "40px", minWidth: "40px" }}
                      >
                        {(p.display_name || "P").charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div style={{ minWidth: 0 }}>
                      <b style={{ display: "block", fontSize: "14px" }}>{p.display_name}</b>
                      <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                        {p.position || (isAr ? "جوكر" : "Player")}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "5px", flexShrink: 0 }}>
                    <button
                      type="button"
                      className="jk-btn jk-btn-primary jk-btn-sm"
                      onClick={() => setPickingFriend(p)}
                    >
                      {isAr ? "+ لحجز" : "+ Match"}
                    </button>
                    <button
                      type="button"
                      className="jk-btn jk-btn-secondary jk-btn-sm"
                      style={row.is_favorite ? { color: "#fbbf24", borderColor: "#fbbf24" } : undefined}
                      onClick={() => toggleFavorite(p.id, row.is_favorite)}
                    >
                      <Star size={14} fill={row.is_favorite ? "#fbbf24" : "none"} />
                    </button>
                    <button
                      type="button"
                      className="jk-btn jk-btn-danger jk-btn-sm"
                      onClick={() => removeFriend(p.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "discover" && (
        <div className="jk-card">
          {filteredPlayers.map((p) => {
            const isAlready = friendIds.has(p.id);
            return (
              <div key={p.id} className="jk-list-row">
                <div
                  style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", minWidth: 0, flex: 1 }}
                  onClick={() => onOpenPlayer(p.id)}
                >
                  {p.avatar_url ? (
                    <img
                      src={p.avatar_url}
                      alt={p.display_name}
                      className="jk-initials-avatar"
                      style={{ width: "40px", height: "40px", minWidth: "40px", borderRadius: "50%", objectFit: "cover" }}
                    />
                  ) : (
                    <span
                      className="jk-initials-avatar"
                      style={{ width: "40px", height: "40px", minWidth: "40px" }}
                    >
                      {(p.display_name || "P").charAt(0).toUpperCase()}
                    </span>
                  )}
                  <div style={{ minWidth: 0 }}>
                    <b style={{ display: "block", fontSize: "14px" }}>{p.display_name}</b>
                    <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                      {p.position || (isAr ? "لاعب" : "Player")}
                    </span>
                  </div>
                </div>
                <div style={{ flexShrink: 0 }}>
                  {isAlready ? (
                    <span className="jk-badge">
                      <Check size={12} /> {isAr ? "صديق" : "Friend"}
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="jk-btn jk-btn-primary jk-btn-sm"
                      onClick={() => addFriend(p.id)}
                    >
                      <UserPlus size={14} /> {isAr ? "إضافة" : "Add"}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
