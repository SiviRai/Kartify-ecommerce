export function setCookie(name, value, days = 30) {
  const expires = new Date(Date.now() + days * 86400000).toUTCString();
  document.cookie = `${encodeURIComponent(name)}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
}

export function getCookie(name) {
  const prefix = `${encodeURIComponent(name)}=`;
  const parts = document.cookie ? document.cookie.split('; ') : [];
  for (const part of parts) {
    if (part.startsWith(prefix)) {
      return decodeURIComponent(part.slice(prefix.length));
    }
  }
  return '';
}

export function getDeliveryPincode(userId = null) {
  const key = userId ? `kartify_pincode_${userId}` : 'kartify_pincode_guest';
  return getCookie(key) || '110001';
}

export function saveDeliveryPincode(pincode, userId = null) {
  const key = userId ? `kartify_pincode_${userId}` : 'kartify_pincode_guest';
  setCookie(key, pincode, 60);
}

export function getRecentlyViewedIds() {
  try {
    const raw = getCookie('kartify_recent');
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function recordRecentlyViewed(productId) {
  if (!productId) return;
  const current = getRecentlyViewedIds().filter((id) => String(id) !== String(productId));
  const updated = [Number(productId), ...current].slice(0, 8);
  setCookie('kartify_recent', JSON.stringify(updated), 30);
}

export function hasCookieConsent() {
  return getCookie('kartify_consent') === 'accepted';
}

export function acceptCookieConsent() {
  setCookie('kartify_consent', 'accepted', 180);
}
