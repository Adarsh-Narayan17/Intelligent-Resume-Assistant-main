import React from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Bot, User } from 'lucide-react';
import { ChatMessage } from '../hooks/useChat';
import MetadataPanel from './MetadataPanel';

interface MessageBubbleProps {
  message: ChatMessage;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({ message }) => {
  const isUser = message.role === 'user';

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.3, ease: [0.25, 0.46, 0.45, 0.94] }}
      style={{ ...s.wrapper, flexDirection: isUser ? 'row-reverse' : 'row' }}
    >
      {/* Avatar */}
      <div style={{ ...s.avatar, ...(isUser ? s.userAvatar : s.botAvatar) }}>
        {isUser
          ? <User size={15} color="var(--accent-primary-light)" />
          : <Bot size={15} color="var(--accent-secondary)" />
        }
      </div>
      <div style={{
        ...s.bubble,
        ...(isUser ? s.userBubble : s.botBubble),
        maxWidth: isUser ? '72%' : '82%',
      }}>
        {message.isLoading && (
          <div style={s.typingRow}>
            <span className="typing-dot" />
            <span className="typing-dot" />
            <span className="typing-dot" />
          </div>
        )}
        {message.error && (
          <div style={s.errorRow}>
            <AlertCircle size={14} color="var(--color-error)" />
            <span style={{ fontSize: '0.85rem' }}>{message.error}</span>
          </div>
        )}
        {!message.isLoading && !message.error && (
          <>
            <p style={{ ...s.text, textAlign: isUser ? 'right' : 'left' }}>
              {message.content}
            </p>
            {!isUser && message.agentData && (
              <MetadataPanel data={message.agentData} />
            )}
          </>
        )}
        <span style={{ ...s.timestamp, textAlign: isUser ? 'right' : 'left' }}>
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </motion.div>
  );
};

const s: Record<string, React.CSSProperties> = {
  wrapper: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: 10,
    padding: '2px 0',
  },
  avatar: {
    width: 32, height: 32,
    borderRadius: '50%',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
    border: '1px solid rgba(255,255,255,0.08)',
  },
  userAvatar: {
    background: 'linear-gradient(135deg, rgba(124,58,237,0.35), rgba(91,33,182,0.5))',
    boxShadow: '0 0 14px rgba(124,58,237,0.2)',
  },
  botAvatar: {
    background: 'linear-gradient(135deg, rgba(6,182,212,0.2), rgba(8,145,178,0.3))',
    boxShadow: '0 0 14px rgba(6,182,212,0.15)',
  },
  bubble: {
    borderRadius: 16,
    padding: '12px 16px',
    display: 'flex',
    flexDirection: 'column',
    gap: 5,
    position: 'relative',
  },
  userBubble: {
    background: 'linear-gradient(135deg, rgba(124,58,237,0.4) 0%, rgba(91,33,182,0.5) 100%)',
    border: '1px solid rgba(124,58,237,0.35)',
    borderBottomRightRadius: 4,
    boxShadow: '0 4px 20px rgba(124,58,237,0.15), inset 0 1px 0 rgba(255,255,255,0.08)',
  },
  botBubble: {
    background: 'linear-gradient(135deg, rgba(13,21,38,0.95) 0%, rgba(8,15,30,0.98) 100%)',
    backdropFilter: 'blur(16px)',
    border: '1px solid var(--border-medium)',
    borderBottomLeftRadius: 4,
    boxShadow: '0 4px 16px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.05)',
  },
  text: {
    fontSize: '0.9rem',
    lineHeight: 1.65,
    color: 'var(--text-primary)',
    margin: 0,
    whiteSpace: 'pre-wrap',
    wordBreak: 'break-word',
  },
  typingRow: {
    display: 'flex', alignItems: 'center', gap: 6, padding: '4px 0',
  },
  errorRow: {
    display: 'flex', alignItems: 'center', gap: 8,
    color: 'var(--color-error)', fontSize: '0.85rem',
  },
  timestamp: {
    fontSize: '0.64rem',
    color: 'var(--text-muted)',
    marginTop: 2,
    letterSpacing: '0.03em',
    fontFamily: 'var(--font-mono)',
  },
};

export default MessageBubble;
