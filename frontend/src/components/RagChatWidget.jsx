import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, ExternalLink, FileText, Mic, MicOff, Package, Paperclip, RotateCcw, Send, Sparkles, X } from 'lucide-react';
import { chatApi } from '../api/client';
import { useApp } from '../context/AppContext';
import { isVoiceSupported, startVoiceSearch } from '../utils/voiceSearch';

function readAttachmentFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('No file selected.'));
    if (file.size > 6 * 1024 * 1024) {
      return reject(new Error('File is too large (max 6MB).'));
    }
    if (file.type?.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxSide = 380;
          const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve({
            name: file.name || 'pasted-image.jpg',
            type: 'IMAGE',
            base64: canvas.toDataURL('image/jpeg', 0.82),
          });
        };
        img.onerror = () => reject(new Error('Could not load image file.'));
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
      return;
    }

    const isPdf = file.type === 'application/pdf' || file.name?.toLowerCase().endsWith('.pdf');
    const isText = file.type?.startsWith('text/') || /\.(txt|csv|md)$/i.test(file.name || '');
    if (!isPdf && !isText) {
      return reject(new Error('Please attach an Image (JPG/PNG/WEBP), PDF, or TXT file.'));
    }

    const reader = new FileReader();
    reader.onload = () => {
      resolve({
        name: file.name,
        type: isPdf ? 'PDF' : 'TEXT',
        base64: reader.result,
      });
    };
    reader.onerror = () => reject(new Error('Failed to read document.'));
    reader.readAsDataURL(file);
  });
}

