import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Coins,
  CreditCard,
  Landmark,
  Lock,
  MapPin,
  Plus,
  ShieldCheck,
  Smartphone,
  Tag,
  Wallet,
  X,
} from 'lucide-react';
import { addressApi, couponApi, orderApi, paymentApi, walletApi } from '../api/client';
import { useApp } from '../context/AppContext';

const PAYMENT_OPTIONS = [
  {
    id: 'RAZORPAY',
    label: 'Razorpay Online (UPI, Cards, NetBanking, Wallets)',
    icon: ShieldCheck,
    hint: 'Recommended — Instant verified checkout in Razorpay Test Mode',
  },
  { id: 'UPI', label: 'UPI (GPay, PhonePe, Paytm)', icon: Smartphone, hint: 'Pay via Razorpay UPI' },
  { id: 'DEBIT_CARD', label: 'Debit Card', icon: CreditCard, hint: 'Pay securely via Razorpay Checkout' },
  { id: 'CREDIT_CARD', label: 'Credit Card', icon: CreditCard, hint: 'Pay securely via Razorpay Checkout' },
  { id: 'NET_BANKING', label: 'Net Banking', icon: Landmark, hint: 'Pay securely via Razorpay Checkout' },
  { id: 'CASH_ON_DELIVERY', label: 'Cash on Delivery', icon: Wallet, hint: 'Pay via Cash or UPI when delivered' },
];

