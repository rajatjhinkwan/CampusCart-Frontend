import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";

const FLIPKART_BANNERS = [
  {
    id: 1,
    badge: "FREEDOM SALE",
    badgeBg: "#1e3a8a",
    badgeText: "#ffffff",
    title: "ANC earphones",
    priceText: "From ₹1,299",
    subtitle: "boAt, cmf & more",
    bgGradient: "linear-gradient(135deg, #fde4d0 0%, #edf9f3 50%, #d5f5e3 100%)",
    textColor: "#1e293b",
    image: "https://images.unsplash.com/photo-1590658268037-6bf12165a8df?auto=format&fit=crop&w=600&q=80",
    bankLogo: "SBI card",
    bankText: "10% Instant Discount*",
    bankSub: "with SBI Credit Card (also valid on EMI Trxns.)",
    category: "Electronics",
    adTag: false
  },
  {
    id: 2,
    brandLogo: "NOTHING (R)",
    title: "Phone (4b)",
    priceText: "From ₹30,999*",
    subtitle: "Powered by Snapdragon",
    bgGradient: "linear-gradient(135deg, #ffffff 0%, #f1f5f9 100%)",
    textColor: "#0f172a",
    image: "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=600&q=80",
    bankLogo: "SBI card",
    bankText: "10% Instant Discount*",
    bankSub: "with SBI Credit Card (also valid on EMI Trxns.)",
    category: "Mobiles",
    adTag: true
  },
  {
    id: 3,
    brandLogo: "vivo",
    brandSubLogo: "Powered by OriginOS",
    title: "vivo T5x 5G",
    priceText: "Sale is live",
    subtitle: "Segment's biggest battery*",
    bgGradient: "linear-gradient(135deg, #09090e 0%, #1c102b 60%, #4c0827 100%)",
    textColor: "#ffffff",
    subtitleColor: "rgba(255,255,255,0.85)",
    image: "https://images.unsplash.com/photo-1565849904461-04a58ad377e0?auto=format&fit=crop&w=600&q=80",
    bankLogo: "SBI card",
    bankText: "10% Instant Discount*",
    bankSub: "with SBI Credit Card",
    category: "Mobiles",
    adTag: false
  },
  {
    id: 4,
    badge: "CAMPUS SPECIAL",
    badgeBg: "#0284c7",
    badgeText: "#ffffff",
    title: "Student Laptops",
    priceText: "From ₹19,999",
    subtitle: "Intel i5/i7 & Apple M-Series",
    bgGradient: "linear-gradient(135deg, #e0f2fe 0%, #bae6fd 60%, #7dd3fc 100%)",
    textColor: "#0c4a6e",
    image: "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=600&q=80",
    bankLogo: "HDFC BANK",
    bankText: "Flat ₹2,000 Cashback*",
    bankSub: "on HDFC Bank Credit & Debit Cards",
    category: "Laptops",
    adTag: false
  },
  {
    id: 5,
    badge: "DORM SALE",
    badgeBg: "#ea580c",
    badgeText: "#ffffff",
    title: "Room Essentials",
    priceText: "Starting @ ₹299",
    subtitle: "Study Tables, Lamps & Decor",
    bgGradient: "linear-gradient(135deg, #fff7ed 0%, #ffedd5 60%, #fed7aa 100%)",
    textColor: "#7c2d12",
    image: "https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=600&q=80",
    bankLogo: "ICICI Bank",
    bankText: "10% Instant Discount*",
    bankSub: "on ICICI Net Banking & Cards",
    category: "Furniture",
    adTag: false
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

  // Auto-scroll every 1.8 seconds (1800ms) as requested by user (scroll every 1-2 seconds)
  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % FLIPKART_BANNERS.length);
    }, 1800);

    return () => clearInterval(interval);
  }, [isPaused]);

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % FLIPKART_BANNERS.length);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev - 1 + FLIPKART_BANNERS.length) % FLIPKART_BANNERS.length);
  };

  const handleTouchStart = (e) => {
    touchStartX.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndX.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartX.current - touchEndX.current > 50) {
      handleNext();
    }
    if (touchStartX.current - touchEndX.current < -50) {
      handlePrev();
    }
  };

  const isMobile = windowWidth < 640;
  const isTablet = windowWidth >= 640 && windowWidth < 1024;

  // On desktop, we display 3 cards side-by-side in view like the user's uploaded Flipkart image!
  const visibleCardsCount = isMobile ? 1 : isTablet ? 2 : 3;

  const getVisibleBanners = () => {
    const list = [];
    for (let i = 0; i < visibleCardsCount; i++) {
      const idx = (currentIndex + i) % FLIPKART_BANNERS.length;
      list.push(FLIPKART_BANNERS[idx]);
    }
    return list;
  };

  return (
    <section 
      style={{
        width: "100%",
        backgroundColor: "#f1f2f6",
        padding: isMobile ? "12px 8px" : "16px 24px",
        boxSizing: "border-box",
        userSelect: "none"
      }}
      aria-label="Promotional Flipkart Banner Carousel"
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
        {/* Flipkart Deals Header Banner Strip */}
        <div 
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            marginBottom: "10px",
            padding: "0 4px"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
            <span 
              style={{
                backgroundColor: "#2874f0",
                color: "#fff",
                fontWeight: "900",
                fontSize: "13px",
                padding: "3px 8px",
                borderRadius: "4px",
                letterSpacing: "0.5px",
                textTransform: "uppercase"
              }}
            >
              Flipkart
            </span>
            <span style={{ fontSize: isMobile ? "15px" : "18px", fontWeight: "700", color: "#1e293b" }}>
              Top Deals & Freedom Sale
            </span>
            <Sparkles size={16} color="#eab308" />
          </div>

          <div style={{ fontSize: "12px", color: "#64748b", fontWeight: "600" }}>
            Auto-scrolling every 1.8s
          </div>
        </div>

        {/* Carousel Container */}
        <div
          style={{
            position: "relative",
            overflow: "hidden",
            borderRadius: "12px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.06)"
          }}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          {/* Card Strip Grid */}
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
                  borderRadius: "12px",
                  padding: "16px 20px",
                  minHeight: isMobile ? "230px" : "260px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  position: "relative",
                  cursor: "pointer",
                  overflow: "hidden",
                  boxSizing: "border-box",
                  transition: "transform 0.2s ease, box-shadow 0.2s ease",
                  border: "1px solid rgba(0,0,0,0.06)"
                }}
              >
                {/* Top Brand / Badge Header */}
                <div style={{ position: "relative", zIndex: 2, maxWidth: "60%" }}>
                  {item.badge ? (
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
                        marginBottom: "10px",
                        boxShadow: "0 2px 4px rgba(0,0,0,0.15)"
                      }}
                    >
                      {item.badge}
                    </span>
                  ) : item.brandLogo ? (
                    <div style={{ marginBottom: "10px" }}>
                      <div 
                        style={{ 
                          fontFamily: "monospace", 
                          fontWeight: "800", 
                          fontSize: "15px", 
                          letterSpacing: "2px",
                          color: item.textColor
                        }}
                      >
                        {item.brandLogo}
                      </div>
                      {item.brandSubLogo && (
                        <div style={{ fontSize: "10px", opacity: 0.8, color: item.textColor }}>
                          {item.brandSubLogo}
                        </div>
                      )}
                    </div>
                  ) : null}

                  {/* Title & Subtitle */}
                  <h3
                    style={{
                      fontSize: isMobile ? "18px" : "22px",
                      fontWeight: "800",
                      color: item.textColor,
                      margin: "0 0 4px",
                      lineHeight: 1.2
                    }}
                  >
                    {item.title}
                  </h3>

                  <div
                    style={{
                      fontSize: isMobile ? "16px" : "19px",
                      fontWeight: "800",
                      color: item.textColor,
                      margin: "0 0 4px"
                    }}
                  >
                    {item.priceText}
                  </div>

                  <p
                    style={{
                      fontSize: "13px",
                      fontWeight: "500",
                      color: item.subtitleColor || (item.textColor === "#ffffff" ? "rgba(255,255,255,0.85)" : "#475569"),
                      margin: 0
                    }}
                  >
                    {item.subtitle}
                  </p>
                </div>

                {/* Right side Product Image with smooth backdrop */}
                <div
                  style={{
                    position: "absolute",
                    right: "10px",
                    top: "15px",
                    bottom: "55px",
                    width: "42%",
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
                      objectFit: "contain",
                      filter: "drop-shadow(0 8px 12px rgba(0,0,0,0.18))",
                      transition: "transform 0.3s ease"
                    }}
                  />
                </div>

                {/* Bank Discount Footer Bar - Exact replica from Flipkart image */}
                <div
                  style={{
                    position: "relative",
                    zIndex: 2,
                    backgroundColor: "#ffffff",
                    borderRadius: "8px",
                    padding: "6px 12px",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                    boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
                    marginTop: "12px"
                  }}
                >
                  <div
                    style={{
                      backgroundColor: "#0284c7",
                      color: "#ffffff",
                      fontWeight: "900",
                      fontSize: "10px",
                      padding: "2px 6px",
                      borderRadius: "4px",
                      whiteSpace: "nowrap"
                    }}
                  >
                    {item.bankLogo}
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", overflow: "hidden" }}>
                    <span style={{ fontSize: "11px", fontWeight: "700", color: "#0f172a", lineHeight: 1.1 }}>
                      {item.bankText}
                    </span>
                    <span style={{ fontSize: "9px", color: "#64748b", whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" }}>
                      {item.bankSub}
                    </span>
                  </div>
                </div>

                {/* AD badge if applicable */}
                {item.adTag && (
                  <span
                    style={{
                      position: "absolute",
                      bottom: "12px",
                      right: "12px",
                      backgroundColor: "rgba(0,0,0,0.15)",
                      color: "#ffffff",
                      fontSize: "9px",
                      fontWeight: "700",
                      padding: "2px 5px",
                      borderRadius: "3px",
                      zIndex: 3
                    }}
                  >
                    AD
                  </span>
                )}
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
              backgroundColor: "rgba(255,255,255,0.9)",
              border: "none",
              borderRadius: "50%",
              width: "36px",
              height: "36px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
              zIndex: 10,
              transition: "transform 0.2s ease, backgroundColor 0.2s ease"
            }}
          >
            <ChevronLeft size={22} color="#1e293b" />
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
              backgroundColor: "rgba(255,255,255,0.9)",
              border: "none",
              borderRadius: "50%",
              width: "36px",
              height: "36px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(0,0,0,0.2)",
              zIndex: 10,
              transition: "transform 0.2s ease, backgroundColor 0.2s ease"
            }}
          >
            <ChevronRight size={22} color="#1e293b" />
          </button>
        </div>

        {/* Flipkart Dots Pagination Bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: "6px",
            marginTop: "12px"
          }}
        >
          {FLIPKART_BANNERS.map((_, idx) => (
            <button
              key={idx}
              type="button"
              aria-label={`Go to slide ${idx + 1}`}
              onClick={() => setCurrentIndex(idx)}
              style={{
                width: currentIndex === idx ? "20px" : "7px",
                height: "7px",
                borderRadius: "999px",
                backgroundColor: currentIndex === idx ? "#2874f0" : "#cbd5e1",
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

