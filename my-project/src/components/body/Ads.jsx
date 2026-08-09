import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Sparkles, ArrowRight, ShieldCheck, Repeat } from "lucide-react";

const CAMPUS_TRADING_BANNERS = [
  {
    id: 1,
    badge: "STUDENT TRADING",
    badgeBg: "#1E3A8A",
    badgeText: "#ffffff",
    title: "Pre-Loved Textbooks",
    priceText: "Save Up to 70% Off",
    subtitle: "Engineering, Medical & Exam Prep Books",
    bgGradient: "linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 50%, #C7D2FE 100%)",
    textColor: "#1E1B4B",
    image: "https://images.unsplash.com/photo-1497633762265-9d179a990aa6?auto=format&fit=crop&w=600&q=80",
    featureTag: "Verified Campus Sellers",
    featureSub: "Direct Handover • Zero Commission",
    category: "Books"
  },
  {
    id: 2,
    badge: "TECH EXCHANGE",
    badgeBg: "#0284C7",
    badgeText: "#ffffff",
    title: "Used Laptops & Gadgets",
    priceText: "Student Verified Deals",
    subtitle: "MacBooks, Tablets & Accessories",
    bgGradient: "linear-gradient(135deg, #F0F9FF 0%, #E0F2FE 50%, #BAE6FD 100%)",
    textColor: "#0C4A6E",
    image: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=600&q=80",
    featureTag: "Inspect Before You Buy",
    featureSub: "Safe On-Campus Peer Resale",
    category: "Electronics"
  },
  {
    id: 3,
    badge: "DORM RESALE",
    badgeBg: "#EA580C",
    badgeText: "#ffffff",
    title: "Dorm Furniture & Decor",
    priceText: "Budget Friendly Resale",
    subtitle: "Study Tables, Chairs & Lamps",
    bgGradient: "linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 50%, #FED7AA 100%)",
    textColor: "#7C2D12",
    image: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=600&q=80",
    featureTag: "Campus Moving Sale",
    featureSub: "Quick Pickup Near Your Hostel",
    category: "Furniture"
  },
  {
    id: 4,
    badge: "ECO-FRIENDLY THRIFT",
    badgeBg: "#059669",
    badgeText: "#ffffff",
    title: "Campus Thrift & Fashion",
    priceText: "Up to 80% Less Than Retail",
    subtitle: "Jackets, Hoodies & Accessories",
    bgGradient: "linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 50%, #A7F3D0 100%)",
    textColor: "#064E3B",
    image: "https://images.unsplash.com/photo-1489987707025-afc232f7ea0f?auto=format&fit=crop&w=600&q=80",
    featureTag: "Sustainable Trading",
    featureSub: "Reduce Waste • Trade Local",
    category: "Fashion"
  },
  {
    id: 5,
    badge: "CAMPUS COMMUTE",
    badgeBg: "#7C3AED",
    badgeText: "#ffffff",
    title: "Pre-Owned Bicycles",
    priceText: "Fast Campus Commute",
    subtitle: "Gear Cycles & Helmets",
    bgGradient: "linear-gradient(135deg, #F5F3FF 0%, #EDE9FE 50%, #DDD6FE 100%)",
    textColor: "#4C1D95",
    image: "https://images.unsplash.com/photo-1485965120184-e220f721d03e?auto=format&fit=crop&w=600&q=80",
    featureTag: "Instant Handover",
    featureSub: "Direct Student to Student Sales",
    category: "Vehicles"
  }
];

