import React, { useState, useEffect } from 'react';
import Navbar from '../../components/navbar';
import RideRequestForm from '../../components/rides/RideRequestForm';
import OpenRidesList from '../../components/rides/OpenRidesList';
import LiveMap from '../../components/rides/LiveMap';
import io from 'socket.io-client';
import axios from '../../lib/axios';
import toast from 'react-hot-toast';
import { useUserStore } from '../../store/userStore';
import { useNavigate } from 'react-router-dom';
import showLoginToast from '../../utils/showLoginToast.jsx';
import './Rides.css';

const Rides = () => {
  const [currentRide, setCurrentRide] = useState(null);
  const [acceptedRide, setAcceptedRide] = useState(null);
  const [driverLocation, setDriverLocation] = useState(null);
  const [previewFrom, setPreviewFrom] = useState(null);
  const [previewTo, setPreviewTo] = useState(null);
  const { user } = useUserStore();
  const [filters, setFilters] = useState({ origin: '', destination: '', passengers: 1 });
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [liveCount, setLiveCount] = useState(0);
  const [selectedRide, setSelectedRide] = useState(null);
  const [showSameInstitution, setShowSameInstitution] = useState(false);
  const [mobileTab, setMobileTab] = useState('list'); // 'list' | 'map'

  const navigate = useNavigate();

  useEffect(() => {
    const token = useUserStore.getState().accessToken;
    const apiBase = import.meta.env.VITE_API_BASE_URL || window.location.origin;
    const newSocket = io(apiBase, {
      auth: { token }
    });

    newSocket.on('rideAssigned', (data) => {
      console.log('Ride assigned:', data);
      setAcceptedRide(data);
      if (data?.rideId) {
        navigate(`/rides/live/${data.rideId}`);
      }
    });

    newSocket.on('rideStarted', (data) => {
      console.log('Ride started:', data);
    });

    newSocket.on('rideCompleted', (data) => {
      console.log('Ride completed:', data);
      setAcceptedRide(null);
    });

    newSocket.on('rideCancelled', (data) => {
      console.log('Ride cancelled:', data);
      setAcceptedRide(null);
    });

    newSocket.on('driverLocationUpdate', (data) => {
      setDriverLocation({ lat: data.lat, lng: data.lng });
    });

    return () => {
      newSocket.disconnect();
    };
  }, [navigate]);

  useEffect(() => {
    const fetchActiveRides = async () => {
      if (!user?._id) return;
      try {
        const { data } = await axios.get(`/api/rides/user/${user._id}`);
        const activeRide = data.rides.find(r => 
          ['OPEN', 'ASSIGNED', 'ON_ROUTE'].includes(r.status)
        );
        
        if (activeRide) {
          if (activeRide.passengerId._id === user._id) {
            setCurrentRide(activeRide);
            setPreviewFrom(activeRide.from);
            setPreviewTo(activeRide.to);
          }
          
          if (['ASSIGNED', 'ON_ROUTE'].includes(activeRide.status)) {
            setAcceptedRide(activeRide);
            if (activeRide.assignedDriverId?._id === user._id) {
               setPreviewFrom(activeRide.from);
               setPreviewTo(activeRide.to);
            }
          }
        }
      } catch (err) {
        console.error('Failed to restore active ride:', err);
      }
    };

    fetchActiveRides();
  }, [user?._id]);

  const handleLocationsChange = (from, to) => {
    setPreviewFrom(from || null);
    setPreviewTo(to || null);
  };

  const handleRideRequested = async (ride) => {
    if (!user?._id) {
      showLoginToast();
      return;
    }

    try {
      const rideData = {
        passengerId: user._id,
        from: ride.from,
        to: ride.to,
        seatsRequested: ride.seatsRequested
      };

      setPreviewFrom(ride.from);
      setPreviewTo(ride.to);
      const response = await axios.post('/api/rides', rideData);
      setCurrentRide(response.data.ride);
      toast.success('Ride requested successfully!');
    } catch (error) {
      console.error('Error requesting ride:', error);
      toast.error(error.response?.data?.message || 'Failed to request ride');
    }
  };

  const handleRideAccepted = (ride) => {
    setAcceptedRide(ride);
    if (ride?._id) {
      navigate(`/rides/live/${ride._id}`);
    }
  };

  const styles = {
    modalBackdrop: {
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(15, 23, 42, 0.5)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2000,
      padding: '16px'
    },
    modalCard: {
      width: '650px',
      maxWidth: '100%',
      backgroundColor: '#ffffff',
      borderRadius: '20px',
      padding: '24px',
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)'
    },
    modalHeader: {
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: '16px',
      fontWeight: '700',
      fontSize: '20px',
      color: '#0F172A'
    },
    closeBtn: {
      backgroundColor: '#F1F5F9',
      color: '#475569',
      border: 'none',
      padding: '8px 14px',
      borderRadius: '10px',
      cursor: 'pointer',
      fontWeight: '600',
      fontSize: '14px'
    }
  };

  return (
    <>
      <Navbar />
      <div className="rides-page-container">
        {/* Top Search & Filter Bar */}
        <div className="rides-top-bar">
          <div className="rides-top-bar-form">
            <RideRequestForm
              compact
              onSearch={(f) => setFilters(f)}
              onLocationsChange={handleLocationsChange}
              onRideRequested={handleRideRequested}
            />
          </div>
          <div className="rides-live-badge">
            <span className="rides-live-badge-dot"></span>
            Live • {liveCount} active rides
          </div>
        </div>

        {/* Mobile View Toggle (List vs Map) */}
        <div className="mobile-view-toggle">
          <button
            className={`mobile-view-btn ${mobileTab === 'list' ? 'active' : ''}`}
            onClick={() => setMobileTab('list')}
          >
            📋 Open Rides ({liveCount})
          </button>
          <button
            className={`mobile-view-btn ${mobileTab === 'map' ? 'active' : ''}`}
            onClick={() => setMobileTab('map')}
          >
            🗺️ Interactive Map
          </button>
        </div>

        {/* Main Grid Layout */}
        <div className="rides-layout">
          {/* Left Section: Open Rides List */}
          <div className={`rides-left-panel ${mobileTab === 'map' ? 'hidden-mobile' : ''}`}>
            <div className="institution-filter-card">
              <input
                type="checkbox"
                id="sameInstitution"
                checked={showSameInstitution}
                onChange={(e) => setShowSameInstitution(e.target.checked)}
                style={{ cursor: 'pointer', width: '18px', height: '18px', accentColor: '#2563EB' }}
              />
              <label htmlFor="sameInstitution" style={{ fontSize: '14px', fontWeight: '600', color: '#334155', cursor: 'pointer' }}>
                Show from my institution only {user?.institution ? `(${user.institution})` : ''}
              </label>
            </div>

            <OpenRidesList
              onRideAccepted={handleRideAccepted}
              filters={filters}
              sameInstitutionFilter={showSameInstitution}
              currentUserInstitution={user?.institution}
              onCountChange={(n) => setLiveCount(n)}
              onShowDetails={(ride) => {
                setSelectedRide(ride);
                setPreviewFrom({ lat: ride.from.lat, lng: ride.from.lng, address: ride.from.address });
                setPreviewTo({ lat: ride.to.lat, lng: ride.to.lng, address: ride.to.address });
                setMobileTab('map');
              }}
            />
          </div>

          {/* Right Section: Interactive Live Map */}
          <div className={`rides-right-panel ${mobileTab === 'list' ? 'hidden-mobile' : ''}`}>
            {selectedRide && (
              <div className="floating-ride-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={{ fontWeight: '700', fontSize: '16px', color: '#0F172A' }}>
                    {selectedRide.passengerId?.name || 'Passenger'}
                  </div>
                  <button
                    onClick={() => setSelectedRide(null)}
                    style={{ background: '#F1F5F9', color: '#475569', border: 'none', borderRadius: '8px', padding: '6px 12px', cursor: 'pointer', fontWeight: 600, fontSize: '12px' }}
                  >
                    Close
                  </button>
                </div>
                <div style={{ fontSize: '13px', color: '#64748B', marginBottom: '10px' }}>
                  ★ 4.8 • {selectedRide.seatsRequested} seats • {selectedRide.distanceKm?.toFixed(1)} km • ~{selectedRide.estimatedDurationMins} min
                </div>
                <div style={{ fontSize: '13px', color: '#334155', marginBottom: '6px', lineHeight: '1.4' }}>
                  <strong>From:</strong> {selectedRide.from.address}
                </div>
                <div style={{ fontSize: '13px', color: '#334155', marginBottom: '14px', lineHeight: '1.4' }}>
                  <strong>To:</strong> {selectedRide.to.address}
                </div>
                <button
                  onClick={() => setSelectedRide(null)}
                  style={{ width: '100%', background: '#2563EB', color: '#fff', border: 'none', borderRadius: '10px', padding: '12px', cursor: 'pointer', fontWeight: 700, fontSize: '14px' }}
                >
                  View Full Route
                </button>
              </div>
            )}

            <div className="rides-map-wrapper">
              {currentRide || previewFrom ? (
                <LiveMap
                  from={currentRide ? currentRide.from : previewFrom}
                  to={currentRide ? currentRide.to : previewTo}
                  driverLocation={driverLocation}
                  showDriverMarker={!!acceptedRide}
                  onUserLocate={(loc) => {
                    setPreviewFrom(loc);
                  }}
                />
              ) : (
                <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: '#F8FAFC', color: '#64748B', gap: '8px' }}>
                  <div style={{ fontSize: '32px' }}>🗺️</div>
                  <p style={{ fontWeight: '600', fontSize: '15px' }}>Select a ride or search locations to preview route</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Request Ride CTA Floating Button */}
        <button
          className="request-ride-cta-btn"
          onClick={() => setShowRequestModal(true)}
        >
          <span>🚗</span> Request a Ride
        </button>

        {/* Modal: Request a Ride Form */}
        {showRequestModal && (
          <div style={styles.modalBackdrop} onClick={() => setShowRequestModal(false)}>
            <div style={styles.modalCard} onClick={(e) => e.stopPropagation()}>
              <div style={styles.modalHeader}>
                <span>Request a Ride</span>
                <button style={styles.closeBtn} onClick={() => setShowRequestModal(false)}>Close</button>
              </div>
              <RideRequestForm
                onRideRequested={async (r) => {
                  await handleRideRequested(r);
                  setShowRequestModal(false);
                }}
                onLocationsChange={handleLocationsChange}
              />
            </div>
          </div>
        )}

        {/* Current Ride Status Notification - Searching */}
        {!acceptedRide && currentRide && (
          <div className="floating-status-toast" style={{ backgroundColor: '#2563EB', color: 'white', padding: '16px' }}>
            <h3 style={{ fontWeight: '700', fontSize: '16px', marginBottom: '6px' }}>Requesting Ride...</h3>
            <p style={{ fontSize: '13px', opacity: 0.9 }}>
              From: {currentRide.from?.address}
            </p>
            <p style={{ fontSize: '13px', opacity: 0.9 }}>
              To: {currentRide.to?.address}
            </p>
            <div style={{ marginTop: '12px', display: 'flex', gap: '10px', alignItems: 'center' }}>
              <div style={{ width: '18px', height: '18px', border: '2px solid rgba(255,255,255,0.3)', borderTop: '2px solid white', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
              <span style={{ fontSize: '13px', fontWeight: '600' }}>Broadcasting to nearby drivers</span>
            </div>
            <style>{`
              @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
              }
            `}</style>
          </div>
        )}

        {/* Current Ride Status Notification - Accepted */}
        {acceptedRide && (
          <div className="floating-status-toast" style={{ backgroundColor: '#10B981', color: 'white', padding: '16px' }}>
            <h3 style={{ fontWeight: '700', fontSize: '16px', marginBottom: '6px' }}>Active Ride</h3>
            <p style={{ fontSize: '13px', opacity: 0.9 }}>
              Status: {acceptedRide.status || 'Accepted'}
            </p>
            <p style={{ fontSize: '13px', opacity: 0.9 }}>
              From: {acceptedRide.from?.address}
            </p>
            <p style={{ fontSize: '13px', opacity: 0.9 }}>
              To: {acceptedRide.to?.address}
            </p>
          </div>
        )}
      </div>
    </>
  );
};

export default Rides;
