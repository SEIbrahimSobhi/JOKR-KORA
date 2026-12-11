import DirectChatModal from "./DirectChatModal";
"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Search, Star, UserCheck, UserMinus, UserPlus, Users } from "lucide-react";
import { getSupabase } from "@/lib/supabase";

interface FriendsScreenProps {
  currentUserId: string;
  myPlayerCode?: string;
  myMatches: any[];
  isAr: boolean;
  isOwner?: boolean;
  onOpenPlayer: (userId: string) => void;
  onNotify: (msg: string, type?: "success" | "error") => void;
}

export default function FriendsScreen({
  currentUserId,
  myPlayerCode,
  myMatches,
  isAr,
  onOpenPlayer,
  onNotify,
}: FriendsScreenProps) {
  const [tab, setTab] = useState<"friends" | "following" | "followers" | "search">("friends");
  const [followingRows, setFollowingRows] = useState<any[]>([]);
  const [followerRows, setFollowerRows] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    const liveSearchDebounce = setTimeout(async () => {
      const sb = getSupabase();
      if (!sb) return;
      const { data } = await sb
        .from("profiles")
        .select("id, display_name, avatar_url, position, player_code")
        .neq("id", currentUserId)
        .or(`display_name.ilike.%${q}%,player_code.ilike.%${q}%`)
        .limit(20);
      if (data) setSearchResults(data);
    }, 220);
    return () => clearTimeout(liveSearchDebounce);
  }, [searchQuery, currentUserId]);
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [pickingFriend, setPickingFriend] = useState<any>(null);

  async function loadSocial() {
    const sb = getSupabase();
    if (!sb) return;
    const [ingRes, ersRes] = await Promise.all([
      sb
        .from("user_follows")
        .select("*, target:following_id(id, display_name, avatar_url, position, player_code)")
        .eq("follower_id", currentUserId)
        .order("is_favorite", { ascending: false }),
      sb
        .from("user_follows")
        .select("*, source:follower_id(id, display_name, avatar_url, position, player_code)")
        .eq("following_id", currentUserId),
    ]);
    if (ingRes.data) setFollowingRows(ingRes.data);
    if (ersRes.data) setFollowerRows(ersRes.data);
  }

  useEffect(() => {
    loadSocial();
  }, [currentUserId]);

  useEffect(() => {
    if (tab !== "search") return;
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      setHasSearched(false);
      return;
    }
    const timer = setTimeout(async () => {
      const sb = getSupabase();
      if (!sb) return;
      setSearching(true);
      setHasSearched(true);
      const { data, error } = await sb.rpc("search_players_strict", { p_query: q });
      setSearching(false);
      if (!error && data?.ok) {
        setSearchResults(data.players || []);
      } else {
        setSearchResults([]);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [searchQuery, tab]);


  useEffect(() => {
    if (tab !== "search") return;
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      setHasSearched(false);
      return;
    }
    const timer = setTimeout(async () => {
      const sb = getSupabase();
      if (!sb) return;
      setSearching(true);
      setHasSearched(true);
      const { data, error } = await sb.rpc("search_players_strict", { p_query: q });
      setSearching(false);
      if (!error && data?.ok) {
        setSearchResults(data.players || []);
      } else {
        setSearchResults([]);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [searchQuery, tab]);


  const followingIds = new Set(followingRows.map((r) => r.following_id));
  const followerIds = new Set(followerRows.map((r) => r.follower_id));

  // الأصدقاء = متابعة متبادلة فقط (أنا أتابعه وهو يتابعني)
  const mutualFriends = followingRows.filter((r) => followerIds.has(r.following_id));

  const myCreatedMatches = myMatches.filter(
    (m) => m.organizer_id === currentUserId && m.status === "open"
  );

  async function handleFollow(targetId: string) {
    const sb = getSupabase();
    if (!sb) return;
    const { data, error } = await sb.rpc("follow_user", { p_target_id: targetId });
    if (error || !data?.ok) {
      onNotify(data?.error || error?.message || (isAr ? "تعذرت المتابعة" : "Failed"), "error");
      return;
    }
    onNotify(
      data.is_mutual
        ? isAr ? "أصبحتما أصدقاء الآن! 🤝" : "You are now friends!"
        : isAr ? "تمت المتابعة بنجاح" : "Followed"
    );
    loadSocial();
  }

  async function handleUnfollow(targetId: string) {
    const sb = getSupabase();
    if (!sb) return;
    setFollowingRows((prev) => prev.filter((r) => r.following_id !== targetId));
    await sb.rpc("unfollow_user", { p_target_id: targetId });
    onNotify(isAr ? "تم إلغاء المتابعة" : "Unfollowed");
    loadSocial();
  }

  async function toggleFavorite(targetId: string, currentFav: boolean) {
    const sb = getSupabase();
    if (!sb) return;
    await sb
      .from("user_follows")
      .update({ is_favorite: !currentFav })
      .eq("follower_id", currentUserId)
      .eq("following_id", targetId);
    onNotify(
      currentFav
        ? isAr ? "تمت الإزالة من المفضلين" : "Removed favorite"
        : isAr ? "تم التعيين في المفضلين ⭐" : "Marked favorite"
    );
    loadSocial();
  }

  async function handleStrictSearch(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    const sb = getSupabase();
    if (!sb) return;
    setSearching(true);
    setHasSearched(true);
    const { data, error } = await sb.rpc("search_players_strict", { p_query: q });
    setSearching(false);
    if (error || !data?.ok) {
      setSearchResults([]);
      onNotify(isAr ? "تعذر البحث" : "Search failed", "error");
      return;
    }
    setSearchResults(data.players || []);
  }

  async function inviteToMatch(matchId: string, targetUserId: string) {
    const sb = getSupabase();
    if (!sb) return;
    const { data, error } = await sb.rpc("organizer_add_player", {
      p_match_id: matchId,
      p_target_user_id: targetUserId,
    });
    if (error || !data?.ok) {
      onNotify(data?.error || error?.message || (isAr ? "تعذرت الإضافة" : "Failed"), "error");
      return;
    }
    setPickingFriend(null);
    onNotify(
      data.status === "starter"
        ? isAr ? "تمت إضافة صديقك إلى القائمة الأساسية!" : "Added to match starters!"
        : isAr ? "تمت إضافة صديقك إلى قائمة الانتظار" : "Added to waitlist"
    );
  }

  return (
    <div className="jk-screen">
      <div className="jk-screen-header">
        <div>
          <h2 className="jk-screen-title">{isAr ? "أصدقائي ومجموعتي" : "Friends & Squad"}</h2>
          
        </div>
        {myPlayerCode && (
          <button
            type="button"
            className="jk-badge"
            style={{ border: "1px solid rgba(251,191,36,0.45)", color: "#fde68a", cursor: "pointer" }}
            onClick={() => {
              navigator.clipboard?.writeText(myPlayerCode);
              onNotify(isAr ? `تم نسخ الـ ID الخاص بك: ${myPlayerCode}` : `Copied ID: ${myPlayerCode}`);
            }}
          >
            <Copy size={12} /> ID: {myPlayerCode}
          </button>
        )}
      </div>

      {pickingFriend && (
        <div className="jk-card" style={{ borderColor: "var(--accent)", background: "var(--bg-primary)" }}>
          <div className="jk-match-top">
            <h4 style={{ margin: 0 }}>
              {isAr ? `إضافة ${pickingFriend.display_name} إلى حجز:` : `Add ${pickingFriend.display_name} to:`}
            </h4>
            <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => setPickingFriend(null)}>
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

      <div className="jk-tabs" style={{ gridTemplateColumns: "repeat(4, 1fr)" }}>
        <button type="button" className={`jk-tab ${tab === "friends" ? "active" : ""}`} onClick={() => setTab("friends")}>
          <Users size={13} /> {isAr ? `أصدقائي (${mutualFriends.length})` : `Friends (${mutualFriends.length})`}
        </button>
        <button type="button" className={`jk-tab ${tab === "following" ? "active" : ""}`} onClick={() => setTab("following")}>
          {isAr ? `أتابعهم (${followingRows.length})` : `Following (${followingRows.length})`}
        </button>
        <button type="button" className={`jk-tab ${tab === "followers" ? "active" : ""}`} onClick={() => setTab("followers")}>
          {isAr ? `يتابعونني (${followerRows.length})` : `Followers (${followerRows.length})`}
        </button>
        <button type="button" className={`jk-tab ${tab === "search" ? "active" : ""}`} onClick={() => setTab("search")}>
          <Search size={13} /> {isAr ? "بحث" : "Search"}
        </button>
      </div>

      {/* 1. الأصدقاء (متابعة متبادلة فقط) */}
      {tab === "friends" && (
        <div className="jk-card">
          {mutualFriends.length === 0 ? (
            <div style={{ textAlign: "center", padding: "20px 10px" }}>
              <p className="jk-screen-subtitle" style={{ marginBottom: "12px" }}>
                {isAr
                  ? "لا يوجد أصدقاء بعد. ابحث عن لاعب بالاسم الدقيق أو الـ ID وتابعه، وعندما يردّ المتابعة سيظهر هنا."
                  : "No mutual friends yet. Search by exact name or ID."}
              </p>
              <button type="button" className="jk-btn jk-btn-primary jk-btn-sm" onClick={() => setTab("search")}>
                <Search size={14} /> {isAr ? "البحث عن لاعب بالـ ID أو الاسم" : "Find Player"}
              </button>
            </div>
          ) : (
            mutualFriends.map((row) => {
              const p = row.target;
              if (!p) return null;
              return (
                <div key={row.following_id} className="jk-list-row">
                  <div
                    style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", minWidth: 0, flex: 1 }}
                    onClick={() => onOpenPlayer(p.id)}
                  >
                    {p.avatar_url ? (
                      <img src={p.avatar_url} alt={p.display_name} className="jk-initials-avatar" style={{ width: "40px", height: "40px", minWidth: "40px", objectFit: "cover" }} />
                    ) : (
                      <span className="jk-initials-avatar" style={{ width: "40px", height: "40px", minWidth: "40px" }}>
                        {(p.display_name || "P").charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div style={{ minWidth: 0 }}>
                      <b style={{ display: "block", fontSize: "14px" }}>{p.display_name}</b>
                      <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                        {p.position || "عشوائي"} · {p.player_code}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: "5px", flexShrink: 0 }}>
                    <button type="button" className="jk-btn jk-btn-primary jk-btn-sm" onClick={() => setPickingFriend(p)}>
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
                    <button type="button" className="jk-btn jk-btn-danger jk-btn-sm" onClick={() => handleUnfollow(p.id)}>
                      <UserMinus size={14} />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 2. أتابعهم */}
      {tab === "following" && (
        <div className="jk-card">
          {followingRows.length === 0 ? (
            <p className="jk-screen-subtitle" style={{ textAlign: "center", padding: "16px" }}>
              {isAr ? "أنت لا تتابع أي لاعب حاليًا." : "Not following anyone yet."}
            </p>
          ) : (
            followingRows.map((row) => {
              const p = row.target;
              if (!p) return null;
              const isMutual = followerIds.has(p.id);
              return (
                <div key={row.following_id} className="jk-list-row">
                  <div
                    style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", minWidth: 0, flex: 1 }}
                    onClick={() => onOpenPlayer(p.id)}
                  >
                    {p.avatar_url ? (
                      <img src={p.avatar_url} alt={p.display_name} className="jk-initials-avatar" style={{ width: "38px", height: "38px", minWidth: "38px", objectFit: "cover" }} />
                    ) : (
                      <span className="jk-initials-avatar" style={{ width: "38px", height: "38px", minWidth: "38px" }}>
                        {(p.display_name || "P").charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div>
                      <b style={{ display: "block", fontSize: "14px" }}>{p.display_name}</b>
                      <span style={{ fontSize: "11px", color: isMutual ? "#34d399" : "var(--text-secondary)" }}>
                        {isMutual ? (isAr ? "صديق (متابعة متبادلة)" : "Mutual Friend") : isAr ? "بانتظار رد المتابعة" : "Pending follow back"}
                      </span>
                    </div>
                  </div>
                  <button type="button" className="jk-btn jk-btn-danger jk-btn-sm" onClick={() => handleUnfollow(p.id)}>
                    {isAr ? "إلغاء المتابعة" : "Unfollow"}
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 3. يتابعونني */}
      {tab === "followers" && (
        <div className="jk-card">
          {followerRows.length === 0 ? (
            <p className="jk-screen-subtitle" style={{ textAlign: "center", padding: "16px" }}>
              {isAr ? "لا يوجد متابعون جدد حاليًا." : "No followers yet."}
            </p>
          ) : (
            followerRows.map((row) => {
              const p = row.source;
              if (!p) return null;
              const isBack = followingIds.has(p.id);
              return (
                <div key={row.follower_id} className="jk-list-row">
                  <div
                    style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", minWidth: 0, flex: 1 }}
                    onClick={() => onOpenPlayer(p.id)}
                  >
                    {p.avatar_url ? (
                      <img src={p.avatar_url} alt={p.display_name} className="jk-initials-avatar" style={{ width: "38px", height: "38px", minWidth: "38px", objectFit: "cover" }} />
                    ) : (
                      <span className="jk-initials-avatar" style={{ width: "38px", height: "38px", minWidth: "38px" }}>
                        {(p.display_name || "P").charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div>
                      <b style={{ display: "block", fontSize: "14px" }}>{p.display_name}</b>
                      <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>{p.player_code}</span>
                    </div>
                  </div>
                  {isBack ? (
                    <span className="jk-badge">
                      <Check size={12} /> {isAr ? "أصدقاء" : "Friends"}
                    </span>
                  ) : (
                    <button type="button" className="jk-btn jk-btn-primary jk-btn-sm" onClick={() => handleFollow(p.id)}>
                      <UserCheck size={14} /> {isAr ? "ردّ المتابعة" : "Follow Back"}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* 4. بحث خاص بالاسم الدقيق أو ID فقط (بدون قائمة لاعبين مكشوفة) */}
      {tab === "search" && (
        <div className="jk-card">
          <form onSubmit={handleStrictSearch} style={{ display: "flex", gap: "8px", marginBottom: "12px" }}>
            <input
              className="jk-input"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isAr ? "اكتب الاسم الكامل أو الـ ID (مثل 48291)..." : "Exact Name or ID (48291)..."}
            />
            <button type="submit" className="jk-btn jk-btn-primary" disabled={searching}>
              <Search size={16} />
            </button>
          </form>

          {!hasSearched ? (
            <p className="jk-screen-subtitle" style={{ textAlign: "center", padding: "12px 0" }}>
              {isAr
                ? "لحماية خصوصية اللاعبين، لا تظهر قائمة عامة. أدخل الاسم الدقيق أو الـ ID للبحث."
                : "Enter exact Name or ID to find a player."}
            </p>
          ) : searchResults.length === 0 ? (
            <p className="jk-screen-subtitle" style={{ textAlign: "center", padding: "12px 0" }}>
              {isAr ? "لا يوجد لاعب مطابق لهذا الاسم أو الـ ID." : "No matching player found."}
            </p>
          ) : (
            searchResults.map((p) => {
              const isFollowing = followingIds.has(p.id);
              const isFriend = isFollowing && followerIds.has(p.id);
              return (
                <div key={p.id} className="jk-list-row">
                  <div
                    style={{ display: "flex", alignItems: "center", gap: "10px", cursor: "pointer", minWidth: 0, flex: 1 }}
                    onClick={() => onOpenPlayer(p.id)}
                  >
                    {p.avatar_url ? (
                      <img src={p.avatar_url} alt={p.display_name} className="jk-initials-avatar" style={{ width: "40px", height: "40px", minWidth: "40px", objectFit: "cover" }} />
                    ) : (
                      <span className="jk-initials-avatar" style={{ width: "40px", height: "40px", minWidth: "40px" }}>
                        {(p.display_name || "P").charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div>
                      <b style={{ display: "block", fontSize: "14px" }}>{p.display_name}</b>
                      <span style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                        {p.position || "عشوائي"} · {p.player_code}
                      </span>
                    </div>
                  </div>
                  {isFriend ? (
                    <span className="jk-badge">
                      <Check size={12} /> {isAr ? "صديق" : "Friend"}
                    </span>
                  ) : isFollowing ? (
                    <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={() => handleUnfollow(p.id)}>
                      {isAr ? "متابَع ✓" : "Following"}
                    </button>
                  ) : (
                    <button type="button" className="jk-btn jk-btn-primary jk-btn-sm" onClick={() => handleFollow(p.id)}>
                      <UserPlus size={14} /> {isAr ? "متابعة" : "Follow"}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
