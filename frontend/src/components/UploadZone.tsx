import React, { useCallback, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Upload, FileText, CheckCircle, AlertCircle, X, Sparkles, Brain } from 'lucide-react';
import axios from 'axios';
import { apiUrl } from '../config/api';

interface UploadResponse {
  sessionId: string;
  candidate: string;
  skills: string[];
  message: string;
}

interface UploadZoneProps {
  onSuccess: (sessionId: string, candidateName: string) => void;
}

const UploadZone: React.FC<UploadZoneProps> = ({ onSuccess }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [status, setStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const [uploadData, setUploadData] = useState<UploadResponse | null>(null);
  const [progress, setProgress] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateFile = (file: File): string | null => {
    if (!['application/pdf', 'text/plain'].includes(file.type))
      return 'Only PDF and .txt files are supported.';
    if (file.size > 10 * 1024 * 1024) return 'File must be under 10 MB.';
    return null;
  };

  const handleFile = useCallback((file: File) => {
    const err = validateFile(file);
    if (err) { setErrorMsg(err); setStatus('error'); return; }
    setSelectedFile(file); setStatus('idle'); setErrorMsg('');
  }, []);

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault(); setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  }, [handleFile]);

  const handleUpload = async () => {
    if (!selectedFile) return;
    setStatus('uploading'); setProgress(0);
    const formData = new FormData();
    formData.append('resume', selectedFile);
    try {
      const { data } = await axios.post<UploadResponse>(apiUrl('/api/resume/upload'), formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (e) => setProgress(e.total ? Math.round((e.loaded / e.total) * 100) : 50),
      });
      setStatus('success'); setUploadData(data);
      onSuccess(data.sessionId, data.candidate);
    } catch (err: unknown) {
      const msg = axios.isAxiosError(err) ? err.response?.data?.error ?? err.message : 'Upload failed.';
      setErrorMsg(msg); setStatus('error');
    }
  };

  const reset = () => {
    setSelectedFile(null); setStatus('idle'); setErrorMsg('');
    setUploadData(null); setProgress(0);
    if (inputRef.current) inputRef.current.value = '';
  };

  return (
    <div style={s.page}>
      {/* Hero headline */}
      <motion.div
        style={s.hero}
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div style={s.heroIcon}>
          <motion.div animate={{ y: [0, -6, 0] }} transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}>
            <Brain size={32} color="var(--accent-primary-light)" />
          </motion.div>
        </div>
        <h1 style={s.heroTitle}>
          <span className="gradient-text">AI Resume</span> Intelligence
        </h1>
        <p style={s.heroSub}>
          Upload a candidate's resume and interrogate it with Gemini AI. Get structured, grounded answers — no hallucinations.
        </p>
      </motion.div>

      {/* Upload Card */}
      <motion.div
        style={s.card}
        className="glass-card"
        initial={{ opacity: 0, y: 30, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, delay: 0.1 }}
      >
        {/* Card Header */}
        <div style={s.cardHeader}>
          <div style={s.iconWrap}>
            <FileText size={22} color="var(--accent-primary-light)" />
          </div>
          <div>
            <h2 style={s.cardTitle}>Upload Resume</h2>
            <p style={s.cardSub}>PDF or plain text · Max 10 MB</p>
          </div>
        </div>

        <div style={s.divider} />

        <AnimatePresence mode="wait">
          {/* Success State */}
          {status === 'success' && uploadData ? (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              style={s.successPanel}
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 400, damping: 20, delay: 0.1 }}
                style={s.successIcon}
              >
                <CheckCircle size={40} color="var(--color-success)" />
              </motion.div>
              <h3 style={s.successTitle}>Resume Processed!</h3>
              {uploadData.candidate !== 'Unknown' && (
                <p style={s.successName}>
                  Candidate: <strong style={{ color: 'var(--text-primary)', fontFamily: 'var(--font-display)' }}>{uploadData.candidate}</strong>
                </p>
              )}
              {uploadData.skills?.length > 0 && (
                <div style={s.skillGrid}>
                  {uploadData.skills.slice(0, 10).map((sk, i) => (
                    <motion.span
                      key={i}
                      className="badge badge-skill"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.04 }}
                    >
                      {sk}
                    </motion.span>
                  ))}
                  {uploadData.skills.length > 10 && (
                    <span className="badge badge-inference">+{uploadData.skills.length - 10} more</span>
                  )}
                </div>
              )}
              <motion.p style={s.successHint} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }}>
                <Sparkles size={13} style={{ display: 'inline', marginRight: 5 }} />
                Switching to Chat tab…
              </motion.p>
              <button className="btn btn-ghost" onClick={reset} style={{ marginTop: 4 }}>Upload Another</button>
            </motion.div>
          ) : (
            /* Drop Zone */
            <motion.div key="dropzone" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <div
                onDrop={handleDrop}
                onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onClick={() => !selectedFile && inputRef.current?.click()}
                style={{
                  ...s.dropZone,
                  borderColor: isDragging
                    ? 'var(--accent-primary)'
                    : selectedFile
                    ? 'rgba(124,58,237,0.5)'
                    : 'var(--border-medium)',
                  background: isDragging
                    ? 'rgba(124,58,237,0.08)'
                    : selectedFile
                    ? 'rgba(124,58,237,0.04)'
                    : 'rgba(0,0,0,0.2)',
                  cursor: selectedFile ? 'default' : 'pointer',
                  animation: isDragging ? 'border-glow-pulse 1s ease-in-out infinite' : undefined,
                }}
              >
                {!selectedFile ? (
                  <motion.div style={s.dropInner}>
                    <motion.div
                      style={s.uploadIconWrap}
                      animate={isDragging
                        ? { y: -10, scale: 1.1 }
                        : { y: [0, -4, 0], scale: 1 }}
                      transition={isDragging
                        ? { type: 'spring' }
                        : { duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
                    >
                      <Upload size={36} color={isDragging ? 'var(--accent-primary)' : 'var(--text-muted)'} />
                    </motion.div>
                    <p style={{ ...s.dropText, color: isDragging ? 'var(--accent-primary-light)' : 'var(--text-secondary)' }}>
                      {isDragging ? "Drop it — we'll handle the rest" : 'Drag & drop your resume here'}
                    </p>
                    <p style={s.dropSub}>or <span style={{ color: 'var(--accent-primary-light)', fontWeight: 600 }}>click to browse</span></p>
                    <div style={s.formatBadges}>
                      <span className="badge badge-skill">PDF</span>
                      <span className="badge badge-skill">TXT</span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>· up to 10 MB</span>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    style={s.filePreview}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                  >
                    <div style={s.fileIconWrap}>
                      <FileText size={28} color="var(--accent-primary-light)" />
                    </div>
                    <div style={s.fileInfo}>
                      <span style={s.fileName}>{selectedFile.name}</span>
                      <span style={s.fileSize}>{(selectedFile.size / 1024).toFixed(1)} KB · Ready to upload</span>
                    </div>
                    <button onClick={(e) => { e.stopPropagation(); reset(); }} style={s.removeBtn} title="Remove">
                      <X size={16} />
                    </button>
                  </motion.div>
                )}
                <input ref={inputRef} type="file" accept=".pdf,.txt" onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} style={{ display: 'none' }} id="resume-file-input" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Progress Bar */}
        <AnimatePresence>
          {status === 'uploading' && (
            <motion.div key="progress" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} style={s.progressSection}>
              <div style={s.progressHeader}>
                <span style={s.progressLabel}>
                  <div className="spinner" style={{ width: 14, height: 14, display: 'inline-block', marginRight: 8 }} />
                  Analysing with Gemini AI…
                </span>
                <span style={s.progressPct}>{progress}%</span>
              </div>
              <div style={s.progressTrack}>
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.4 }}
                  style={s.progressFill}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Error Banner */}
        <AnimatePresence>
          {status === 'error' && (
            <motion.div key="error" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} style={s.errorBanner}>
              <AlertCircle size={16} color="var(--color-error)" />
              <span>{errorMsg}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Upload Button */}
        <AnimatePresence>
          {selectedFile && status !== 'uploading' && status !== 'success' && (
            <motion.button
              key="submit"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="btn btn-primary"
              onClick={handleUpload}
              id="upload-submit-btn"
              style={s.submitBtn}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Sparkles size={16} />
              Analyse with AI
            </motion.button>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Feature pills */}
      <motion.div
        style={s.featurePills}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.5 }}
      >
        {['Grounded answers only', 'Tool calling', 'Structured output', 'WebRTC voice'].map((f, i) => (
          <span key={i} style={s.featurePill}>✦ {f}</span>
        ))}
      </motion.div>
    </div>
  );
};

