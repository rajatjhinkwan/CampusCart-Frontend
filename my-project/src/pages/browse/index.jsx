import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useLocation } from 'react-router-dom';
import { SearchX } from 'lucide-react';
import axios from '../../lib/axios';
import { getApiBaseUrl } from '../../lib/apiConfig';

import Navbar from '../../components/navbar';
import SearchFilter from './components/SearchFilter';
import SearchFilterList from './components/SearchFilterList';

const Index = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const tab = location.pathname === '/rooms' ? 'Rooms' : searchParams.get('tab');
  const activeTab = ['Rooms','Services','Jobs','Transport'].includes(tab) ? tab : 'Products';
  const query = activeTab === 'Products' ? searchParams.get('q')?.trim().slice(0,80) || '' : '';
  return <Browse key={`${activeTab}:${query}`} activeTab={activeTab} query={query} />;
};

function Browse({activeTab, query}) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState(query ? {q: query} : {});
  const [searchText, setSearchText] = useState(query);
  const [resetKey, setResetKey] = useState(0);
  const [searchLocation, setSearchLocation] = useState("");
  const [locating, setLocating] = useState(false);
  const [width, setWidth] = useState(typeof window !== 'undefined' ? window.innerWidth : 1024);
  const isMobile = width < 640;
  const isTablet = width >= 640 && width < 1024;
  const isDesktop = width >= 1024;

  const [, setSearchParams] = useSearchParams();
  function clearFilters() {
    if (query) {
      setSearchParams(params => {
        params.delete('q');
        return params;
      }, { replace: true });
      return;
    }
    setSearchText('');
    setSearchLocation('');
    setFilters({});
    setResetKey(key => key + 1);
  }

  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setLoading(true);
    setError(null);

    // Determine API endpoint based on active tab
    let apiUrl = "/api/products";
    if (activeTab === "Rooms") apiUrl = "/api/rooms";
    else if (activeTab === "Services") apiUrl = "/api/services";
    else if (activeTab === "Jobs") apiUrl = "/api/jobs";
    else if (activeTab === "Transport") apiUrl = "/api/transports";

    // Check if filters actually have values
    const hasFilters =
      filters &&
      Object.values(filters).some(
        (value) => value !== "" && value !== null && value !== undefined && value.length !== 0
      );

    const controller = new AbortController();

    const fetchData = async () => {
      try {
        let res;
        if (hasFilters) {
          res = await axios.get(`${apiUrl}/filter`, {
            params: filters,
            signal: controller.signal,
          });
        } else {
          res = await axios.get(apiUrl, { signal: controller.signal });
        }

        let fetchedItems = [];
        if (activeTab === "Rooms") fetchedItems = res.data?.data || [];
        else if (activeTab === "Services") fetchedItems = res.data?.data || [];
        else if (activeTab === "Products") fetchedItems = res.data?.products || [];
        else if (activeTab === "Jobs") fetchedItems = res.data?.jobs || [];
        else if (activeTab === "Transport") fetchedItems = res.data?.transports || [];

        const sorted = Array.isArray(fetchedItems)
          ? [...fetchedItems].sort((a, b) => {
            const at = a?.createdAt ? new Date(a.createdAt).getTime() : 0;
            const bt = b?.createdAt ? new Date(b.createdAt).getTime() : 0;
            return bt - at;
          })
          : [];
        setItems(sorted);
      } catch (err) {
        if (err?.code === "ERR_CANCELED" || err?.name === "CanceledError") return;
        const msg = err.response?.data?.message || err.message || "Unknown error";
        setError(`Failed to load ${activeTab}. ${msg}`);
        console.error(err);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchData();

    return () => controller.abort();
  }, [filters, activeTab]);

  // --- Styles ---
  const styles = {
    pageWrapper: { backgroundColor: '#f8fafc', minHeight: '100vh', display: 'flex', flexDirection: 'column' },
    mainContent: { display: 'flex', justifyContent: 'center', padding: isMobile ? '12px' : '20px', width: '100%' },
    container: { display: 'flex', flexDirection: isMobile ? 'column' : 'row', gap: isMobile ? '16px' : (isTablet ? '24px' : '30px'), maxWidth: isDesktop ? '1400px' : '100%', width: '100%', alignItems: isMobile ? 'stretch' : 'flex-start' },
    sidebarWrapper: { flexShrink: 0, position: isMobile ? 'static' : 'sticky', top: '70px', width: isMobile ? '100%' : 'auto' },
    listWrapper: { flexGrow: 1, minWidth: 0, paddingTop: isMobile ? '8px' : '20px' },
    hero: {
      width: '100%',
      background: '#e5efff',
      padding: isMobile ? '36px 12px 24px' : '60px 20px 40px',
      color: '#101d36',
      display: 'flex',
      justifyContent: 'center',
    },
    heroInner: {
      width: '100%',
      maxWidth: isMobile ? '640px' : '1000px',
      textAlign: 'center',
    },
    heroTitle: { fontSize: isMobile ? '24px' : '34px', fontWeight: 800, marginBottom: '6px' },
    heroSub: { fontSize: isMobile ? '14px' : '16px', opacity: 0.9, marginBottom: '18px' },
    locationRow: {
      display: 'flex',
      gap: isMobile ? '8px' : '10px',
      alignItems: 'stretch',
    },
    locationBtn: {
      padding: isMobile ? '10px 12px' : '12px 16px',
      borderRadius: isMobile ? '16px' : '999px',
      border: 'none',
      background: '#2563eb',
      color: '#ffffff',
      fontWeight: 600,
      fontSize: isMobile ? '13px' : '14px',
      cursor: 'pointer',
      whiteSpace: 'nowrap',
      flexShrink: 0,
    },
    searchRow: {
      display: 'grid',
      gridTemplateColumns: isMobile ? '1fr' : (isTablet ? '1fr 1fr auto auto' : '1fr 220px auto auto'),
      gap: isMobile ? '8px' : '12px',
      background: '#ffffff',
      padding: isMobile ? '8px' : '10px',
      borderRadius: isMobile ? '20px' : '999px',
      boxShadow: isMobile ? '0 8px 20px rgba(0,0,0,0.15)' : '0 12px 32px rgba(0,0,0,0.18)',
    },
    searchInput: {
      border: 'none',
      minWidth: 0,
      padding: isMobile ? '10px 12px' : '12px 16px',
      borderRadius: isMobile ? '16px' : '999px',
      fontSize: isMobile ? '14px' : '15px',
      color: '#0f172a',
      background: '#f8fafc',
    },
    searchButton: {
      padding: isMobile ? '10px 14px' : '12px 20px',
      borderRadius: isMobile ? '16px' : '999px',
      border: 'none',
      background: '#1e293b',
      color: '#ffffff',
      fontWeight: 700,
      cursor: 'pointer',
    },
    chipRow: {
      marginTop: isMobile ? '12px' : '16px',
      display: 'flex',
      flexWrap: 'wrap',
      gap: isMobile ? '8px' : '10px',
      justifyContent: 'center',
    },
    chip: {
      background: '#fff',
      color: '#224fa9',
      border: '1px solid #cfdef6',
      borderRadius: '999px',
      padding: isMobile ? '6px 10px' : '8px 14px',
      fontSize: isMobile ? '12px' : '13px',
      cursor: 'pointer',
      backdropFilter: 'blur(2px)',
    },
  };

  const heroText = {
    Products: { title: "Find Great Deals", sub: "Search verified items from your campus community" },
    Rooms: { title: "Find Your Perfect Room", sub: "Browse verified accommodations near campus" },
    Services: { title: "Hire Trusted Services", sub: "Find tutors, cleaning, repair and more" },
    Jobs: { title: "Discover Jobs & Internships", sub: "Flexible roles tailored for students" },
    Transport: { title: "Find Reliable Transport", sub: "Connect with verified drivers for your journey" },
  }[activeTab];

  const popularChips = {
    Products: ["Electronics", "Furniture", "Books", "Sports"],
    Rooms: ["Single Room", "Shared", "Apartment", "< ₹500", "Furnished", "Available Now"],
    Services: ["Plumbing", "Electrical", "Tutoring", "Web Dev"],
    Jobs: ["Internship", "Part-time", "Remote", "On-site"],
    Transport: ["Car", "Bus", "Taxi", "< ₹100", "Daily", "Available Now"],
  }[activeTab];

  const applyChip = (label) => {
    if (activeTab === "Products") {
      setFilters({ ...filters, category: label === "< ₹500" ? undefined : label, ...(label === "< ₹500" ? { maxPrice: 500 } : {}) });
    } else if (activeTab === "Rooms") {
      if (label === "< ₹500") setFilters({ ...filters, maxPrice: 500 });
      else if (label === "Furnished") setFilters({ ...filters, furnished: "Furnished" });
      else if (label === "Available Now") setFilters({ ...filters, availableFrom: new Date().toISOString().slice(0, 10) });
      else setFilters({ ...filters, roomType: label });
    } else if (activeTab === "Services") {
      setFilters({ ...filters, search: label });
    } else if (activeTab === "Jobs") {
      setFilters({ ...filters, search: label });
    } else if (activeTab === "Transport") {
      if (label === "< ₹100") setFilters({ ...filters, maxPrice: 100 });
      else if (label === "Available Now") setFilters({ ...filters, status: "Active" });
      else if (["Car", "Bus", "Taxi"].includes(label)) setFilters({ ...filters, type: label });
      else if (label === "Daily") setFilters({ ...filters, frequency: "Daily" });
    }
  };

  const onSearch = () => {
    if (activeTab === "Products") {
      setFilters({ ...filters, q: searchText, location: searchLocation || undefined, sort: "createdAt_desc" });
    } else if (activeTab === "Rooms") {
      setFilters({ ...filters, q: searchText, city: searchLocation || undefined, sort: "createdAt_desc" });
    } else if (activeTab === "Services") {
      setFilters({ ...filters, search: searchText, city: searchLocation || undefined, sort: "createdAt_desc" });
    } else if (activeTab === "Jobs") {
      setFilters({ ...filters, search: searchText, location: searchLocation || undefined, sort: "createdAt_desc" });
    } else if (activeTab === "Transport") {
      setFilters({ ...filters, fromCity: searchText, toCity: searchLocation || undefined, sort: "createdAt_desc" });
    }
  };

  const findMyLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const { latitude, longitude } = pos.coords;
          const apiBase = getApiBaseUrl() || window.location.origin;
          const photonUrl = import.meta.env.VITE_PHOTON_PROXY_BASE || `${apiBase}/api/geo/photon`;
          const r = await fetch(`${photonUrl}/reverse?lat=${latitude}&lon=${longitude}`, {
            headers: { Accept: "application/json" },
          });
          if (r.ok) {
            const d = await r.json();
            const p = d.features?.[0]?.properties || {};
            const cityName = p.city || p.town || p.village || p.county || p.state || "";
            setSearchLocation(cityName || `${latitude.toFixed(2)}, ${longitude.toFixed(2)}`);
          } else {
            setSearchLocation(`${latitude.toFixed(2)}, ${longitude.toFixed(2)}`);
          }
        } catch {
          setSearchLocation("");
        } finally {
          setLocating(false);
        }
      },
      () => setLocating(false),
      { timeout: 10000, enableHighAccuracy: false }
    );
  };

  return (
    <div style={styles.pageWrapper}>
      <Navbar />


      <div style={styles.hero}>
        <div style={styles.heroInner}>
          <div style={styles.heroTitle}>{heroText.title}</div>
          <div style={styles.heroSub}>{heroText.sub}</div>
          <form role="search" style={styles.searchRow} onSubmit={event => { event.preventDefault(); onSearch(); }}>
            <input
              style={styles.searchInput}
              placeholder={activeTab === "Rooms" ? "Search location…" : (activeTab === "Transport" ? "From City..." : "Search keyword…")}
              aria-label={activeTab === 'Transport' ? 'From city' : 'Search keyword'}
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
            />
            {isMobile ? (
              <div style={styles.locationRow}>
                <input
                  style={{ ...styles.searchInput, flex: 1 }}
                  placeholder={activeTab === "Transport" ? "To City..." : "Location"}
                  aria-label={activeTab === 'Transport' ? 'To city' : 'Location'} value={searchLocation}
                  onChange={(e) => setSearchLocation(e.target.value)}
                />
                <button type="button" style={styles.locationBtn} onClick={findMyLocation} disabled={locating}>
                  {locating ? "..." : "Find location"}
                </button>
              </div>
            ) : (
              <input
                style={styles.searchInput}
                placeholder={activeTab === "Transport" ? "To City..." : "Location"}
                aria-label={activeTab === 'Transport' ? 'To city' : 'Location'} value={searchLocation}
                onChange={(e) => setSearchLocation(e.target.value)}
              />
            )}
            {!isMobile && (
              <button type="button" style={styles.locationBtn} onClick={findMyLocation} disabled={locating}>
                {locating ? "Finding..." : "Find location"}
              </button>
            )}
            <button type="submit" style={styles.searchButton}>Search</button>
          </form>
          <div style={styles.chipRow}>
            {popularChips.map((c) => (
              <button key={c} style={styles.chip} onClick={() => applyChip(c)}>
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div style={styles.mainContent}>
        <div style={styles.container}>

          {/* Left Sidebar: Filters */}
          <div style={styles.sidebarWrapper}>
            {isMobile ? <details><summary style={{cursor:'pointer',fontWeight:600}}>Filter listings</summary><SearchFilter key={resetKey} filters={filters} setFilters={setFilters} type={activeTab} /></details> : <SearchFilter key={resetKey} filters={filters} setFilters={setFilters} type={activeTab} />}
          </div>

          {/* Right List */}
          <div style={styles.listWrapper}>
            {!loading && (error || !items.length) ? (
              <section className="browse-empty" role="status">
                <SearchX size={38} />
                <h2>{error ? 'Listings unavailable' : `No ${activeTab.toLowerCase()} found${filters.q || filters.search ? ` for “${filters.q || filters.search}”` : ''}`}</h2>
                <p>{error ? 'We couldn’t load these listings. Please try again.' : 'Try another location or ask the community for what you need.'}</p>
                {error ? <button onClick={() => setFilters({...filters})}>Try again</button> : <>
                  {Object.keys(filters).length > 0 && <button onClick={clearFilters}>Clear filters</button>}
                  <Link to="/requests/create">Post a request</Link>
                </>}
              </section>
            ) : <SearchFilterList
              products={items}
              loading={loading}
              error={error}
              type={activeTab}
              query={filters.q || filters.search || filters.fromCity || ""}
            />}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Index;
