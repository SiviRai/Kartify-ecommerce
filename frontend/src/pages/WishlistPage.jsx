import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowDownRight, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { wishlistApi } from '../api/client';
import { useApp } from '../context/AppContext';

export default function WishlistPage() {
  const { token, addToCart, refreshWishlistIds, showToast, t } = useApp();
  const navigate = useNavigate();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const list = await wishlistApi.list();
      setItems(Array.isArray(list) ? list : []);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  }, [token, showToast]);

  useEffect(() => {
    load();
  }, [load]);

  const handleRemove = async (productId) => {
    try {
      await wishlistApi.remove(productId);
      setItems((prev) => prev.filter((row) => row.product?.id !== productId));
      await refreshWishlistIds();
      showToast('Removed from wishlist', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleMoveToCart = async (product) => {
    const ok = await addToCart(product.id, 1);
    if (ok) {
      await wishlistApi.remove(product.id);
      setItems((prev) => prev.filter((row) => row.product?.id !== product.id));
      await refreshWishlistIds();
    }
  };

  if (!token) {
    return (
      <div className="container page-section">
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <Heart size={40} color="var(--cta)" style={{ marginBottom: 12 }} />
          <h2>{t('myWishlist')}</h2>
          <p style={{ color: 'var(--muted)', margin: '8px 0 18px', fontSize: '0.92rem' }}>
            Sign in to view your saved wishlist items and get automatic price-drop email alerts.
          </p>
          <Link to="/login" className="btn btn-primary">
            {t('signIn')}
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container page-section">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
        <div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Heart size={20} color="#e11d48" fill="#e11d48" /> {t('myWishlist')} ({items.length})
          </h1>
          <p style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
            Saved to MySQL • Automatic Gmail &amp; notification alerts whenever a saved item drops in price!
          </p>
        </div>
        <button type="button" className="btn btn-outline btn-sm" onClick={() => navigate('/')}>
          {t('continueShopping')}
        </button>
      </div>

      {loading ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          Loading your wishlist...
        </div>
      ) : items.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>
          <Heart size={38} color="var(--muted)" style={{ marginBottom: 10 }} />
          <h3>Your wishlist is empty</h3>
          <p style={{ color: 'var(--muted)', margin: '8px 0 18px', fontSize: '0.9rem' }}>
            Tap the heart icon on any product to save it here and track price drops automatically.
          </p>
          <Link to="/" className="btn btn-primary">
            Explore Products
          </Link>
        </div>
      ) : (
        <div className="product-grid">
          {items.map(({ id, product, savedPrice, priceDrop }) => {
            if (!product) return null;
            const dropped = Number(priceDrop || 0) > 0;
            return (
              <div key={id} className="product-card">
                <Link to={`/product/${product.id}`} className="product-img-wrap">
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    onError={(e) => {
                      e.currentTarget.src = 'https://placehold.co/600x450/f3f0ea/3f444e?text=Kartify';
                    }}
                  />
                  {dropped && (
                    <span
                      className="discount-corner-badge"
                      style={{ background: 'var(--green)', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                    >
                      <ArrowDownRight size={12} /> {t('priceDropped')} ₹{Number(priceDrop).toLocaleString('en-IN')}
                    </span>
                  )}
                </Link>

                <div className="product-body">
                  <div className="product-brand-row">
                    <span className="product-brand">{product.brand}</span>
                    <span className="assured-tag">{product.category}</span>
                  </div>
                  <Link to={`/product/${product.id}`} className="product-title">
                    {product.name}
                  </Link>
                  <div className="price-row">
                    <span className="price-now">₹{Number(product.price).toLocaleString('en-IN')}</span>
                    {dropped && (
                      <span className="price-mrp">₹{Number(savedPrice).toLocaleString('en-IN')}</span>
                    )}
                  </div>

                  <div style={{ display: 'flex', gap: 8, marginTop: 'auto', paddingTop: 6 }}>
                    <button
                      type="button"
                      className="btn btn-amber btn-sm"
                      style={{ flex: 1 }}
                      disabled={product.stock <= 0}
                      onClick={() => handleMoveToCart(product)}
                    >
                      <ShoppingBag size={14} /> {product.stock > 0 ? t('addToCart') : t('outOfStock')}
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleRemove(product.id)}
                      aria-label="Remove from wishlist"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
