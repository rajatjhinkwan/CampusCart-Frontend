import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

/* =========================
      Auto fit map to route
   ========================= */
const FitBounds = ({ coords, markers }) => {
  const map = useMap();

  useEffect(() => {
    if (coords && coords.length > 1) {
      map.fitBounds(coords, { padding: [40, 40] });
      return;
    }
    if (markers && markers.length > 0) {
      const validMarkers = markers.filter(m => Array.isArray(m) && m.length === 2 && Number.isFinite(m[0]) && Number.isFinite(m[1]));
      if (validMarkers.length > 0) {
        map.fitBounds(validMarkers, { padding: [40, 40] });
      }
    }
  }, [coords, markers, map]);

  return null;
};

const LiveMap = ({ from, to, driverLocation, passengerLocation, pickupCoords, showDriverMarker, onUserLocate }) => {
  const [routeCoords, setRouteCoords] = useState([]);
  const [error, setError] = useState(null);
  const hasFrom = !!(from && Number.isFinite(from.lat) && Number.isFinite(from.lng));
  const hasTo = !!(to && Number.isFinite(to.lat) && Number.isFinite(to.lng));
  const hasDriver = !!(driverLocation && Number.isFinite(driverLocation.lat) && Number.isFinite(driverLocation.lng));
  const [locating, setLocating] = useState(false);

  /* =========================
     Marker Icons
  ========================= */
  const icon = (color) =>
    L.divIcon({
      html: `<div style="
           width:18px;
           height:18px;
           background:${color};
           border-radius:50%;
           border:3px solid white;
           box-shadow: 0 4px 10px rgba(0,0,0,0.3);
           "></div>`,
      iconSize: [18, 18],
      className: "",
    });

  const driverIcon = L.divIcon({
    html: `<div style="
         width:22px;
         height:22px;
         background:#111827;
         border-radius:50%;
         border:3px solid #F59E0B;
         box-shadow:0 0 0 2px #fff inset, 0 4px 10px rgba(0,0,0,0.3);
       "></div>`,
    iconSize: [22, 22],
    className: "",
  });

  const passengerIcon = L.divIcon({
    html: `<div style="
         width:20px;
         height:20px;
         background:#2563EB;
         border-radius:50%;
         border:3px solid #93C5FD;
         box-shadow:0 0 0 2px #fff inset, 0 4px 10px rgba(0,0,0,0.3);
       "></div>`,
    iconSize: [20, 20],
    className: "",
  });

  /* =========================
     Fetch Route with Fallback
  ========================= */
  useEffect(() => {
    if (!hasFrom || !hasTo) {
      setRouteCoords([]);
      return;
    }

    const fetchRoute = async () => {
      try {
        setError(null);

        // Tier 1: Backend OSRM Proxy
        try {
          const proxyUrl = `${API_BASE}/api/osrm/route?a_lon=${from.lng}&a_lat=${from.lat}&b_lon=${to.lng}&b_lat=${to.lat}&overview=full&geometries=geojson`;
          const res = await fetch(proxyUrl, { headers: { Accept: "application/json" } });
          if (res.ok) {
            const data = await res.json();
            if (data.code === "Ok" && data.routes && data.routes[0]) {
              const coords = data.routes[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]);
              setRouteCoords(coords);
              return;
            }
          }
        } catch (e) {
          console.warn("Backend OSRM proxy failed, falling back to public OSRM API...", e?.message || e);
        }

        // Tier 2: Direct Public OSRM API
        const publicUrl = `https://router.project-osrm.org/route/v1/driving/${from.lng},${from.lat};${to.lng},${to.lat}?overview=full&geometries=geojson`;
        const res2 = await fetch(publicUrl, { headers: { Accept: "application/json" } });
        if (!res2.ok) throw new Error(`HTTP_${res2.status}`);
        const data2 = await res2.json();
        if (data2.code !== "Ok" || !data2.routes || !data2.routes[0]) throw new Error("No route found");

        const coords2 = data2.routes[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]);
        setRouteCoords(coords2);
      } catch (e) {
        console.error("OSRM Route Error:", e);
        // Fall back to direct line between pickup & dropoff if routing service is down
        setRouteCoords([
          [from.lat, from.lng],
          [to.lat, to.lng]
        ]);
        setError("Direct route preview displayed");
      }
    };

    fetchRoute();
  }, [hasFrom, hasTo, from?.lat, from?.lng, to?.lat, to?.lng]);

  const Controls = () => {
    const map = useMap();
    const centerOn = (lat, lng, z = 15) => {
      map.setView([lat, lng], z, { animate: true });
    };
    const fitAll = () => {
      const m = [
        ...(hasFrom ? [[from.lat, from.lng]] : []),
        ...(hasTo ? [[to.lat, to.lng]] : []),
        ...(showDriverMarker && hasDriver ? [[driverLocation.lat, driverLocation.lng]] : []),
      ];
      if (m.length) map.fitBounds(m, { padding: [40, 40] });
    };

    const locateMe = async () => {
      setLocating(true);
      try {
        const pos = await new Promise((res, rej) => {
          navigator.geolocation.getCurrentPosition(res, rej, { enableHighAccuracy: true, timeout: 10000 });
        });
        const { latitude, longitude } = pos.coords;
        centerOn(latitude, longitude, 16);
        let address = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;

        try {
          const photonUrl = `https://photon.komoot.io/reverse?lat=${latitude}&lon=${longitude}`;
          const r = await fetch(photonUrl, { headers: { Accept: 'application/json' } });
          if (r.ok) {
            const d = await r.json();
            const f = Array.isArray(d.features) ? d.features[0] : null;
            if (f?.properties) {
              const labelParts = [
                f.properties.name,
                f.properties.street,
                f.properties.city || f.properties.town || f.properties.village,
                f.properties.state,
                f.properties.country
              ].filter(Boolean).join(', ');
              if (labelParts) address = labelParts;
            }
          }
        } catch (err) {
          console.warn('Reverse geocode error:', err);
        }

        if (typeof onUserLocate === 'function') {
          onUserLocate({ lat: latitude, lng: longitude, address });
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLocating(false);
      }
    };

    return (
      <div style={{ position: 'absolute', right: 12, top: 12, display: 'flex', flexDirection: 'column', gap: 8, zIndex: 1000 }}>
        <button
          type="button"
          onClick={() => map.zoomIn()}
          style={{ width: 38, height: 38, borderRadius: 10, background: '#fff', border: '1px solid #e5e7eb', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}
          title="Zoom In"
        >+</button>
        <button
          type="button"
          onClick={() => map.zoomOut()}
          style={{ width: 38, height: 38, borderRadius: 10, background: '#fff', border: '1px solid #e5e7eb', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}
          title="Zoom Out"
        >−</button>
        <button
          type="button"
          onClick={fitAll}
          style={{ width: 38, height: 38, borderRadius: 10, background: '#fff', border: '1px solid #e5e7eb', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}
          title="Fit Route"
        >⧉</button>
        <button
          type="button"
          onClick={locateMe}
          style={{ width: 38, height: 38, borderRadius: 10, background: locating ? '#E2E8F0' : '#fff', border: '1px solid #e5e7eb', boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}
          title="My Location"
        >🎯</button>
      </div>
    );
  };

  const centerPoint = [
    hasFrom ? from.lat : hasTo ? to.lat : hasDriver ? driverLocation.lat : 28.6139,
    hasFrom ? from.lng : hasTo ? to.lng : hasDriver ? driverLocation.lng : 77.2090,
  ];

  return (
    <div style={{ width: "100%", height: "100%", position: "relative", borderRadius: "16px", overflow: "hidden" }}>
      {error && (
        <div
          style={{
            position: "absolute",
            top: 12,
            left: 12,
            background: "rgba(17, 24, 39, 0.85)",
            color: "#fff",
            padding: "6px 12px",
            borderRadius: 8,
            fontSize: "12px",
            fontWeight: "500",
            zIndex: 1000,
            backdropFilter: "blur(4px)"
          }}
        >
          {error}
        </div>
      )}

      <MapContainer
        center={centerPoint}
        zoom={14}
        style={{ width: "100%", height: "100%" }}
      >
        <TileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="© OpenStreetMap contributors"
        />
        <Controls />

        {hasFrom && <Marker position={[from.lat, from.lng]} icon={icon("#10B981")} />}
        {hasTo && <Marker position={[to.lat, to.lng]} icon={icon("#EF4444")} />}
        {showDriverMarker && hasDriver && (
          <Marker position={[driverLocation.lat, driverLocation.lng]} icon={driverIcon} />
        )}
        {passengerLocation && Number.isFinite(passengerLocation.lat) && Number.isFinite(passengerLocation.lng) && (
          <Marker position={[passengerLocation.lat, passengerLocation.lng]} icon={passengerIcon} />
        )}

        {routeCoords.length > 0 && (
          <>
            <Polyline
              positions={routeCoords}
              pathOptions={{
                color: "#2563EB",
                weight: 6,
                opacity: 0.855,
              }}
            />
            <FitBounds coords={routeCoords} />
          </>
        )}

        <FitBounds markers={[
          ...(hasFrom ? [[from.lat, from.lng]] : []),
          ...(hasTo ? [[to.lat, to.lng]] : []),
          ...(showDriverMarker && hasDriver ? [[driverLocation.lat, driverLocation.lng]] : []),
          ...(passengerLocation && Number.isFinite(passengerLocation.lat) && Number.isFinite(passengerLocation.lng) ? [[passengerLocation.lat, passengerLocation.lng]] : [])
        ]}
        />
      </MapContainer>
    </div>
  );
};

export default LiveMap;
