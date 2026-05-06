import React from 'react';
import { AgentResponse } from '../hooks/useChat';
import { motion } from 'framer-motion';
import { Target, Tag, AlertTriangle } from 'lucide-react';

interface MetadataPanelProps {
  data: AgentResponse;
}

const MetadataPanel: React.FC<MetadataPanelProps> = ({ data }) => {
  const pct = Math.round(data.confidence * 100);

  const confidenceColor =
    data.confidence >= 0.8
      ? 'var(--color-success)'
      : data.confidence >= 0.5
      ? 'var(--color-warning)'
      : 'var(--color-error)';

  const confidenceGlow =
    data.confidence >= 0.8
      ? 'var(--glow-success)'
      : data.confidence >= 0.5
      ? 'rgba(245,158,11,0.3)'
      : 'var(--glow-error)';

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay: 0.18 }}
      style={s.panel}
    >
      {/* Confidence */}
      <div style={s.row}>
        <div style={s.labelGroup}>
          <Target size={12} color={confidenceColor} />
          <span style={s.label}>Confidence</span>
        </div>
        <div style={s.barWrap}>
          <div style={s.barTrack}>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${pct}%` }}
              transition={{ duration: 0.7, delay: 0.25, ease: 'easeOut' }}
              style={{
                ...s.barFill,
                background: `linear-gradient(90deg, ${confidenceColor}, ${confidenceColor}cc)`,
                boxShadow: `0 0 10px ${confidenceGlow}`,
              }}
            />
          </div>
          <span style={{ ...s.pct, color: confidenceColor }}>{pct}%</span>
        </div>
      </div>

      {/* Source */}
      <div style={s.row}>
        <div style={s.labelGroup}>
          <Tag size={12} color="var(--text-muted)" />
          <span style={s.label}>Source</span>
        </div>
        <span className={`badge badge-${data.source}`}>
          {data.source === 'resume' ? '📄 Resume' : '🔍 Inference'}
        </span>
      </div>

      {/* Missing Data */}
      {data.missing_data.length > 0 && (
        <div style={s.missingSection}>
          <div style={s.labelGroup}>
            <AlertTriangle size={12} color="var(--color-warning)" />
            <span style={{ ...s.label, color: 'var(--color-warning)' }}>Not in resume</span>
          </div>
          <div style={s.pillRow}>
            {data.missing_data.map((item, i) => (
              <motion.span
                key={i}
                className="badge badge-missing"
                initial={{ opacity: 0, scale: 0.85 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
              >
                {item}
              </motion.span>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  );
};

const s: Record<string, React.CSSProperties> = {
  panel: {
    marginTop: 10,
    padding: '12px 14px',
    borderRadius: 12,
    background: 'rgba(0,0,0,0.3)',
    border: '1px solid rgba(255,255,255,0.06)',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    backdropFilter: 'blur(8px)',
  },
  row: {
    display: 'flex',
    alignItems: 'center',
    gap: 10,
  },
  labelGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    minWidth: 100,
    flexShrink: 0,
  },
  label: {
    fontSize: '0.68rem',
    color: 'var(--text-muted)',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.06em',
  },
  barWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  barTrack: {
    flex: 1,
    height: 5,
    background: 'rgba(255,255,255,0.07)',
    borderRadius: 999,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 999,
    transition: 'width 0.6s ease',
  },
  pct: {
    fontSize: '0.76rem',
    fontWeight: 700,
    fontFamily: 'var(--font-mono)',
    minWidth: 32,
    textAlign: 'right',
  },
  missingSection: {
    display: 'flex',
    flexDirection: 'column',
    gap: 7,
  },
  pillRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: 5,
  },
};

export default MetadataPanel;
