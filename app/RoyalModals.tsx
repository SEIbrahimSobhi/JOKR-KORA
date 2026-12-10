"use client";

import { useEffect, useState } from "react";
import {
  Ban,
  Bell,
  Check,
  CheckSquare,
  Copy,
  Download,
  Image as ImageIcon,
  Search,
  Share2,
  Square,
  Star,
  Trash2,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { getSupabase } from "@/lib/supabase";

export function FriendsCodeModal({
  open,
  onClose,
  currentUserId,
  myPlayerCode,
  isAr,
  onNotify,
  onOpenPlayer,
}: {
  open: boolean;
  onClose: () => void;
  currentUserId: string;
  myPlayerCode: string;
  isAr: boolean;
  onNotify: (msg: string, type?: "success" | "error") => void;
  onOpenPlayer?: (uid: string) => void;
}) {
  const [tab, setTab] = useState<"friends" | "following" | "followers" | "blocked">("friends");
  const [codeInput, setCodeInput] = useState("");
  const [foundPlayer, setFoundPlayer] = useState<any>(null);
  const [searching, setSearching] = useState(false);

  const [followingList, setFollowingList] = useState<any[]>([]);
  const [followersList, setFollowersList] = useState<any[]>([]);
  const [blockedList, setBlockedList] = useState<any[]>([]);

  async function loadSocial() {
    const sb = getSupabase();
    if (!sb || !currentUserId) return;

    const [f1, f2, blk] = await Promise.all([
      sb
        .from("user_follows")
        .select("following_id, is_favorite, profile:following_id(id, display_name, avatar_url, position, player_code, is_owner, custom_title)")
        .eq("follower_id", currentUserId),
      sb
        .from("user_follows")
        .select("follower_id, profile:follower_id(id, display_name, avatar_url, position, player_code, is_owner, custom_title)")
        .eq("following_id", currentUserId),
      sb
        .from("user_blocks")
        .select("blocked_id, profile:blocked_id(id, display_name, player_code)")
        .eq("blocker_id", currentUserId),
    ]);

    setFollowingList(f1.data || []);
    setFollowersList(f2.data || []);
    setBlockedList(blk.data || []);
  }

  useEffect(() => {
    if (open) loadSocial();
  }, [open]);

  if (!open) return null;

  const followerIds = new Set(followersList.map((r) => r.follower_id));
  const followingIds = new Set(followingList.map((r) => r.following_id));
  const mutualFriends = followingList.filter((r) => followerIds.has(r.following_id) && r.profile);

  async function handleSearchCode(e: React.FormEvent) {
    e.preventDefault();
    const sb = getSupabase();
    if (!sb || !codeInput.trim()) return;
    setSearching(true);
    setFoundPlayer(null);
    const { data, error } = await sb.rpc("search_players_strict", { p_query: codeInput.trim() });
    setSearching(false);
    const list = data?.players || [];
    if (error || !data?.ok || list.length === 0) {
      onNotify(isAr ? "لا يوجد لاعب مطابق لهذا الاسم أو الـ ID" : "No player found with this exact Name or ID", "error");
      return;
    }
    setFoundPlayer(list[0]);
  }

  async function handleFollow(targetId: string) {
    const sb = getSupabase();
    if (!sb) return;
    const { data, error } = await sb.rpc("follow_user", { p_target_id: targetId });
    if (error || !data?.ok) {
      onNotify(data?.error || "تعذرت المتابعة", "error");
      return;
    }
    onNotify(
      data.is_mutual
        ? isAr ? "أصبحتما أصدقاء الآن! 🤝⚽" : "You are now friends!"
        : isAr ? "تمت المتابعة بنجاح ✨" : "Followed!"
    );
    loadSocial();
  }

  async function handleUnfollow(targetId: string) {
    const sb = getSupabase();
    if (!sb) return;
    setFollowingList((prev) => prev.filter((r) => r.following_id !== targetId));
    await sb.rpc("unfollow_user", { p_target_id: targetId });
    onNotify(isAr ? "تم إلغاء المتابعة" : "Unfollowed");
    loadSocial();
  }

  async function handleToggleFavorite(targetId: string, currentFav: boolean) {
    const sb = getSupabase();
    if (!sb) return;
    await sb
      .from("user_follows")
      .update({ is_favorite: !currentFav })
      .eq("follower_id", currentUserId)
      .eq("following_id", targetId);
    onNotify(!currentFav ? (isAr ? "تمت الإضافة للشلة الثابتة ⭐" : "Added to favorites") : (isAr ? "تمت الإزالة من المفضلة" : "Removed"));
    loadSocial();
  }

  async function handleBlock(targetId: string) {
    const sb = getSupabase();
    if (!sb) return;
    await sb.rpc("block_user", { p_target_id: targetId });
    setFoundPlayer(null);
    onNotify(isAr ? "تم حظر اللاعب" : "User blocked");
    loadSocial();
  }

  async function handleUnblock(targetId: string) {
    const sb = getSupabase();
    if (!sb) return;
    await sb.rpc("unblock_user", { p_target_id: targetId });
    onNotify(isAr ? "تم فك الحظر" : "Unblocked");
    loadSocial();
  }

  return (
    <div className="jk-msg-menu-sheet" style={{ alignItems: "center" }} onClick={onClose}>
      <div
        className="jk-msg-menu-card"
        style={{ maxHeight: "86vh", overflowY: "auto", width: "94%", maxWidth: "460px" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="jk-match-top" style={{ marginBottom: "10px" }}>
          <h4 style={{ margin: 0, display: "flex", alignItems: "center", gap: "6px" }}>
            <Users size={17} color="#10b981" />
            {isAr ? "الأصدقاء والمتابعة والخصوصية" : "Friends & Private Code"}
          </h4>
          <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        {/* كود اللاعب الخاص */}
        <div
          style={{
            padding: "10px 12px",
            borderRadius: "12px",
            background: "rgba(251, 191, 36, 0.12)",
            border: "1px solid rgba(251, 191, 36, 0.35)",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "12px",
          }}
        >
          <div>
            <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
              {isAr ? "كودك السري لإضافتك (لا يظهر حسابك في أي بحث عام):" : "Your Private Player Code:"}
            </div>
            <b style={{ fontSize: "15px", color: "#fbbf24", letterSpacing: "1px" }}>
              {myPlayerCode || "JK-PLAYER"}
            </b>
          </div>
          <button
            type="button"
            className="jk-btn jk-btn-secondary jk-btn-sm"
            onClick={() => {
              navigator.clipboard?.writeText(myPlayerCode || "");
              onNotify(isAr ? "تم نسخ كودك الخاص!" : "Code copied!");
            }}
          >
            <Copy size={14} /> {isAr ? "نسخ" : "Copy"}
          </button>
        </div>

        {/* البحث بالكود الدقيق فقط */}
        <form onSubmit={handleSearchCode} style={{ display: "flex", gap: "6px", marginBottom: "12px" }}>
          <input
            className="jk-input"
            value={codeInput}
            onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
            placeholder={isAr ? "ابحث بالاسم الدقيق أو الـ ID (مثل JK-ROYAL1)..." : "Exact Name or ID (JK-...)..."}
          />
          <button type="submit" className="jk-btn jk-btn-primary" disabled={searching}>
            <Search size={15} />
          </button>
        </form>

        {foundPlayer && (
          <div
            className="jk-card"
            style={{ background: "var(--bg-primary)", borderColor: "#10b981", padding: "10px 12px", marginBottom: "12px" }}
          >
            <div className="jk-match-top" style={{ marginBottom: 0 }}>
              <div>
                <b>
                  {foundPlayer.display_name} {foundPlayer.is_owner ? "👑" : ""}
                </b>
                <div style={{ fontSize: "11px", color: "var(--text-secondary)" }}>
                  {foundPlayer.player_code} · {foundPlayer.custom_title || foundPlayer.position || "auto"}
                </div>
              </div>
              {foundPlayer.id !== currentUserId && (
                <div style={{ display: "flex", gap: "6px" }}>
                  {followingIds.has(foundPlayer.id) ? (
                    <button
                      type="button"
                      className="jk-btn jk-btn-secondary jk-btn-sm"
                      onClick={() => handleUnfollow(foundPlayer.id)}
                    >
                      <UserMinus size={14} /> {isAr ? "إلغاء" : "Unfollow"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="jk-btn jk-btn-primary jk-btn-sm"
                      onClick={() => handleFollow(foundPlayer.id)}
                    >
                      <UserPlus size={14} /> {isAr ? "متابعة" : "Follow"}
                    </button>
                  )}
                  <button
                    type="button"
                    className="jk-btn jk-btn-danger jk-btn-sm"
                    onClick={() => handleBlock(foundPlayer.id)}
                    title={isAr ? "حظر" : "Block"}
                  >
                    <Ban size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* التبويبات */}
        <div className="jk-tabs" style={{ gridTemplateColumns: "repeat(4, 1fr)", marginBottom: "10px" }}>
          <button type="button" className={`jk-tab ${tab === "friends" ? "active" : ""}`} onClick={() => setTab("friends")}>
            {isAr ? `أصدقاء (${mutualFriends.length})` : `Friends (${mutualFriends.length})`}
          </button>
          <button type="button" className={`jk-tab ${tab === "following" ? "active" : ""}`} onClick={() => setTab("following")}>
            {isAr ? `أتابعهم (${followingList.length})` : `Following (${followingList.length})`}
          </button>
          <button type="button" className={`jk-tab ${tab === "followers" ? "active" : ""}`} onClick={() => setTab("followers")}>
            {isAr ? `متابعون (${followersList.length})` : `Followers (${followersList.length})`}
          </button>
          <button type="button" className={`jk-tab ${tab === "blocked" ? "active" : ""}`} onClick={() => setTab("blocked")}>
            {isAr ? `المحظورون (${blockedList.length})` : `Blocked (${blockedList.length})`}
          </button>
        </div>

        {tab === "friends" && (
          <div>
            {mutualFriends.length === 0 ? (
              <p className="jk-screen-subtitle" style={{ textAlign: "center", fontSize: "12px" }}>
                {isAr
                  ? "الأصدقاء هم من تتابعهم ويتابعونك (متابعة متبادلة) لتتمكنوا من دعوة بعضكم للمباريات."
                  : "Mutual follows become friends you can invite to matches."}
              </p>
            ) : (
              mutualFriends.map((r) => (
                <div key={r.following_id} className="jk-list-row">
                  <div
                    style={{ cursor: "pointer" }}
                    onClick={() => onOpenPlayer && onOpenPlayer(r.following_id)}
                  >
                    <b>
                      {r.profile.display_name} {r.profile.is_owner ? "👑" : ""}
                    </b>
                    <span style={{ display: "block", fontSize: "11px", color: "var(--text-secondary)" }}>
                      {r.profile.player_code}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: "6px" }}>
                    <button
                      type="button"
                      className={`jk-btn ${r.is_favorite ? "jk-btn-primary" : "jk-btn-secondary"} jk-btn-sm`}
                      onClick={() => handleToggleFavorite(r.following_id, r.is_favorite)}
                      title={isAr ? "الشلة الثابتة" : "Favorite Squad"}
                    >
                      <Star size={14} fill={r.is_favorite ? "#fbbf24" : "none"} />
                    </button>
                    <button
                      type="button"
                      className="jk-btn jk-btn-secondary jk-btn-sm"
                      onClick={() => handleUnfollow(r.following_id)}
                    >
                      <UserMinus size={14} />
                    </button>
                    <button
                      type="button"
                      className="jk-btn jk-btn-danger jk-btn-sm"
                      onClick={() => handleBlock(r.following_id)}
                    >
                      <Ban size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "following" && (
          <div>
            {followingList.length === 0 ? (
              <p className="jk-screen-subtitle" style={{ textAlign: "center", fontSize: "12px" }}>
                {isAr ? "لا تتابع أي لاعب بعد." : "Not following anyone yet."}
              </p>
            ) : (
              followingList.map((r) => (
                <div key={r.following_id} className="jk-list-row">
                  <b>{r.profile?.display_name || "لاعب"}</b>
                  <button
                    type="button"
                    className="jk-btn jk-btn-secondary jk-btn-sm"
                    onClick={() => handleUnfollow(r.following_id)}
                  >
                    {isAr ? "إلغاء المتابعة" : "Unfollow"}
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {tab === "followers" && (
          <div>
            {followersList.length === 0 ? (
              <p className="jk-screen-subtitle" style={{ textAlign: "center", fontSize: "12px" }}>
                {isAr ? "لا يوجد متابعون جدد." : "No followers yet."}
              </p>
            ) : (
              followersList.map((r) => {
                const isBack = followingIds.has(r.follower_id);
                return (
                  <div key={r.follower_id} className="jk-list-row">
                    <b>{r.profile?.display_name || "لاعب"}</b>
                    {isBack ? (
                      <span className="jk-badge">
                        <UserCheck size={12} /> {isAr ? "صديق" : "Friend"}
                      </span>
                    ) : (
                      <button
                        type="button"
                        className="jk-btn jk-btn-primary jk-btn-sm"
                        onClick={() => handleFollow(r.follower_id)}
                      >
                        <UserPlus size={13} /> {isAr ? "رد المتابعة" : "Follow Back"}
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {tab === "blocked" && (
          <div>
            {blockedList.length === 0 ? (
              <p className="jk-screen-subtitle" style={{ textAlign: "center", fontSize: "12px" }}>
                {isAr ? "قائمة المحظورين فارغة." : "No blocked users."}
              </p>
            ) : (
              blockedList.map((r) => (
                <div key={r.blocked_id} className="jk-list-row">
                  <b>{r.profile?.display_name || "لاعب"}</b>
                  <button
                    type="button"
                    className="jk-btn jk-btn-secondary jk-btn-sm"
                    onClick={() => handleUnblock(r.blocked_id)}
                  >
                    {isAr ? "إلغاء الحظر" : "Unblock"}
                  </button>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}

export function NotificationsBulkModal({
  open,
  onClose,
  currentUserId,
  isAr,
  onNotify,
  onCountChanged,
}: {
  open: boolean;
  onClose: () => void;
  currentUserId: string;
  isAr: boolean;
  onNotify: (msg: string, type?: "success" | "error") => void;
  onCountChanged?: (unread: number) => void;
}) {
  const [items, setItems] = useState<any[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectMode, setSelectMode] = useState(false);
  const [notifCategory, setNotifCategory] = useState<"system" | "follows" | "friends">("system");
  const [loading, setLoading] = useState(false);

  async function loadNotifs() {
    const sb = getSupabase();
    if (!sb || !currentUserId) return;
    setLoading(true);
    const { data } = await sb
      .from("notifications")
      .select("*")
      .eq("user_id", currentUserId)
      .order("created_at", { ascending: false })
      .limit(60);

    // إزالة أي تكرار بصري لنفس العنوان والنص
    const seen = new Set<string>();
    const deduped: any[] = [];
    (data || []).forEach((n: any) => {
      const key = `${n.title_ar || ""}|${n.body_ar || ""}`;
      if (!seen.has(key)) {
        seen.add(key);
        deduped.push(n);
      }
    });

    setItems(deduped);
    setLoading(false);

    // تعليم الكل كمقروء عند الفتح
    await sb.from("notifications").update({ is_read: true }).eq("user_id", currentUserId).eq("is_read", false);
    if (onCountChanged) onCountChanged(0);
  }

  useEffect(() => {
    if (open) {
      setSelectedIds([]);
      setSelectMode(false);
      loadNotifs();
    }
  }, [open]);

  if (!open) return null;

  function toggleOne(id: string) {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  function toggleAll() {
    if (selectedIds.length === items.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(items.map((x) => x.id));
    }
  }

  async function handleDeleteSelected() {
    const sb = getSupabase();
    if (!sb || selectedIds.length === 0) return;
    await sb.rpc("delete_notifications_bulk", { p_ids: selectedIds, p_clear_all: false });
    setItems((prev) => prev.filter((x) => !selectedIds.includes(x.id)));
    setSelectedIds([]);
    setSelectMode(false);
    onNotify(isAr ? "تم حذف الإشعارات المحددة" : "Selected notifications deleted");
  }

  async function handleClearAll() {
    const sb = getSupabase();
    if (!sb) return;
    await sb.rpc("delete_notifications_bulk", { p_ids: null, p_clear_all: true });
    setItems([]);
    setSelectedIds([]);
    setSelectMode(false);
    onNotify(isAr ? "تم مسح جميع الإشعارات" : "All notifications cleared");
  }

  return (
    <div className="jk-msg-menu-sheet" style={{ alignItems: "center" }} onClick={onClose}>
      <div
        className="jk-msg-menu-card"
        style={{ maxHeight: "85vh", overflowY: "auto", width: "94%", maxWidth: "460px" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="jk-match-top" style={{ marginBottom: "10px" }}>
          <h4 style={{ margin: 0, display: "flex", alignItems: "center", gap: "6px" }}>
            <Bell size={17} color="#fbbf24" />
            {isAr ? `الإشعارات (${items.length})` : `Notifications (${items.length})`}
          </h4>
          <div style={{ display: "flex", gap: "6px" }}>
            {items.length > 0 && (
              <button
                type="button"
                className={`jk-btn ${selectMode ? "jk-btn-primary" : "jk-btn-secondary"} jk-btn-sm`}
                onClick={() => {
                  setSelectMode(!selectMode);
                  setSelectedIds([]);
                }}
              >
                <CheckSquare size={14} /> {isAr ? "تحديد" : "Select"}
              </button>
            )}
            <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={onClose}>
              <X size={15} />
            </button>
          </div>
        </div>

        {/* تبويبات الإشعارات الثلاثة: التحديثات | المتابعة | الأصدقاء */}
        <div className="jk-tabs" style={{ gridTemplateColumns: "repeat(3, 1fr)", marginBottom: "10px" }}>
          <button type="button" className={`jk-tab ${notifCategory === "system" ? "active" : ""}`} onClick={() => setNotifCategory("system")}>
            {isAr ? "التحديثات" : "Updates"}
          </button>
          <button type="button" className={`jk-tab ${notifCategory === "follows" ? "active" : ""}`} onClick={() => setNotifCategory("follows")}>
            {isAr ? "المتابعة" : "Follows"}
          </button>
          <button type="button" className={`jk-tab ${notifCategory === "friends" ? "active" : ""}`} onClick={() => setNotifCategory("friends")}>
            {isAr ? "الأصدقاء" : "Friends"}
          </button>
        </div>

        {items.length > 0 && (
          <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "10px" }}>
            {selectMode && (
              <>
                <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={toggleAll}>
                  {selectedIds.length === items.length
                    ? isAr ? "إلغاء تحديد الكل" : "Deselect All"
                    : isAr ? "تحديد الكل" : "Select All"}
                </button>
                {selectedIds.length > 0 && (
                  <button type="button" className="jk-btn jk-btn-danger jk-btn-sm" onClick={handleDeleteSelected}>
                    <Trash2 size={13} /> {isAr ? `حذف المحدد (${selectedIds.length})` : `Delete (${selectedIds.length})`}
                  </button>
                )}
              </>
            )}
            <button type="button" className="jk-btn jk-btn-danger jk-btn-sm" onClick={handleClearAll}>
              <Trash2 size={13} /> {isAr ? "حذف الكل" : "Clear All"}
            </button>
          </div>
        )}

        {loading ? (
          <p className="jk-screen-subtitle" style={{ textAlign: "center" }}>
            {isAr ? "جاري تحميل الإشعارات..." : "Loading..."}
          </p>
        ) : items.length === 0 ? (
          <p className="jk-screen-subtitle" style={{ textAlign: "center", padding: "24px 0" }}>
            {isAr ? "لا توجد إشعارات حاليًا." : "No notifications yet."}
          </p>
        ) : (
          items.filter((n) => {
            const cat = n.category || (String(n.title_ar || "").includes("متابعة") ? "follows" : String(n.title_ar || "").includes("صديق") || String(n.title_ar || "").includes("أصدقاء") || String(n.title_ar || "").includes("دعوة") ? "friends" : "system");
            return cat === notifCategory;
          }).map((n) => {
            const checked = selectedIds.includes(n.id);
            return (
              <div
                key={n.id}
                className="jk-card"
                style={{
                  padding: "10px 12px",
                  marginBottom: "8px",
                  background: checked ? "rgba(16, 185, 129, 0.16)" : "var(--bg-primary)",
                  borderColor: checked ? "#10b981" : "var(--border-color)",
                  cursor: selectMode ? "pointer" : "default",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: "10px",
                }}
                onClick={() => selectMode && toggleOne(n.id)}
              >
                {selectMode && (
                  <div style={{ marginTop: "2px", color: checked ? "#10b981" : "var(--text-secondary)" }}>
                    {checked ? <CheckSquare size={18} /> : <Square size={18} />}
                  </div>
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontWeight: 800, fontSize: "13px", color: "var(--accent-bright)" }}>
                    {isAr ? n.title_ar : n.title_en || n.title_ar}
                  </div>
                  <div style={{ fontSize: "12px", color: "var(--text-primary)", marginTop: "3px", lineHeight: 1.45 }}>
                    {isAr ? n.body_ar : n.body_en || n.body_ar}
                  </div>
                  <div style={{ fontSize: "10px", color: "var(--text-secondary)", marginTop: "4px" }}>
                    {new Date(n.created_at).toLocaleString(isAr ? "ar-EG" : "en-US", {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

export function MatchPosterModal({
  open,
  onClose,
  match,
  starters,
  perPlayer,
  dayLabel,
  timeLabel,
  inviteUrl,
  isAr,
  onNotify,
}: {
  open: boolean;
  onClose: () => void;
  match: any;
  starters: any[];
  perPlayer: number;
  dayLabel: string;
  timeLabel: string;
  inviteUrl: string;
  isAr: boolean;
  onNotify: (msg: string, type?: "success" | "error") => void;
}) {
  const [posterDataUrl, setPosterDataUrl] = useState<string>("");

  useEffect(() => {
    if (!open || !match) return;
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 1120;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // خلفية ملكية متدرجة
    const grad = ctx.createLinearGradient(0, 0, 900, 1120);
    grad.addColorStop(0, "#06130F");
    grad.addColorStop(0.5, "#0B291F");
    grad.addColorStop(1, "#050A08");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 900, 1120);

    // إطار ذهبي ملكي
    ctx.strokeStyle = "#FBBF24";
    ctx.lineWidth = 6;
    ctx.strokeRect(28, 28, 844, 1064);

    ctx.fillStyle = "#FBBF24";
    ctx.font = "bold 28px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("👑 JOKR-KORA • ROYAL MATCH POSTER ⚽", 450, 92);

    ctx.fillStyle = "#FFFFFF";
    ctx.font = "bold 46px sans-serif";
    ctx.fillText(String(match.title || "حجز كرة قدم").slice(0, 28), 450, 165);

    ctx.fillStyle = "#6EE7B7";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText(`📍 ${match.venue_name}  |  ⏰ ${dayLabel} - ${timeLabel}`, 450, 222);

    if (perPlayer > 0) {
      ctx.fillStyle = "#FDE68A";
      ctx.font = "bold 26px sans-serif";
      ctx.fillText(`💰 نصيب الفرد: ${perPlayer} ج.م`, 450, 272);
    }

    const rm = starters.filter((p) => p.team_side === "A");
    const barca = starters.filter((p) => p.team_side === "B");

    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(60, 305);
    ctx.lineTo(840, 305);
    ctx.stroke();

    if (rm.length > 0 || barca.length > 0) {
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "bold 30px sans-serif";
      ctx.fillText("👑⚪ ريال مدريد", 240, 358);
      ctx.fillStyle = "#7DD3FC";
      ctx.fillText(match.is_external_challenge ? "⚔️ تحدي خارجي" : "🔵🔴 برشلونة", 660, 358);

      ctx.font = "24px sans-serif";
      rm.slice(0, 8).forEach((p, idx) => {
        ctx.fillStyle = "#F8FAFC";
        ctx.fillText(`${idx + 1}. ${p.display_name}`, 240, 415 + idx * 54);
      });
      barca.slice(0, 8).forEach((p, idx) => {
        ctx.fillStyle = "#E2E8F0";
        ctx.fillText(`${idx + 1}. ${p.display_name}`, 660, 415 + idx * 54);
      });
    } else {
      ctx.fillStyle = "#10B981";
      ctx.font = "bold 30px sans-serif";
      ctx.fillText(`قائمة اللاعبين المسجلين (${starters.length})`, 450, 358);
      ctx.font = "25px sans-serif";
      starters.slice(0, 12).forEach((p, idx) => {
        ctx.fillStyle = "#F8FAFC";
        ctx.fillText(`${idx + 1}. ${p.display_name}`, 450, 415 + idx * 48);
      });
    }

    ctx.fillStyle = "#94A3B8";
    ctx.font = "20px sans-serif";
    ctx.fillText("انضم عبر رابط الحجز المباشر في تطبيق JOKR-KORA", 450, 1055);

    setPosterDataUrl(canvas.toDataURL("image/png"));
  }, [open, match, starters, perPlayer, dayLabel, timeLabel]);

  if (!open) return null;

  async function handleShareImage() {
    try {
      if (posterDataUrl && navigator.share) {
        const res = await fetch(posterDataUrl);
        const blob = await res.blob();
        const file = new File([blob], "jokr-kora-match.png", { type: "image/png" });
        if (navigator.canShare && navigator.canShare({ files: [file] })) {
          await navigator.share({
            title: match.title,
            text: `⚽ ${match.title}\n📍 ${match.venue_name}\n⏰ ${dayLabel} - ${timeLabel}\n🔗 ${inviteUrl}`,
            files: [file],
          });
          return;
        }
      }
    } catch {}
    const msg = `👑⚽ *${match.title}*\n📍 الملعب: ${match.venue_name}\n⏰ الموعد: ${dayLabel} - ${timeLabel}\n🔗 رابط الانضمام: ${inviteUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_system");
  }

  return (
    <div className="jk-msg-menu-sheet" style={{ alignItems: "center" }} onClick={onClose}>
      <div
        className="jk-msg-menu-card"
        style={{ maxHeight: "88vh", overflowY: "auto", width: "94%", maxWidth: "440px" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="jk-match-top" style={{ marginBottom: "10px" }}>
          <h4 style={{ margin: 0, display: "flex", alignItems: "center", gap: "6px" }}>
            <ImageIcon size={17} color="#fbbf24" />
            {isAr ? "بوستر المباراة والتشكيلة" : "Match & Lineup Poster"}
          </h4>
          <button type="button" className="jk-btn jk-btn-secondary jk-btn-sm" onClick={onClose}>
            <X size={15} />
          </button>
        </div>

        {posterDataUrl && (
          <img
            src={posterDataUrl}
            alt="Match Poster"
            style={{ width: "100%", borderRadius: "14px", border: "1.5px solid #fbbf24", marginBottom: "12px" }}
          />
        )}

        <div style={{ display: "flex", gap: "8px" }}>
          <button type="button" className="jk-btn jk-btn-primary" style={{ flex: 1 }} onClick={handleShareImage}>
            <Share2 size={15} /> {isAr ? "مشاركة واتساب / التطبيقات" : "Share Poster"}
          </button>
          {posterDataUrl && (
            <a
              href={posterDataUrl}
              download={`JOKR-KORA-${match.id?.slice(0, 6) || "match"}.png`}
              className="jk-btn jk-btn-secondary"
              onClick={() => onNotify(isAr ? "تم حفظ صورة البوستر!" : "Poster saved!")}
            >
              <Download size={15} /> {isAr ? "حفظ" : "Save"}
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
