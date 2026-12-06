import React, { useState } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import RagChatWidget from './components/RagChatWidget';
import AppRoutes from './routes';
import { acceptCookieConsent, hasCookieConsent } from './utils/cookies';

function AppShell() {
  const { toast } = useApp();
  const location = useLocation();
  const [cookieAccepted, setCookieAccepted] = useState(() => hasCookieConsent());

  const isAdminRoute =
    location.pathname.startsWith('/admin') || location.pathname.startsWith('/seller');

  return (
    <>
      {!isAdminRoute && <Navbar />}
      {toast && (
        <div className={`toast-banner toast-${toast.type}`}>
          {toast.message}
        </div>
      )}
      <main style={{ minHeight: isAdminRoute ? '100vh' : '72vh' }}>
        <AppRoutes />
      </main>
      {!isAdminRoute && <Footer />}
      {!isAdminRoute && <RagChatWidget />}

      {!isAdminRoute && !cookieAccepted && (
        <div className="cookie-banner no-print">
          <span>
            Kartify uses cookies to keep your session secure, save your delivery pincode, and remember recently viewed items.
          </span>
          <button
            type="button"
            className="btn btn-amber btn-sm"
            onClick={() => {
              acceptCookieConsent();
              setCookieAccepted(true);
            }}
          >
            Accept Cookies
          </button>
        </div>
      )}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </BrowserRouter>
  );
}
