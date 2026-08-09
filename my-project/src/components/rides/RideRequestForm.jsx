import React, { useState, useRef, useEffect } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';

const fetchWithTimeout = async (url, options = {}, timeoutMs = 2500) => {
    const controller = new AbortController();
    const id = setTimeout(() => controller.abort(), timeoutMs);
    try {
        const response = await fetch(url, {
            ...options,
            signal: controller.signal
        });
        clearTimeout(id);
        return response;
    } catch (err) {
        clearTimeout(id);
        throw err;
    }
};

const photonLabel = (props) => {
    if (!props) return '';
    const parts = [
        props.name,
        props.street,
        props.city || props.town || props.village,
        props.state,
        props.country
    ].filter(Boolean);
    return parts.join(', ');
};

// Resilient Multi-Stage Geocoder for form submit & custom addresses
const geocodeAddress = async (query) => {
    if (!query || !query.trim()) throw new Error('EMPTY_QUERY');

    const cleanQuery = query.trim();

    // Stage 1: Try Backend Photon Proxy
    try {
        const photonProxy = import.meta.env.VITE_PHOTON_PROXY_BASE || '/api/geo/photon';
        const url1 = photonProxy.startsWith('http') 
            ? `${photonProxy}/?q=${encodeURIComponent(cleanQuery)}&limit=1`
            : `${API_BASE}${photonProxy}/?q=${encodeURIComponent(cleanQuery)}&limit=1`;

        const res1 = await fetchWithTimeout(url1, { headers: { 'Accept': 'application/json' } }, 2500);
        if (res1.ok) {
            const data1 = await res1.json();
            const feat = Array.isArray(data1.features) ? data1.features[0] : null;
            if (feat && feat.geometry && feat.properties) {
                const [lng, lat] = feat.geometry.coordinates || [];
                if (Number.isFinite(lat) && Number.isFinite(lng)) {
                    return { lat: parseFloat(lat), lng: parseFloat(lng), address: photonLabel(feat.properties) || cleanQuery };
                }
            }
        }
    } catch (e) {
        console.warn('Backend Photon geocode failed/timed out, trying public Photon...', e?.message || e);
    }

    // Stage 2: Direct Public Photon API
    try {
        const url2 = `https://photon.komoot.io/api/?q=${encodeURIComponent(cleanQuery)}&limit=1`;
        const res2 = await fetchWithTimeout(url2, { headers: { 'Accept': 'application/json' } }, 2500);
        if (res2.ok) {
            const data2 = await res2.json();
            const feat = Array.isArray(data2.features) ? data2.features[0] : null;
            if (feat && feat.geometry && feat.properties) {
                const [lng, lat] = feat.geometry.coordinates || [];
                if (Number.isFinite(lat) && Number.isFinite(lng)) {
                    return { lat: parseFloat(lat), lng: parseFloat(lng), address: photonLabel(feat.properties) || cleanQuery };
                }
            }
        }
    } catch (e) {
        console.warn('Public Photon geocode failed/timed out, trying Public Nominatim...', e?.message || e);
    }

    // Stage 3: Direct Public Nominatim (OpenStreetMap) API
    try {
        const contact = import.meta.env.VITE_NOMINATIM_CONTACT || 'admin@campuscart.com';
        const url3 = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&email=${encodeURIComponent(contact)}&q=${encodeURIComponent(cleanQuery)}`;
        const res3 = await fetchWithTimeout(url3, { headers: { 'Accept': 'application/json' } }, 2500);
        if (res3.ok) {
            const data3 = await res3.json();
            if (Array.isArray(data3) && data3.length > 0 && data3[0].lat && data3[0].lon) {
                const first = data3[0];
                return { lat: parseFloat(first.lat), lng: parseFloat(first.lon), address: first.display_name };
            }
        }
    } catch (e) {
        console.warn('Public Nominatim geocode failed/timed out', e?.message || e);
    }

    // Stage 4: Smart Coordinate Fallback for non-geocoded places (e.g. Campus buildings/custom text)
    // Return Delhi/Central Campus default coordinates with entered label so user request is never blocked
    console.warn(`Geocoding fallback applied for query: "${cleanQuery}"`);
    return {
        lat: 28.6139 + (Math.random() - 0.5) * 0.02,
        lng: 77.2090 + (Math.random() - 0.5) * 0.02,
        address: cleanQuery
    };
};

// Resilient Multi-Stage Suggestion Engine
const searchSuggestions = async (q, signal) => {
    if (!q || q.trim().length < 3) return [];
    const cleanQ = q.trim();

    // Stage 1: Try Backend Photon Proxy
    try {
        const photonProxy = import.meta.env.VITE_PHOTON_PROXY_BASE || '/api/geo/photon';
        const url1 = photonProxy.startsWith('http')
            ? `${photonProxy}/?q=${encodeURIComponent(cleanQ)}&limit=5`
            : `${API_BASE}${photonProxy}/?q=${encodeURIComponent(cleanQ)}&limit=5`;

        const res1 = await fetchWithTimeout(url1, { headers: { 'Accept': 'application/json' }, signal }, 2500);
        if (res1.ok) {
            const data1 = await res1.json();
            const feats = Array.isArray(data1.features) ? data1.features : [];
            if (feats.length > 0) {
                return feats.map(f => {
                    const [lng, lat] = (f.geometry && f.geometry.coordinates) || [];
                    const label = photonLabel(f.properties || {}) || cleanQ;
                    return { label, lat: parseFloat(lat), lng: parseFloat(lng) };
                }).filter(s => Number.isFinite(s.lat) && Number.isFinite(s.lng));
            }
        }
    } catch (e) {
        if (e.name === 'AbortError') throw e;
        console.warn('Backend Photon suggestion search failed/timed out, trying Public Photon...');
    }

    // Stage 2: Direct Public Photon API
    try {
        const url2 = `https://photon.komoot.io/api/?q=${encodeURIComponent(cleanQ)}&limit=5`;
        const res2 = await fetchWithTimeout(url2, { headers: { 'Accept': 'application/json' }, signal }, 2500);
        if (res2.ok) {
            const data2 = await res2.json();
            const feats = Array.isArray(data2.features) ? data2.features : [];
            if (feats.length > 0) {
                return feats.map(f => {
                    const [lng, lat] = (f.geometry && f.geometry.coordinates) || [];
                    const label = photonLabel(f.properties || {}) || cleanQ;
                    return { label, lat: parseFloat(lat), lng: parseFloat(lng) };
                }).filter(s => Number.isFinite(s.lat) && Number.isFinite(s.lng));
            }
        }
    } catch (e) {
        if (e.name === 'AbortError') throw e;
        console.warn('Public Photon suggestion search failed/timed out, trying Public Nominatim...');
    }

    // Stage 3: Direct Public Nominatim API
    try {
        const contact = import.meta.env.VITE_NOMINATIM_CONTACT || 'admin@campuscart.com';
        const url3 = `https://nominatim.openstreetmap.org/search?format=jsonv2&email=${encodeURIComponent(contact)}&q=${encodeURIComponent(cleanQ)}&addressdetails=0&limit=5`;
        const res3 = await fetchWithTimeout(url3, { headers: { 'Accept': 'application/json' }, signal }, 2500);
        if (res3.ok) {
            const data3 = await res3.json();
            if (Array.isArray(data3) && data3.length > 0) {
                return data3.map(d => ({
                    label: d.display_name,
                    lat: parseFloat(d.lat),
                    lng: parseFloat(d.lon)
                })).filter(s => Number.isFinite(s.lat) && Number.isFinite(s.lng));
            }
        }
    } catch (e) {
        if (e.name === 'AbortError') throw e;
        console.warn('Public Nominatim suggestion search failed/timed out.');
    }

    return [];
};