export default function RagChatWidget() {
  const { user, language, t, showToast } = useApp();
  const [open, setOpen] = useState(false);
  const [statusInfo, setStatusInfo] = useState(null);
  const [userMessages, setUserMessages] = useState([]);
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState(null); // { name, type: 'IMAGE'|'PDF'|'TEXT', base64 }
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const fileRef = useRef(null);
  const bottomRef = useRef(null);

  const welcomeMessage = useMemo(
    () => ({
      id: 'welcome',
      role: 'assistant',
      content: t('aiWelcome'),
      sources: [],
    }),
    [t]
  );

  const messages = useMemo(() => [welcomeMessage, ...userMessages], [welcomeMessage, userMessages]);

  const quickPrompts = useMemo(
    () => [t('aiQuick1'), t('aiQuick2'), t('aiQuick3'), t('aiQuick4')],
    [t]
  );

  useEffect(() => {
    if (open && !statusInfo) {
      chatApi.status().then(setStatusInfo).catch(() => {});
    }
  }, [open, statusInfo]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open, loading]);

  const handleFileAttach = async (file) => {
    try {
      const parsed = await readAttachmentFile(file);
      setAttachment(parsed);
    } catch (err) {
      if (showToast) showToast(err.message, 'error');
    }
  };

  useEffect(() => {
    if (!open) return undefined;
    const onPaste = (e) => {
      const items = e.clipboardData?.items || [];
      for (const item of items) {
        if (item.type?.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) {
            e.preventDefault();
            handleFileAttach(f);
            return;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [open]);

  const sendMessage = async (textOverride) => {
    const rawText = (typeof textOverride === 'string' ? textOverride : input).trim();
    const activeAttachment = typeof textOverride === 'string' ? null : attachment;
    if ((!rawText && !activeAttachment) || loading) return;

    const trimmed =
      rawText ||
      (activeAttachment?.type === 'IMAGE'
        ? 'Find matching products for this photo'
        : `Summarize ${activeAttachment?.name || 'this document'} and match products`);

    const userMsg = {
      id: `u_${Date.now()}`,
      role: 'user',
      content: trimmed,
      attachment: activeAttachment,
    };
    const nextHistory = userMessages
      .slice(-6)
      .map((m) => ({ role: m.role, content: m.content }));

    setUserMessages((prev) => [...prev, userMsg]);
    if (typeof textOverride !== 'string') {
      setInput('');
      setAttachment(null);
    }
    setLoading(true);

    try {
      const res = await chatApi.rag({
        message: trimmed,
        history: nextHistory,
        language,
        attachmentName: activeAttachment?.name || null,
        attachmentType: activeAttachment?.type || null,
        attachmentBase64: activeAttachment?.base64 || null,
      });
      setUserMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          content: res.reply,
          mode: res.mode,
          model: res.model,
          sources: Array.isArray(res.sources) ? res.sources : [],
        },
      ]);
    } catch (err) {
      setUserMessages((prev) => [
        ...prev,
        {
          id: `e_${Date.now()}`,
          role: 'assistant',
          content: err.message || 'Sorry, AI assistant could not connect. Please try again.',
          sources: [],
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="no-print" style={{ position: 'fixed', right: 18, bottom: 78, zIndex: 95 }}>
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            padding: '11px 16px',
            borderRadius: 999,
            border: 'none',
            background: 'linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%)',
            color: '#fff',
            fontWeight: 700,
            fontSize: '0.88rem',
            boxShadow: '0 10px 26px rgba(37, 99, 235, 0.35)',
            cursor: 'pointer',
          }}
        >
          <Sparkles size={17} />
          <span>{t('askKartifyAi')}</span>
        </button>
      ) : (
        <div
          style={{
            width: 370,
            maxWidth: 'calc(100vw - 24px)',
            height: 510,
            maxHeight: 'calc(100vh - 110px)',
            background: 'var(--surface)',
            color: 'var(--ink)',
            border: '1px solid var(--border-strong)',
            borderRadius: 14,
            boxShadow: 'var(--shadow-md)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
          }}
        >
          {/* Header */}
          <div
            style={{
              background: '#0f172a',
              color: '#fff',
              padding: '12px 14px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <div
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 9,
                  background: '#2563eb',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Bot size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 800, fontSize: '0.92rem' }}>Kartify AI Assistant</div>
                <div style={{ fontSize: '0.7rem', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <span
                    style={{
                      width: 7,
                      height: 7,
                      borderRadius: 99,
                      background: statusInfo?.huggingFaceConfigured ? '#22c55e' : '#fbbf24',
                      display: 'inline-block',
                    }}
                  />
                  {statusInfo?.huggingFaceConfigured
                    ? `Hugging Face RAG • ${statusInfo.model?.split('/').pop()}`
                    : 'MySQL Live RAG Retriever'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
              <button
                type="button"
                title="Reset conversation"
                onClick={() => setUserMessages([])}
                style={{
                  border: 'none',
                  background: 'rgba(255,255,255,0.1)',
                  color: '#e2e8f0',
                  borderRadius: 6,
                  padding: 6,
                  cursor: 'pointer',
                  display: 'flex',
                }}
              >
                <RotateCcw size={14} />
              </button>
              <button
                type="button"
                title="Close chat"
                onClick={() => setOpen(false)}
                style={{
                  border: 'none',
                  background: 'rgba(255,255,255,0.1)',
                  color: '#e2e8f0',
                  borderRadius: 6,
                  padding: 6,
                  cursor: 'pointer',
                  display: 'flex',
                }}
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div style={{ flex: 1, overflowY: 'auto', padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {messages.map((m) => (
              <div
                key={m.id}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '90%',
                  display: 'grid',
                  gap: 6,
                }}
              >
                <div
                  style={{
                    padding: '9px 12px',
                    borderRadius: 10,
                    fontSize: '0.84rem',
                    lineHeight: 1.45,
                    whiteSpace: 'pre-wrap',
                    background: m.role === 'user' ? 'var(--brand)' : 'var(--surface-subtle)',
                    color: m.role === 'user' ? '#fff' : 'var(--ink)',
                    border: m.role === 'user' ? 'none' : '1px solid var(--border)',
                  }}
                >
                  {m.attachment && (
                    <div style={{ marginBottom: 6 }}>
                      {m.attachment.type === 'IMAGE' ? (
                        <img
                          src={m.attachment.base64}
                          alt={m.attachment.name}
                          style={{ width: '100%', maxWidth: 180, maxHeight: 130, borderRadius: 8, objectFit: 'cover', display: 'block', border: '1px solid rgba(255,255,255,0.25)' }}
                        />
                      ) : (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            background: 'rgba(255,255,255,0.18)',
                            padding: '3px 8px',
                            borderRadius: 6,
                            fontSize: '0.74rem',
                            fontWeight: 700,
                          }}
                        >
                          <FileText size={12} /> {m.attachment.name}
                        </span>
                      )}
                    </div>
                  )}
                  {m.content}
                </div>

                {Array.isArray(m.sources) && m.sources.length > 0 && (
                  <div style={{ display: 'grid', gap: 5 }}>
                    {m.sources.map((src) => (
                      <Link
                        key={`${src.type}-${src.id}`}
                        to={src.link || '/'}
                        onClick={() => setOpen(false)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '7px 9px',
                          borderRadius: 8,
                          background: 'var(--surface)',
                          border: '1px solid var(--border)',
                          fontSize: '0.76rem',
                          color: 'var(--ink)',
                        }}
                      >
                        {src.imageUrl ? (
                          <img
                            src={src.imageUrl}
                            alt={src.title}
                            style={{ width: 32, height: 32, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }}
                          />
                        ) : (
                          <Package size={15} color="var(--brand)" style={{ flexShrink: 0 }} />
                        )}
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <div style={{ fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {src.title}
                          </div>
                          <div style={{ color: 'var(--muted)', fontSize: '0.71rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {src.subtitle}
                          </div>
                        </div>
                        <ExternalLink size={12} color="var(--brand)" style={{ flexShrink: 0 }} />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {loading && (
              <div
                style={{
                  alignSelf: 'flex-start',
                  padding: '8px 12px',
                  borderRadius: 10,
                  background: 'var(--surface-subtle)',
                  border: '1px solid var(--border)',
                  fontSize: '0.8rem',
                  color: 'var(--muted)',
                }}
              >
                Searching MySQL &amp; generating answer...
              </div>
            )}

            {userMessages.length === 0 && (
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                {quickPrompts.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    style={{
                      padding: '5px 10px',
                      borderRadius: 999,
                      border: '1px solid var(--border-strong)',
                      background: 'var(--surface-subtle)',
                      color: 'var(--ink)',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Attachment Preview Strip */}
          {attachment && (
            <div
              style={{
                padding: '7px 10px',
                borderTop: '1px solid var(--border)',
                background: 'var(--surface-subtle)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                {attachment.type === 'IMAGE' ? (
                  <img
                    src={attachment.base64}
                    alt={attachment.name}
                    style={{ width: 36, height: 36, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }}
                  />
                ) : (
                  <FileText size={18} color="#dc2626" style={{ flexShrink: 0 }} />
                )}
                <span style={{ fontSize: '0.76rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {attachment.name}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAttachment(null)}
                style={{ border: 'none', background: 'transparent', color: 'var(--muted)', cursor: 'pointer', display: 'flex' }}
                aria-label="Remove attachment"
              >
                <X size={14} />
              </button>
            </div>
          )}

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            style={{
              padding: 10,
              borderTop: '1px solid var(--border)',
              display: 'flex',
              gap: 6,
              background: 'var(--surface)',
            }}
          >
            <input
              ref={fileRef}
              type="file"
              accept="image/*,.pdf,.txt,.csv"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFileAttach(f);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              className="btn btn-outline btn-sm"
              title="Attach Photo or PDF (or Ctrl+V paste image)"
              style={{ padding: '0 9px', color: attachment ? 'var(--cta)' : 'var(--ink-secondary)' }}
              onClick={() => fileRef.current?.click()}
            >
              <Paperclip size={15} />
            </button>
            <input
              className="text-input"
              style={{ padding: '8px 10px', fontSize: '0.84rem' }}
              placeholder={user ? `Ask or attach Photo/PDF...` : t('aiPlaceholder')}
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            {isVoiceSupported() && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                title={listening ? 'Listening...' : 'Speak to Kartify AI'}
                style={{ color: listening ? '#dc2626' : 'var(--brand)', padding: '0 9px' }}
                onClick={() => {
                  if (listening) return;
                  setListening(true);
                  startVoiceSearch({
                    langCode: language,
                    onResult: (spoken) => {
                      setInput(spoken);
                      sendMessage(spoken);
                    },
                    onError: (msg) => showToast && showToast(msg, 'error'),
                    onEnd: () => setListening(false),
                  });
                }}
              >
                {listening ? <MicOff size={14} /> : <Mic size={14} />}
              </button>
            )}
            <button type="submit" className="btn btn-primary btn-sm" disabled={loading || (!input.trim() && !attachment)}>
              <Send size={14} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
