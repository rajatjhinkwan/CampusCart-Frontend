import React, { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import Navbar from "../../components/navbar";
import axios from "../../lib/axios";
import { useUserStore } from "../../store/userStore";
import { formatLocation } from "../../utils/formatDisplay";
import WishlistItem from "./components/WishlistItem";
import { Heart } from "lucide-react";

const styles = {
  page: {
    minHeight: "100vh",
    backgroundColor: "#f8fafc",
  },
  container: {
    maxWidth: "1200px",
    margin: "0 auto",
    padding: "24px 16px 48px",
    boxSizing: "border-box",
  },
  heading: {
    fontSize: "28px",
    fontWeight: 800,
    color: "#111827",
    marginBottom: "8px",
  },
  sub: {
    color: "#64748b",
    fontSize: "15px",
    marginBottom: "24px",
  },
  empty: {
    textAlign: "center",
    padding: "60px 24px",
    background: "#fff",
    borderRadius: "16px",
    border: "1px solid #e2e8f0",
  },
  emptyIcon: {
    width: "64px",
    height: "64px",
    borderRadius: "50%",
    background: "#fef2f2",
    color: "#ef4444",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    margin: "0 auto 16px",
  },
  error: {
    padding: "16px",
    background: "#fef2f2",
    color: "#b91c1c",
    borderRadius: "10px",
    marginBottom: "16px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap",
    gap: "12px",
  },
  retryBtn: {
    padding: "8px 14px",
    borderRadius: "8px",
    border: "none",
    background: "#ef4444",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
  browseBtn: {
    marginTop: "16px",
    padding: "12px 24px",
    borderRadius: "10px",
    border: "none",
    background: "#2563eb",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
    fontSize: "15px",
  },
};

export default function WishlistPage() {
  const navigate = useNavigate();
  const wishlistProductIds = useUserStore((s) => s.wishlistProductIds || []);
  const fetchWishlist = useUserStore((s) => s.fetchWishlist);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadWishlist = useCallback(async () => {
    try {
      setLoading(true);
      setError("");
      const res = await axios.get("/api/wishlist/me");
      const products = res.data?.wishlist?.products || [];
      const mapped = products.map((p) => ({
        id: p._id || p.id,
        _id: p._id || p.id,
        title: p.title || "Untitled",
        price: typeof p.price === "number" ? p.price : Number(p.price) || 0,
        image:
          Array.isArray(p.images) && p.images[0]?.url
            ? p.images[0].url
            : p.image || "https://via.placeholder.com/300",
        seller: p.seller?.name || p.seller || "User",
        sellerId: p.seller?._id || p.seller,
        condition: p.condition || "Unknown",
        location: formatLocation(p.location),
        date: p.updatedAt || p.createdAt || "Recently",
        negotiable: !!p.negotiable,
        type: "Product",
        category: p.category,
      }));
      setItems(mapped);
      await fetchWishlist();
    } catch (e) {
      setError(e?.response?.data?.message || e?.message || "Failed to load wishlist");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [fetchWishlist]);

  useEffect(() => {
    loadWishlist();
  }, [loadWishlist]);

  useEffect(() => {
    if (!loading) {
      setItems((prev) =>
        prev.filter((item) => wishlistProductIds.includes(String(item.id)))
      );
    }
  }, [wishlistProductIds, loading]);

  return (
    <div style={styles.page}>
      <Navbar />
      <div style={styles.container}>
        <h1 style={styles.heading}>My Wishlist</h1>
        <p style={styles.sub}>Items you saved for later</p>

        {error && (
          <div style={styles.error}>
            <span>{error}</span>
            <button type="button" style={styles.retryBtn} onClick={loadWishlist}>
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <p style={{ color: "#64748b" }}>Loading wishlist...</p>
        ) : items.length === 0 ? (
          <div style={styles.empty}>
            <div style={styles.emptyIcon}>
              <Heart size={28} />
            </div>
            <h2 style={{ fontSize: "20px", color: "#1e293b", marginBottom: "8px" }}>No saved items yet</h2>
            <p style={{ color: "#64748b", maxWidth: "360px", margin: "0 auto" }}>
              Tap the heart on any product to add it here.
            </p>
            <button type="button" style={styles.browseBtn} onClick={() => navigate("/browse?tab=Products")}>
              Browse products
            </button>
          </div>
        ) : (
          <WishlistItem items={items} onRemoved={loadWishlist} />
        )}
      </div>
    </div>
  );
}