const Ads = () => {
  const navigate = useNavigate();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [windowWidth, setWindowWidth] = useState(
    typeof window !== "undefined" ? window.innerWidth : 1200
  );
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);

  useEffect(() => {
    const handleResize = () => setWindowWidth(window.innerWidth);
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Auto-scroll every 2 seconds (2000ms) smoothly
  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % CAMPUS_TRADING_BANNERS.length);
    }, 2000);

    return () => clearInterval(interval);
  }, [isPaused]);

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % CAMPUS_TRADING_BANNERS.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + CAMPUS_TRADING_BANNERS.length) % CAMPUS_TRADING_BANNERS.length);
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current - touchEndX.current > 40) {
      handleNext();
    }
    if (touchStartX.current - touchEndX.current < -40) {
      handlePrev();
    }
  };

  const isMobile = windowWidth < 640;
  const isTablet = windowWidth >= 640 && windowWidth < 1024;
  const visibleCardsCount = isMobile ? 1 : isTablet ? 2 : 3;

  const getVisibleBanners = () => {
    const list = [];
    for (let i = 0; i < visibleCardsCount; i++) {
      const idx = (currentIndex + i) % CAMPUS_TRADING_BANNERS.length;
      list.push(CAMPUS_TRADING_BANNERS[idx]);
    }
    return list;
  };

  return (
    <section 
      style={{
        width: "100%",
        backgroundColor: "#f8fafc",
        padding: isMobile ? "12px 10px" : "16px 24px",
        boxSizing: "border-box",
        userSelect: "none"
      }}
      aria-label="Campus Second Hand Trading Hero Carousel"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div 
        style={{
          maxWidth: "1360px",
          margin: "0 auto",
          position: "relative"
        }}
      >
        {/* Header Bar */}
        <div 
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "12px",
            padding: "0 4px"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
            <span 
              style={{
                backgroundColor: "#2563EB",
                color: "#ffffff",
                fontWeight: "800",
                fontSize: "12px",
                padding: "4px 10px",
                borderRadius: "6px",
                letterSpacing: "0.5px",
                textTransform: "uppercase",
                boxShadow: "0 2px 6px rgba(37, 99, 235, 0.25)"
              }}
            >
              CAMPUSCART
            </span>
            <span style={{ fontSize: isMobile ? "15px" : "18px", fontWeight: "800", color: "#0F172A" }}>
              Student Peer-to-Peer Marketplace
            </span>
            <Sparkles size={16} color="#F59E0B" />
          </div>

          <div style={{ fontSize: "12px", color: "#64748B", fontWeight: "600", display: isMobile ? "none" : "block" }}>
            Auto-updating student deals
          </div>
        </div>

        {/* Carousel Container */}
        <div
          style={{
            position: "relative",
            overflow: "hidden",
            borderRadius: "16px",
            boxShadow: "0 4px 16px rgba(0,0,0,0.05)"
          }}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {/* Grid Layout of Cards */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: `repeat(${visibleCardsCount}, 1fr)`,
              gap: "12px",
              transition: "all 0.5s cubic-bezier(0.25, 1, 0.5, 1)"
            }}
          >
            {getVisibleBanners().map((item) => (
              <div
                key={`${item.id}-${item.title}`}
                onClick={() => navigate(`/browse?category=${encodeURIComponent(item.category)}`)}
                style={{
                  background: item.bgGradient,
                  borderRadius: "16px",
                  padding: "20px",
                  minHeight: isMobile ? "240px" : "270px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  position: "relative",
                  cursor: "pointer",
                  overflow: "hidden",
                  boxSizing: "border-box",
                  transition: "transform 0.25s ease, boxShadow 0.25s ease",
                  border: "1px solid rgba(0,0,0,0.06)"
                }}
              >
                {/* Top Badge & Headers */}
                <div style={{ position: "relative", zIndex: 2, maxWidth: "65%" }}>
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "4px",
                      backgroundColor: item.badgeBg,
                      color: item.badgeText,
                      fontSize: "11px",
                      fontWeight: "800",
                      padding: "4px 10px",
                      borderRadius: "20px",
                      letterSpacing: "0.5px",
                      marginBottom: "12px",
                      boxShadow: "0 2px 6px rgba(0,0,0,0.12)"
                    }}
                  >
                    {item.badge}
                  </span>

                  <h3
                    style={{
                      fontSize: isMobile ? "19px" : "22px",
                      fontWeight: "800",
                      color: item.textColor,
                      margin: "0 0 6px",
                      lineHeight: 1.2
                    }}
                  >
                    {item.title}
                  </h3>

                  <div
                    style={{
                      fontSize: isMobile ? "15px" : "17px",
                      fontWeight: "700",
                      color: item.textColor,
                      margin: "0 0 6px",
                      opacity: 0.9
                    }}
                  >
                    {item.priceText}
                  </div>

                  <p
                    style={{
                      fontSize: "13px",
                      fontWeight: "500",
                      color: item.textColor,
                      opacity: 0.8,
                      margin: 0,
                      lineHeight: 1.3
                    }}
                  >
                    {item.subtitle}
                  </p>
                </div>

                {/* Right Side Image */}
                <div
                  style={{
                    position: "absolute",
                    right: "12px",
                    top: "20px",
                    bottom: "60px",
                    width: "40%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    zIndex: 1
                  }}
                >
                  <img
                    src={item.image}
                    alt={item.title}
                    style={{
                      maxHeight: "100%",
                      maxWidth: "100%",
                      objectFit: "cover",
                      borderRadius: "12px",
                      boxShadow: "0 8px 18px rgba(0,0,0,0.15)",
                      transition: "transform 0.3s ease"
                    }}
                  />
                </div>

                {/* Bottom Campus Trading Feature Banner */}
                <div
                  style={{
                    position: "relative",
                    zIndex: 2,
                    backgroundColor: "#ffffff",
                    borderRadius: "10px",
                    padding: "8px 12px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "8px",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.06)",
                    marginTop: "14px"
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "8px", overflow: "hidden" }}>
                    <ShieldCheck size={18} color="#2563EB" />
                    <div style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
                      <span style={{ fontSize: "12px", fontWeight: "700", color: "#0F172A", lineHeight: 1.1 }}>
                        {item.featureTag}
                      </span>
                      <span style={{ fontSize: "10px", color: "#64748B", whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" }}>
                        {item.featureSub}
                      </span>
                    </div>
                  </div>
                  <ArrowRight size={16} color="#2563EB" />
                </div>
              </div>
            ))}
          </div>

          {/* Left Arrow Button */}
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous Slide"
            style={{
              position: "absolute",
              left: "8px",
              top: "50%",
              transform: "translateY(-50%)",
              backgroundColor: "rgba(255,255,255,0.92)",
              border: "none",
              borderRadius: "50%",
              width: "38px",
              height: "38px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
              zIndex: 10,
              transition: "transform 0.2s ease, backgroundColor 0.2s ease"
            }}
          >
            <ChevronLeft size={22} color="#0F172A" />
          </button>

          {/* Right Arrow Button */}
          <button
            type="button"
            onClick={handleNext}
            aria-label="Next Slide"
            style={{
              position: "absolute",
              right: "8px",
              top: "50%",
              transform: "translateY(-50%)",
              backgroundColor: "rgba(255,255,255,0.92)",
              border: "none",
              borderRadius: "50%",
              width: "38px",
              height: "38px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
              zIndex: 10,
              transition: "transform 0.2s ease, backgroundColor 0.2s ease"
            }}
          >
            <ChevronRight size={22} color="#0F172A" />
          </button>
        </div>

        {/* Pagination Dots */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: "6px",
            marginTop: "12px"
          }}
        >
          {CAMPUS_TRADING_BANNERS.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Go to slide ${idx + 1}`}
              onClick={() => setCurrentIndex(idx)}
              style={{
                width: currentIndex === idx ? "22px" : "8px",
                height: "8px",
                borderRadius: "999px",
                backgroundColor: currentIndex === idx ? "#2563EB" : "#CBD5E1",
                border: "none",
                cursor: "pointer",
                padding: 0,
                transition: "all 0.3s cubic-bezier(0.25, 1, 0.5, 1)"
              }}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default Ads;
