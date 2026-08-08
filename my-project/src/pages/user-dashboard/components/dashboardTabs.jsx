import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUserStore } from "../../../store/userStore";
import axios from "../../../lib/axios";
import {
  LayoutDashboard,
  Package,
  Heart,
  MessageSquare,
  Settings,
  Bell,
  User,
} from "lucide-react";

function DashboardTabs() {
  const navigate = useNavigate();
  const conversations = useUserStore((state) => state.conversations || []);
  const wishlistProductIds = useUserStore((state) => state.wishlistProductIds || []);
  const [listingsCount, setListingsCount] = useState(0);
  const [width, setWidth] = useState(typeof window !== "undefined" ? window.innerWidth : 1024);
  const isMobile = width < 768;

  const unreadCount = Array.isArray(conversations)
    ? conversations.reduce((acc, c) => acc + (c.unreadCount || 0), 0)
    : 0;

  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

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

  const styles = {
    container: {
      width: "95%",
      margin: "30px auto",
      backgroundColor: "#ffffff",
      border: "1px solid #f1f5f9",
      borderRadius: "12px",
      display: "flex",
      alignItems: "center",
      justifyContent: isMobile ? "flex-start" : "space-between",
      padding: "6px",
      boxShadow: "0 4px 12px rgba(0, 0, 0, 0.05)",
      fontFamily: "'Inter', sans-serif",
      overflowX: isMobile ? "auto" : "visible",
      flexWrap: isMobile ? "nowrap" : "wrap",
      gap: isMobile ? "4px" : "0",
    },
    tabBase: {
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      gap: "10px",
      cursor: "pointer",
      fontSize: isMobile ? "13px" : "14px",
      fontWeight: "500",
      padding: isMobile ? "10px 14px" : "12px 20px",
      borderRadius: "8px",
      transition: "all 0.2s ease",
      flex: isMobile ? "0 0 auto" : 1,
      textAlign: "center",
      whiteSpace: "nowrap",
    },
    tabInactive: {
      color: "#64748b",
      backgroundColor: "transparent",
    },
    tabActive: {
      color: "#2563eb",
      backgroundColor: "#eff6ff",
      fontWeight: "600",
    },
    contentWrapper: {
      display: "flex",
      alignItems: "center",
      gap: "8px",
    },
    badge: {
      backgroundColor: "#f1f5f9",
      color: "#475569",
      borderRadius: "20px",
      padding: "2px 8px",
      fontSize: "12px",
      fontWeight: "600",
      minWidth: "20px",
      textAlign: "center",
      border: "1px solid #e2e8f0",
    },
  };

  const Tab = ({ icon: Icon, label, count, active, onClick }) => (
    <div
      style={{ ...styles.tabBase, ...(active ? styles.tabActive : styles.tabInactive) }}
      onClick={onClick}
    >
      <div style={styles.contentWrapper}>
        <Icon size={18} strokeWidth={active ? 2.5 : 2} />
        {label}
        {count > 0 && <span style={styles.badge}>{count > 99 ? "99+" : count}</span>}
      </div>
    </div>
  );

  return (
    <div style={styles.container}>
      <Tab icon={User} label="My Profile" onClick={() => navigate("/user-profile")} />
      <Tab icon={LayoutDashboard} label="Overview" active />
      <Tab icon={Package} label="Listings" count={listingsCount} onClick={() => navigate("/user-listings")} />
      <Tab icon={Heart} label="Wishlist" count={wishlistProductIds.length} onClick={() => navigate("/user-favorites")} />
      <Tab icon={MessageSquare} label="Messages" count={unreadCount} onClick={() => navigate("/user-messages")} />
      <Tab icon={Bell} label="Alerts" onClick={() => navigate("/user-notifications")} />
      <Tab icon={Settings} label="Settings" onClick={() => navigate("/settings")} />
    </div>
  );
}

export default DashboardTabs;
