import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, PhoneOff, Radio, Wifi, WifiOff, AlertCircle, Volume2 } from 'lucide-react';
import { useWebRTC } from '../hooks/useWebRTC';

const DEFAULT_ROOM = 'resume-assistant-room';

const VoiceRoom: React.FC = () => {
  const { connectionState, isMuted, startCall, mute, unmute, disconnect, remoteStream } = useWebRTC();
  const [roomId, setRoomId] = useState(DEFAULT_ROOM);
  const audioRef = useRef<HTMLAudioElement>(null);

  useEffect(() => {
    if (audioRef.current && remoteStream) {
      audioRef.current.srcObject = remoteStream;
      audioRef.current.play().catch((e) => console.warn('Audio play error:', e));
    }
  }, [remoteStream]);

  const isConnected  = connectionState === 'connected';
  const isConnecting = connectionState === 'connecting';

  const stateMap: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
    idle:         { label: 'Not connected',        color: 'var(--text-muted)',      icon: <WifiOff size={15} /> },
    connecting:   { label: 'Connecting…',          color: 'var(--color-warning)',   icon: <Wifi size={15} /> },
    connected:    { label: 'Audio stream active',  color: 'var(--color-success)',   icon: <Wifi size={15} /> },
    failed:       { label: 'Connection failed',    color: 'var(--color-error)',     icon: <AlertCircle size={15} /> },
    disconnected: { label: 'Disconnected',         color: 'var(--text-muted)',      icon: <WifiOff size={15} /> },
  };
  const curr = stateMap[connectionState] ?? stateMap['idle'];

  // Bar heights: 20 bars animated when connected
  const barCount = 20;

  return (
    <div style={s.page}>
      <motion.div
        style={s.card}
        className="glass-card"
        initial={{ opacity: 0, y: 28, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45 }}
      >
        {/* Header */}
        <div style={s.cardHeader}>
          <div style={s.iconWrap}>
            <Radio size={22} color="var(--accent-secondary)" />
          </div>
          <div>
            <h2 style={s.cardTitle} className="gradient-text">WebRTC Voice Channel</h2>
            <p style={s.cardSub}>P2P browser-to-browser audio · No STT / TTS</p>
          </div>
        </div>

        <div style={s.divider} />

        {/* Info box */}
        <div style={s.infoBox}>
          <p style={s.infoText}>
            💡 Open <strong style={{ color: 'var(--text-cyan)' }}>two browser tabs</strong> and join the same Room ID to establish a direct P2P audio connection. The server only handles signaling — audio flows directly between browsers.
          </p>
        </div>

        {/* Room ID */}
        <div style={s.field}>
          <label style={s.fieldLabel} htmlFor="room-id-input">Room ID</label>
          <input
            id="room-id-input"
            className="input"
            value={roomId}
            onChange={(e) => setRoomId(e.target.value)}
            disabled={isConnecting || isConnected}
            placeholder="Enter a room name…"
          />
        </div>

        {/* Status */}
        <div style={{ ...s.statusRow, color: curr.color }}>
          <motion.div
            style={{
              ...s.statusDot,
              background: curr.color,
              boxShadow: isConnected ? `0 0 12px ${curr.color}` : 'none',
            }}
            animate={isConnected ? { scale: [1, 1.3, 1] } : {}}
            transition={{ duration: 1.5, repeat: Infinity }}
          />
          <span style={s.statusText}>{curr.icon}{curr.label}</span>
        </div>

        {/* Audio Visualiser Orb */}
        <AnimatePresence>
          {isConnected && (
            <motion.div
              key="viz"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              style={s.vizWrap}
            >
              {/* Central orb */}
              <div style={s.orbCenter}>
                <motion.div
                  style={{ ...s.orbCore, opacity: isMuted ? 0.3 : 1 }}
                  animate={isMuted ? {} : {
                    boxShadow: [
                      '0 0 20px rgba(6,182,212,0.4), 0 0 60px rgba(124,58,237,0.2)',
                      '0 0 40px rgba(6,182,212,0.7), 0 0 100px rgba(124,58,237,0.4)',
                      '0 0 20px rgba(6,182,212,0.4), 0 0 60px rgba(124,58,237,0.2)',
                    ],
                    scale: [1, 1.08, 1],
                  }}
                  transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
                >
                  {isMuted ? <MicOff size={24} color="var(--text-muted)" /> : <Volume2 size={24} color="var(--accent-secondary)" />}
                </motion.div>
              </div>
              {/* Bar visualiser */}
              <div style={s.bars}>
                {Array.from({ length: barCount }).map((_, i) => (
                  <motion.div
                    key={i}
                    style={s.bar}
                    animate={isMuted
                      ? { height: 3, background: 'var(--border-subtle)' }
                      : {
                          height: [3, Math.random() * 38 + 6, 3],
                          background: [`hsl(${258 + i * 5},70%,60%)`, `hsl(${178 + i * 4},80%,55%)`, `hsl(${258 + i * 5},70%,60%)`],
                        }
                    }
                    transition={{
                      duration: 0.5 + Math.random() * 0.4,
                      repeat: Infinity,
                      delay: i * 0.04,
                      ease: 'easeInOut',
                    }}
                  />
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Controls */}
        <div style={s.controls}>
          {(connectionState === 'idle' || connectionState === 'disconnected' || connectionState === 'failed') && (
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              className="btn btn-primary"
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => startCall(roomId)}
              id="start-audio-btn"
              disabled={!roomId.trim()}
            >
              <Radio size={16} /> Start Audio Connection
            </motion.button>
          )}

          {isConnecting && (
            <div className="btn btn-secondary" style={{ flex: 1, justifyContent: 'center' }}>
              <div className="spinner" style={{ width: 16, height: 16 }} />
              Connecting…
            </div>
          )}

          {isConnected && (
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              className={isMuted ? 'btn btn-success' : 'btn btn-secondary'}
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={isMuted ? unmute : mute}
              id="mute-btn"
            >
              {isMuted ? <><Mic size={16} /> Unmute</> : <><MicOff size={16} /> Mute</>}
            </motion.button>
          )}

          {(isConnected || isConnecting) && (
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
              className="btn btn-danger"
              style={{ justifyContent: 'center' }}
              onClick={disconnect}
              id="disconnect-btn"
            >
              <PhoneOff size={16} /> Disconnect
            </motion.button>
          )}
        </div>

        {/* Remote stream badge */}
        <AnimatePresence>
          {remoteStream && (
            <motion.div
              initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              style={s.remoteBadge}
            >
              <span style={s.remoteDot} />
              <span style={{ fontSize: '0.78rem', color: 'var(--color-success)', fontWeight: 600 }}>
                Remote audio stream active
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <audio ref={audioRef} autoPlay playsInline style={{ display: 'none' }} />
      </motion.div>
    </div>
  );
};

const s: Record<string, React.CSSProperties> = {
  page: { display: 'flex', justifyContent: 'center', alignItems: 'flex-start', padding: '48px 20px' },
  card: {
    width: '100%', maxWidth: 520, borderRadius: 'var(--radius-xl)',
    padding: '28px', display: 'flex', flexDirection: 'column', gap: 20,
  },
  cardHeader: { display: 'flex', alignItems: 'center', gap: 14 },
  iconWrap: {
    width: 52, height: 52, borderRadius: 16, flexShrink: 0,
    background: 'linear-gradient(135deg, rgba(6,182,212,0.15), rgba(8,145,178,0.25))',
    border: '1px solid rgba(6,182,212,0.25)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 0 24px rgba(6,182,212,0.15)',
  },
  cardTitle: { fontSize: '1.2rem', fontWeight: 800, margin: 0, fontFamily: 'var(--font-display)' },
  cardSub: { color: 'var(--text-muted)', fontSize: '0.78rem', margin: '3px 0 0' },
  divider: { height: 1, background: 'linear-gradient(90deg, transparent, var(--border-medium), transparent)' },
  infoBox: {
    padding: '14px 16px', borderRadius: 'var(--radius-md)',
    background: 'rgba(6,182,212,0.06)', border: '1px solid rgba(6,182,212,0.14)',
  },
  infoText: { margin: 0, fontSize: '0.82rem', color: 'var(--text-secondary)', lineHeight: 1.65 },
  field: { display: 'flex', flexDirection: 'column', gap: 6 },
  fieldLabel: {
    fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-secondary)',
    textTransform: 'uppercase', letterSpacing: '0.06em',
  },
  statusRow: {
    display: 'flex', alignItems: 'center', gap: 10,
    padding: '10px 14px', borderRadius: 'var(--radius-md)',
    background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-subtle)',
  },
  statusDot: {
    width: 10, height: 10, borderRadius: '50%', flexShrink: 0,
    transition: 'background 300ms, box-shadow 300ms',
  },
  statusText: {
    display: 'flex', alignItems: 'center', gap: 7,
    fontSize: '0.85rem', fontWeight: 600,
  },
  vizWrap: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16,
    padding: '16px 8px', borderRadius: 'var(--radius-lg)',
    background: 'rgba(0,0,0,0.2)', border: '1px solid var(--border-subtle)',
    overflow: 'hidden',
  },
  orbCenter: { display: 'flex', justifyContent: 'center' },
  orbCore: {
    width: 80, height: 80, borderRadius: '50%',
    background: 'linear-gradient(135deg, rgba(124,58,237,0.3), rgba(6,182,212,0.4))',
    border: '1.5px solid rgba(6,182,212,0.3)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'opacity 300ms',
  },
  bars: {
    display: 'flex', alignItems: 'flex-end', gap: 4,
    height: 50, padding: '0 4px', width: '100%', justifyContent: 'center',
  },
  bar: { width: 8, borderRadius: 4, flexShrink: 0 },
  controls: { display: 'flex', gap: 10, flexWrap: 'wrap' },
  remoteBadge: {
    display: 'flex', alignItems: 'center', gap: 8,
    padding: '8px 14px', borderRadius: 'var(--radius-md)',
    background: 'rgba(16,185,129,0.08)', border: '1px solid rgba(16,185,129,0.18)',
  },
  remoteDot: {
    display: 'inline-block', width: 8, height: 8, borderRadius: '50%',
    background: 'var(--color-success)', boxShadow: '0 0 8px var(--color-success)',
  },
};

export default VoiceRoom;