function ensureRazorpayLoaded() {
  if (typeof window !== 'undefined' && typeof window.Razorpay === 'function') {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const existing = document.querySelector('script[src="https://checkout.razorpay.com/v1/checkout.js"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(typeof window.Razorpay === 'function'));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(typeof window.Razorpay === 'function');
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const { user, token, cart, refreshCart, refreshProfile, refreshDefaultAddress, showToast } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const buyNowProduct = location.state?.buyNowProduct || null;
  const buyNowQuantity = location.state?.buyNowQuantity || 1;

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    recipientName: '',
    phone: '',
    addressLine: '',
    landmark: '',
    city: '',
    state: '',
    pincode: '',
    addressType: 'Home',
  });

  const [paymentMethod, setPaymentMethod] = useState('RAZORPAY');
  const [placing, setPlacing] = useState(false);
  const [paymentBanner, setPaymentBanner] = useState(null);

  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const [walletBalance, setWalletBalance] = useState(Number(user?.superCoins || 0));
  const [useSuperCoins, setUseSuperCoins] = useState(false);

  useEffect(() => {
    if (!token) {
      navigate('/login');
      return;
    }
    addressApi
      .list()
      .then((list) => {
        setAddresses(list);
        if (list.length > 0) {
          setSelectedAddressId(list[0].id);
        } else {
          setShowAddressForm(true);
        }
      })
      .catch((err) => showToast(err.message, 'error'));
    couponApi.active().then((list) => setAvailableCoupons(Array.isArray(list) ? list : [])).catch(() => {});
    walletApi.get().then((w) => setWalletBalance(Number(w?.balance ?? 0))).catch(() => {});
  }, [token, navigate, showToast]);

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    try {
      const saved = await addressApi.add({ ...newAddress, isDefault: true });
      setAddresses((prev) => [saved, ...prev]);
      setSelectedAddressId(saved.id);
      setShowAddressForm(false);
      setNewAddress({
        recipientName: '',
        phone: '',
        addressLine: '',
        landmark: '',
        city: '',
        state: '',
        pincode: '',
        addressType: 'Home',
      });
      showToast('Delivery address saved!');
      await refreshDefaultAddress();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const subtotal = buyNowProduct
    ? Number(buyNowProduct.price) * buyNowQuantity
    : Number(cart.subtotal || 0);
  const deliveryFee = subtotal > 0 && subtotal <= 999 ? 50 : 0;
  const couponDiscount = Number(appliedCoupon?.discountAmount || 0);
  const afterCoupon = Math.max(1, subtotal + deliveryFee - couponDiscount);
  const maxRedeemableCoins = Math.max(
    0,
    Math.min(
      walletBalance,
      500,
      Math.floor(subtotal * 0.2),
      Math.floor(Math.max(0, afterCoupon - 1))
    )
  );
  const coinsUsed = useSuperCoins ? maxRedeemableCoins : 0;
  const totalAmount = subtotal > 0 ? Math.max(1, afterCoupon - coinsUsed) : 0;
  const estimatedCoinsEarned = totalAmount > 0 ? Math.max(5, Math.min(500, Math.floor((totalAmount * 4) / 100))) : 0;

  const handleApplyCoupon = async (codeOverride) => {
    const codeToTry = (typeof codeOverride === 'string' ? codeOverride : couponInput).trim().toUpperCase();
    if (!codeToTry) return;
    setApplyingCoupon(true);
    setCouponError('');
    try {
      const res = await couponApi.validate(codeToTry, subtotal);
      setAppliedCoupon({ code: res.code, discountAmount: Number(res.discountAmount || 0), message: res.message });
      setCouponInput(res.code);
      showToast(res.message || `Coupon ${res.code} applied!`);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message);
      showToast(err.message, 'error');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      showToast('Please select or add a delivery address', 'error');
      return;
    }

    setPaymentBanner(null);

    if (paymentMethod === 'CASH_ON_DELIVERY') {
      setPlacing(true);
      try {
        const order = await orderApi.place({
          addressId: selectedAddressId,
          paymentMethod,
          paymentDetails: '',
          buyNowProductId: buyNowProduct?.id || null,
          buyNowQuantity: buyNowProduct ? buyNowQuantity : null,
          couponCode: appliedCoupon?.code || null,
          useSuperCoins,
        });
        await Promise.all([refreshCart(), refreshProfile()]);
        showToast(`Order ${order.orderNumber} confirmed!`);
        navigate(`/order-success/${order.id}`, { state: { order } });
      } catch (err) {
        setPaymentBanner({ type: 'error', title: 'Order Failed', message: err.message });
        showToast(err.message, 'error');
      } finally {
        setPlacing(false);
      }
      return;
    }

    // Razorpay Online Payment Flow
    setPlacing(true);
    try {
      const sdkLoaded = await ensureRazorpayLoaded();
      if (!sdkLoaded) {
        throw new Error('Unable to load Razorpay Checkout SDK. Please check your internet connection.');
      }

      const rzpOrder = await paymentApi.createOrder({
        addressId: selectedAddressId,
        paymentMethod,
        buyNowProductId: buyNowProduct?.id || null,
        buyNowQuantity: buyNowProduct ? buyNowQuantity : null,
        couponCode: appliedCoupon?.code || null,
        useSuperCoins,
      });

      const options = {
        key: rzpOrder.keyId,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency || 'INR',
        name: 'Kartify Store',
        description: 'Kartify Order Payment (Test Mode)',
        order_id: rzpOrder.razorpayOrderId,
        prefill: {
          name: rzpOrder.customerName || '',
          email: rzpOrder.customerEmail || '',
          contact: rzpOrder.customerPhone || '',
        },
        theme: {
          color: '#2874f0',
        },
        handler: async (response) => {
          try {
            const verifyRes = await paymentApi.verify({
              razorpayOrderId: response.razorpay_order_id,
              razorpayPaymentId: response.razorpay_payment_id,
              razorpaySignature: response.razorpay_signature,
              addressId: selectedAddressId,
              paymentMethod,
              buyNowProductId: buyNowProduct?.id || null,
              buyNowQuantity: buyNowProduct ? buyNowQuantity : null,
              couponCode: appliedCoupon?.code || null,
              useSuperCoins,
            });
            await Promise.all([refreshCart(), refreshProfile()]);
            showToast(`Payment verified! Order ${verifyRes.order.orderNumber} confirmed.`);
            navigate(`/orders/${verifyRes.order.id}`);
          } catch (verifyErr) {
            setPaymentBanner({
              type: 'error',
              title: 'Payment Verification Failed',
              message: `${verifyErr.message} Your cart items are still saved so you can retry.`,
            });
            showToast(verifyErr.message, 'error');
            setPlacing(false);
          }
        },
        modal: {
          ondismiss: async () => {
            try {
              await paymentApi.fail({
                razorpayOrderId: rzpOrder.razorpayOrderId,
                reason: 'Payment cancelled by customer',
              });
            } catch {
              // keep UX responsive even if failure log call errors
            }
            setPaymentBanner({
              type: 'warning',
              title: 'Payment Cancelled',
              message: 'You closed the Razorpay checkout before completing payment. Your cart items are preserved — you can try again anytime.',
            });
            showToast('Payment cancelled. Your cart has been preserved.', 'info');
            setPlacing(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', async (response) => {
        const desc =
          response?.error?.description ||
          response?.error?.reason ||
          'Payment declined by gateway';
        try {
          await paymentApi.fail({
            razorpayOrderId: rzpOrder.razorpayOrderId,
            razorpayPaymentId: response?.error?.metadata?.payment_id || null,
            reason: desc,
          });
        } catch {
          // keep UI error visible
        }
        setPaymentBanner({
          type: 'error',
          title: 'Payment Failed',
          message: `${desc}. Your cart items are safe — please retry payment or choose another method.`,
        });
        showToast(`Payment failed: ${desc}`, 'error');
        setPlacing(false);
      });

      rzp.open();
    } catch (err) {
      setPaymentBanner({
        type: 'error',
        title: 'Unable to Start Payment',
        message: err.message,
      });
      showToast(err.message, 'error');
      setPlacing(false);
    }
  };

  return (
    <div className="container page-section">
      <h1 style={{ fontSize: '1.35rem', marginBottom: 14 }}>Secure Checkout &amp; Payment</h1>

      {paymentBanner && (
        <div
          className="card"
          style={{
            marginBottom: 16,
            padding: '12px 16px',
            borderLeft: `4px solid ${paymentBanner.type === 'warning' ? '#d97706' : '#dc2626'}`,
            background: paymentBanner.type === 'warning' ? '#fffbeb' : '#fef2f2',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 10,
          }}
        >
          <AlertCircle
            size={20}
            color={paymentBanner.type === 'warning' ? '#b45309' : '#dc2626'}
            style={{ marginTop: 2, flexShrink: 0 }}
          />
          <div>
            <strong style={{ color: paymentBanner.type === 'warning' ? '#92400e' : '#991b1b' }}>
              {paymentBanner.title}
            </strong>
            <div style={{ fontSize: '0.88rem', color: '#334155', marginTop: 2 }}>
              {paymentBanner.message}
            </div>
          </div>
        </div>
      )}

      <div className="two-col-layout">
        <div style={{ display: 'grid', gap: 16 }}>
          {/* 1. Delivery Address */}
          <div className="card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h2 style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={18} color="var(--primary)" /> 1. Delivery Address
              </h2>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setShowAddressForm((v) => !v)}
              >
                <Plus size={14} /> {showAddressForm ? 'Cancel' : 'Add New Address'}
              </button>
            </div>

            {showAddressForm && (
              <form onSubmit={handleSaveAddress} style={{ display: 'grid', gap: 10, marginBottom: 14, padding: 14, background: '#f8fafc', borderRadius: 10 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
                  <input
                    className="text-input"
                    placeholder="Full Name"
                    value={newAddress.recipientName}
                    onChange={(e) => setNewAddress({ ...newAddress, recipientName: e.target.value })}
                    required
                  />
                  <input
                    className="text-input"
                    placeholder="Phone Number"
                    value={newAddress.phone}
                    onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                    required
                  />
                </div>
                <input
                  className="text-input"
                  placeholder="House No., Street, Area"
                  value={newAddress.addressLine}
                  onChange={(e) => setNewAddress({ ...newAddress, addressLine: e.target.value })}
                  required
                />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
                  <input
                    className="text-input"
                    placeholder="City"
                    value={newAddress.city}
                    onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                    required
                  />
                  <input
                    className="text-input"
                    placeholder="State"
                    value={newAddress.state}
                    onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                    required
                  />
                  <input
                    className="text-input"
                    placeholder="Pincode"
                    value={newAddress.pincode}
                    onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })}
                    required
                  />
                </div>
                <button type="submit" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>
                  Save &amp; Use Address
                </button>
              </form>
            )}

            <div style={{ display: 'grid', gap: 10 }}>
              {addresses.map((addr) => (
                <label
                  key={addr.id}
                  className={`payment-option ${selectedAddressId === addr.id ? 'selected' : ''}`}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <input
                      type="radio"
                      name="address"
                      checked={selectedAddressId === addr.id}
                      onChange={() => setSelectedAddressId(addr.id)}
                    />
                    <div>
                      <strong>{addr.recipientName}</strong>{' '}
                      <span className="badge badge-blue">{addr.addressType}</span>
                      <span style={{ marginLeft: 8, fontSize: '0.88rem', color: 'var(--muted)' }}>
                        {addr.phone}
                      </span>
                      <div style={{ fontSize: '0.88rem', color: '#334155', marginTop: 3 }}>
                        {addr.addressLine}, {addr.city}, {addr.state} - {addr.pincode}
                      </div>
                    </div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* 2. Online Payment Options */}
          <div className="card">
            <h2 style={{ fontSize: '1.05rem', display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <ShieldCheck size={18} color="var(--green)" /> 2. Payment Method
            </h2>

            <div style={{ display: 'grid', gap: 10 }}>
              {PAYMENT_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const active = paymentMethod === opt.id;
                const isOnline = opt.id !== 'CASH_ON_DELIVERY';
                return (
                  <div
                    key={opt.id}
                    className={`payment-option ${active ? 'selected' : ''}`}
                    onClick={() => setPaymentMethod(opt.id)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <input
                        type="radio"
                        name="paymentMethod"
                        checked={active}
                        onChange={() => setPaymentMethod(opt.id)}
                      />
                      <Icon size={18} color="var(--primary)" />
                      <strong style={{ fontSize: '0.94rem' }}>{opt.label}</strong>
                    </div>

                    {active && (
                      <div style={{ fontSize: '0.82rem', color: 'var(--muted)', paddingLeft: 26, display: 'flex', alignItems: 'center', gap: 6 }}>
                        {isOnline && <Lock size={13} color="var(--green)" />}
                        <span>
                          {isOnline
                            ? `${opt.hint}. Kartify redirects payment securely to Razorpay and never collects or stores card numbers, CVV, or PIN.`
                            : opt.hint}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Order Summary */}
        <div className="card" style={{ position: 'sticky', top: 88 }}>
          <h2 style={{ fontSize: '1.05rem', borderBottom: '1px solid var(--border)', paddingBottom: 10, marginBottom: 12 }}>
            Order Summary
          </h2>

          {buyNowProduct ? (
            <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
              <img
                src={buyNowProduct.imageUrl}
                alt={buyNowProduct.name}
                style={{ width: 58, height: 58, borderRadius: 8, objectFit: 'cover' }}
              />
              <div>
                <div style={{ fontWeight: 600, fontSize: '0.9rem' }}>{buyNowProduct.name}</div>
                <div style={{ fontSize: '0.84rem', color: 'var(--muted)' }}>
                  Qty: {buyNowQuantity} × ₹{Number(buyNowProduct.price).toLocaleString('en-IN')}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: 8, marginBottom: 14 }}>
              {cart.items?.map((item) => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.88rem' }}>
                  <span>
                    {item.name} × {item.quantity}
                  </span>
                  <strong>₹{Number(item.itemTotal).toLocaleString('en-IN')}</strong>
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'grid', gap: 8, borderTop: '1px solid var(--border)', paddingTop: 12, fontSize: '0.94rem' }}>
            {/* Promo Coupon Section */}
            <div style={{ padding: '10px', borderRadius: 8, background: 'var(--surface-subtle)', border: '1px solid var(--border)', marginBottom: 4 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.82rem', fontWeight: 700, marginBottom: 6 }}>
                <Tag size={14} color="var(--brand)" /> Promo Coupon
              </div>
              {appliedCoupon ? (
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.84rem', color: 'var(--green)', fontWeight: 700 }}>
                  <span>{appliedCoupon.code} applied (−₹{couponDiscount.toLocaleString('en-IN')})</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponInput('');
                    }}
                    style={{ border: 'none', background: 'transparent', color: 'var(--danger)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center' }}
                    aria-label="Remove coupon"
                  >
                    <X size={15} />
                  </button>
                </div>
              ) : (
                <>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <input
                      className="text-input"
                      style={{ padding: '6px 10px', fontSize: '0.84rem', textTransform: 'uppercase' }}
                      placeholder="Enter code (e.g. KARTIFY10)"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                    />
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={applyingCoupon || !couponInput.trim()}
                      onClick={() => handleApplyCoupon()}
                    >
                      {applyingCoupon ? '...' : 'Apply'}
                    </button>
                  </div>
                  {couponError && (
                    <div style={{ color: 'var(--danger)', fontSize: '0.76rem', marginTop: 4 }}>{couponError}</div>
                  )}
                  {availableCoupons.length > 0 && (
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 8 }}>
                      {availableCoupons.slice(0, 4).map((c) => (
                        <button
                          key={c.code}
                          type="button"
                          onClick={() => handleApplyCoupon(c.code)}
                          style={{
                            border: '1px dashed var(--brand)',
                            background: 'transparent',
                            color: 'var(--brand)',
                            borderRadius: 6,
                            padding: '2px 7px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                          title={c.description}
                        >
                          {c.code}
                        </button>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Kartify SuperCoins Wallet Redeem */}
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                padding: '9px 10px',
                borderRadius: 8,
                border: '1px solid var(--border)',
                background: useSuperCoins ? 'rgba(245, 158, 11, 0.08)' : 'var(--surface-subtle)',
                cursor: maxRedeemableCoins > 0 ? 'pointer' : 'not-allowed',
                opacity: maxRedeemableCoins > 0 ? 1 : 0.6,
                marginBottom: 4,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input
                  type="checkbox"
                  checked={useSuperCoins}
                  disabled={maxRedeemableCoins <= 0}
                  onChange={(e) => setUseSuperCoins(e.target.checked)}
                />
                <div>
                  <div style={{ fontSize: '0.82rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 5 }}>
                    <Coins size={14} color="#f59e0b" /> Use SuperCoins
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--muted)' }}>
                    Balance: {walletBalance} • Max save ₹{maxRedeemableCoins}
                  </div>
                </div>
              </div>
              {useSuperCoins && coinsUsed > 0 && (
                <span style={{ color: '#d97706', fontWeight: 800, fontSize: '0.84rem' }}>−₹{coinsUsed}</span>
              )}
            </label>

            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Subtotal</span>
              <span>₹{subtotal.toLocaleString('en-IN')}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>Delivery Fee</span>
              <span style={{ color: deliveryFee === 0 ? 'var(--green)' : 'inherit' }}>
                {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
              </span>
            </div>
            {couponDiscount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--green)' }}>
                <span>Coupon ({appliedCoupon?.code})</span>
                <span>−₹{couponDiscount.toLocaleString('en-IN')}</span>
              </div>
            )}
            {coinsUsed > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', color: '#d97706' }}>
                <span>SuperCoins Redeemed</span>
                <span>−₹{coinsUsed.toLocaleString('en-IN')}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1.12rem', paddingTop: 6 }}>
              <span>Total Payable</span>
              <span>₹{totalAmount.toLocaleString('en-IN')}</span>
            </div>
            {estimatedCoinsEarned > 0 && (
              <div style={{ fontSize: '0.76rem', color: '#d97706', fontWeight: 700, textAlign: 'right' }}>
                +{estimatedCoinsEarned} SuperCoins on delivery!
              </div>
            )}
          </div>

          <button
            type="button"
            className="btn btn-orange btn-block"
            style={{ marginTop: 16 }}
            disabled={placing || totalAmount <= 0}
            onClick={handlePlaceOrder}
          >
            <CheckCircle2 size={18} />
            {placing
              ? 'Opening Secure Checkout...'
              : paymentMethod === 'CASH_ON_DELIVERY'
              ? `Place COD Order ₹${totalAmount.toLocaleString('en-IN')}`
              : `Pay Now ₹${totalAmount.toLocaleString('en-IN')}`}
          </button>
        </div>
      </div>
    </div>
  );
}