const s: Record<string, React.CSSProperties> = {
  page: { display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '48px 20px 40px', gap: '28px' },
  hero: { textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', maxWidth: '560px' },
  heroIcon: {
    width: 68, height: 68, borderRadius: 20,
    background: 'linear-gradient(135deg, rgba(124,58,237,0.2), rgba(6,182,212,0.15))',
    border: '1px solid rgba(124,58,237,0.3)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 0 40px rgba(124,58,237,0.2)',
  },
  heroTitle: { fontSize: '2rem', fontWeight: 900, letterSpacing: '-0.04em', margin: 0, fontFamily: 'var(--font-display)' },
  heroSub: { color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: 1.6, margin: 0 },
  card: {
    width: '100%', maxWidth: '540px', borderRadius: 'var(--radius-xl)',
    padding: '28px', display: 'flex', flexDirection: 'column', gap: '18px',
  },
  cardHeader: { display: 'flex', alignItems: 'center', gap: '14px' },
  iconWrap: {
    width: 50, height: 50, borderRadius: 14,
    background: 'linear-gradient(135deg, rgba(124,58,237,0.18), rgba(91,33,182,0.25))',
    border: '1px solid rgba(124,58,237,0.25)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
    boxShadow: '0 0 20px rgba(124,58,237,0.15)',
  },
  cardTitle: { fontSize: '1.1rem', fontWeight: 800, margin: 0, fontFamily: 'var(--font-display)' },
  cardSub: { color: 'var(--text-muted)', fontSize: '0.78rem', margin: '3px 0 0' },
  divider: { height: 1, background: 'linear-gradient(90deg, transparent, var(--border-medium), transparent)' },
  dropZone: {
    border: '1.5px dashed',
    borderRadius: 'var(--radius-lg)',
    minHeight: 200,
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    transition: 'all 220ms ease',
  },
  dropInner: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, padding: '32px 20px' },
  uploadIconWrap: {
    width: 72, height: 72, borderRadius: 20,
    background: 'rgba(255,255,255,0.04)',
    border: '1px solid var(--border-subtle)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    marginBottom: 4,
  },
  dropText: { fontWeight: 600, fontSize: '0.95rem', margin: 0, transition: 'color 200ms' },
  dropSub: { color: 'var(--text-muted)', fontSize: '0.82rem', margin: 0 },
  formatBadges: { display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 },
  filePreview: { display: 'flex', alignItems: 'center', gap: 14, width: '100%', padding: '16px 20px' },
  fileIconWrap: {
    width: 50, height: 50, borderRadius: 12, flexShrink: 0,
    background: 'rgba(124,58,237,0.12)', border: '1px solid rgba(124,58,237,0.2)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
  },
  fileInfo: { flex: 1, display: 'flex', flexDirection: 'column', gap: 3, overflow: 'hidden' },
  fileName: { fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' },
  fileSize: { fontSize: '0.73rem', color: 'var(--text-muted)' },
  removeBtn: {
    background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)',
    color: 'var(--color-error)', cursor: 'pointer', padding: 8, borderRadius: 8,
    display: 'flex', transition: 'all 150ms',
  },
  successPanel: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
    padding: '28px 20px', borderRadius: 'var(--radius-lg)',
    background: 'rgba(16,185,129,0.05)', border: '1px solid rgba(16,185,129,0.15)', textAlign: 'center',
  },
  successIcon: {
    width: 72, height: 72, borderRadius: '50%',
    background: 'rgba(16,185,129,0.12)', border: '1px solid rgba(16,185,129,0.2)',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    boxShadow: '0 0 30px rgba(16,185,129,0.2)',
  },
  successTitle: { fontSize: '1.2rem', fontWeight: 800, color: 'var(--color-success)', margin: 0, fontFamily: 'var(--font-display)' },
  successName: { color: 'var(--text-secondary)', fontSize: '0.88rem', margin: 0 },
  successHint: { color: 'var(--text-muted)', fontSize: '0.78rem', margin: '4px 0 0', display: 'flex', alignItems: 'center' },
  skillGrid: { display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center', maxWidth: 420 },
  progressSection: { display: 'flex', flexDirection: 'column', gap: 8 },
  progressHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' },
  progressLabel: { fontSize: '0.82rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center' },
  progressPct: { fontSize: '0.78rem', color: 'var(--accent-primary-light)', fontFamily: 'var(--font-mono)', fontWeight: 600 },
  progressTrack: { height: 6, background: 'rgba(255,255,255,0.06)', borderRadius: 999, overflow: 'hidden' },
  progressFill: {
    height: '100%', borderRadius: 999,
    background: 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
    boxShadow: '0 0 12px var(--glow-primary)',
  },
  errorBanner: {
    display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px',
    borderRadius: 'var(--radius-md)', background: 'rgba(239,68,68,0.08)',
    border: '1px solid rgba(239,68,68,0.2)', color: 'var(--color-error)', fontSize: '0.85rem',
  },
  submitBtn: { width: '100%', justifyContent: 'center', padding: '14px', fontSize: '0.95rem', letterSpacing: '0.02em' },
  featurePills: { display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: 10 },
  featurePill: { fontSize: '0.7rem', color: 'var(--text-muted)', letterSpacing: '0.04em', fontFamily: 'var(--font-mono)' },
};

export default UploadZone;
