import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Send, Bot, Sparkles, MessageSquare, ChevronRight } from 'lucide-react';
import { useChat } from '../hooks/useChat';
import MessageBubble from './MessageBubble';

interface ChatWindowProps {
  sessionId: string;
  candidateName: string;
}

const STARTER_QUESTIONS = [
  "What are the candidate's strongest technical skills?",
  "Summarise this candidate's work experience.",
  "What is the candidate's educational background?",
  "How many years of experience does the candidate have?",
  "Is this candidate a good fit for a React developer role?",
];

const ChatWindow: React.FC<ChatWindowProps> = ({ sessionId, candidateName }) => {
  const { messages, isLoading, sendMessage } = useChat(sessionId);
  const [inputText, setInputText] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!inputText.trim() || isLoading) return;
    sendMessage(inputText.trim());
    setInputText('');
    if (textareaRef.current) textareaRef.current.style.height = 'auto';
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
    e.target.style.height = 'auto';
    e.target.style.height = `${Math.min(e.target.scrollHeight, 140)}px`;
  };

  const isEmpty = messages.length === 0;

  return (
    <div style={s.container} className="glass-card">
      {/* ── Header ── */}
      <div style={s.header}>
        <div style={s.botAvatarWrap}>
          <div style={s.botAvatar}>
            <Bot size={18} color="var(--accent-secondary)" />
          </div>
          <span style={s.botOnline} />
        </div>
        <div style={s.headerInfo}>
          <span style={s.headerTitle}>Resume Assistant</span>
          <span style={s.headerSub}>
            Analysing <strong style={{ color: 'var(--text-accent)', fontWeight: 600 }}>{candidateName}</strong>
          </span>
        </div>
        <div style={s.headerBadge}>
          <Sparkles size={12} color="var(--accent-primary-light)" />
          <span style={{ fontSize: '0.7rem', color: 'var(--accent-primary-light)', fontWeight: 600 }}>Gemini AI</span>
        </div>
      </div>

      {/* ── Messages ── */}
      <div style={s.messagesArea}>
        <AnimatePresence>
          {isEmpty && (
            <motion.div
              key="empty"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              style={s.emptyState}
            >
              <div style={s.emptyOrb}>
                <MessageSquare size={28} color="var(--accent-primary-light)" />
              </div>
              <h3 style={s.emptyTitle}>Ask anything about the resume</h3>
              <p style={s.emptySub}>
                The assistant is grounded strictly in the uploaded resume — no hallucinations.
              </p>
              <div style={s.starterGrid}>
                {STARTER_QUESTIONS.map((q, i) => (
                  <motion.button
                    key={i}
                    className="btn btn-ghost"
                    style={s.starterBtn}
                    onClick={() => { setInputText(q); textareaRef.current?.focus(); }}
                    id={`starter-q-${i}`}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.06 + 0.2 }}
                    whileHover={{ x: 4 }}
                  >
                    <ChevronRight size={13} style={{ flexShrink: 0, color: 'var(--accent-primary-light)' }} />
                    <span>{q}</span>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div style={s.messageList}>
          {messages.map((msg) => (
            <MessageBubble key={msg.id} message={msg} />
          ))}
          <div ref={bottomRef} />
        </div>
      </div>

      {/* ── Input Area ── */}
      <div style={s.inputArea}>
        <div style={s.inputRow}>
          <textarea
            ref={textareaRef}
            className="input"
            value={inputText}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Ask about skills, experience, education…"
            rows={1}
            disabled={isLoading}
            style={s.textarea}
            id="chat-input"
          />
          <motion.button
            whileHover={{ scale: 1.06 }}
            whileTap={{ scale: 0.94 }}
            className="btn btn-primary"
            onClick={handleSend}
            disabled={!inputText.trim() || isLoading}
            id="chat-send-btn"
            style={s.sendBtn}
          >
            {isLoading
              ? <div className="spinner" style={{ width: 16, height: 16 }} />
              : <Send size={16} />
            }
          </motion.button>
        </div>
        <p style={s.hint}>Enter to send · Shift+Enter for new line</p>
      </div>
    </div>
  );
};

const s: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    minHeight: 0,
    borderRadius: 'var(--radius-xl)',
    overflow: 'hidden',
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
    padding: '16px 20px',
    borderBottom: '1px solid var(--border-subtle)',
    flexShrink: 0,
    background: 'rgba(8,15,30,0.6)',
  },
  botAvatarWrap: { position: 'relative', flexShrink: 0 },
  botAvatar: {
    width: 40, height: 40, borderRadius: '50%',
    background: 'linear-gradient(135deg, rgba(6,182,212,0.2), rgba(8,145,178,0.3))',
    border: '1px solid rgba(6,182,212,0.25)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 0 18px rgba(6,182,212,0.15)',
  },
  botOnline: {
    position: 'absolute', bottom: 0, right: 0,
    width: 10, height: 10, borderRadius: '50%',
    background: 'var(--color-success)',
    border: '2px solid var(--bg-card)',
    boxShadow: '0 0 8px var(--color-success)',
    animation: 'pulse-glow 2s infinite',
  },
  headerInfo: { flex: 1, display: 'flex', flexDirection: 'column', gap: 2 },
  headerTitle: { fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-display)' },
  headerSub: { fontSize: '0.75rem', color: 'var(--text-secondary)' },
  headerBadge: {
    display: 'flex', alignItems: 'center', gap: 5,
    padding: '4px 10px', borderRadius: 'var(--radius-full)',
    background: 'rgba(124,58,237,0.1)', border: '1px solid rgba(124,58,237,0.2)',
    flexShrink: 0,
  },
  messagesArea: {
    flex: 1, overflowY: 'auto', padding: '20px',
    display: 'flex', flexDirection: 'column', minHeight: 0,
  },
  emptyState: {
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    gap: 14, paddingTop: 16, textAlign: 'center',
  },
  emptyOrb: {
    width: 72, height: 72, borderRadius: 22,
    background: 'linear-gradient(135deg, rgba(124,58,237,0.15), rgba(6,182,212,0.1))',
    border: '1px solid rgba(124,58,237,0.2)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 0 30px rgba(124,58,237,0.15)',
  },
  emptyTitle: { fontSize: '1.05rem', fontWeight: 700, margin: 0, fontFamily: 'var(--font-display)' },
  emptySub: { color: 'var(--text-muted)', fontSize: '0.82rem', margin: 0, maxWidth: 360 },
  starterGrid: {
    display: 'flex', flexDirection: 'column', gap: 6,
    width: '100%', maxWidth: 520, marginTop: 6,
  },
  starterBtn: {
    fontSize: '0.8rem', padding: '9px 14px', textAlign: 'left',
    lineHeight: 1.4, fontWeight: 400, justifyContent: 'flex-start',
    gap: 8, border: '1px solid var(--border-subtle)',
    background: 'rgba(255,255,255,0.02)',
    color: 'var(--text-secondary)', borderRadius: 'var(--radius-md)',
  },
  messageList: { display: 'flex', flexDirection: 'column', gap: 14 },
  inputArea: {
    padding: '14px 18px',
    borderTop: '1px solid var(--border-subtle)',
    flexShrink: 0,
    display: 'flex', flexDirection: 'column', gap: 8,
    background: 'rgba(8,15,30,0.7)',
  },
  inputRow: { display: 'flex', gap: 10, alignItems: 'flex-end' },
  textarea: {
    flex: 1, minHeight: 44, maxHeight: 140,
    lineHeight: 1.55, resize: 'none', overflow: 'auto',
    borderRadius: 'var(--radius-md)',
  },
  sendBtn: {
    width: 44, height: 44, padding: 0,
    borderRadius: 'var(--radius-md)', flexShrink: 0, justifyContent: 'center',
  },
  hint: {
    fontSize: '0.65rem', color: 'var(--text-muted)',
    textAlign: 'center', margin: 0, letterSpacing: '0.03em',
  },
};

export default ChatWindow;
