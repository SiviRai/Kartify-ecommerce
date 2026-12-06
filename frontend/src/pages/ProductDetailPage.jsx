import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Camera, CheckCircle2, ChevronRight, Coins, Heart, Layers, MapPin, ShieldCheck, ShoppingBag, Star, Tag, Truck, Zap } from 'lucide-react';
import { productApi } from '../api/client';
import { useApp } from '../context/AppContext';
import { recordRecentlyViewed } from '../utils/cookies';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const {
    addToCart,
    token,
    showToast,
    setSelectedCategory,
    deliveryPincode,
    updateDeliveryPincode,
    isWishlisted,
    toggleWishlist,
    t,
  } = useApp();

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [bundleProducts, setBundleProducts] = useState([]);
  const [selectedBundleIds, setSelectedBundleIds] = useState([]);
  const [addingBundle, setAddingBundle] = useState(false);
  const [canReview, setCanReview] = useState(false);
  const [selectedImage, setSelectedImage] = useState('');
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);

  const [pincode, setPincode] = useState(deliveryPincode || '110001');
  const [pincodeResult, setPincodeResult] = useState('');

  useEffect(() => {
    if (deliveryPincode) setPincode(deliveryPincode);
  }, [deliveryPincode]);

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const data = await productApi.details(id);
        setProduct(data.product);
        recordRecentlyViewed(id);
        const urls = data.product?.imageUrls?.length ? data.product.imageUrls : [data.product?.imageUrl];
        setSelectedImage(urls[0] || '');
        setReviews(data.reviews || []);
        const bundles = Array.isArray(data.bundleProducts) ? data.bundleProducts : [];
        setBundleProducts(bundles);
        setSelectedBundleIds(bundles.map((b) => b.id));
        setCanReview(Boolean(data.canReview));
      } catch (err) {
        showToast(err.message, 'error');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id, showToast]);

  const handleAddToCart = async () => {
    if (!token) {
      navigate('/login');
      return;
    }
    await addToCart(product.id, qty);
  };

  const handleBuyNow = () => {
    if (!token) {
      navigate('/login');
      return;
    }
    navigate('/checkout', { state: { buyNowProduct: product, buyNowQuantity: qty } });
  };

  const handlePincodeCheck = (e) => {
    e.preventDefault();
    if (/^\d{6}$/.test(pincode.trim())) {
      updateDeliveryPincode(pincode.trim());
      setPincodeResult(`Delivery available to ${pincode.trim()} — Estimated in 2–3 business days.`);
    } else {
      setPincodeResult('Please enter a valid 6-digit Indian pincode.');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      navigate('/login');
      return;
    }
    setSubmittingReview(true);
    try {
      const saved = await productApi.addReview(product.id, { rating, comment });
      setReviews((prev) => [saved, ...prev]);
      setComment('');
      const refreshed = await productApi.details(product.id);
      setProduct(refreshed.product);
      showToast('Thank you for your review!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="container page-section">
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>Loading product details...</div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="container page-section">
        <div className="card" style={{ textAlign: 'center', padding: 48 }}>Product not found.</div>
      </div>
    );
  }

  const gallery = product.imageUrls?.length ? product.imageUrls : [product.imageUrl];
  const discount =
    product.mrp > product.price
      ? Math.round(((product.mrp - product.price) / product.mrp) * 100)
      : 0;
  const highlights = product.highlights ? product.highlights.split('|').filter(Boolean) : [];

  return (
    <div className="container page-section">
      {/* Breadcrumb */}
      <nav style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', color: 'var(--muted)', marginBottom: 14, flexWrap: 'wrap' }}>
        <Link to="/" onClick={() => setSelectedCategory('')}>Home</Link>
        <ChevronRight size={14} />
        <Link to="/" onClick={() => setSelectedCategory(product.category)}>{product.category}</Link>
        <ChevronRight size={14} />
        <span style={{ color: 'var(--ink)', fontWeight: 600 }}>{product.name}</span>
      </nav>

      <div className="card">
        <div className="detail-layout">
          <div>
            <div
              style={{
                borderRadius: 12,
                overflow: 'hidden',
                border: '1px solid var(--border)',
                background: 'var(--surface-subtle)',
                aspectRatio: '4/3',
              }}
            >
              <img
                src={selectedImage || product.imageUrl}
                alt={product.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>

            {gallery.length > 1 && (
              <div style={{ display: 'flex', gap: 8, marginTop: 10, overflowX: 'auto' }}>
                {gallery.map((url) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setSelectedImage(url)}
                    style={{
                      width: 64,
                      height: 64,
                      padding: 0,
                      borderRadius: 6,
                      overflow: 'hidden',
                      border: selectedImage === url ? '2px solid var(--brand)' : '1px solid var(--border)',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  >
                    <img src={url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              className="btn btn-outline btn-sm btn-block"
              style={{ marginTop: 10 }}
              onClick={() =>
                window.dispatchEvent(
                  new CustomEvent('kartify:open-lens', {
                    detail: { imageUrl: selectedImage || product.imageUrl, hint: `${product.category} ${product.brand}` },
                  })
                )
              }
            >
              <Camera size={15} /> Find Visually Similar Styles
            </button>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr auto', gap: 10, marginTop: 14 }}>
              <button
                type="button"
                className="btn btn-outline"
                disabled={product.stock <= 0}
                onClick={handleAddToCart}
              >
                <ShoppingBag size={17} /> Add to Cart
              </button>
              <button
                type="button"
                className="btn btn-orange"
                disabled={product.stock <= 0}
                onClick={handleBuyNow}
              >
                <Zap size={17} /> Buy Now
              </button>
              <button
                type="button"
                className="btn btn-outline"
                style={{
                  padding: '10px 13px',
                  color: isWishlisted(product.id) ? '#e11d48' : 'var(--muted)',
                  borderColor: isWishlisted(product.id) ? 'rgba(225, 29, 72, 0.45)' : 'var(--border-strong)',
                }}
                aria-label="Toggle Wishlist"
                title={isWishlisted(product.id) ? 'Remove from Wishlist' : 'Save to Wishlist'}
                onClick={() => {
                  if (!token) {
                    navigate('/login');
                    return;
                  }
                  toggleWishlist(product.id);
                }}
              >
                <Heart size={18} fill={isWishlisted(product.id) ? 'currentColor' : 'none'} />
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ color: 'var(--muted)', fontWeight: 700, fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              {product.brand} • {product.category}
            </div>
            <h1 style={{ fontSize: '1.45rem', lineHeight: 1.3, fontWeight: 700 }}>{product.name}</h1>

            <div className="rating-row">
              <span className="rating-badge tabular">
                {Number(product.rating).toFixed(1)} <Star size={11} fill="currentColor" />
              </span>
              <span style={{ color: 'var(--muted)', fontWeight: 500 }} className="tabular">
                {product.reviewCount} Ratings &amp; Reviews
              </span>
              <span className="badge badge-blue">Sold by {product.sellerName}</span>
            </div>

            <div className="price-row" style={{ padding: '6px 0', borderBottom: '1px solid var(--border)', paddingBottom: 14 }}>
              <span style={{ fontSize: '1.75rem', fontWeight: 800 }} className="tabular">
                ₹{Number(product.price).toLocaleString('en-IN')}
              </span>
              {product.mrp > product.price && (
                <span style={{ fontSize: '1rem', color: 'var(--muted)', textDecoration: 'line-through' }} className="tabular">
                  ₹{Number(product.mrp).toLocaleString('en-IN')}
                </span>
              )}
              {discount > 0 && (
                <span style={{ color: 'var(--green)', fontWeight: 700, fontSize: '0.96rem' }}>
                  {discount}% off
                </span>
              )}
              {product.mrp > product.price && (
                <span className="badge badge-green tabular" style={{ marginLeft: 'auto' }}>
                  Save ₹{(Number(product.mrp) - Number(product.price)).toLocaleString('en-IN')}
                </span>
              )}
            </div>

            {/* Available Store Offers & Rewards */}
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                border: '1px solid var(--border)',
                background: 'var(--surface-subtle)',
                display: 'grid',
                gap: 6,
                fontSize: '0.82rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700 }}>
                <Tag size={14} color="var(--brand)" />
                <span>Bank &amp; Coupon Offers: Apply <code>WELCOME100</code> or <code>KARTIFY10</code> at Checkout</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#d97706', fontWeight: 700 }}>
                <Coins size={14} color="#f59e0b" />
                <span>Earn +{Math.max(5, Math.min(500, Math.floor((Number(product.price) * 4) / 100)))} SuperCoins (4% Cashback) upon delivery</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <label style={{ fontWeight: 600, fontSize: '0.88rem' }}>Quantity:</label>
              <select
                className="select-input"
                style={{ width: 84 }}
                value={qty}
                onChange={(e) => setQty(Number(e.target.value))}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n} disabled={n > product.stock}>
                    {n}
                  </option>
                ))}
              </select>
              <span style={{ color: product.stock > 0 ? 'var(--green)' : 'var(--danger)', fontWeight: 600, fontSize: '0.84rem' }}>
                {product.stock > 0 ? `In Stock (${product.stock} available)` : 'Currently Out of Stock'}
              </span>
            </div>

            <p style={{ color: 'var(--ink-secondary)', fontSize: '0.93rem', lineHeight: 1.6 }}>
              {product.description}
            </p>

            {highlights.length > 0 && (
              <div style={{ background: 'var(--surface-subtle)', padding: 14, borderRadius: 8, border: '1px solid var(--border)' }}>
                <strong style={{ fontSize: '0.86rem', display: 'block', marginBottom: 8 }}>
                  Key Highlights
                </strong>
                <ul style={{ listStyle: 'none', display: 'grid', gap: 6 }}>
                  {highlights.map((h) => (
                    <li key={h} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.86rem' }}>
                      <CheckCircle2 size={14} color="var(--green)" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Pincode Delivery Check */}
            <form onSubmit={handlePincodeCheck} style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', paddingTop: 4 }}>
              <MapPin size={16} color="var(--muted)" />
              <input
                className="text-input"
                style={{ width: 170, padding: '7px 10px', fontSize: '0.84rem' }}
                placeholder="Enter delivery pincode"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
              />
              <button type="submit" className="btn btn-outline btn-sm">
                Check
              </button>
              {pincodeResult && (
                <span style={{ fontSize: '0.8rem', color: pincodeResult.includes('available') ? 'var(--green)' : 'var(--danger)', fontWeight: 600 }}>
                  {pincodeResult}
                </span>
              )}
            </form>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--muted)', fontSize: '0.84rem' }}>
              <Truck size={16} color="var(--brand)" />
              <span>
                {product.price > 999
                  ? 'Free standard shipping in 2–4 business days'
                  : 'Flat shipping ₹50 (Free on orders above ₹999)'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Smart Bundle: Frequently Bought Together */}
      {bundleProducts.length > 0 && product.stock > 0 && (
        <div className="card" style={{ marginTop: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <h2 style={{ fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Layers size={18} color="var(--brand)" /> {t('frequentlyBoughtTogether')}
            </h2>
            <span className="badge badge-green">Save Shipping Above ₹999</span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 12, alignItems: 'center' }}>
            {/* Current Product */}
            <div style={{ padding: 10, borderRadius: 10, border: '1px solid var(--brand)', background: 'var(--surface-subtle)', display: 'flex', gap: 10, alignItems: 'center' }}>
              <img
                src={product.imageUrl}
                alt={product.name}
                style={{ width: 52, height: 52, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
              />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--brand)' }}>This Item</div>
                <div style={{ fontSize: '0.84rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{product.name}</div>
                <div style={{ fontSize: '0.84rem', fontWeight: 800 }} className="tabular">₹{Number(product.price).toLocaleString('en-IN')}</div>
              </div>
            </div>

            {bundleProducts.map((bp) => {
              const checked = selectedBundleIds.includes(bp.id);
              return (
                <label
                  key={bp.id}
                  style={{
                    padding: 10,
                    borderRadius: 10,
                    border: checked ? '1px solid var(--brand)' : '1px solid var(--border)',
                    background: 'var(--surface-subtle)',
                    display: 'flex',
                    gap: 10,
                    alignItems: 'center',
                    cursor: 'pointer',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() =>
                      setSelectedBundleIds((prev) =>
                        prev.includes(bp.id) ? prev.filter((x) => x !== bp.id) : [...prev, bp.id]
                      )
                    }
                  />
                  <img
                    src={bp.imageUrl}
                    alt={bp.name}
                    style={{ width: 52, height: 52, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }}
                  />
                  <div style={{ minWidth: 0 }}>
                    <Link to={`/product/${bp.id}`} style={{ fontSize: '0.84rem', fontWeight: 700, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {bp.name}
                    </Link>
                    <div style={{ fontSize: '0.84rem', fontWeight: 800 }} className="tabular">₹{Number(bp.price).toLocaleString('en-IN')}</div>
                  </div>
                </label>
              );
            })}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12, marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--border)' }}>
            <div className="tabular" style={{ fontSize: '0.94rem' }}>
              Bundle Total ({1 + selectedBundleIds.length} items):{' '}
              <strong style={{ fontSize: '1.08rem' }}>
                ₹{(
                  Number(product.price) +
                  bundleProducts
                    .filter((b) => selectedBundleIds.includes(b.id))
                    .reduce((acc, b) => acc + Number(b.price), 0)
                ).toLocaleString('en-IN')}
              </strong>
            </div>
            <button
              type="button"
              className="btn btn-amber btn-sm"
              disabled={addingBundle}
              onClick={async () => {
                if (!token) {
                  navigate('/login');
                  return;
                }
                setAddingBundle(true);
                try {
                  await addToCart(product.id, 1);
                  for (const bid of selectedBundleIds) {
                    await addToCart(bid, 1);
                  }
                  showToast(`Added ${1 + selectedBundleIds.length} bundle items to cart!`);
                } finally {
                  setAddingBundle(false);
                }
              }}
            >
              <ShoppingBag size={15} /> {addingBundle ? 'Adding Combo...' : `Add All ${1 + selectedBundleIds.length} to Cart`}
            </button>
          </div>
        </div>
      )}

      {/* Customer Reviews */}
      <div className="card" style={{ marginTop: 18 }}>
        <h2 style={{ fontSize: '1.1rem', marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
          Customer Reviews
          <span className="badge badge-green">
            <ShieldCheck size={12} style={{ marginRight: 3 }} /> Verified Buyers Only
          </span>
        </h2>

        {canReview ? (
          <form onSubmit={handleReviewSubmit} style={{ display: 'grid', gap: 10, marginBottom: 20, paddingBottom: 16, borderBottom: '1px solid var(--border)' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
              <span style={{ fontWeight: 600, fontSize: '0.88rem' }}>Rate this product:</span>
              <select
                className="select-input"
                style={{ width: 155 }}
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
              >
                <option value={5}>5 ★ - Excellent</option>
                <option value={4}>4 ★ - Good</option>
                <option value={3}>3 ★ - Average</option>
                <option value={2}>2 ★ - Poor</option>
                <option value={1}>1 ★ - Very Bad</option>
              </select>
            </div>
            <textarea
              className="text-input"
              rows={2}
              placeholder="Write a verified review about quality, sizing, or delivery..."
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              required
            />
            <div>
              <button type="submit" className="btn btn-primary btn-sm" disabled={submittingReview}>
                {submittingReview ? 'Submitting...' : 'Submit Verified Review'}
              </button>
            </div>
          </form>
        ) : (
          <div style={{ padding: '10px 14px', borderRadius: 8, background: 'var(--surface-subtle)', border: '1px solid var(--border)', fontSize: '0.84rem', color: 'var(--muted)', marginBottom: 16 }}>
            <ShieldCheck size={15} color="var(--green)" style={{ verticalAlign: 'middle', marginRight: 6 }} />
            Only customers who have received a <strong>Delivered</strong> order for this product can submit a verified review.
          </div>
        )}

        {reviews.length === 0 ? (
          <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>No reviews yet. Be the first verified buyer to review this product.</p>
        ) : (
          <div style={{ display: 'grid', gap: 10 }}>
            {reviews.map((rev) => (
              <div
                key={rev.id}
                style={{ padding: 12, borderRadius: 8, background: 'var(--surface-subtle)', border: '1px solid var(--border)' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                  <span className="rating-badge tabular">
                    {rev.rating} <Star size={10} fill="currentColor" />
                  </span>
                  <strong style={{ fontSize: '0.88rem' }}>{rev.reviewerName}</strong>
                  {rev.verifiedPurchase && (
                    <span className="badge badge-green" style={{ fontSize: '0.68rem', padding: '2px 7px' }}>
                      <CheckCircle2 size={11} style={{ marginRight: 3 }} /> {t('verifiedPurchase')}
                    </span>
                  )}
                </div>
                <p style={{ fontSize: '0.88rem', color: 'var(--ink-secondary)' }}>{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