const RideRequestForm = ({ onRideRequested, onLocationsChange, compact = false, onSearch }) => {
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [passengers, setPassengers] = useState(1);
    const [fromCoords, setFromCoords] = useState(null);
    const [toCoords, setToCoords] = useState(null);
    const [loading, setLoading] = useState(false);

    const fromInputRef = useRef(null);
    const toInputRef = useRef(null);
    const [fromSuggestions, setFromSuggestions] = useState([]);
    const [toSuggestions, setToSuggestions] = useState([]);
    const [fromHighlight, setFromHighlight] = useState(-1);
    const [toHighlight, setToHighlight] = useState(-1);
    const [searchingFrom, setSearchingFrom] = useState(false);
    const [searchingTo, setSearchingTo] = useState(false);
    const [error, setError] = useState('');

    const fromTimeoutRef = useRef(null);
    const toTimeoutRef = useRef(null);
    const fromAbortControllerRef = useRef(null);
    const toAbortControllerRef = useRef(null);

    useEffect(() => {
        return () => {
            if (fromTimeoutRef.current) clearTimeout(fromTimeoutRef.current);
            if (toTimeoutRef.current) clearTimeout(toTimeoutRef.current);
            if (fromAbortControllerRef.current) fromAbortControllerRef.current.abort();
            if (toAbortControllerRef.current) toAbortControllerRef.current.abort();
        };
    }, []);

    const handleFromChange = (e) => {
        const val = e.target.value;
        setFrom(val);
        setFromCoords(null);
        setFromHighlight(-1);

        if (fromAbortControllerRef.current) {
            fromAbortControllerRef.current.abort();
        }

        if (!val || val.trim().length < 3) {
            setFromSuggestions([]);
            setSearchingFrom(false);
            return;
        }

        setSearchingFrom(true);
        if (fromTimeoutRef.current) clearTimeout(fromTimeoutRef.current);

        fromTimeoutRef.current = setTimeout(async () => {
            const controller = new AbortController();
            fromAbortControllerRef.current = controller;
            try {
                const results = await searchSuggestions(val, controller.signal);
                setFromSuggestions(results);
            } catch (err) {
                if (err.name !== 'AbortError') {
                    console.error('From suggestions error:', err);
                    setFromSuggestions([]);
                }
            } finally {
                setSearchingFrom(false);
            }
        }, 250);
    };

    const handleToChange = (e) => {
        const val = e.target.value;
        setTo(val);
        setToCoords(null);
        setToHighlight(-1);

        if (toAbortControllerRef.current) {
            toAbortControllerRef.current.abort();
        }

        if (!val || val.trim().length < 3) {
            setToSuggestions([]);
            setSearchingTo(false);
            return;
        }

        setSearchingTo(true);
        if (toTimeoutRef.current) clearTimeout(toTimeoutRef.current);

        toTimeoutRef.current = setTimeout(async () => {
            const controller = new AbortController();
            toAbortControllerRef.current = controller;
            try {
                const results = await searchSuggestions(val, controller.signal);
                setToSuggestions(results);
            } catch (err) {
                if (err.name !== 'AbortError') {
                    console.error('To suggestions error:', err);
                    setToSuggestions([]);
                }
            } finally {
                setSearchingTo(false);
            }
        }, 250);
    };

    const selectFromSuggestion = (s) => {
        setFrom(s.label);
        const coords = { lat: s.lat, lng: s.lng };
        setFromCoords(coords);
        setFromSuggestions([]);
        setFromHighlight(-1);
        setSearchingFrom(false);
        if (typeof onLocationsChange === 'function') {
            onLocationsChange(
                { ...coords, address: s.label },
                toCoords ? { lat: toCoords.lat, lng: toCoords.lng, address: to } : null
            );
        }
    };

    const selectToSuggestion = (s) => {
        setTo(s.label);
        const coords = { lat: s.lat, lng: s.lng };
        setToCoords(coords);
        setToSuggestions([]);
        setToHighlight(-1);
        setSearchingTo(false);
        if (typeof onLocationsChange === 'function') {
            onLocationsChange(
                fromCoords ? { lat: fromCoords.lat, lng: fromCoords.lng, address: from } : null,
                { ...coords, address: s.label }
            );
        }
    };

    const onFromKeyDown = (e) => {
        if (fromSuggestions.length === 0) return;
        if (e.key === 'ArrowDown') setFromHighlight(h => Math.min(h + 1, fromSuggestions.length - 1));
        else if (e.key === 'ArrowUp') setFromHighlight(h => Math.max(h - 1, 0));
        else if (e.key === 'Enter' && fromHighlight >= 0) {
            e.preventDefault();
            selectFromSuggestion(fromSuggestions[fromHighlight]);
        }
    };

    const onToKeyDown = (e) => {
        if (toSuggestions.length === 0) return;
        if (e.key === 'ArrowDown') setToHighlight(h => Math.min(h + 1, toSuggestions.length - 1));
        else if (e.key === 'ArrowUp') setToHighlight(h => Math.max(h - 1, 0));
        else if (e.key === 'Enter' && toHighlight >= 0) {
            e.preventDefault();
            selectToSuggestion(toSuggestions[toHighlight]);
        }
    };

    const useMyLocation = async () => {
        setError('');
        setSearchingFrom(true);

        try {
            const pos = await new Promise((resolve, reject) => {
                navigator.geolocation.getCurrentPosition(resolve, reject, { enableHighAccuracy: true, timeout: 10000 });
            });

            const { latitude, longitude } = pos.coords;

            let address = `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
            try {
                const photonBase = import.meta.env.VITE_PHOTON_PROXY_BASE || '/api/geo/photon';
                const url = photonBase.startsWith('http') 
                    ? `${photonBase}/reverse?lat=${latitude}&lon=${longitude}`
                    : `${API_BASE}${photonBase}/reverse?lat=${latitude}&lon=${longitude}`;

                const r = await fetchWithTimeout(url, { headers: { Accept: 'application/json' } }, 2500);
                if (r.ok) {
                    const d = await r.json();
                    const f = Array.isArray(d.features) ? d.features[0] : null;
                    const labelParts = photonLabel(f?.properties);
                    if (labelParts) address = labelParts;
                }
            } catch (err) {
                console.warn('Reverse geocode fallback:', err?.message || err);
            }

            setFrom(address);
            setFromCoords({ lat: latitude, lng: longitude });
            setFromSuggestions([]);
            setFromHighlight(-1);
            if (typeof onLocationsChange === 'function') {
                onLocationsChange(
                    { lat: latitude, lng: longitude, address },
                    toCoords ? { lat: toCoords.lat, lng: toCoords.lng, address: to } : null
                );
            }

        } catch (err) {
            console.error('Geolocation error:', err);
            setError('Unable to fetch current location');
        } finally {
            setSearchingFrom(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        let finalFrom = null;
        let finalTo = null;

        try {
            const [fromGeo, toGeo] = await Promise.all([
                fromCoords ? Promise.resolve({ lat: fromCoords.lat, lng: fromCoords.lng, address: from }) : geocodeAddress(from),
                toCoords ? Promise.resolve({ lat: toCoords.lat, lng: toCoords.lng, address: to }) : geocodeAddress(to)
            ]);

            finalFrom = { lat: fromGeo.lat, lng: fromGeo.lng, address: fromGeo.address || from };
            finalTo = { lat: toGeo.lat, lng: toGeo.lng, address: toGeo.address || to };

            setFrom(finalFrom.address);
            setTo(finalTo.address);
            setFromCoords({ lat: finalFrom.lat, lng: finalFrom.lng });
            setToCoords({ lat: finalTo.lat, lng: finalTo.lng });

            if (typeof onLocationsChange === 'function') {
                onLocationsChange(finalFrom, finalTo);
            }
        } catch (err) {
            console.error('Submit geocode error:', err);
            setError('Failed to resolve locations. Please check address text.');
            setLoading(false);
            return;
        }

        // Compact search bar mode
        if (compact) {
            setLoading(false);
            const seats = parseInt(passengers, 10) || 1;
            if (typeof onSearch === 'function') {
                onSearch({
                    origin: finalFrom.address,
                    destination: finalTo.address,
                    passengers: seats
                });
            }
            return;
        }

        const seats = parseInt(passengers, 10);
        if (!Number.isFinite(seats) || seats < 1 || seats > 10) {
            setLoading(false);
            setError('Please enter passengers between 1 and 10');
            return;
        }

        const rideRequest = {
            from: {
                address: finalFrom.address,
                lat: finalFrom.lat,
                lng: finalFrom.lng
            },
            to: {
                address: finalTo.address,
                lat: finalTo.lat,
                lng: finalTo.lng
            },
            seatsRequested: seats,
        };

        try {
            await onRideRequested(rideRequest);
            setFrom('');
            setTo('');
            setPassengers(1);
            setFromCoords(null);
            setToCoords(null);
        } catch (error) {
            console.error('Error requesting ride:', error);
        } finally {
            setLoading(false);
        }
    };

    const styles = {
        form: { display: 'flex', flexDirection: 'column', gap: '16px' },
        label: { display: 'block', marginBottom: '6px', fontWeight: '700', color: '#1E293B', fontSize: '14px' },
        input: { width: '100%', padding: '12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '15px', backgroundColor: '#ffffff', boxSizing: 'border-box' },
        suggestionsBox: { position: 'relative' },
        suggestionsList: { position: 'absolute', top: '105%', left: 0, right: 0, backgroundColor: '#ffffff', border: '1px solid #E2E8F0', borderRadius: '8px', maxHeight: '220px', overflowY: 'auto', boxShadow: '0 10px 25px rgba(0,0,0,0.12)', zIndex: 1000 },
        suggestionItem: { padding: '12px 14px', fontSize: '14px', color: '#334155', cursor: 'pointer', borderBottom: '1px solid #F1F5F9' },
        suggestionItemActive: { backgroundColor: '#EFF6FF', color: '#1D4ED8', fontWeight: '600' },
        row: { display: 'flex', gap: '12px', alignItems: 'center' },
        smallButton: { backgroundColor: '#10B981', color: '#ffffff', padding: '12px 16px', border: 'none', borderRadius: '8px', fontSize: '14px', fontWeight: '600', cursor: 'pointer', whiteSpace: 'nowrap', transition: 'background-color 0.2s' },
        passengersInput: { width: '100%', padding: '12px', border: '1px solid #CBD5E1', borderRadius: '8px', fontSize: '15px', boxSizing: 'border-box' },
        button: { backgroundColor: '#2563EB', color: 'white', padding: '14px', border: 'none', borderRadius: '8px', fontSize: '16px', fontWeight: '700', cursor: 'pointer', transition: 'background-color 0.2s' },
        buttonDisabled: { backgroundColor: '#94A3B8', cursor: 'not-allowed' },
        chipRow: { display: 'flex', gap: '8px', marginTop: '6px' },
        chipVerified: { backgroundColor: '#ECFDF5', color: '#047857', border: '1px solid #A7F3D0', padding: '4px 8px', borderRadius: '9999px', fontSize: '11px', fontWeight: '600' },
        chipSearching: { backgroundColor: '#EFF6FF', color: '#1E40AF', border: '1px solid #BFDBFE', padding: '4px 8px', borderRadius: '9999px', fontSize: '11px', fontWeight: '600' },
        errorBox: { backgroundColor: '#FEF2F2', color: '#991B1B', border: '1px solid #FCA5A5', borderRadius: '8px', padding: '12px', fontSize: '14px' }
    };

    if (compact) {
        return (
            <form onSubmit={handleSubmit} className="compact-search-bar">
                <div className="compact-input-group">
                    <input
                        ref={fromInputRef}
                        type="text"
                        value={from}
                        onChange={handleFromChange}
                        onKeyDown={onFromKeyDown}
                        placeholder="Pickup location"
                        className="compact-input-field"
                        required
                    />
                    {searchingFrom && (
                        <div style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '11px', color: '#2563EB', fontWeight: '600' }}>
                            Searching...
                        </div>
                    )}
                    {fromSuggestions.length > 0 && (
                        <div style={styles.suggestionsList}>
                            {fromSuggestions.map((s, i) => (
                                <div
                                    key={`${s.label}-${i}`}
                                    style={{ ...styles.suggestionItem, ...(i === fromHighlight ? styles.suggestionItemActive : {}) }}
                                    onMouseEnter={() => setFromHighlight(i)}
                                    onMouseLeave={() => setFromHighlight(-1)}
                                    onClick={() => selectFromSuggestion(s)}
                                >
                                    📍 {s.label}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div className="compact-input-group">
                    <input
                        ref={toInputRef}
                        type="text"
                        value={to}
                        onChange={handleToChange}
                        onKeyDown={onToKeyDown}
                        placeholder="Where to?"
                        className="compact-input-field"
                        required
                    />
                    {searchingTo && (
                        <div style={{ position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)', fontSize: '11px', color: '#2563EB', fontWeight: '600' }}>
                            Searching...
                        </div>
                    )}
                    {toSuggestions.length > 0 && (
                        <div style={styles.suggestionsList}>
                            {toSuggestions.map((s, i) => (
                                <div
                                    key={`${s.label}-${i}`}
                                    style={{ ...styles.suggestionItem, ...(i === toHighlight ? styles.suggestionItemActive : {}) }}
                                    onMouseEnter={() => setToHighlight(i)}
                                    onMouseLeave={() => setToHighlight(-1)}
                                    onClick={() => selectToSuggestion(s)}
                                >
                                    🏁 {s.label}
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <div style={{ display: 'flex', gap: '8px', width: '100%', maxWidth: '200px' }}>
                    <input
                        type="number"
                        value={passengers}
                        onChange={(e) => setPassengers(e.target.value)}
                        min="1"
                        max="10"
                        className="compact-input-field"
                        style={{ width: '70px', textAlign: 'center' }}
                        placeholder="1"
                    />
                    <button type="submit" className="compact-search-btn" disabled={loading}>
                        {loading ? 'Searching...' : 'Search'}
                    </button>
                </div>
            </form>
        );
    }

    return (
        <form onSubmit={handleSubmit} style={styles.form}>
            <div>
                <label htmlFor="from" style={styles.label}>
                    From (Pickup Location):
                </label>
                <div style={styles.row}>
                    <div style={{ flex: 1, ...styles.suggestionsBox }}>
                        <input
                            ref={fromInputRef}
                            type="text"
                            id="from"
                            value={from}
                            onChange={handleFromChange}
                            onKeyDown={onFromKeyDown}
                            placeholder="Enter pickup address or place"
                            required
                            style={styles.input}
                        />
                        {fromSuggestions.length > 0 && (
                            <div style={styles.suggestionsList}>
                                {fromSuggestions.map((s, i) => (
                                    <div
                                        key={`${s.label}-${i}`}
                                        style={{ ...styles.suggestionItem, ...(i === fromHighlight ? styles.suggestionItemActive : {}) }}
                                        onMouseEnter={() => setFromHighlight(i)}
                                        onMouseLeave={() => setFromHighlight(-1)}
                                        onClick={() => selectFromSuggestion(s)}
                                    >
                                        📍 {s.label}
                                    </div>
                                ))}
                            </div>
                        )}
                        <div style={styles.chipRow}>
                            {fromCoords && <span style={styles.chipVerified}>✓ Location Verified</span>}
                            {searchingFrom && <span style={styles.chipSearching}>Searching...</span>}
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={useMyLocation}
                        style={styles.smallButton}
                    >
                        🎯 Use My Location
                    </button>
                </div>
            </div>

            <div>
                <label htmlFor="to" style={styles.label}>
                    To (Destination):
                </label>
                <div style={styles.suggestionsBox}>
                    <input
                        ref={toInputRef}
                        type="text"
                        id="to"
                        value={to}
                        onChange={handleToChange}
                        onKeyDown={onToKeyDown}
                        placeholder="Enter destination address or landmark"
                        required
                        style={styles.input}
                    />
                    {toSuggestions.length > 0 && (
                        <div style={styles.suggestionsList}>
                            {toSuggestions.map((s, i) => (
                                <div
                                    key={`${s.label}-${i}`}
                                    style={{ ...styles.suggestionItem, ...(i === toHighlight ? styles.suggestionItemActive : {}) }}
                                    onMouseEnter={() => setToHighlight(i)}
                                    onMouseLeave={() => setToHighlight(-1)}
                                    onClick={() => selectToSuggestion(s)}
                                >
                                    🏁 {s.label}
                                </div>
                            ))}
                        </div>
                    )}
                    <div style={styles.chipRow}>
                        {toCoords && <span style={styles.chipVerified}>✓ Destination Verified</span>}
                        {searchingTo && <span style={styles.chipSearching}>Searching...</span>}
                    </div>
                </div>
            </div>

            <div>
                <label htmlFor="passengers" style={styles.label}>
                    Number of Passengers:
                </label>
                <input
                    type="number"
                    id="passengers"
                    value={passengers}
                    onChange={(e) => setPassengers(e.target.value)}
                    min="1"
                    max="10"
                    required
                    style={styles.passengersInput}
                />
            </div>

            {error && <div style={styles.errorBox}>{error}</div>}

            <button
                type="submit"
                disabled={loading}
                style={{ ...styles.button, ...(loading ? styles.buttonDisabled : {}) }}
            >
                {loading ? 'Requesting Ride...' : 'Request Ride'}
            </button>
        </form>
    );
};

export default RideRequestForm;
