import React, { useEffect, useState } from "react";
import { useUserStore } from "../../store/userStore";
import { useNavigate } from "react-router-dom";
import { resolveAvatarUrl } from "../../lib/apiConfig";
import axios from "../../lib/axios";
import {
  MdDashboard,
  MdMailOutline,
  MdPersonOutline,
  MdListAlt,
  MdFavoriteBorder,
  MdSettings,
  MdExitToApp
} from 'react-icons/md';

function Profile() {
  const user = useUserStore((state) => state.user);
  const navigate = useNavigate();
  const conversations = useUserStore((state) => state.conversations || []);
  const wishlistProductIds = useUserStore((state) => state.wishlistProductIds || []);
  const logout = useUserStore((state) => state.logout);
  const [listingsCount, setListingsCount] = useState(0);

  const unreadCount = Array.isArray(conversations)
    ? conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0)
    : 0;
  const favoritesCount = wishlistProductIds.length;

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await axios.get("/api/products/my-products");
        const list = res.data?.products || res.data?.data || [];
        if (!cancelled) setListingsCount(Array.isArray(list) ? list.length : 0);
      } catch {
        if (!cancelled) setListingsCount(0);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const go = (path) => {
    navigate(path);
  };

  const logoutUser = () => {
    logout();
    localStorage.clear();
    navigate("/homepage");
  };

  const avatarSrc = resolveAvatarUrl(user?.avatar);

  const styles = {
    container: {
      backgroundColor: "#ffffff",
      color: "#1f2937",
      width: "min(350px, 92vw)",
      padding: "20px",
      borderRadius: "16px",
      fontFamily: "'Inter', sans-serif",
      boxShadow: "0 10px 30px rgba(0, 0, 0, 0.08), 0 3px 10px rgba(0, 0, 0, 0.04)",
      border: "1px solid #edf2f7",
    },
    profileSection: {
      display: "flex",
      alignItems: "center",
      marginBottom: "15px",
      borderBottom: "1px solid #e2e8f0",
      paddingBottom: "15px",
      cursor: "pointer",
      borderRadius: "10px",
      transition: "background-color 0.2s ease",
    },
    profileImage: {
      width: "56px",
      height: "56px",
      borderRadius: "50%",
      background: "linear-gradient(45deg, #6366f1 0%, #8b5cf6 100%)",
      color: "#fff",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontSize: "26px",
      fontWeight: "600",
      marginRight: "15px",
      boxShadow: "0 3px 8px rgba(99, 102, 241, 0.2)",
      objectFit: "cover",
      flexShrink: 0,
    },
    verified: {
      color: "#10b981",
      fontSize: "12px",
      marginLeft: "6px",
      fontWeight: "600",
    },
    email: {
      color: "#6b7280",
      fontSize: "13px",
      marginTop: "1px",
    },
    member: {
      color: "#9ca3af",
      fontSize: "11px",
      marginTop: "2px",
    },
    menuItem: {
      display: "flex",
      alignItems: "center",
      padding: "12px 10px",
      borderRadius: "8px",
      borderBottom: "1px solid #f3f4f6",
      cursor: "pointer",
      transition: "background-color 0.2s ease",
    },
    menuIcon: {
      fontSize: "20px",
      marginRight: "12px",
      color: "#6366f1",
      minWidth: "22px",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
    },
    menuText: {
      display: "flex",
      flexDirection: "column",
      flexGrow: 1,
    },
    mainText: {
      fontSize: "16px",
      fontWeight: "500",
      color: "#1f2937",
    },
    subText: {
      fontSize: "12px",
      color: "#9ca3af",
      marginTop: "2px",
    },
    badge: {
      backgroundColor: "#ef4444",
      borderRadius: "10px",
      minWidth: "20px",
      height: "20px",
      color: "#fff",
      fontSize: "12px",
      fontWeight: "bold",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "0 6px",
      marginLeft: "10px",
    },
    chevron: {
      color: "#cbd5e1",
      fontSize: "16px",
      marginLeft: "10px",
    },
    signOut: {
      marginTop: "15px",
      paddingTop: "15px",
      borderTop: "1px solid #e2e8f0",
      fontSize: "16px",
      color: "#ef4444",
      fontWeight: "600",
      cursor: "pointer",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "8px",
    },
    signOutIcon: {
      fontSize: "20px",
      color: "#ef4444",
    },
  };

  const MenuRow = ({ icon, title, sub, badge, onClick }) => (
    <div
      style={styles.menuItem}
      onClick={onClick}
      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#f8fafc"; }}
      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; }}
    >
      <div style={styles.menuIcon}>{icon}</div>
      <div style={styles.menuText}>
        <span style={styles.mainText}>{title}</span>
        <span style={styles.subText}>{sub}</span>
      </div>
      {badge > 0 ? <div style={styles.badge}>{badge > 99 ? "99+" : badge}</div> : <span style={styles.chevron}>&gt;</span>}
    </div>
  );

  return (
    <div style={styles.container}>
      <div
        style={styles.profileSection}
        onClick={() => go("/user-profile")}
        onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "#f8fafc"; }}
        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === "Enter" && go("/user-profile")}
      >
        {avatarSrc ? (
          <img src={avatarSrc} alt={user?.name || "Profile"} style={styles.profileImage} />
        ) : (
          <div style={styles.profileImage}>
            {user?.name ? user.name[0].toUpperCase() : "U"}
          </div>
        )}
        <div>
          <div style={{ fontWeight: "600", fontSize: "17px", color: "#1f2937", display: "flex", alignItems: "center", flexWrap: "wrap" }}>
            {user?.name || "Unknown User"}
            <span style={styles.verified}>✓ Verified</span>
          </div>
          <div style={styles.email}>{user?.email || "Not Available"}</div>
          <div style={styles.member}>Tap to open profile</div>
        </div>
      </div>

      <MenuRow
        icon={<MdPersonOutline />}
        title="My Profile"
        sub="View and edit your details"
        onClick={() => go("/user-profile")}
      />

      <MenuRow
        icon={<MdMailOutline />}
        title="Messages"
        sub="Chat with buyers and sellers"
        badge={unreadCount}
        onClick={() => go("/user-messages")}
      />

      <MenuRow
        icon={<MdListAlt />}
        title="My Listings"
        sub="Your active and sold items"
        badge={listingsCount}
        onClick={() => go("/user-listings")}
      />

      <MenuRow
        icon={<MdFavoriteBorder />}
        title="Wishlist"
        sub="Saved items you love"
        badge={favoritesCount}
        onClick={() => go("/user-favorites")}
      />

      <MenuRow
        icon={<MdDashboard />}
        title="Dashboard"
        sub="Overview and activity"
        onClick={() => go("/user-dashboard")}
      />

      {user?.role === "admin" && (
        <MenuRow
          icon={<MdDashboard />}
          title="Admin Dashboard"
          sub="Manage users and reports"
          onClick={() => go("/admin-dashboard")}
        />
      )}

      <div style={{ ...styles.menuItem, borderBottom: "none" }} onClick={() => go("/settings")}>
        <div style={styles.menuIcon}><MdSettings /></div>
        <div style={styles.menuText}>
          <span style={styles.mainText}>Settings</span>
          <span style={styles.subText}>Account preferences</span>
        </div>
        <span style={styles.chevron}>&gt;</span>
      </div>

      <div style={styles.signOut} onClick={logoutUser}>
        <MdExitToApp style={styles.signOutIcon} /> Sign Out
      </div>
    </div>
  );
}

export default Profile;
