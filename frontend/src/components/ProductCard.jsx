import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Heart, Star, ShoppingBag } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function ProductCard({ product }) {
  const { addToCart, token, t, isWishlisted, toggleWishlist } = useApp();
  const navigate = useNavigate();
  const saved = isWishlisted(product.id);

  const discount =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!token) {
      navigate('/login');
      return;
    }
    await addToCart(product.id, 1);
  };

  const handleWishlistClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!token) {
      navigate('/login');
      return;
    }
    await toggleWishlist(product.id);
  };

  return (
    <Link to={`/product/${product.id}`} className="product-card">
      <div className="product-img-wrap">
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          onError={(e) => {
            e.currentTarget.src =
              'https://placehold.co/600x450/f3f4f6/374151?text=Product';
          }}
        />
        {discount >= 15 && (
          <span className="discount-corner-badge tabular">
            -{discount}%
          </span>
        )}
        <button
          type="button"
          className={`wishlist-btn ${saved ? 'saved' : ''}`}
          aria-label="Save to wishlist"
          onClick={handleWishlistClick}
        >
          <Heart size={15} fill={saved ? 'currentColor' : 'none'} />
        </button>
      </div>

      <div className="product-body">
        <div className="product-brand-row">
          <span className="product-brand">{product.brand}</span>
          <span className="assured-tag">{t('assured')}</span>
        </div>

        <div className="product-title">{product.name}</div>

        <div className="rating-row">
          <span className="rating-badge tabular">
            {Number(product.rating).toFixed(1)} <Star size={10} fill="currentColor" />
          </span>
          <span style={{ color: 'var(--muted)' }} className="tabular">
            ({product.reviewCount})
          </span>
        </div>

        <div className="price-row">
          <span className="price-now">₹{Number(product.price).toLocaleString('en-IN')}</span>
          {product.mrp > product.price && (
            <span className="price-mrp">₹{Number(product.mrp).toLocaleString('en-IN')}</span>
          )}
          {discount > 0 && <span className="price-off">{discount}% {t('offSuffix')}</span>}
        </div>

        <div className="free-deliv">
          {product.price > 999 ? t('freeDelivery') : t('deliveryCharge50')}
          {product.stock > 0 && product.stock <= 20 && (
            <span style={{ color: 'var(--cta)', marginLeft: 6, fontWeight: 700 }}>
              • {t('onlyLeftPrefix')} {product.stock} {t('onlyLeftSuffix')}
            </span>
          )}
        </div>

        <button
          type="button"
          className="btn btn-amber btn-sm btn-block"
          style={{ marginTop: 'auto' }}
          disabled={product.stock <= 0}
          onClick={handleQuickAdd}
        >
          <ShoppingBag size={14} />
          {product.stock > 0 ? t('addToCart') : t('outOfStock')}
        </button>
      </div>
    </Link>
  );
}
