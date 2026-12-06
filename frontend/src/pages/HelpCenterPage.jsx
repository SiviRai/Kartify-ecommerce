import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronDown,
  ChevronUp,
  CreditCard,
  Headphones,
  KeyRound,
  MessageSquare,
  Package,
  RotateCcw,
  Search,
  Send,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const HELP_TOPICS = [
  {
    id: 'orders',
    title: 'Orders & Live Tracking',
    desc: 'Track shipping stages, delivery dates, and partner updates.',
    icon: Truck,
    link: '/orders',
  },
  {
    id: 'otp',
    title: 'Delivery & Cancel OTP',
    desc: 'How 6-digit OTP protects delivery handover & order cancellations.',
    icon: KeyRound,
    link: '/orders',
  },
  {
    id: 'returns',
    title: 'Returns & Refunds',
    desc: '7-day easy returns and instant Razorpay refund timelines.',
    icon: RotateCcw,
    link: '/orders',
  },
  {
    id: 'payments',
    title: 'Payments & Razorpay',
    desc: 'UPI, Card, Netbanking, COD & failed payment recovery.',
    icon: CreditCard,
    link: '/dashboard?tab=payments',
  },
  {
    id: 'security',
    title: 'Account & Password Reset',
    desc: 'Manage your profile details, security & Forgot Password OTP.',
    icon: ShieldCheck,
    link: '/dashboard?tab=settings',
  },
  {
    id: 'packages',
    title: 'Manage Saved Addresses',
    desc: 'Add, remove, or update your home & office delivery addresses.',
    icon: Package,
    link: '/dashboard?tab=addresses',
  },
];

const FAQS = [
  {
    category: 'OTP & Delivery',
    q: 'Where do I find my 6-digit Delivery OTP?',
    a: 'As soon as your order moves to "Out for Delivery", your unique 6-digit Delivery OTP appears in two places: inside the yellow OTP banner on your My Orders & Tracking page, and inside your top-right Notification Bell icon.',
  },
  {
    category: 'OTP & Cancel',
    q: 'Why does cancelling an order ask for a Cancel OTP?',
    a: 'Cancel OTP verification protects your orders from accidental cancellations. Click "Send Cancel OTP" in the cancel modal, enter the 6-digit OTP from your Notification Bell, and your stock & refund will process immediately.',
  },
  {
    category: 'Payments',
    q: 'My Razorpay payment failed or I closed the popup — what happens to my cart?',
    a: 'Your cart items remain 100% preserved if a Razorpay checkout fails or is cancelled. Only verified Razorpay signatures or confirmed COD checkouts create confirmed orders.',
  },
  {
    category: 'Returns & Refunds',
    q: 'How long do refunds take after cancelling or returning an order?',
    a: 'Refunds for prepaid Razorpay orders are initiated immediately upon OTP-verified cancellation or delivery return and typically reflect in 3–5 business days.',
  },
  {
    category: 'Account',
    q: 'I forgot my password — how can I recover my account?',
    a: 'Click "Forgot Password?" on either the Customer Sign In (/login) or Admin Sign In (/admin/login) page, enter your username or email, verify the 6-digit OTP, and set a new password.',
  },
];

