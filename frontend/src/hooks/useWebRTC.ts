
import { useState, useRef, useCallback, useEffect } from 'react';
import { io, Socket } from 'socket.io-client';
import { API_BASE_URL } from '../config/api';

// ── Types ────

export type ConnectionState = 'idle' | 'connecting' | 'connected' | 'failed' | 'disconnected';

interface UseWebRTCReturn {
  connectionState: ConnectionState;
  isMuted: boolean;
  startCall: (roomId: string) => Promise<void>;
  mute: () => void;
  unmute: () => void;
  disconnect: () => void;
  remoteStream: MediaStream | null;
}

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

// ── Hook ──

export function useWebRTC(): UseWebRTCReturn {
  const [connectionState, setConnectionState] = useState<ConnectionState>('idle');
  const [isMuted, setIsMuted] = useState(false);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);

  // Refs hold mutable objects that shouldn't trigger re-renders.
  const socketRef = useRef<Socket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const roomIdRef = useRef<string>('');
  const isCallerRef = useRef<boolean>(false); // first to join = caller

  // ── Cleanup ───

  const cleanup = useCallback(() => {
    // Stop all local media tracks.
    localStreamRef.current?.getTracks().forEach((t) => t.stop());
    localStreamRef.current = null;

    // Close the peer connection.
    pcRef.current?.close();
    pcRef.current = null;

    // Disconnect the signaling socket.
    socketRef.current?.disconnect();
    socketRef.current = null;

    setRemoteStream(null);
    setConnectionState('disconnected');
  }, []);

  // Cleanup on component unmount.
  useEffect(() => () => cleanup(), [cleanup]);

  // ── Create Peer Connection ───

  const createPeerConnection = useCallback((): RTCPeerConnection => {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    pc.onicecandidate = ({ candidate }) => {
      if (candidate && socketRef.current) {
        socketRef.current.emit('ice-candidate', {
          candidate: candidate.toJSON(),
          roomId: roomIdRef.current,
        });
      }
    };

    pc.onconnectionstatechange = () => {
      console.log('RTCPeerConnection state:', pc.connectionState);
      switch (pc.connectionState) {
        case 'connecting':
          setConnectionState('connecting');
          break;
        case 'connected':
          setConnectionState('connected');
          break;
        case 'failed':
        case 'disconnected':
        case 'closed':
          setConnectionState('failed');
          break;
      }
    };

    pc.ontrack = (event) => {
      console.log('Remote track received:', event.track.kind);
      if (event.streams?.[0]) {
        setRemoteStream(event.streams[0]);
      }
    };

    return pc;
  }, []);

  // ── Start Call ───

  const startCall = useCallback(
    async (roomId: string) => {
      if (connectionState !== 'idle' && connectionState !== 'disconnected') return;

      setConnectionState('connecting');
      roomIdRef.current = roomId;

      try {
        // 1. Capture local microphone audio.
        const localStream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            sampleRate: 48000,
          },
          video: false,
        });
        localStreamRef.current = localStream;

        // 2. Create RTCPeerConnection.
        const pc = createPeerConnection();
        pcRef.current = pc;

        // 3. Add local audio tracks to the connection.
        localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));

        // 4. Connect to the signaling server.
        const socket = io(`${API_BASE_URL}/webrtc`, {
          transports: ['websocket'],
        });
        socketRef.current = socket;

        // ── Signaling Event Handlers ────

        socket.on('connect', () => {
          console.log('Signaling socket connected:', socket.id);
          socket.emit('join-room', roomId);
        });

        // Room joined — server tells us how many peers are present.
        socket.on('room-joined', async ({ memberCount }: { memberCount: number }) => {
          if (memberCount === 1) {
            // We are the first peer — wait for others to join.
            isCallerRef.current = false;
            console.log('Waiting for another peer to join...');
          } else {
            // A second peer is already here — we create the offer (we are the caller).
            isCallerRef.current = true;
            const offer = await pc.createOffer();
            await pc.setLocalDescription(offer);
            socket.emit('offer', { offer, roomId });
            console.log('Offer sent.');
          }
        });

        // Another peer joined — they'll send us an offer.
        socket.on('peer-joined', async () => {
          if (!isCallerRef.current) {
            // We are now the callee — wait for their offer.
            console.log('New peer joined. Waiting for offer...');
          }
        });

        // Received an offer — set remote description and send answer.
        socket.on('offer', async ({ offer }: { offer: RTCSessionDescriptionInit }) => {
          console.log('Offer received. Sending answer...');
          await pc.setRemoteDescription(new RTCSessionDescription(offer));
          const answer = await pc.createAnswer();
          await pc.setLocalDescription(answer);
          socket.emit('answer', { answer, roomId });
        });

        // Received an answer — set remote description to complete handshake.
        socket.on('answer', async ({ answer }: { answer: RTCSessionDescriptionInit }) => {
          console.log('Answer received. Completing handshake...');
          await pc.setRemoteDescription(new RTCSessionDescription(answer));
        });

        // Received an ICE candidate — add it to our peer connection.
        socket.on('ice-candidate', async ({ candidate }: { candidate: RTCIceCandidateInit }) => {
          try {
            await pc.addIceCandidate(new RTCIceCandidate(candidate));
          } catch (err) {
            console.warn('Error adding ICE candidate:', err);
          }
        });

        // Remote peer disconnected — update UI state.
        socket.on('peer-left', () => {
          console.log('Remote peer disconnected.');
          setConnectionState('disconnected');
          setRemoteStream(null);
        });

        socket.on('disconnect', () => {
          console.log('Signaling socket disconnected.');
        });

        socket.on('connect_error', (err) => {
          console.error('Signaling connection error:', err.message);
          setConnectionState('failed');
        });
      } catch (err) {
        console.error('Failed to start call:', err);
        setConnectionState('failed');
        cleanup();
      }
    },
    [connectionState, createPeerConnection, cleanup]
  );

  // ── Mute / Unmute ───

  const mute = useCallback(() => {
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = false;
    });
    setIsMuted(true);
  }, []);

  const unmute = useCallback(() => {
    localStreamRef.current?.getAudioTracks().forEach((t) => {
      t.enabled = true;
    });
    setIsMuted(false);
  }, []);

  // ── Disconnect ───

  const disconnect = useCallback(() => {
    cleanup();
    setConnectionState('idle');
  }, [cleanup]);

  return {
    connectionState,
    isMuted,
    startCall,
    mute,
    unmute,
    disconnect,
    remoteStream,
  };
}
