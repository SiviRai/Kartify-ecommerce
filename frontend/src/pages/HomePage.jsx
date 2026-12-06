import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Copy,
  CreditCard,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Tag,
  Truck,
  Zap,
} from 'lucide-react';
import { productApi } from '../api/client';
import { useApp } from '../context/AppContext';
import { getRecentlyViewedIds } from '../utils/cookies';
import { translateCategory } from '../utils/i18n';
import ProductCard from '../components/ProductCard';

const HERO_SLIDES = [
  {
    tagKey: 'hero1Tag',
    titleKey: 'hero1Title',
    subtitleKey: 'hero1Sub',
    ctaKey: 'hero1Cta',
    category: 'Mobiles & Laptops',
    image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=960&q=80',
  },
  {
    tagKey: 'hero2Tag',
    titleKey: 'hero2Title',
    subtitleKey: 'hero2Sub',
    ctaKey: 'hero2Cta',
    category: 'Footwear',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=960&q=80',
  },
  {
    tagKey: 'hero3Tag',
    titleKey: 'hero3Title',
    subtitleKey: 'hero3Sub',
    ctaKey: 'hero3Cta',
    category: 'Electronics',
    image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=960&q=80',
  },
];

export default function HomePage() {
  const { searchQuery, selectedCategory, setSelectedCategory, setSearchQuery, language, t, showToast } = useApp();
  const [products, setProducts] = useState([]);
  const [allProducts, setAllProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sort, setSort] = useState('featured');
  const [maxPrice, setMaxPrice] = useState('');
  const [slideIdx, setSlideIdx] = useState(0);
  const [flashCountdown, setFlashCountdown] = useState('03 : 42 : 19');

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      const midnight = new Date(now);
      midnight.setHours(23, 59, 59, 999);
      const diffSec = Math.max(0, Math.floor((midnight - now) / 1000));
      const h = String(Math.floor(diffSec / 3600)).padStart(2, '0');
      const m = String(Math.floor((diffSec % 3600) / 60)).padStart(2, '0');
      const s = String(diffSec % 60).padStart(2, '0');
      setFlashCountdown(`${h} : ${m} : ${s}`);
    };
    updateClock();
    const id = setInterval(updateClock, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    productApi.categories().then((list) => setCategories(Array.isArray(list) ? list : [])).catch(() => {});
    productApi
      .list({})
      .then((res) => setAllProducts(Array.isArray(res) ? res : res?.products || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlideIdx((i) => (i + 1) % HERO_SLIDES.length);
    }, 5500);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await productApi.list({
          q: searchQuery,
          category: selectedCategory,
          sort,
          maxPrice: maxPrice || undefined,
        });
        if (active) {
          setProducts(Array.isArray(res) ? res : res?.products || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, selectedCategory, sort, maxPrice]);

  const currentSlide = HERO_SLIDES[slideIdx];
  const recentIds = getRecentlyViewedIds();
  const recentlyViewedProducts = recentIds
    .map((id) => allProducts.find((p) => String(p.id) === String(id)))
    .filter(Boolean);

  const topDeals = [...allProducts]
    .sort((a, b) => {
      const da = a.mrp > a.price ? (a.mrp - a.price) / a.mrp : 0;
      const db = b.mrp > b.price ? (b.mrp - b.price) / b.mrp : 0;
      return db - da;
    })
    .slice(0, 6);

  const isDefaultView = !searchQuery && !selectedCategory && !maxPrice;

  return (
    <div className="container page-section">
      {/* Editorial Hero Bento Grid + Budget Picks */}
      {isDefaultView && (
        <>
          <div className="hero-bento">
            <section className="hero-carousel">
              <button
                type="button"
                className="carousel-arrow left"
                aria-label="Previous slide"
                onClick={() => setSlideIdx((i) => (i - 1 + HERO_SLIDES.length) % HERO_SLIDES.length)}
              >
                <ChevronLeft size={20} />
              </button>

              <div className="hero-slide">
                <div className="hero-slide-copy">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
                    <span
                      style={{
                        background: 'rgba(232, 80, 30, 0.2)',
                        color: '#ff8b66',
                        border: '1px solid rgba(232, 80, 30, 0.45)',
                        padding: '4px 10px',
                        borderRadius: 999,
                        fontSize: '0.73rem',
                        fontWeight: 700,
                        letterSpacing: '0.04em',
                        textTransform: 'uppercase',
                      }}
                    >
                      {t(currentSlide.tagKey)}
                    </span>
                    <span className="tabular" style={{ fontSize: '0.75rem', color: '#94a3b8', fontWeight: 700 }}>
                      0{slideIdx + 1} / 0{HERO_SLIDES.length}
                    </span>
                  </div>
                  <h1 style={{ fontSize: 'clamp(1.65rem, 3vw, 2.45rem)', fontWeight: 800, lineHeight: 1.12, color: '#ffffff' }}>
                    {t(currentSlide.titleKey)}
                  </h1>
                  <p style={{ color: '#cbd5e1', fontSize: '0.94rem', marginTop: 12, maxWidth: 440, lineHeight: 1.6 }}>
                    {t(currentSlide.subtitleKey)}
                  </p>
                  <div style={{ marginTop: 22, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="btn btn-orange"
                      style={{ borderRadius: 999, padding: '11px 22px' }}
                      onClick={() => setSelectedCategory(currentSlide.category)}
                    >
                      {t(currentSlide.ctaKey)} <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
                <div className="hero-slide-img">
                  <img src={currentSlide.image} alt={t(currentSlide.titleKey)} />
                </div>
              </div>

              <button
                type="button"
                className="carousel-arrow right"
                aria-label="Next slide"
                onClick={() => setSlideIdx((i) => (i + 1) % HERO_SLIDES.length)}
              >
                <ChevronRight size={20} />
              </button>

              <div className="carousel-dots">
                {HERO_SLIDES.map((s, idx) => (
                  <button
                    key={s.tagKey}
                    type="button"
                    className={`carousel-dot ${idx === slideIdx ? 'active' : ''}`}
                    aria-label={`Slide ${idx + 1}`}
                    onClick={() => setSlideIdx(idx)}
                  />
                ))}
              </div>
            </section>

            {/* Merchandising Side Promo Stack */}
            <div className="hero-side-stack">
              <button
                type="button"
                className="hero-promo-tile"
                style={{
                  background: '#161a22',
                  borderColor: '#2a303d',
                  color: '#f8fafc',
                }}
                onClick={() => {
                  navigator.clipboard?.writeText('WELCOME100').catch(() => {});
                  showToast('Promo code WELCOME100 copied!');
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      background: 'rgba(245, 158, 11, 0.16)',
                      color: '#fbbf24',
                      border: '1px dashed rgba(245, 158, 11, 0.5)',
                      padding: '3px 8px',
                      borderRadius: 6,
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      marginBottom: 8,
                    }}
                  >
                    <Tag size={11} /> {t('offerTag')}
                  </span>
                  <div style={{ fontWeight: 800, fontSize: '0.98rem', color: '#ffffff', lineHeight: 1.25 }}>
                    {t('offerTitle')}
                  </div>
                  <div style={{ fontSize: '0.76rem', color: '#94a3b8', marginTop: 5, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Copy size={12} /> {t('offerSub')}
                  </div>
                </div>
                <img
                  src="https://images.unsplash.com/photo-1607082348824-0a96f2a4b9da?w=240&q=80"
                  alt="Promo Offer"
                />
              </button>

              <button
                type="button"
                className="hero-promo-tile"
                onClick={() => setSelectedCategory('Grocery & Gourmet')}
              >
                <div style={{ minWidth: 0 }}>
                  <span className="badge badge-green" style={{ marginBottom: 6 }}>
                    {t('grocerySpotTag')}
                  </span>
                  <div style={{ fontWeight: 800, fontSize: '0.96rem', color: 'var(--ink)', lineHeight: 1.25 }}>
                    {translateCategory(language, 'Grocery & Gourmet')}
                  </div>
                  <div style={{ fontSize: '0.77rem', color: 'var(--muted)', marginTop: 4 }}>
                    {t('grocerySpotSub')}
                  </div>
                </div>
                <img
                  src="https://images.unsplash.com/photo-1542838132-92c53300491e?w=240&q=80"
                  alt="Grocery & Gourmet"
                />
              </button>
            </div>
          </div>

          {/* Shop by Budget Quick Picks */}
          <section className="budget-strip" aria-label="Curated shopping picks">
            <button
              type="button"
              className="budget-card"
              onClick={() => setMaxPrice('1000')}
            >
              <div>
                <div style={{ fontSize: '0.71rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--brand)', letterSpacing: '0.04em' }}>
                  {t('budgetPocketTag')}
                </div>
                <strong style={{ fontSize: '0.94rem', color: 'var(--ink)' }}>{t('under1000')}</strong>
              </div>
              <ChevronRight size={17} color="var(--muted)" />
            </button>

            <button
              type="button"
              className="budget-card"
              onClick={() => {
                setMaxPrice('2500');
                setSort('price_asc');
              }}
            >
              <div>
                <div style={{ fontSize: '0.71rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--green)', letterSpacing: '0.04em' }}>
                  {t('budgetValueTag')}
                </div>
                <strong style={{ fontSize: '0.94rem', color: 'var(--ink)' }}>{t('under2500')}</strong>
              </div>
              <ChevronRight size={17} color="var(--muted)" />
            </button>

            <button
              type="button"
              className="budget-card"
              onClick={() => setSort('rating')}
            >
              <div>
                <div style={{ fontSize: '0.71rem', fontWeight: 700, textTransform: 'uppercase', color: '#d97706', letterSpacing: '0.04em' }}>
                  {t('budgetTopRatedTag')}
                </div>
                <strong style={{ fontSize: '0.94rem', color: 'var(--ink)' }}>{t('budgetTopRatedTitle')}</strong>
              </div>
              <ChevronRight size={17} color="var(--muted)" />
            </button>

            <button
              type="button"
              className="budget-card"
              onClick={() => setSelectedCategory('Grocery & Gourmet')}
            >
              <div>
                <div style={{ fontSize: '0.71rem', fontWeight: 700, textTransform: 'uppercase', color: '#059669', letterSpacing: '0.04em' }}>
                  {t('budgetPantryTag')}
                </div>
                <strong style={{ fontSize: '0.94rem', color: 'var(--ink)' }}>{translateCategory(language, 'Grocery & Gourmet')}</strong>
              </div>
              <ChevronRight size={17} color="var(--muted)" />
            </button>
          </section>

          {/* Lightning Deals — Flash Sale Countdown Shelf */}
          {topDeals.length > 0 && (
            <section
              className="shelf-card"
              style={{
                border: '1px solid rgba(245, 158, 11, 0.45)',
                background: 'linear-gradient(135deg, rgba(245, 158, 11, 0.09), rgba(239, 68, 68, 0.05))',
              }}
            >
              <div className="shelf-header" style={{ flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
                      color: '#fff',
                      padding: '4px 10px',
                      borderRadius: 999,
                      fontSize: '0.78rem',
                      fontWeight: 800,
                    }}
                  >
                    <Zap size={14} fill="currentColor" /> {t('lightningDeals')}
                  </span>
                  <span style={{ fontSize: '0.84rem', color: 'var(--muted)', fontWeight: 600 }}>
                    {t('endsIn')}:
                  </span>
                  <span
                    className="tabular"
                    style={{
                      background: '#111827',
                      color: '#fbbf24',
                      padding: '4px 10px',
                      borderRadius: 6,
                      fontWeight: 800,
                      fontSize: '0.86rem',
                      letterSpacing: '0.04em',
                    }}
                  >
                    {flashCountdown}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-amber btn-sm"
                  onClick={() => {
                    setMaxPrice('2500');
                    setSort('price_asc');
                  }}
                >
                  {t('viewAllDeals')}
                </button>
              </div>

              <div className="shelf-scroll">
                {topDeals.slice(0, 5).map((item, idx) => {
                  const pct = item.mrp > item.price ? Math.round(((item.mrp - item.price) / item.mrp) * 100) : 0;
                  const claimedPct = Math.min(92, 58 + idx * 7 + (Number(item.reviewCount || 0) % 15));
                  return (
                    <Link
                      key={`flash-${item.id}`}
                      to={`/product/${item.id}`}
                      className="mini-deal-card"
                      style={{ position: 'relative' }}
                    >
                      {pct > 0 && (
                        <span
                          style={{
                            position: 'absolute',
                            top: 14,
                            left: 14,
                            zIndex: 2,
                            background: '#111315',
                            color: '#faf8f5',
                            fontSize: '0.68rem',
                            fontWeight: 800,
                            padding: '3px 7px',
                            borderRadius: 6,
                          }}
                        >
                          -{pct}%
                        </span>
                      )}
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        onError={(e) => {
                          e.currentTarget.src = 'https://placehold.co/600x450/f3f0ea/3f444e?text=Kartify';
                        }}
                      />
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.name}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <strong className="tabular" style={{ fontSize: '0.92rem' }}>
                          ₹{Number(item.price).toLocaleString('en-IN')}
                        </strong>
                        {item.mrp > item.price && (
                          <span style={{ textDecoration: 'line-through', color: 'var(--muted)', fontSize: '0.75rem' }}>
                            ₹{Number(item.mrp).toLocaleString('en-IN')}
                          </span>
                        )}
                      </div>
                      <div style={{ marginTop: 6 }}>
                        <div
                          style={{
                            height: 5,
                            borderRadius: 99,
                            background: 'var(--border)',
                            overflow: 'hidden',
                          }}
                        >
                          <div
                            style={{
                              width: `${claimedPct}%`,
                              height: '100%',
                              background: 'linear-gradient(90deg, #f59e0b, #dc2626)',
                            }}
                          />
                        </div>
                        <div style={{ fontSize: '0.7rem', color: '#ea580c', fontWeight: 700, marginTop: 3 }}>
                          {claimedPct}% {t('claimedSuffix')}
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {/* Best Discounts Shelf */}
          {topDeals.length > 0 && (
            <section className="shelf-card">
              <div className="shelf-header">
                <h2 style={{ fontSize: '1.12rem', fontWeight: 800 }}>{t('topDealsTitle')}</h2>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    setMaxPrice('2500');
                    setSort('price_asc');
                  }}
                >
                  {t('viewAllDeals')}
                </button>
              </div>

              <div className="shelf-scroll">
                {topDeals.map((item) => {
                  const pct = item.mrp > item.price ? Math.round(((item.mrp - item.price) / item.mrp) * 100) : 0;
                  return (
                    <Link key={item.id} to={`/product/${item.id}`} className="mini-deal-card">
                      <img
                        src={item.imageUrl}
                        alt={item.name}
                        onError={(e) => {
                          e.currentTarget.src = 'https://placehold.co/600x450/f3f0ea/3f444e?text=Kartify';
                        }}
                      />
                      <div style={{ fontSize: '0.82rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {item.name}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <strong className="tabular" style={{ fontSize: '0.9rem' }}>
                          ₹{Number(item.price).toLocaleString('en-IN')}
                        </strong>
                        {pct > 0 && (
                          <span style={{ color: 'var(--green)', fontSize: '0.74rem', fontWeight: 700 }}>
                            {pct}% {t('offSuffix')}
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}

          {/* Cookie-Backed Recently Viewed Shelf */}
          {recentlyViewedProducts.length > 0 && (
            <section className="shelf-card">
              <div className="shelf-header">
                <h2 style={{ fontSize: '1.08rem', fontWeight: 800 }}>{t('recentlyViewed')}</h2>
                <span style={{ fontSize: '0.76rem', color: 'var(--muted)' }}>{t('savedInCookie')}</span>
              </div>
              <div className="shelf-scroll">
                {recentlyViewedProducts.map((item) => (
                  <Link key={item.id} to={`/product/${item.id}`} className="mini-deal-card">
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      onError={(e) => {
                        e.currentTarget.src = 'https://placehold.co/600x450/f3f0ea/3f444e?text=Kartify';
                      }}
                    />
                    <div style={{ fontSize: '0.82rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.name}
                    </div>
                    <strong className="tabular" style={{ fontSize: '0.88rem' }}>
                      ₹{Number(item.price).toLocaleString('en-IN')}
                    </strong>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Catalog with Left Desktop Sidebar */}
      <div className="catalog-layout">
        <aside className="filter-sidebar">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 10, borderBottom: '1px solid var(--border)' }}>
            <strong style={{ fontSize: '0.94rem' }}>{t('filters')}</strong>
            {(selectedCategory || maxPrice || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('');
                  setMaxPrice('');
                  setSearchQuery('');
                }}
                style={{ border: 'none', background: 'transparent', color: 'var(--brand)', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer' }}
              >
                {t('clearAll')}
              </button>
            )}
          </div>

          <div className="filter-group">
            <div className="filter-title">{t('categoryLabel')}</div>
            <label className="filter-option">
              <input
                type="radio"
                name="cat"
                checked={selectedCategory === ''}
                onChange={() => setSelectedCategory('')}
              />
              <span>{t('allCategories')}</span>
            </label>
            {categories.map((cat) => (
              <label key={cat} className="filter-option">
                <input
                  type="radio"
                  name="cat"
                  checked={selectedCategory === cat}
                  onChange={() => setSelectedCategory(cat)}
                />
                <span>{translateCategory(language, cat)}</span>
              </label>
            ))}
          </div>

          <div className="filter-group">
            <div className="filter-title">{t('priceLabel')}</div>
            {[
              { value: '', label: t('anyPrice') },
              { value: '1000', label: t('under1000') },
              { value: '2500', label: t('under2500') },
              { value: '20000', label: t('under20000') },
            ].map((opt) => (
              <label key={opt.value || 'any'} className="filter-option">
                <input
                  type="radio"
                  name="price"
                  checked={maxPrice === opt.value}
                  onChange={() => setMaxPrice(opt.value)}
                />
                <span>{opt.label}</span>
              </label>
            ))}
          </div>
        </aside>

        <div>
          <div className="toolbar">
            <div>
              <strong style={{ fontSize: '0.98rem' }}>
                {selectedCategory
                  ? translateCategory(language, selectedCategory)
                  : searchQuery
                  ? `"${searchQuery}"`
                  : t('exploreFullCatalog')}
              </strong>
              <span style={{ color: 'var(--muted)', fontSize: '0.84rem', marginLeft: 8 }} className="tabular">
                ({products.length} {products.length === 1 ? t('itemSingular') : t('itemPlural')})
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <SlidersHorizontal size={14} color="var(--muted)" />
                <select
                  className="select-input"
                  style={{ width: 'auto', padding: '7px 10px', fontSize: '0.84rem' }}
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                >
                  <option value="">{t('allPrices')}</option>
                  <option value="1000">{t('under1000')}</option>
                  <option value="2500">{t('under2500')}</option>
                  <option value="20000">{t('under20000')}</option>
                </select>
              </div>

              <select
                className="select-input"
                style={{ width: 'auto', padding: '7px 10px', fontSize: '0.84rem' }}
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="featured">{t('sortFeatured')}</option>
                <option value="price_asc">{t('sortPriceAsc')}</option>
                <option value="price_desc">{t('sortPriceDesc')}</option>
                <option value="rating">{t('sortRating')}</option>
              </select>
            </div>
          </div>

          {loading ? (
            <div className="card" style={{ textAlign: 'center', padding: 48, color: 'var(--muted)' }}>
              {t('loadingProducts')}
            </div>
          ) : products.length === 0 ? (
            <div className="card" style={{ textAlign: 'center', padding: 48 }}>
              <h3>{t('noMatchingProducts')}</h3>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ marginTop: 14 }}
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCategory('');
                  setMaxPrice('');
                }}
              >
                {t('resetFilters')}
              </button>
            </div>
          ) : (
            <div className="product-grid">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Store Guarantees */}
      <section className="trust-strip">
        <div className="trust-item">
          <Truck size={20} color="var(--brand)" />
          <div>
            <strong>{t('freeShippingTitle')}</strong>
            <div style={{ color: 'var(--muted)', fontSize: '0.76rem' }}>{t('freeShippingSub')}</div>
          </div>
        </div>
        <div className="trust-item">
          <CreditCard size={20} color="var(--brand)" />
          <div>
            <strong>{t('securePaymentsTitle')}</strong>
            <div style={{ color: 'var(--muted)', fontSize: '0.76rem' }}>{t('verifiedPaymentIds')}</div>
          </div>
        </div>
        <div className="trust-item">
          <RotateCcw size={20} color="var(--brand)" />
          <div>
            <strong>{t('sevenDayReturnsTitle')}</strong>
            <div style={{ color: 'var(--muted)', fontSize: '0.76rem' }}>{t('easyReplacement')}</div>
          </div>
        </div>
        <div className="trust-item">
          <ShieldCheck size={20} color="var(--brand)" />
          <div>
            <strong>{t('kartifyAssuredTitle')}</strong>
            <div style={{ color: 'var(--muted)', fontSize: '0.76rem' }}>{t('genuineBrands')}</div>
          </div>
        </div>
      </section>
    </div>
  );
}