export default function HelpCenterPage() {
  const { user, showToast } = useApp();
  const [search, setSearch] = useState('');
  const [openFaqIdx, setOpenFaqIdx] = useState(0);
  const [ticket, setTicket] = useState({
    category: 'Order & Delivery Issue',
    orderId: '',
    message: '',
  });
  const [submittedTicket, setSubmittedTicket] = useState(null);

  const filteredFaqs = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return FAQS;
    return FAQS.filter(
      (f) =>
        f.q.toLowerCase().includes(q) ||
        f.a.toLowerCase().includes(q) ||
        f.category.toLowerCase().includes(q)
    );
  }, [search]);

  const handleTicketSubmit = (e) => {
    e.preventDefault();
    if (!ticket.message.trim()) return;
    const ticketNo = 'SUP' + Math.floor(100000 + Math.random() * 900000);
    setSubmittedTicket({
      id: ticketNo,
      category: ticket.category,
      orderId: ticket.orderId.trim(),
      createdAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
    });
    setTicket({ category: 'Order & Delivery Issue', orderId: '', message: '' });
    showToast(`Support ticket #${ticketNo} submitted!`);
  };

  return (
    <div className="container page-section">
      {/* Hero Banner */}
      <div
        className="card"
        style={{
          marginBottom: 18,
          background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
          color: '#fff',
          border: 'none',
          padding: '26px 24px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
          <Headphones size={22} color="#fbbf24" />
          <span style={{ fontSize: '0.78rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#fde68a' }}>
            Kartify 24x7 Help Center
          </span>
        </div>
        <h1 style={{ fontSize: '1.55rem', fontWeight: 800, marginBottom: 6 }}>
          Hi {user?.fullName?.split(' ')[0] || 'there'}, how can we help you today?
        </h1>
        <p style={{ color: '#cbd5e1', fontSize: '0.9rem', marginBottom: 16, maxWidth: 640 }}>
          Find instant answers about live order tracking, 6-digit Delivery &amp; Cancel OTPs, Razorpay refunds, and account settings.
        </p>

        <div style={{ position: 'relative', maxWidth: 480 }}>
          <Search size={16} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
          <input
            type="search"
            className="text-input"
            style={{ paddingLeft: 38, background: 'var(--surface)', color: 'var(--ink)' }}
            placeholder="Search help topics (e.g. OTP, refund, Razorpay, password)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Quick Topic Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
          gap: 12,
          marginBottom: 20,
        }}
      >
        {HELP_TOPICS.map((topic) => {
          const Icon = topic.icon;
          return (
            <Link
              key={topic.id}
              to={topic.link}
              className="card"
              style={{ display: 'flex', gap: 12, alignItems: 'flex-start' }}
            >
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 9,
                  background: 'var(--surface-subtle)',
                  border: '1px solid var(--border)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'var(--brand)',
                  flexShrink: 0,
                }}
              >
                <Icon size={18} />
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem' }}>{topic.title}</div>
                <div style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: 2 }}>{topic.desc}</div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* FAQs + Contact Support */}
      <div className="two-col-layout">
        <div className="card">
          <h2 style={{ fontSize: '1.08rem', fontWeight: 800, marginBottom: 12 }}>
            Frequently Asked Questions ({filteredFaqs.length})
          </h2>
          {filteredFaqs.length === 0 ? (
            <p style={{ color: 'var(--muted)', fontSize: '0.88rem' }}>
              No FAQs matched &ldquo;{search}&rdquo;. Try submitting a support request on the right!
            </p>
          ) : (
            <div style={{ display: 'grid', gap: 8 }}>
              {filteredFaqs.map((faq, idx) => {
                const open = openFaqIdx === idx;
                return (
                  <div
                    key={faq.q}
                    style={{
                      border: '1px solid var(--border)',
                      borderRadius: 8,
                      background: 'var(--surface-subtle)',
                      overflow: 'hidden',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqIdx(open ? -1 : idx)}
                      style={{
                        width: '100%',
                        padding: '11px 13px',
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--ink)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 10,
                        textAlign: 'left',
                        fontWeight: 700,
                        fontSize: '0.88rem',
                        cursor: 'pointer',
                      }}
                    >
                      <span>{faq.q}</span>
                      {open ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    </button>
                    {open && (
                      <div style={{ padding: '0 13px 12px', fontSize: '0.84rem', color: 'var(--ink-secondary)', lineHeight: 1.5 }}>
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="card">
          <h2 style={{ fontSize: '1.08rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <MessageSquare size={18} color="var(--brand)" /> Contact Customer Support
          </h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--muted)', marginBottom: 14 }}>
            Need help with a specific order, OTP, or refund? Raise a support ticket below.
          </p>

          {submittedTicket && (
            <div
              style={{
                background: 'var(--green-soft)',
                color: 'var(--green)',
                padding: '10px 12px',
                borderRadius: 8,
                fontSize: '0.84rem',
                fontWeight: 600,
                marginBottom: 14,
              }}
            >
              Ticket <strong>#{submittedTicket.id}</strong> ({submittedTicket.category}) logged at {submittedTicket.createdAt}.
            </div>
          )}

          <form onSubmit={handleTicketSubmit} style={{ display: 'grid', gap: 11 }}>
            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Issue Category
              </label>
              <select
                className="text-input"
                value={ticket.category}
                onChange={(e) => setTicket({ ...ticket, category: e.target.value })}
              >
                <option>Order &amp; Delivery Issue</option>
                <option>Delivery / Cancel OTP Help</option>
                <option>Payment or Refund Query</option>
                <option>Account &amp; Password Help</option>
                <option>Other</option>
              </select>
            </div>
            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Order ID (optional)
              </label>
              <input
                className="text-input"
                placeholder="e.g. ORD20261202..."
                value={ticket.orderId}
                onChange={(e) => setTicket({ ...ticket, orderId: e.target.value })}
              />
            </div>
            <div>
              <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: 4 }}>
                Describe your issue *
              </label>
              <textarea
                className="text-input"
                rows={4}
                placeholder="Tell us what happened..."
                value={ticket.message}
                onChange={(e) => setTicket({ ...ticket, message: e.target.value })}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary btn-sm" style={{ width: 'fit-content' }}>
              <Send size={14} /> Submit Support Ticket
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
