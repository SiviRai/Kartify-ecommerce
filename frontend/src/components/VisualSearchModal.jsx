import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Camera, ImagePlus, Link2, Search, ShoppingBag, Sparkles, Upload, X } from 'lucide-react';
import { productApi } from '../api/client';
import { useApp } from '../context/AppContext';

const SAMPLE_LENS_PHOTOS = [
  {
    label: 'Sneakers',
    hint: 'running shoes footwear',
    url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=360&q=80',
  },
  {
    label: 'Headphones',
    hint: 'headphones audio electronics',
    url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=360&q=80',
  },
  {
    label: 'Wrist Watch',
    hint: 'smartwatch watch',
    url: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=360&q=80',
  },
  {
    label: 'Coffee / Food',
    hint: 'tea coffee grocery',
    url: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=360&q=80',
  },
];

function compressImageToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSide = 360;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('Could not decode selected image.'));
      img.src = reader.result;
    };
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

export default function VisualSearchModal({ open, onClose, initialQuery = null }) {
  const { addToCart, token, showToast, t } = useApp();
  const navigate = useNavigate();
  const fileRef = useRef(null);

  const [previewSrc, setPreviewSrc] = useState('');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [hintInput, setHintInput] = useState('');
  const [searching, setSearching] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const runVisualSearch = useCallback(async ({ imageBase64, imageUrl, fileName, hint }) => {
    setSearching(true);
    setError('');
    try {
      const data = await productApi.visualSearch({
        imageBase64: imageBase64 || null,
        imageUrl: imageUrl || null,
        fileName: fileName || '',
        hint: hint || '',
      });
      setResult(data);
    } catch (err) {
      setError(err.message || 'Unable to match this image right now.');
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    if (open && initialQuery?.imageUrl) {
      setPreviewSrc(initialQuery.imageUrl);
      setImageUrlInput(initialQuery.imageUrl);
      setHintInput(initialQuery.hint || '');
      runVisualSearch({
        imageUrl: initialQuery.imageUrl,
        hint: initialQuery.hint || '',
      });
    }
  }, [open, initialQuery, runVisualSearch]);

  const handleFilePicked = useCallback(
    async (file) => {
      if (!file || !file.type?.startsWith('image/')) {
        setError('Please choose a valid PNG, JPG, or WEBP image.');
        return;
      }
      try {
        const compressed = await compressImageToDataUrl(file);
        setPreviewSrc(compressed);
        setImageUrlInput('');
        await runVisualSearch({
          imageBase64: compressed,
          fileName: file.name,
          hint: hintInput,
        });
      } catch (err) {
        setError(err.message);
      }
    },
    [hintInput, runVisualSearch]
  );

  // Allow Ctrl+V screenshot / copied image paste from Flipkart/Amazon/WhatsApp
  useEffect(() => {
    if (!open) return undefined;
    const onPaste = (e) => {
      const items = e.clipboardData?.items || [];
      for (const item of items) {
        if (item.type?.startsWith('image/')) {
          const file = item.getAsFile();
          if (file) {
            e.preventDefault();
            handleFilePicked(file);
            return;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [open, handleFilePicked]);

  if (!open) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 110,
        background: 'rgba(10, 12, 16, 0.7)',
        backdropFilter: 'blur(6px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="card"
        style={{
          width: '100%',
          maxWidth: 860,
          maxHeight: '90vh',
          overflowY: 'auto',
          display: 'grid',
          gap: 16,
          boxShadow: 'var(--shadow-md)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span
              style={{
                width: 36,
                height: 36,
                borderRadius: 10,
                background: 'var(--cta)',
                color: '#fff',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Camera size={18} />
            </span>
            <div>
              <h2 style={{ fontSize: '1.14rem', fontWeight: 800 }}>{t('kartifyLens')}</h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--muted)' }}>
                Upload a photo, press <strong>Ctrl+V</strong> to paste a screenshot from any app, or paste an image link!
              </p>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={onClose}
            aria-label="Close visual search"
          >
            <X size={16} />
          </button>
        </div>

        {/* Upload / Dropzone + URL / Paste Input */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 14 }}>
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const file = e.dataTransfer?.files?.[0];
              if (file) handleFilePicked(file);
            }}
            onClick={() => fileRef.current?.click()}
            style={{
              border: '2px dashed var(--border-strong)',
              borderRadius: 12,
              padding: 18,
              textAlign: 'center',
              cursor: 'pointer',
              background: 'var(--surface-subtle)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              minHeight: 150,
            }}
          >
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              capture="environment"
              style={{ display: 'none' }}
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) handleFilePicked(f);
              }}
            />
            {previewSrc ? (
              <img
                src={previewSrc}
                alt="Query preview"
                style={{ width: 96, height: 96, borderRadius: 10, objectFit: 'cover', border: '1px solid var(--border)' }}
              />
            ) : (
              <ImagePlus size={32} color="var(--brand)" />
            )}
            <div style={{ fontWeight: 700, fontSize: '0.88rem' }}>
              {previewSrc ? 'Click to upload another photo' : 'Drop product photo or Click to Browse'}
            </div>
            <div style={{ fontSize: '0.74rem', color: 'var(--muted)' }}>
              Supports JPG, PNG, WEBP, Camera capture &amp; Ctrl+V Paste
            </div>
          </div>

          <div style={{ display: 'grid', gap: 10, alignContent: 'start' }}>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!imageUrlInput.trim()) return;
                setPreviewSrc(imageUrlInput.trim());
                runVisualSearch({ imageUrl: imageUrlInput.trim(), hint: hintInput });
              }}
              style={{ display: 'grid', gap: 8 }}
            >
              <label style={{ fontSize: '0.78rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                <Link2 size={13} color="var(--brand)" /> Paste Product Image URL (from Flipkart / Amazon / Web)
              </label>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="url"
                  className="text-input"
                  style={{ padding: '8px 10px', fontSize: '0.82rem' }}
                  placeholder="https://example.com/product-photo.jpg"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm" disabled={searching || !imageUrlInput.trim()}>
                  <Search size={14} /> Search
                </button>
              </div>
            </form>

            <div>
              <label style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--muted)' }}>
                Optional Item Clue (improves accuracy for screenshots)
              </label>
              <input
                className="text-input"
                style={{ padding: '7px 10px', fontSize: '0.82rem', marginTop: 4 }}
                placeholder="e.g. shoes, kurti, rice, headphones, watch"
                value={hintInput}
                onChange={(e) => setHintInput(e.target.value)}
              />
            </div>

            <div>
              <div style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--muted)', marginBottom: 6 }}>
                Try Sample Photos:
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {SAMPLE_LENS_PHOTOS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    className="btn btn-outline btn-sm"
                    style={{ fontSize: '0.74rem', padding: '4px 9px' }}
                    onClick={() => {
                      setPreviewSrc(sample.url);
                      setImageUrlInput(sample.url);
                      setHintInput(sample.hint);
                      runVisualSearch({ imageUrl: sample.url, hint: sample.hint });
                    }}
                  >
                    <Upload size={11} /> {sample.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {error && (
          <div style={{ padding: '10px 12px', borderRadius: 8, background: '#fef2f2', color: 'var(--danger)', border: '1px solid #fecaca', fontSize: '0.84rem', fontWeight: 600 }}>
            {error}
          </div>
        )}

        {searching && (
          <div style={{ textAlign: 'center', padding: 28, color: 'var(--muted)', fontWeight: 600 }}>
            Scanning visual color grid &amp; matching products across catalog...
          </div>
        )}

        {!searching && result && (
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="badge badge-blue">
                  <Sparkles size={11} style={{ marginRight: 4 }} /> {result.detectedLabel}
                </span>
                <span style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>
                  {result.engine}
                </span>
              </div>
              <span style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--green)' }}>
                Top {result.matches?.length || 0} Visual Matches
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 12 }}>
              {(result.matches || []).map(({ product, matchPercent }) => (
                <div key={product.id} className="product-card" style={{ borderRadius: 10 }}>
                  <Link
                    to={`/product/${product.id}`}
                    onClick={onClose}
                    className="product-img-wrap"
                  >
                    <img src={product.imageUrl} alt={product.name} />
                    <span className="discount-corner-badge tabular" style={{ background: 'var(--brand)' }}>
                      {matchPercent}% Match
                    </span>
                  </Link>
                  <div className="product-body" style={{ padding: 10 }}>
                    <div className="product-brand">{product.brand}</div>
                    <Link
                      to={`/product/${product.id}`}
                      onClick={onClose}
                      className="product-title"
                      style={{ fontSize: '0.8rem', minHeight: '2.2em' }}
                    >
                      {product.name}
                    </Link>
                    <div className="price-row">
                      <span className="price-now" style={{ fontSize: '0.94rem' }}>
                        ₹{Number(product.price).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <button
                      type="button"
                      className="btn btn-amber btn-sm btn-block"
                      style={{ marginTop: 'auto' }}
                      disabled={product.stock <= 0}
                      onClick={async () => {
                        if (!token) {
                          onClose();
                          navigate('/login');
                          return;
                        }
                        await addToCart(product.id, 1);
                      }}
                    >
                      <ShoppingBag size={13} /> {t('addToCart')}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
