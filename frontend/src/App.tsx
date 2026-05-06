
import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FileText, MessageSquare, Radio, Cpu, Github, Zap } from 'lucide-react';
import UploadZone from './components/UploadZone';
import ChatWindow from './components/ChatWindow';
import VoiceRoom from './components/VoiceRoom';
import './styles/global.css';

type Tab = 'upload' | 'chat' | 'voice';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>('upload');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [candidateName, setCandidateName] = useState<string>('');

  const handleUploadSuccess = (sid: string, name: string) => {
    setSessionId(sid);
    setCandidateName(name || 'Candidate');
    setActiveTab('chat');
  };

  const tabs: { id: Tab; label: string; icon: React.ReactNode; locked?: boolean }[] = [
    { id: 'upload', label: 'Upload', icon: <FileText size={15} /> },
    { id: 'chat',   label: 'Chat',   icon: <MessageSquare size={15} />, locked: !sessionId },
    { id: 'voice',  label: 'Voice',  icon: <Radio size={15} /> },
  ];

  return (
    <div style={styles.app}>
      {/* ── Decorative Orbs ── */}
      <div style={styles.orb1} aria-hidden />
      <div style={styles.orb2} aria-hidden />

      {/* ── Header ── */}
      <header style={styles.header} className="glass">
        <div style={styles.headerInner}>

          {/* Brand */}
          <motion.div
            style={styles.brand}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div style={styles.brandIcon} className="pulse">
              <Cpu size={20} color="var(--accent-primary-light)" />
            </div>
            <div>
              <div style={styles.brandName}>
                <span className="gradient-text">Resume</span>
                <span style={{ color: 'var(--text-primary)' }}> Assistant</span>
              </div>
              <div style={styles.brandTag}>
                <Zap size={9} style={{ display: 'inline' }} /> Powered by Gemini 2.5 Flash · WebRTC P2P
              </div>
            </div>
          </motion.div>

          {/* Tab Navigation */}
          <nav style={styles.nav} role="tablist">
            {tabs.map((tab, idx) => (
              <motion.button
                key={tab.id}
                id={`tab-${tab.id}`}
                role="tab"
                aria-selected={activeTab === tab.id}
                onClick={() => !tab.locked && setActiveTab(tab.id)}
                disabled={tab.locked}
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.08 + 0.2 }}
                style={{
                  ...styles.tabBtn,
                  ...(activeTab === tab.id ? styles.tabBtnActive : {}),
                  ...(tab.locked ? styles.tabBtnLocked : {}),
                }}
                title={tab.locked ? 'Upload a resume first' : undefined}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.locked && <span style={styles.lockDot} title="Requires resume" />}
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="tab-indicator"
                    style={styles.tabIndicator}
                    transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                  />
                )}
              </motion.button>
            ))}
          </nav>

          {/* Session Status */}
          <motion.div
            style={styles.headerRight}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
          >
            <AnimatePresence mode="wait">
              {sessionId ? (
                <motion.div
                  key="active"
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.85 }}
                  style={styles.sessionBadge}
                >
                  <span style={styles.sessionDot} />
                  <span style={{ fontSize: '0.72rem', color: 'var(--color-success)', fontWeight: 600 }}>
                    {candidateName}
                  </span>
                </motion.div>
              ) : (
                <motion.span
                  key="idle"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  style={{ fontSize: '0.72rem', color: 'var(--text-muted)', letterSpacing: '0.02em' }}
                >
                  No resume loaded
                </motion.span>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </header>

      {/* ── Main Content ── */}
      <main style={styles.main}>
        <AnimatePresence mode="wait">
          {activeTab === 'upload' && (
            <motion.div
              key="upload"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              style={styles.tabContent}
            >
              <UploadZone onSuccess={handleUploadSuccess} />
            </motion.div>
          )}

          {activeTab === 'chat' && sessionId && (
            <motion.div
              key="chat"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              style={styles.chatContent}
            >
              <ChatWindow sessionId={sessionId} candidateName={candidateName} />
            </motion.div>
          )}

          {activeTab === 'voice' && (
            <motion.div
              key="voice"
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -16 }}
              transition={{ duration: 0.3, ease: 'easeOut' }}
              style={styles.tabContent}
            >
              <VoiceRoom />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* ── Footer ── */}
      <footer style={styles.footer}>
        <div style={styles.footerInner}>
          <span style={styles.footerText}>
            Intelligent Resume Assistant · Gemini Structured Outputs · WebRTC P2P · Socket.io
          </span>
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            style={styles.footerLink}
            aria-label="GitHub"
          >
            <Github size={15} />
          </a>
        </div>
      </footer>
    </div>
  );
};

