import React, { useEffect, useState, useRef, useMemo } from "react";
// Vercel deployment fix v2
import { io } from "socket.io-client";
import Navbar from "../../components/navbar.jsx";
import { useUserStore } from "../../store/userStore.js";
import { format } from "date-fns";
import { Link, useSearchParams } from "react-router-dom";
import axios from "../../lib/axios";
import { PRODUCTION_API_URL } from "../../lib/apiConfig";
import { resolveMediaUrl } from "../../utils/formatDisplay";
import { Send, ArrowLeft, MoreVertical, Image as ImageIcon, Tag, Check, CheckCheck, X, Search, Edit2, Trash2, Phone, Video as VideoIcon, Mic, MicOff, VideoOff, Maximize2, Minimize2, PhoneCall, PhoneOff, RefreshCw } from "lucide-react";
import SimplePeer from "simple-peer";
import toast from "react-hot-toast";
import { styles } from "./styles";

const SOCKET_API = import.meta.env.DEV
  ? (import.meta.env.VITE_API_DEV_URL || window.location.origin)
  : (import.meta.env.VITE_API_BASE_URL || PRODUCTION_API_URL);

export default function MessagesPage() {
    const [searchParams] = useSearchParams();
    const {
        conversations,
        selectedConversation,
        messages,
        conversationsLoading,
        messagesLoading,
        selectConversation,
        sendMessage,
        uploadMessageAttachments,
        sendMessageWithAttachments,
        appendSilentMessage,
        updateConversationSilently,
        isAuthenticated,
        user,
        accessToken,
        checkAuth,
    } = useUserStore();

    const [newMessage, setNewMessage] = useState("");
    const [offerAmount, setOfferAmount] = useState("");
    const [isOfferMode, setIsOfferMode] = useState(false);
    const [socket, setSocket] = useState(null);
    const messagesEndRef = useRef(null);
    const hasFetchedRef = useRef(false);
    const [authReady, setAuthReady] = useState(false);
    const socketInitRef = useRef(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [windowWidth, setWindowWidth] = useState(window.innerWidth);
    const [progressVisible, setProgressVisible] = useState(false);
    const [progressValue, setProgressValue] = useState(0);
    const progressTimerRef = useRef(null);
    const [attachments, setAttachments] = useState([]);
    const [attachmentPreviews, setAttachmentPreviews] = useState([]);
    const [attachmentUploadPct, setAttachmentUploadPct] = useState(0);
    const fileInputRef = useRef(null);
    const [dealPopup, setDealPopup] = useState(null);

    // Message Edit State
    const [editingMessageId, setEditingMessageId] = useState(null);
    const [editContent, setEditContent] = useState("");
    const [hoveredMessageId, setHoveredMessageId] = useState(null);

    // Call State
    const [stream, setStream] = useState(null);
    const [receivingCall, setReceivingCall] = useState(false);
    const [caller, setCaller] = useState("");
    const [callerSignal, setCallerSignal] = useState(null);
    const [callAccepted, setCallAccepted] = useState(false);
    const [callEnded, setCallEnded] = useState(false);
    const [name, setName] = useState("");
    const [isVideoCall, setIsVideoCall] = useState(false);
    const myVideo = useRef();
    const userVideo = useRef();
    const connectionRef = useRef();
    const [callModalOpen, setCallModalOpen] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [isCameraOff, setIsCameraOff] = useState(false);
    const [remoteStream, setRemoteStream] = useState(null);
    const [isLocalSpeaking, setIsLocalSpeaking] = useState(false);
    const [isRemoteSpeaking, setIsRemoteSpeaking] = useState(false);

    // Fullscreen & Call Duration state
    const [isFullScreen, setIsFullScreen] = useState(false);
    const [callTimer, setCallTimer] = useState(0);
    const callModalRef = useRef(null);

    const toggleFullScreen = () => {
        if (!document.fullscreenElement) {
            if (callModalRef.current?.requestFullscreen) {
                callModalRef.current.requestFullscreen().catch(err => console.log("Fullscreen error:", err));
            } else if (callModalRef.current?.webkitRequestFullscreen) {
                callModalRef.current.webkitRequestFullscreen();
            }
            setIsFullScreen(true);
        } else {
            if (document.exitFullscreen) {
                document.exitFullscreen().catch(err => console.log("Fullscreen exit error:", err));
            } else if (document.webkitExitFullscreen) {
                document.webkitExitFullscreen();
            }
            setIsFullScreen(false);
        }
    };

    useEffect(() => {
        const handleFsChange = () => {
            setIsFullScreen(!!document.fullscreenElement);
        };
        document.addEventListener('fullscreenchange', handleFsChange);
        document.addEventListener('webkitfullscreenchange', handleFsChange);
        return () => {
            document.removeEventListener('fullscreenchange', handleFsChange);
            document.removeEventListener('webkitfullscreenchange', handleFsChange);
        };
    }, []);

    useEffect(() => {
        let interval;
        if (callAccepted && !callEnded) {
            interval = setInterval(() => {
                setCallTimer(prev => prev + 1);
            }, 1000);
        } else {
            setCallTimer(0);
        }
        return () => clearInterval(interval);
    }, [callAccepted, callEnded]);

    const formatCallTimer = (totalSeconds) => {
        const mins = Math.floor(totalSeconds / 60);
        const secs = totalSeconds % 60;
        return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    };

    useEffect(() => {
        if (!stream && !remoteStream) return;
        let audioContext;
        let localAnalyser, remoteAnalyser;
        let localSource, remoteSource;
        let animationFrameId;

        try {
            audioContext = new (window.AudioContext || window.webkitAudioContext)();

            if (stream) {
                const audioTracks = stream.getAudioTracks();
                if (audioTracks.length > 0) {
                    localAnalyser = audioContext.createAnalyser();
                    localAnalyser.fftSize = 256;
                    localSource = audioContext.createMediaStreamSource(stream);
                    localSource.connect(localAnalyser);
                }
            }

            if (remoteStream) {
                const audioTracks = remoteStream.getAudioTracks();
                if (audioTracks.length > 0) {
                    remoteAnalyser = audioContext.createAnalyser();
                    remoteAnalyser.fftSize = 256;
                    remoteSource = audioContext.createMediaStreamSource(remoteStream);
                    remoteSource.connect(remoteAnalyser);
                }
            }

            const checkAudio = () => {
                if (localAnalyser) {
                    const dataArray = new Uint8Array(localAnalyser.frequencyBinCount);
                    localAnalyser.getByteFrequencyData(dataArray);
                    const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
                    setIsLocalSpeaking(average > 10);
                }
                if (remoteAnalyser) {
                    const dataArray = new Uint8Array(remoteAnalyser.frequencyBinCount);
                    remoteAnalyser.getByteFrequencyData(dataArray);
                    const average = dataArray.reduce((a, b) => a + b) / dataArray.length;
                    setIsRemoteSpeaking(average > 10);
                }
                animationFrameId = requestAnimationFrame(checkAudio);
            };
            checkAudio();
        } catch (e) {
            console.error("Audio analysis failed", e);
        }

        return () => {
            if (animationFrameId) cancelAnimationFrame(animationFrameId);
            if (audioContext && audioContext.state !== 'closed') audioContext.close();
        };
    }, [stream, remoteStream]);

    // Audio Refs
    const ringtoneRef = useRef(new Audio("https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3"));
    const callingSoundRef = useRef(new Audio("https://assets.mixkit.co/active_storage/sfx/1359/1359-preview.mp3"));

    useEffect(() => {
        // Configure audio
        ringtoneRef.current.loop = true;
        callingSoundRef.current.loop = true;

        return () => {
            ringtoneRef.current.pause();
            callingSoundRef.current.pause();
            ringtoneRef.current.currentTime = 0;
            callingSoundRef.current.currentTime = 0;
        };
    }, []);

    const stopSounds = () => {
        ringtoneRef.current.pause();
        callingSoundRef.current.pause();
        ringtoneRef.current.currentTime = 0;
        callingSoundRef.current.currentTime = 0;
    };

    useEffect(() => {
        const handleResize = () => setWindowWidth(window.innerWidth);
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    const isMobile = windowWidth < 768;
    const isTablet = windowWidth >= 768 && windowWidth < 1024;
    const showSidebar = !isMobile || (isMobile && !selectedConversation);
    const showChat = !isMobile || (isMobile && selectedConversation);

    const getIdSafe = (entity) => {
        if (!entity) return "";
        if (typeof entity === "string") return entity;
        return (entity._id || entity.id || "").toString();
    };
    const myId = getIdSafe(user);

    const getOtherParticipant = (conversation) => {
        if (!conversation?.participants?.length) return null;
        return conversation.participants.find((p) => {
            const pid = getIdSafe(p);
            return pid && pid !== myId;
        });
    };

    const getInitials = (name) => {
        if (!name) return 'U';
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    };

    const activeConversation = conversations.find(
        (c) => String(c._id) === String(selectedConversation)
    );
    const activeOther = activeConversation ? getOtherParticipant(activeConversation) : null;

    const activeItem = activeConversation ? (activeConversation.contextId || activeConversation.product || activeConversation.listing || activeConversation.item || null) : null;

    const getItemDetails = (item) => {
        if (!item) return { title: "Item", price: null, image: null, currency: "₹" };
        let title = item.title || item.name || "Item";
        let price = null;
        if (item.type === 'rent' && item.rentalPrice) {
            price = item.rentalPrice;
        } else {
            price = item.price || item.rent || item.salary || null;
        }
        let image = null;
        if (item.images && item.images.length > 0) {
            const first = item.images[0];
            image = typeof first === 'string' ? first : (first.url || null);
        } else if (item.image) {
            image = typeof item.image === 'string' ? item.image : (item.image.url || null);
        } else if (item.companyLogo) {
            image = item.companyLogo;
        }
        return { title, price, image, currency: item.currency || "₹" };
    };

    const { title: itemTitle, price: itemPrice, currency: baseCurrency } = getItemDetails(activeItem);
    const basePrice = itemPrice;

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const clearProgressTimer = () => {
        if (progressTimerRef.current) {
            clearInterval(progressTimerRef.current);
            progressTimerRef.current = null;
        }
    };

    const startIndeterminateProgress = () => {
        clearProgressTimer();
        setProgressVisible(true);
        setProgressValue(15);
        let dir = 1;
        progressTimerRef.current = setInterval(() => {
            setProgressValue((prev) => {
                let next = prev + (dir * 7);
                if (next >= 85) dir = -1;
                if (next <= 15) dir = 1;
                return Math.max(15, Math.min(85, next));
            });
        }, 200);
    };

    const startDeterminateProgress = () => {
        clearProgressTimer();
        setProgressVisible(true);
        setProgressValue(0);
        progressTimerRef.current = setInterval(() => {
            setProgressValue((prev) => Math.min(prev + 10, 85));
        }, 150);
    };

    const completeProgress = () => {
        setProgressValue(100);
        clearProgressTimer();
        setTimeout(() => {
            setProgressVisible(false);
            setProgressValue(0);
        }, 350);
    };

    useEffect(() => {
        if (conversationsLoading || messagesLoading) {
            startIndeterminateProgress();
        } else {
            if (progressVisible) completeProgress();
        }
        return clearProgressTimer;
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [conversationsLoading, messagesLoading]);

    useEffect(() => {
        scrollToBottom();
    }, [messages, isOfferMode]);

    useEffect(() => {
        if (isAuthenticated && accessToken && !socketInitRef.current) {
            socketInitRef.current = true;
            const newSocket = io(`${SOCKET_API}/chat`, {
                auth: { token: accessToken },
            });

            newSocket.on('connect', () => {
                console.log('Connected to chat socket');
            });

            newSocket.on('newMessage', (incomingMsg) => {
                const store = useUserStore.getState();
                if (incomingMsg) {
                    store.appendSilentMessage?.(incomingMsg);
                } else {
                    store.fetchConversations?.();
                }
            });

            newSocket.on('messagesRead', () => {
                // Silently refresh read status
            });

            newSocket.on('messageUpdated', (updatedMsg) => {
                const store = useUserStore.getState();
                if (updatedMsg) {
                    store.appendSilentMessage?.(updatedMsg);
                }
            });

            newSocket.on('messageDeleted', () => {
                const store = useUserStore.getState();
                if (store.selectedConversation) {
                    store.fetchMessages?.(store.selectedConversation);
                }
            });

            setSocket(newSocket);

            return () => {
                newSocket.disconnect();
                setSocket(null);
                socketInitRef.current = false;
            };
        }
    }, [isAuthenticated, accessToken]);

    // Join/leave conversation rooms
    useEffect(() => {
        if (!socket) return;
        if (selectedConversation) {
            socket.emit('joinConversation', { conversationId: selectedConversation });
        }
        return () => {
            if (selectedConversation) {
                socket.emit('leaveConversation', { conversationId: selectedConversation });
            }
        };
    }, [socket, selectedConversation]);

    // Call Socket Listeners
    useEffect(() => {
        if (!socket) return;

        socket.on("incomingCall", ({ from, name: callerName, signal, isVideo }) => {
            setReceivingCall(true);
            setCaller(from);
            setName(callerName);
            setCallerSignal(signal);
            setIsVideoCall(isVideo);
            setCallModalOpen(true);
        });

        socket.on("callAccepted", ({ signal }) => {
            setCallAccepted(true);
            connectionRef.current?.signal(signal);
        });

        socket.on("callEnded", () => {
            setCallEnded(true);
            setCallAccepted(false);
            setReceivingCall(false);
            setCallModalOpen(false);
            connectionRef.current?.destroy();
            setStream((currentStream) => {
                currentStream?.getTracks().forEach(track => track.stop());
                return null;
            });
            setRemoteStream(null);
        });

        socket.on("callRejected", () => {
            toast.error("User is busy or rejected the call");
            setCallModalOpen(false);
            setCallAccepted(false);
            setReceivingCall(false);
            connectionRef.current?.destroy();
            setStream((currentStream) => {
                currentStream?.getTracks().forEach(track => track.stop());
                return null;
            });
            setRemoteStream(null);
        });

        return () => {
            socket.off("incomingCall");
            socket.off("callAccepted");
            socket.off("callEnded");
            socket.off("callRejected");
        };
    }, [socket]);

    const callUser = (id, video = false) => {
        setIsVideoCall(video);
        setCallModalOpen(true);
        setIsMuted(false);
        setIsCameraOff(false);

        // Play calling sound
        try {
            callingSoundRef.current.play().catch(e => console.log("Audio play failed", e));
        } catch (e) {
            console.error("Error playing calling sound:", e);
        }

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            toast.error("Your browser does not support calling features.");
            setCallModalOpen(false);
            stopSounds();
            return;
        }

        navigator.mediaDevices.getUserMedia({ video: video, audio: true })
            .then((currentStream) => {
                setStream(currentStream);
                if (myVideo.current) {
                    myVideo.current.srcObject = currentStream;
                }

                const peer = new SimplePeer({
                    initiator: true,
                    trickle: false,
                    stream: currentStream,
                    config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }
                });

                peer.on("signal", (data) => {
                    socket.emit("callUser", {
                        userToCall: id,
                        signalData: data,
                        from: user._id,
                        name: user.name,
                        isVideo: video
                    });
                });

                peer.on("stream", (userStream) => {
                    setRemoteStream(userStream);
                    if (userVideo.current) {
                        userVideo.current.srcObject = userStream;
                    }
                });

                connectionRef.current = peer;
            })
            .catch((err) => {
                console.error("Error accessing media devices:", err);
                let msg = "Could not access camera/microphone.";
                if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
                    msg = "Permission denied. Please allow camera/microphone access in your browser settings.";
                } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
                    msg = "No camera or microphone found on this device.";
                } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
                    msg = "Camera/microphone is already in use by another application.";
                }
                toast.error(msg);
                setCallModalOpen(false);
                stopSounds();
            });
    };

    const answerCall = () => {
        setCallAccepted(true);
        setIsMuted(false);
        setIsCameraOff(false);

        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
            toast.error("Your browser does not support calling features.");
            setCallModalOpen(false);
            setCallAccepted(false);
            setReceivingCall(false);
            return;
        }

        navigator.mediaDevices.getUserMedia({ video: isVideoCall, audio: true })
            .then((currentStream) => {
                setStream(currentStream);
                if (myVideo.current) {
                    myVideo.current.srcObject = currentStream;
                }

                const peer = new SimplePeer({
                    initiator: false,
                    trickle: false,
                    stream: currentStream,
                    config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }
                });

                peer.on("signal", (data) => {
                    socket.emit("answerCall", { signal: data, to: caller });
                });

                peer.on("stream", (userStream) => {
                    setRemoteStream(userStream);
                    if (userVideo.current) {
                        userVideo.current.srcObject = userStream;
                    }
                });

                peer.signal(callerSignal);
                connectionRef.current = peer;
            })
            .catch((err) => {
                console.error("Error accessing media devices:", err);
                let msg = "Could not access camera/microphone.";
                if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
                    msg = "Permission denied. Please allow camera/microphone access in your browser settings.";
                } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
                    msg = "No camera or microphone found on this device.";
                } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
                    msg = "Camera/microphone is already in use by another application.";
                }
                toast.error(msg);
                // Clean up if error
                setCallModalOpen(false);
                setCallAccepted(false);
                setReceivingCall(false);
            });
    };

    const leaveCall = () => {
        setCallEnded(true);
        stopSounds();
        connectionRef.current?.destroy();
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            setStream(null);
        }
        setRemoteStream(null);
        setCallModalOpen(false);
        setCallAccepted(false);
        setReceivingCall(false);

        // Notify other user
        const otherId = receivingCall ? caller : (activeOther?._id || activeOther?.id);
        if (otherId) {
            socket.emit("endCall", { to: otherId });
        }
    };

    const toggleMute = () => {
        if (stream) {
            const audioTrack = stream.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = !audioTrack.enabled;
                setIsMuted(!audioTrack.enabled);
            }
        }
    };

    const toggleCamera = () => {
        if (stream && isVideoCall) {
            const videoTrack = stream.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.enabled = !videoTrack.enabled;
                setIsCameraOff(!videoTrack.enabled);
            }
        }
    };


    useEffect(() => {
        let mounted = true;
        (async () => {
            await checkAuth();
            if (mounted) setAuthReady(true);
        })();
        return () => { mounted = false; };
    }, [checkAuth]);

    useEffect(() => {
        if (authReady && isAuthenticated && accessToken && !hasFetchedRef.current) {
            hasFetchedRef.current = true;
            try {
                const store = useUserStore.getState();
                store.fetchConversations?.();
            } catch (e) { void e; }
        }
    }, [authReady, isAuthenticated, accessToken]);

    useEffect(() => {
        const convId = searchParams.get("conversation");
        if (convId && conversations.length > 0) {
            const match = conversations.find((c) => String(c._id) === String(convId));
            if (match) selectConversation(match._id);
            return;
        }
        if (!selectedConversation && conversations.length > 0 && !isMobile) {
            selectConversation(conversations[0]._id);
        }
    }, [searchParams, conversations, selectConversation, selectedConversation, isMobile]);

    useEffect(() => {
        if (!selectedConversation) return;
        const store = useUserStore.getState();
        store.fetchMessages?.(selectedConversation);
        try {
            store.markMessagesRead?.(selectedConversation);
        } catch (e) { void e; }
        setIsOfferMode(false); // Reset offer mode on chat switch
        setNewMessage("");
    }, [selectedConversation]);

    const latestOffer = useMemo(() => {
        if (!messages.messages) return null;
        let max = 0;
        for (const m of messages.messages) {
            const offerMatch = (m.content || "").match(/(?:offer|price|deal).*(?:₹|rs\.?|inr)\s*([\d,]+)/i) || (m.content || "").match(/offer.*(?:₹|rs\.?|inr)\s*([\d,]+)/i);
            const amount = offerMatch ? parseInt(offerMatch[1].replace(/,/g, ''), 10) : 0;
            if (amount > max) max = amount;
        }
        return max || null;
    }, [messages]);

    useEffect(() => {
        const target = basePrice ? Number(basePrice) : null;
        if (!target) return;

        // Check if deal conditions met
        const list = messages.messages || [];
        for (const m of list) {
            const accept = /accept.*offer/i.test(m.content || "");
            const offerMatch = (m.content || "").match(/(?:offer|price|deal).*(?:₹|rs\.?|inr)\s*([\d,]+)/i) || (m.content || "").match(/offer.*(?:₹|rs\.?|inr)\s*([\d,]+)/i);
            const amount = offerMatch ? parseInt(offerMatch[1].replace(/,/g, ''), 10) : null;
            if (accept || (amount && amount >= target)) {
                setDealPopup({
                    text: 'Both parties meet the price requirement!',
                    amount,
                    target
                });
                break;
            }
        }
    }, [messages, basePrice]);

    const handleEditClick = (msg) => {
        setEditingMessageId(msg._id);
        setEditContent(msg.content);
    };

    const handleCancelEdit = () => {
        setEditingMessageId(null);
        setEditContent("");
    };

    const handleSaveEdit = async (msgId) => {
        const msg = messages.messages?.find(m => m._id === msgId);
        const hasAttachments = msg?.attachments?.length > 0;

        if (!editContent.trim() && !hasAttachments) return;

        try {
            await axios.put(`/api/messages/${msgId}`, { content: editContent });
            setEditingMessageId(null);
            setEditContent("");
            const store = useUserStore.getState();
            if (store.selectedConversation) {
              store.fetchMessages?.(store.selectedConversation);
            }
        } catch (error) {
            console.error("Failed to edit message", error);
            toast.error("Failed to edit message");
        }
    };

    const handleDeleteMessage = async (msgId) => {
        if (!window.confirm("Are you sure you want to delete this message?")) return;
        try {
            await axios.delete(`/api/messages/${msgId}`);
            const store = useUserStore.getState();
            if (store.selectedConversation) {
              store.fetchMessages?.(store.selectedConversation);
            }
        } catch (error) {
            console.error("Failed to delete message", error);
            toast.error("Failed to delete message");
        }
    };

    const handleSendMessage = async (e) => {
        e?.preventDefault();
        const hasText = !!newMessage.trim();
        const hasOffer = isOfferMode && !!offerAmount;
        const hasFiles = attachments.length > 0;
        if ((!hasText && !hasOffer && !hasFiles) || !selectedConversation) return;

        let textToSend = newMessage.trim();

        if (isOfferMode) {
            const v = parseInt(String(offerAmount).replace(/[^\d]/g, ""), 10);
            if (!v || Number.isNaN(v)) return;
            textToSend = `I would like to make an offer of ${baseCurrency} ${v.toLocaleString()}`;
        }

        const currentAttachments = [...attachments];

        // Instantly clear inputs for instant, smooth chat feedback
        setNewMessage("");
        setOfferAmount("");
        setIsOfferMode(false);
        setAttachments([]);
        setAttachmentPreviews([]);

        let result;
        if (currentAttachments.length > 0) {
            const uploadRes = await uploadMessageAttachments(currentAttachments, (pct) => setAttachmentUploadPct(pct));
            if (uploadRes.success) {
                result = await sendMessageWithAttachments(selectedConversation, textToSend, uploadRes.urls);
            } else {
                setAttachmentUploadPct(0);
                toast.error(uploadRes.error);
                return;
            }
            setAttachmentUploadPct(0);
        } else {
            result = await sendMessage(selectedConversation, textToSend);
        }

        if (!result.success) {
            toast.error(result.error);
        }
    };


    const isFromMe = (msg) => getIdSafe(msg.sender) === myId;

    const sortedConversations = useMemo(() => {
        const filtered = conversations.filter(c => {
            if (!searchTerm) return true;
            const other = getOtherParticipant(c);
            return other?.name?.toLowerCase().includes(searchTerm.toLowerCase());
        });
        const latestByUser = new Map();
        for (const c of filtered) {
            const other = getOtherParticipant(c);
            const key = other?._id || other?.id || "unknown";
            const time = c.lastMessage?.createdAt
                ? new Date(c.lastMessage.createdAt).getTime()
                : c.updatedAt ? new Date(c.updatedAt).getTime() : 0;
            const prev = latestByUser.get(key);
            if (!prev) latestByUser.set(key, { conv: c, time });
            else if (time > prev.time) latestByUser.set(key, { conv: c, time });
        }
        const deduped = Array.from(latestByUser.values()).map(v => v.conv);
        return deduped.sort((a, b) => {
            const aTime = a.lastMessage?.createdAt
                ? new Date(a.lastMessage.createdAt).getTime()
                : a.updatedAt ? new Date(a.updatedAt).getTime() : 0;
            const bTime = b.lastMessage?.createdAt
                ? new Date(b.lastMessage.createdAt).getTime()
                : b.updatedAt ? new Date(b.updatedAt).getTime() : 0;
            return bTime - aTime;
        });
    }, [conversations, searchTerm, getOtherParticipant]);

    const quickTemplates = useMemo(() => {
        const common = [
            "Is this available?",
            "Interested!",
            "Price negotiable?",
            "Can I see it?"
        ];
        return common;
    }, []);

    if (!authReady) {
        return (
            <div style={styles.loadingOverlay}>
                <p style={{ color: '#6b7280', animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite' }}>Loading messages...</p>
            </div>
        );
    }

    if (!isAuthenticated || !accessToken) {
        return (
            <div style={styles.loginPrompt}>
                <Navbar />
                <div style={styles.emptyState}>
                    <div style={{ textAlign: 'center', padding: '2rem', backgroundColor: '#fff', borderRadius: '0.5rem', boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)' }}>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: '700', marginBottom: '1rem', color: '#1f2937' }}>Please Log In</h2>
                        <p style={{ color: '#4b5563' }}>You need to be logged in to view your messages.</p>
                    </div>
                </div>
            </div>
        );
    }

    // Product Context Bar
    const ProductContextBar = ({ item, price, currency, currentOffer, currentUser }) => {
        if (!item) return null;

        const target = price ? Number(price) : null;
        const offer = currentOffer ? Number(currentOffer) : 0;
        const progress = target ? Math.min(100, Math.round((offer / target) * 100)) : 0;

        const isOwner = currentUser && item.original && (
            (item.original.seller && (item.original.seller._id === currentUser._id || item.original.seller === currentUser._id)) ||
            (item.original.owner && (item.original.owner._id === currentUser._id || item.original.owner === currentUser._id))
        );

        const productId = item.original?._id || item.original?.id;

        return (
            <div style={{
                padding: '0.75rem 1rem',
                backgroundColor: '#f8fafc',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '1rem'
            }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ width: '3rem', height: '3rem', borderRadius: '0.5rem', overflow: 'hidden', backgroundColor: '#e2e8f0', flexShrink: 0 }}>
                        {item.image ? (
                            <img src={resolveMediaUrl(item.image, SOCKET_API) || item.image} alt={item.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                        ) : (
                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
                                <ImageIcon size={20} />
                            </div>
                        )}
                    </div>
                    <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <h3 style={{ fontSize: '0.875rem', fontWeight: '600', color: '#1e293b' }}>{item.title}</h3>
                            {isOwner && productId && (
                                <Link
                                    to={`/product/${productId}`}
                                    title="View/Edit Product"
                                    style={{ color: '#64748b', display: 'flex', alignItems: 'center' }}
                                >
                                    <Edit2 size={14} />
                                </Link>
                            )}
                        </div>
                        <p style={{ fontSize: '0.75rem', color: '#64748b' }}>
                            Asking Price: <span style={{ fontWeight: '600', color: '#2563eb' }}>{currency} {price ? Number(price).toLocaleString() : 'N/A'}</span>
                        </p>
                    </div>
                </div>
                {/* Negotiation Progress - Only show if base price exists */}
                {price && (
                    <div style={{ flex: 1, maxWidth: '200px', display: isMobile ? 'none' : 'block' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.65rem', marginBottom: '0.25rem', color: '#64748b' }}>
                            <span>Negotiation</span>
                            <span>{progress}% of Target</span>
                        </div>
                        <div style={{ height: '6px', backgroundColor: '#e2e8f0', borderRadius: '3px', overflow: 'hidden' }}>
                            <div style={{
                                width: `${progress}%`,
                                height: '100%',
                                background: progress >= 100 ? '#22c55e' : 'linear-gradient(90deg, #3b82f6 0%, #2563eb 100%)',
                                transition: 'width 0.5s ease'
                            }} />
                        </div>
                        {currentOffer && (
                            <div style={{ textAlign: 'right', fontSize: '0.65rem', color: '#3b82f6', marginTop: '2px' }}>
                                Offer: {currency} {Number(currentOffer).toLocaleString()}
                            </div>
                        )}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div style={styles.container}>
            <Navbar />

            <div style={styles.contentWrapper}>
                {/* Sidebar - Conversations List */}
                <div style={{
                    ...styles.sidebar,
                    display: showSidebar ? 'flex' : 'none',
                    width: isMobile ? '100%' : (isTablet ? '20rem' : '24rem')
                }}>
                    <div style={styles.sidebarHeader}>
                        <h1 style={styles.sidebarTitle}>Messages</h1>
                        <div style={styles.searchContainer}>
                            <Search style={styles.searchIcon} />
                            <input
                                type="text"
                                placeholder="Search conversations..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                style={styles.searchInput}
                            />
                        </div>
                    </div>

                    <div style={styles.conversationList}>
                        {conversationsLoading && conversations.length === 0 && (
                            <div style={{ padding: '1rem', textAlign: 'center', color: '#6b7280', fontSize: '0.875rem' }}>Loading conversations...</div>
                        )}
                        {!conversationsLoading && conversations.length === 0 && (
                            <div style={{ padding: '2rem', textAlign: 'center', color: '#9ca3af' }}>
                                <p>No conversations yet.</p>
                            </div>
                        )}
                        {sortedConversations.map((conversation) => {
                            const otherParticipant = getOtherParticipant(conversation);
                            const isActive = String(selectedConversation) === String(conversation._id);

                            return (
                                <div
                                    key={conversation._id}
                                    onClick={() => selectConversation(conversation._id)}
                                    style={{
                                        ...styles.conversationItem,
                                        ...(isActive ? styles.conversationItemActive : {}),
                                        backgroundColor: isActive ? '#eff6ff' : 'transparent'
                                    }}
                                    onMouseEnter={(e) => {
                                        if (!isActive) e.currentTarget.style.backgroundColor = '#f9fafb';
                                    }}
                                    onMouseLeave={(e) => {
                                        if (!isActive) e.currentTarget.style.backgroundColor = 'transparent';
                                    }}
                                >
                                    <Link
                                        to={`/profile/${otherParticipant?._id}`}
                                        onClick={(e) => e.stopPropagation()}
                                        style={{
                                            ...styles.avatar,
                                            background: isActive ? '#2563eb' : 'linear-gradient(to bottom right, #60a5fa, #2563eb)',
                                            textDecoration: 'none',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            color: '#fff'
                                        }}
                                    >
                                        {otherParticipant?.avatar ? (
                                            <img src={otherParticipant.avatar} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                                        ) : (
                                            getInitials(otherParticipant?.name)
                                        )}
                                    </Link>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: '0.25rem' }}>
                                            <Link
                                                to={`/profile/${otherParticipant?._id}`}
                                                onClick={(e) => e.stopPropagation()}
                                                style={{ textDecoration: 'none', color: 'inherit', overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}
                                            >
                                                <h3 style={{ fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: isActive ? '#1e3a8a' : '#1f2937' }}>
                                                    {otherParticipant?.name || 'Unknown'}
                                                </h3>
                                            </Link>
                                            <span style={{ fontSize: '0.75rem', color: isActive ? '#3b82f6' : '#9ca3af' }}>
                                                {conversation.lastMessage?.createdAt && format(new Date(conversation.lastMessage.createdAt), 'p')}
                                            </span>
                                        </div>
                                        <p style={{ fontSize: '0.875rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: isActive ? 'rgba(29, 78, 216, 0.8)' : '#6b7280' }}>
                                            {conversation.lastMessage?.content || 'No messages yet'}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Main Chat Area */}
                <div style={{
                    ...styles.chatArea,
                    display: showChat ? 'flex' : 'none'
                }}>
                    {progressVisible && (
                        <div style={{
                            position: 'absolute',
                            top: 0,
                            left: 0,
                            right: 0,
                            height: '3px',
                            backgroundColor: '#e5e7eb',
                            overflow: 'hidden',
                            zIndex: 30
                        }}>
                            <div style={{
                                height: '100%',
                                width: `${progressValue}%`,
                                background: 'linear-gradient(90deg, #93c5fd 0%, #3b82f6 50%, #1d4ed8 100%)',
                                transition: 'width 200ms ease'
                            }} />
                        </div>
                    )}
                    {!selectedConversation ? (
                        <div style={styles.emptyState}>
                            <div style={{ width: '6rem', height: '6rem', backgroundColor: '#f9fafb', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.5rem' }}>
                                <ImageIcon style={{ width: '2.5rem', height: '2.5rem', color: '#d1d5db' }} />
                            </div>
                            <h3 style={{ fontSize: '1.25rem', fontWeight: '600', color: '#4b5563', marginBottom: '0.5rem' }}>Select a conversation</h3>
                            <p style={{ fontSize: '0.875rem' }}>Choose a chat from the sidebar to start messaging</p>
                        </div>
                    ) : (
                        <>
                            {/* Chat Header */}
                            <div style={styles.chatHeader}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                                    <button
                                        onClick={() => selectConversation(null)}
                                        style={{ display: isMobile ? 'block' : 'none', padding: '0.5rem', marginLeft: '-0.5rem', borderRadius: '50%', color: '#4b5563', border: 'none', background: 'transparent' }}
                                    >
                                        <ArrowLeft style={{ width: '1.25rem', height: '1.25rem' }} />
                                    </button>

                                    <Link to={`/profile/${activeOther?._id}`} style={{ textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '1rem', color: 'inherit' }}>
                                        <div style={{ position: 'relative' }}>
                                            <div style={{ width: '2.5rem', height: '2.5rem', borderRadius: '50%', background: 'linear-gradient(to bottom right, #6366f1, #9333ea)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: '600' }}>
                                                {activeOther?.avatar ? (
                                                    <img src={activeOther.avatar} alt="" style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} />
                                                ) : (
                                                    getInitials(activeOther?.name)
                                                )}
                                            </div>
                                            <div style={{ position: 'absolute', bottom: 0, right: 0, width: '0.75rem', height: '0.75rem', backgroundColor: '#22c55e', border: '2px solid #fff', borderRadius: '50%' }}></div>
                                        </div>

                                        <div>
                                            <h2 style={{ fontWeight: '700', color: '#1f2937' }}>{activeOther?.name || 'Unknown User'}</h2>
                                            <p style={{ fontSize: '0.75rem', color: '#16a34a' }}>Online</p>
                                        </div>
                                    </Link>
                                </div>
                                <div style={{ display: 'flex', gap: '0.5rem' }}>
                                    <button onClick={() => callUser(activeOther?._id || activeOther?.id, false)} title="Voice Call" style={{ padding: '0.5rem', borderRadius: '50%', color: '#3b82f6', border: 'none', background: '#eff6ff', cursor: 'pointer' }}>
                                        <Phone style={{ width: '1.25rem', height: '1.25rem' }} />
                                    </button>
                                    <button onClick={() => callUser(activeOther?._id || activeOther?.id, true)} title="Video Call" style={{ padding: '0.5rem', borderRadius: '50%', color: '#3b82f6', border: 'none', background: '#eff6ff', cursor: 'pointer' }}>
                                        <VideoIcon style={{ width: '1.25rem', height: '1.25rem' }} />
                                    </button>
                                    <button style={{ padding: '0.5rem', borderRadius: '50%', color: '#9ca3af', border: 'none', background: 'transparent', cursor: 'pointer' }}>
                                        <MoreVertical style={{ width: '1.25rem', height: '1.25rem' }} />
                                    </button>
                                </div>
                            </div>

                            {/* Product Context Bar */}
                            {activeItem && (
                                <ProductContextBar
                                    item={{
                                        title: itemTitle,
                                        image: getItemDetails(activeItem).image,
                                        original: activeItem
                                    }}
                                    price={itemPrice}
                                    currency={baseCurrency}
                                    currentUser={user}
                                />
                            )}

                            {/* Messages List */}
                            <div style={styles.messagesList}>
                                {messagesLoading && <div style={{ textAlign: 'center', color: '#9ca3af', fontSize: '0.75rem', padding: '1rem 0' }}>Loading history...</div>}

                                {messages.messages?.map((msg, idx) => {
                                    const fromMe = isFromMe(msg);

                                    // Detect Offer Pattern
                                    const offerMatch = msg.content?.match(/(?:offer|price|deal).*(?:₹|rs\.?|inr)\s*([\d,]+)/i) || msg.content?.match(/offer.*(?:₹|rs\.?|inr)\s*([\d,]+)/i);
                                    const isOffer = !!offerMatch;
                                    const offerAmountVal = isOffer ? parseInt(offerMatch[1].replace(/,/g, ''), 10) : null;

                                    // Normalize target price
                                    const target = basePrice ? Number(basePrice) : null;

                                    const isHovered = hoveredMessageId === msg._id;
                                    const isEditing = editingMessageId === msg._id;

                                    return (
                                        <div
                                            key={idx}
                                            style={{ ...styles.messageRow, justifyContent: fromMe ? 'flex-end' : 'flex-start' }}
                                            onMouseEnter={() => setHoveredMessageId(msg._id)}
                                            onMouseLeave={() => setHoveredMessageId(null)}
                                        >
                                            <div style={{ display: 'flex', flexDirection: 'column', maxWidth: isMobile ? '85%' : '70%', alignItems: fromMe ? 'flex-end' : 'flex-start' }}>
                                                <div style={{
                                                    ...styles.messageBubble,
                                                    ...(fromMe ? styles.messageBubbleOwn : styles.messageBubbleOther),
                                                    ...(isOffer ? { border: '2px solid #fcd34d', boxShadow: '0 0 0 2px #fffbeb' } : {})
                                                }}>
                                                    {isOffer && !fromMe && target && (
                                                        <div style={{ marginBottom: '0.75rem', paddingBottom: '0.75rem', borderBottom: '1px solid #f3f4f6' }}>
                                                            <div style={{ fontSize: '0.75rem', fontWeight: '700', color: '#d97706', textTransform: 'uppercase', letterSpacing: '0.025em', marginBottom: '0.25rem' }}>Offer Received</div>
                                                            <div style={{ fontSize: '1.5rem', fontWeight: '700', color: '#111827' }}>{baseCurrency} {offerAmountVal?.toLocaleString()}</div>
                                                            <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.25rem' }}>
                                                                Original Price: {baseCurrency} {target.toLocaleString()}
                                                                {offerAmountVal < target && <span style={{ color: '#16a34a', marginLeft: '0.25rem' }}>({Math.round(((target - offerAmountVal) / target) * 100)}% off)</span>}
                                                            </div>
                                                        </div>
                                                    )}

                                                    {isEditing ? (
                                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', minWidth: '200px' }}>
                                                            <textarea
                                                                value={editContent}
                                                                onChange={(e) => setEditContent(e.target.value)}
                                                                style={{
                                                                    padding: '0.5rem',
                                                                    borderRadius: '0.25rem',
                                                                    border: '1px solid #d1d5db',
                                                                    fontSize: '0.875rem',
                                                                    color: '#1f2937',
                                                                    width: '100%',
                                                                    resize: 'none',
                                                                    fontFamily: 'inherit'
                                                                }}
                                                                rows={3}
                                                                autoFocus
                                                            />
                                                            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                                                                <button onClick={handleCancelEdit} style={{ fontSize: '0.75rem', color: '#6b7280', background: 'none', border: 'none', cursor: 'pointer' }}>Cancel</button>
                                                                <button onClick={() => handleSaveEdit(msg._id)} style={{ fontSize: '0.75rem', color: '#2563eb', fontWeight: '600', background: 'none', border: 'none', cursor: 'pointer' }}>Save</button>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <div style={{ whiteSpace: 'pre-wrap' }}>{msg.content}</div>
                                                    )}

                                                    {/* Offer Actions for Receiver */}
                                                    {isOffer && !fromMe && (
                                                        <div style={{ marginTop: '0.75rem', paddingTop: '0.5rem', display: 'flex', gap: '0.5rem' }}>
                                                            <button
                                                                onClick={() => sendMessage(selectedConversation, `I accept your offer of ${baseCurrency} ${offerAmountVal?.toLocaleString('en-IN')}!`)}
                                                                style={{ flex: 1, backgroundColor: '#16a34a', color: '#fff', fontSize: '0.75rem', fontWeight: '700', padding: '0.5rem 0.75rem', borderRadius: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem', border: 'none', cursor: 'pointer' }}
                                                            >
                                                                <Check style={{ width: '0.75rem', height: '0.75rem' }} /> Accept
                                                            </button>
                                                            <button
                                                                onClick={() => sendMessage(selectedConversation, `Sorry, ${baseCurrency} ${offerAmountVal?.toLocaleString('en-IN')} is too low for me.`)}
                                                                style={{ flex: 1, backgroundColor: '#f3f4f6', color: '#374151', fontSize: '0.75rem', fontWeight: '700', padding: '0.5rem 0.75rem', borderRadius: '0.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem', border: 'none', cursor: 'pointer' }}
                                                            >
                                                                <X style={{ width: '0.75rem', height: '0.75rem' }} /> Decline
                                                            </button>
                                                        </div>
                                                    )}

                                                    {isOffer && target && (
                                                        <div style={{ marginTop: '0.5rem' }}>
                                                            <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                                                                Offer vs Asking: {Math.min(100, Math.round((offerAmountVal / target) * 100))}%
                                                            </div>
                                                            <div style={{ height: '6px', backgroundColor: '#e5e7eb', borderRadius: '9999px', marginTop: '0.25rem' }}>
                                                                <div style={{ width: `${Math.min(100, Math.round((offerAmountVal / target) * 100))}%`, height: '100%', background: 'linear-gradient(90deg, #93c5fd 0%, #3b82f6 50%, #1d4ed8 100%)', borderRadius: '9999px' }} />
                                                            </div>
                                                        </div>
                                                    )}

                                                    {Array.isArray(msg.attachments) && msg.attachments.length > 0 && (
                                                        <div style={{ marginTop: '0.5rem', display: 'grid', gridTemplateColumns: msg.attachments.length === 1 ? '1fr' : 'repeat(auto-fit, minmax(80px, 1fr))', gap: '0.25rem', maxWidth: '300px' }}>
                                                            {msg.attachments.map((url, i) => {
                                                                const src = typeof url === 'string' ? url : url.url;
                                                                const fullSrc = resolveMediaUrl(src, SOCKET_API) || src;
                                                                return (
                                                                    <div key={i}
                                                                        onClick={() => window.open(fullSrc, '_blank')}
                                                                        style={{ position: 'relative', width: '100%', aspectRatio: '1', borderRadius: '0.5rem', overflow: 'hidden', border: '1px solid #e5e7eb', backgroundColor: '#f3f4f6', cursor: 'pointer' }}
                                                                    >
                                                                        <img
                                                                            src={fullSrc}
                                                                            alt="Attachment"
                                                                            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                                                                            referrerPolicy="no-referrer"
                                                                        />
                                                                    </div>
                                                                );
                                                            })}
                                                        </div>
                                                    )}
                                                </div>
                                                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.25rem', marginTop: '0.25rem', padding: '0 0.25rem' }}>
                                                    <span style={{ fontSize: '0.65rem', color: '#9ca3af' }}>
                                                        {msg.createdAt && format(new Date(msg.createdAt), 'p')}
                                                    </span>
                                                    {fromMe && (
                                                        <>
                                                            {msg.read || msg.isRead ? <CheckCheck size={16} color="#3b82f6" /> : <CheckCheck size={16} color="#9ca3af" />}

                                                            {isHovered && !isEditing && (
                                                                <div style={{ display: 'flex', gap: '0.5rem', marginLeft: '0.5rem' }}>
                                                                    {!isOffer && (
                                                                        <button onClick={() => handleEditClick(msg)} style={{ padding: '0', background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280', display: 'flex' }} title="Edit">
                                                                            <Edit2 size={12} />
                                                                        </button>
                                                                    )}
                                                                    <button onClick={() => handleDeleteMessage(msg._id)} style={{ padding: '0', background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', display: 'flex' }} title="Delete">
                                                                        <Trash2 size={12} />
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                                <div ref={messagesEndRef} />
                            </div>

                            {/* Input Area */}
                            <div style={styles.inputArea}>
                                {/* Smart Replies */}
                                <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.75rem', marginBottom: '0.25rem', scrollbarWidth: 'none' }}>
                                    {quickTemplates.map((t, i) => (
                                        <button
                                            key={i}
                                            onClick={() => setNewMessage(t)}
                                            style={{ whiteSpace: 'nowrap', padding: '0.375rem 0.75rem', backgroundColor: '#f9fafb', color: '#4b5563', fontSize: '0.75rem', fontWeight: '500', borderRadius: '9999px', border: '1px solid #e5e7eb', cursor: 'pointer' }}
                                            onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#bfdbfe'; e.currentTarget.style.color = '#2563eb'; }}
                                            onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#e5e7eb'; e.currentTarget.style.color = '#4b5563'; }}
                                        >
                                            {t}
                                        </button>
                                    ))}
                                </div>

                                <form onSubmit={handleSendMessage} style={styles.inputForm}>
                                    {/* Make Offer Button Removed as per request */}

                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        {isOfferMode ? (
                                            <div style={{ display: 'flex', alignItems: 'center', height: '100%', padding: '0 0.5rem' }}>
                                                <span style={{ color: '#6b7280', fontWeight: '700', marginRight: '0.5rem' }}>{baseCurrency}</span>
                                                <input
                                                    type="number"
                                                    value={offerAmount}
                                                    onChange={(e) => setOfferAmount(e.target.value)}
                                                    placeholder="Enter offer amount..."
                                                    style={{ width: '100%', background: 'transparent', border: 'none', outline: 'none', color: '#1f2937', fontWeight: '500', height: '24px' }}
                                                    autoFocus
                                                />
                                            </div>
                                        ) : (
                                            <textarea
                                                value={newMessage}
                                                onChange={(e) => setNewMessage(e.target.value)}
                                                onKeyDown={(e) => {
                                                    if (e.key === 'Enter' && !e.shiftKey) {
                                                        e.preventDefault();
                                                        handleSendMessage();
                                                    }
                                                }}
                                                placeholder="Type a message..."
                                                style={styles.textarea}
                                                rows={1}
                                            />
                                        )}
                                    </div>

                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        hidden
                                        onChange={(e) => {
                                            const files = Array.from(e.target.files || []);
                                            if (!files.length) return;
                                            setAttachments(files);
                                            const previews = files.map((f) => URL.createObjectURL(f));
                                            setAttachmentPreviews(previews);
                                        }}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => fileInputRef.current?.click()}
                                        style={{ padding: '0.5rem', borderRadius: '0.75rem', transition: 'all 0.2s', flexShrink: 0, backgroundColor: attachments.length ? '#eef2ff' : 'transparent', color: attachments.length ? '#4f46e5' : '#6b7280', border: 'none', cursor: 'pointer' }}
                                        title="Attach images"
                                    >
                                        <ImageIcon style={{ width: '1.25rem', height: '1.25rem' }} />
                                    </button>

                                    <button
                                        type="submit"
                                        disabled={(!(newMessage.trim() || (isOfferMode && offerAmount) || attachments.length))}
                                        style={{
                                            ...styles.sendButton,
                                            backgroundColor: (newMessage.trim() || (isOfferMode && offerAmount) || attachments.length) ? '#2563eb' : '#e5e7eb',
                                            color: (newMessage.trim() || (isOfferMode && offerAmount) || attachments.length) ? '#fff' : '#9ca3af',
                                            cursor: (newMessage.trim() || (isOfferMode && offerAmount) || attachments.length) ? 'pointer' : 'not-allowed',
                                            boxShadow: (newMessage.trim() || (isOfferMode && offerAmount) || attachments.length) ? '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)' : 'none'
                                        }}
                                    >
                                        <Send style={{ width: '1.25rem', height: '1.25rem' }} />
                                    </button>
                                </form>

                                {attachmentPreviews.length > 0 && (
                                    <div style={{ marginTop: '0.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                                        {attachmentPreviews.map((src, i) => (
                                            <div key={i} style={{ width: '64px', height: '64px', borderRadius: '0.5rem', overflow: 'hidden', border: '1px solid #e5e7eb', position: 'relative' }}>
                                                <img src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                            </div>
                                        ))}
                                        {attachmentUploadPct > 0 && attachmentUploadPct < 100 && (
                                            <div style={{ width: '100%', height: '6px', backgroundColor: '#e5e7eb', borderRadius: '9999px' }}>
                                                <div style={{ width: `${attachmentUploadPct}%`, height: '100%', backgroundColor: '#3b82f6', borderRadius: '9999px' }} />
                                            </div>
                                        )}
                                    </div>
                                )}
                            </div>
                        </>
                    )}
                </div>
            </div>
            {dealPopup && (
                <div style={{ position: 'fixed', bottom: '1rem', left: '50%', transform: 'translateX(-50%)', backgroundColor: '#ecfccb', color: '#166534', padding: '0.75rem 1rem', borderRadius: '0.75rem', boxShadow: '0 8px 16px rgba(0,0,0,0.12)', display: 'flex', alignItems: 'center', gap: '0.75rem', zIndex: 50 }}>
                    <span style={{ fontWeight: '700' }}>Great Match!</span>
                    <span>{dealPopup.text}</span>
                    <button onClick={() => setDealPopup(null)} style={{ marginLeft: '0.5rem', background: 'transparent', border: 'none', color: '#166534', cursor: 'pointer' }}>
                        <X style={{ width: '1rem', height: '1rem' }} />
                    </button>
                </div>
            )}

            {/* Enhanced Responsive Glassmorphic Call Modal with Fullscreen Support */}
            {callModalOpen && (
                <div
                    ref={callModalRef}
                    onDoubleClick={toggleFullScreen}
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        width: '100vw',
                        height: '100vh',
                        backgroundColor: '#090d16',
                        backgroundImage: 'radial-gradient(circle at 50% 30%, #1e293b 0%, #0f172a 50%, #030712 100%)',
                        zIndex: 99999,
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        padding: isFullScreen || isMobile ? '1rem' : '1.5rem',
                        boxSizing: 'border-box',
                        overflow: 'hidden',
                        color: 'white'
                    }}
                >
                    {/* Top Status & Fullscreen Header */}
                    <div style={{
                        width: '100%',
                        maxWidth: '1200px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        zIndex: 30,
                        backgroundColor: 'rgba(15, 23, 42, 0.65)',
                        backdropFilter: 'blur(16px)',
                        padding: '0.75rem 1.25rem',
                        borderRadius: '1rem',
                        border: '1px solid rgba(255, 255, 255, 0.1)'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <div style={{
                                width: '2.5rem',
                                height: '2.5rem',
                                borderRadius: '50%',
                                background: 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontWeight: '700',
                                fontSize: '1rem',
                                border: '2px solid rgba(255,255,255,0.2)'
                            }}>
                                {name ? name[0] : (activeOther?.name?.[0] || 'U')}
                            </div>
                            <div>
                                <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: '600', color: '#f8fafc' }}>
                                    {name || activeOther?.name || 'CampusCart User'}
                                </h3>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.125rem' }}>
                                    <span style={{
                                        fontSize: '0.75rem',
                                        padding: '0.125rem 0.5rem',
                                        borderRadius: '9999px',
                                        backgroundColor: callAccepted ? 'rgba(34, 197, 94, 0.2)' : 'rgba(234, 179, 8, 0.2)',
                                        color: callAccepted ? '#4ade80' : '#fde047',
                                        fontWeight: '600'
                                    }}>
                                        {callAccepted ? (callEnded ? 'Call Ended' : formatCallTimer(callTimer)) : (receivingCall ? 'Incoming Call...' : 'Calling...')}
                                    </span>
                                    <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                                        {isVideoCall ? '• HD Video' : '• Voice Call'}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Speaking Status Badge */}
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            {(isRemoteSpeaking || isLocalSpeaking) && (
                                <div style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.375rem',
                                    backgroundColor: 'rgba(59, 130, 246, 0.2)',
                                    color: '#60a5fa',
                                    border: '1px solid rgba(59, 130, 246, 0.4)',
                                    padding: '0.375rem 0.75rem',
                                    borderRadius: '9999px',
                                    fontSize: '0.75rem',
                                    fontWeight: '600'
                                }}>
                                    <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#60a5fa', animation: 'pulse 1s infinite' }} />
                                    <span>{isRemoteSpeaking ? `${name || activeOther?.name || 'User'} Speaking` : 'You are Speaking'}</span>
                                </div>
                            )}

                            {/* Fullscreen Button */}
                            <button
                                onClick={toggleFullScreen}
                                style={{
                                    padding: '0.625rem',
                                    borderRadius: '0.75rem',
                                    backgroundColor: isFullScreen ? 'rgba(59, 130, 246, 0.3)' : 'rgba(255, 255, 255, 0.1)',
                                    color: 'white',
                                    border: '1px solid rgba(255, 255, 255, 0.15)',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: 'all 0.2s'
                                }}
                                title={isFullScreen ? "Exit Full Screen Mode" : "Enter Full Screen Mode"}
                            >
                                {isFullScreen ? <Minimize2 size={18} /> : <Maximize2 size={18} />}
                            </button>
                        </div>
                    </div>

                    {/* Center Viewport Container */}
                    <div style={{
                        position: 'relative',
                        flex: 1,
                        width: '100%',
                        maxWidth: '1200px',
                        margin: '1rem 0',
                        borderRadius: isFullScreen ? '0' : '1.5rem',
                        overflow: 'hidden',
                        backgroundColor: '#020617',
                        border: isFullScreen ? 'none' : '1px solid rgba(255, 255, 255, 0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.7)'
                    }}>
                        {/* Video Feed */}
                        {isVideoCall ? (
                            <div style={{ position: 'relative', width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {callAccepted && !callEnded ? (
                                    <video
                                        playsInline
                                        ref={userVideo}
                                        autoPlay
                                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    />
                                ) : (
                                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
                                        <div style={{
                                            position: 'relative',
                                            width: '7rem',
                                            height: '7rem',
                                            borderRadius: '50%',
                                            background: 'linear-gradient(135deg, #3b82f6 0%, #8b5cf6 100%)',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            fontSize: '3rem',
                                            fontWeight: '700',
                                            boxShadow: '0 0 40px rgba(59, 130, 246, 0.5)'
                                        }}>
                                            {name ? name[0] : (activeOther?.name?.[0] || 'U')}
                                            <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: '50%', border: '4px solid rgba(255,255,255,0.3)', animation: 'pulse 1.5s infinite' }} />
                                        </div>
                                        <p style={{ fontSize: '1.125rem', fontWeight: '500', color: '#cbd5e1' }}>
                                            {receivingCall ? `${name} is calling you...` : `Connecting to ${activeOther?.name || 'User'}...`}
                                        </p>
                                    </div>
                                )}

                                {/* PIP Self Video Floating Window */}
                                {stream && (
                                    <div style={{
                                        position: 'absolute',
                                        bottom: isMobile ? '16px' : '24px',
                                        right: isMobile ? '16px' : '24px',
                                        width: isMobile ? '110px' : '180px',
                                        aspectRatio: '4/3',
                                        borderRadius: '1rem',
                                        overflow: 'hidden',
                                        border: isLocalSpeaking ? '3px solid #22c55e' : '2px solid rgba(255,255,255,0.4)',
                                        boxShadow: '0 10px 25px rgba(0,0,0,0.6)',
                                        zIndex: 40,
                                        backgroundColor: '#1e293b',
                                        transition: 'all 0.3s ease'
                                    }}>
                                        <video
                                            playsInline
                                            muted
                                            ref={myVideo}
                                            autoPlay
                                            style={{
                                                width: '100%',
                                                height: '100%',
                                                objectFit: 'cover',
                                                display: isCameraOff ? 'none' : 'block'
                                            }}
                                        />
                                        {isCameraOff && (
                                            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#0f172a', color: '#94a3b8' }}>
                                                <VideoOff size={24} />
                                            </div>
                                        )}
                                        <div style={{ position: 'absolute', bottom: '6px', left: '6px', backgroundColor: 'rgba(0,0,0,0.6)', padding: '2px 6px', borderRadius: '4px', fontSize: '0.65rem', fontWeight: '600' }}>
                                            You
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            /* Voice Call Screen */
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
                                <div style={{ position: 'relative' }}>
                                    <div style={{
                                        position: 'absolute',
                                        top: '-20px',
                                        left: '-20px',
                                        right: '-20px',
                                        bottom: '-20px',
                                        borderRadius: '50%',
                                        background: 'radial-gradient(circle, rgba(59, 130, 246, 0.4) 0%, transparent 70%)',
                                        animation: (isRemoteSpeaking || !callAccepted) ? 'pulse 1.5s infinite' : 'none'
                                    }} />
                                    <div style={{
                                        width: '8rem',
                                        height: '8rem',
                                        borderRadius: '50%',
                                        background: 'linear-gradient(135deg, #1e40af 0%, #3b82f6 100%)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        fontSize: '3.5rem',
                                        fontWeight: '700',
                                        border: '4px solid rgba(255, 255, 255, 0.2)',
                                        boxShadow: '0 0 50px rgba(59, 130, 246, 0.6)'
                                    }}>
                                        {name ? name[0] : (activeOther?.name?.[0] || 'U')}
                                    </div>
                                </div>
                                <div style={{ textAlign: 'center' }}>
                                    <h2 style={{ margin: '0 0 0.5rem 0', fontSize: '1.5rem', fontWeight: '600', color: '#f8fafc' }}>
                                        {name || activeOther?.name || 'CampusCart User'}
                                    </h2>
                                    <p style={{ margin: 0, color: '#94a3b8', fontSize: '0.95rem' }}>
                                        {callAccepted ? (isMuted ? 'Muted' : 'Voice Connected') : (receivingCall ? 'Incoming Voice Call...' : 'Ringing...')}
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Bottom Controls Bar */}
                    <div style={{
                        zIndex: 30,
                        backgroundColor: 'rgba(15, 23, 42, 0.85)',
                        backdropFilter: 'blur(20px)',
                        padding: isMobile ? '0.75rem 1.25rem' : '1rem 2rem',
                        borderRadius: '9999px',
                        border: '1px solid rgba(255, 255, 255, 0.15)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: isMobile ? '1rem' : '1.5rem',
                        boxShadow: '0 20px 40px rgba(0, 0, 0, 0.6)'
                    }}>
                        {/* Mic Button */}
                        <button
                            onClick={toggleMute}
                            style={{
                                padding: isMobile ? '0.875rem' : '1rem',
                                borderRadius: '50%',
                                backgroundColor: isMuted ? '#ef4444' : 'rgba(255, 255, 255, 0.12)',
                                color: 'white',
                                border: '1px solid rgba(255, 255, 255, 0.2)',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'all 0.2s'
                            }}
                            title={isMuted ? "Unmute Microphone" : "Mute Microphone"}
                        >
                            {isMuted ? <MicOff size={22} /> : <Mic size={22} />}
                        </button>

                        {/* Camera Toggle Button */}
                        {isVideoCall && (
                            <button
                                onClick={toggleCamera}
                                style={{
                                    padding: isMobile ? '0.875rem' : '1rem',
                                    borderRadius: '50%',
                                    backgroundColor: isCameraOff ? '#ef4444' : 'rgba(255, 255, 255, 0.12)',
                                    color: 'white',
                                    border: '1px solid rgba(255, 255, 255, 0.2)',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    transition: 'all 0.2s'
                                }}
                                title={isCameraOff ? "Turn Camera On" : "Turn Camera Off"}
                            >
                                {isCameraOff ? <VideoOff size={22} /> : <VideoIcon size={22} />}
                            </button>
                        )}

                        {/* Fullscreen Button in Dock */}
                        <button
                            onClick={toggleFullScreen}
                            style={{
                                padding: isMobile ? '0.875rem' : '1rem',
                                borderRadius: '50%',
                                backgroundColor: isFullScreen ? '#2563eb' : 'rgba(255, 255, 255, 0.12)',
                                color: 'white',
                                border: '1px solid rgba(255, 255, 255, 0.2)',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                transition: 'all 0.2s'
                            }}
                            title={isFullScreen ? "Exit Fullscreen" : "Fullscreen Mode"}
                        >
                            {isFullScreen ? <Minimize2 size={22} /> : <Maximize2 size={22} />}
                        </button>

                        {/* Answer Button (for incoming call) */}
                        {receivingCall && !callAccepted && (
                            <button
                                onClick={answerCall}
                                style={{
                                    backgroundColor: '#22c55e',
                                    color: 'white',
                                    padding: '0.875rem 1.75rem',
                                    borderRadius: '9999px',
                                    border: 'none',
                                    fontWeight: '700',
                                    fontSize: '1rem',
                                    cursor: 'pointer',
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '0.5rem',
                                    boxShadow: '0 0 20px rgba(34, 197, 94, 0.5)'
                                }}
                            >
                                <PhoneCall size={20} />
                                <span>Answer</span>
                            </button>
                        )}

                        {/* End Call Button */}
                        <button
                            onClick={leaveCall}
                            style={{
                                padding: isMobile ? '0.875rem' : '1rem',
                                borderRadius: '50%',
                                backgroundColor: '#ef4444',
                                color: 'white',
                                border: 'none',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                boxShadow: '0 0 20px rgba(239, 68, 68, 0.5)',
                                transition: 'all 0.2s'
                            }}
                            title="End Call"
                        >
                            <PhoneOff size={22} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