const styles: Record<string, React.CSSProperties> = {
  app: {
    display: 'flex',
    flexDirection: 'column',
    minHeight: '100vh',
    position: 'relative',
    isolation: 'isolate',
  },
  /* Decorative glowing blobs */
  orb1: {
    position: 'fixed',
    top: '-20vh',
    left: '-10vw',
    width: '60vw',
    height: '60vw',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(124,58,237,0.09) 0%, transparent 65%)',
    pointerEvents: 'none',
    zIndex: 0,
  },
  orb2: {
    position: 'fixed',
    bottom: '-20vh',
    right: '-10vw',
    width: '50vw',
    height: '50vw',
    borderRadius: '50%',
    background: 'radial-gradient(circle, rgba(6,182,212,0.07) 0%, transparent 65%)',
    pointerEvents: 'none',
    zIndex: 0,
  },
  header: {
    position: 'sticky',
    top: 0,
    zIndex: 100,
    borderBottom: '1px solid var(--border-subtle)',
    boxShadow: '0 4px 30px rgba(0,0,0,0.4)',
  },
  headerInner: {
    maxWidth: '1280px',
    margin: '0 auto',
    padding: '0 28px',
    height: '62px',
    display: 'flex',
    alignItems: 'center',
    gap: '20px',
  },
  brand: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    flexShrink: 0,
  },
  brandIcon: {
    width: '38px',
    height: '38px',
    borderRadius: '10px',
    background: 'linear-gradient(135deg, rgba(124,58,237,0.2), rgba(91,33,182,0.3))',
    border: '1px solid rgba(124,58,237,0.3)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0 0 20px rgba(124,58,237,0.2)',
  },
  brandName: {
    fontSize: '1rem',
    fontWeight: 800,
    fontFamily: 'var(--font-display)',
    letterSpacing: '-0.02em',
    lineHeight: 1,
  },
  brandTag: {
    fontSize: '0.58rem',
    color: 'var(--text-muted)',
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    marginTop: '4px',
    fontFamily: 'var(--font-mono)',
  },
  nav: {
    display: 'flex',
    gap: '2px',
    flex: 1,
    justifyContent: 'center',
    background: 'rgba(0,0,0,0.2)',
    padding: '4px',
    borderRadius: '14px',
    border: '1px solid var(--border-subtle)',
    maxWidth: '340px',
    margin: '0 auto',
  },
  tabBtn: {
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    padding: '7px 18px',
    borderRadius: '10px',
    background: 'transparent',
    border: 'none',
    color: 'var(--text-muted)',
    fontSize: '0.82rem',
    fontWeight: 500,
    cursor: 'pointer',
    transition: 'all var(--t-fast)',
    fontFamily: 'var(--font-sans)',
    flex: 1,
    justifyContent: 'center',
    letterSpacing: '0.01em',
    whiteSpace: 'nowrap',
  },
  tabBtnActive: {
    color: 'var(--text-primary)',
    background: 'rgba(124,58,237,0.18)',
    fontWeight: 600,
  },
  tabBtnLocked: {
    opacity: 0.3,
    cursor: 'not-allowed',
  },
  tabIndicator: {
    position: 'absolute',
    inset: 0,
    borderRadius: '10px',
    background: 'linear-gradient(135deg, rgba(124,58,237,0.25), rgba(6,182,212,0.15))',
    border: '1px solid rgba(124,58,237,0.3)',
    zIndex: -1,
  },
  lockDot: {
    display: 'inline-block',
    width: '5px',
    height: '5px',
    borderRadius: '50%',
    background: 'var(--text-muted)',
    marginLeft: '2px',
  },
  headerRight: {
    flexShrink: 0,
    marginLeft: 'auto',
  },
  sessionBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    padding: '5px 12px',
    borderRadius: 'var(--radius-full)',
    background: 'rgba(16,185,129,0.1)',
    border: '1px solid rgba(16,185,129,0.25)',
    maxWidth: '160px',
    overflow: 'hidden',
  },
  sessionDot: {
    width: '7px',
    height: '7px',
    minWidth: '7px',
    borderRadius: '50%',
    background: 'var(--color-success)',
    boxShadow: '0 0 8px var(--color-success)',
    animation: 'pulse-glow 2s ease-in-out infinite',
  },
  main: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    position: 'relative',
    zIndex: 1,
  },
  tabContent: {
    flex: 1,
  },
  chatContent: {
    flex: 1,
    maxWidth: '960px',
    width: '100%',
    margin: '28px auto',
    padding: '0 28px',
    display: 'flex',
    flexDirection: 'column',
    height: 'calc(100vh - 62px - 56px - 56px)',
  },
  footer: {
    borderTop: '1px solid var(--border-subtle)',
    background: 'rgba(3,7,18,0.6)',
    backdropFilter: 'blur(12px)',
    flexShrink: 0,
  },
  footerInner: {
    maxWidth: '1280px',
    margin: '0 auto',
    padding: '14px 28px',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    gap: '16px',
  },
  footerText: {
    color: 'var(--text-muted)',
    fontSize: '0.72rem',
    letterSpacing: '0.03em',
    fontFamily: 'var(--font-mono)',
  },
  footerLink: {
    color: 'var(--text-muted)',
    display: 'flex',
    alignItems: 'center',
    transition: 'color var(--t-fast)',
  },
};

export default App;
