export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');
const TOKEN_STORAGE_KEY = 'kartify_auth_token';

export function getStoredAuthToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // ignore storage access issues
  }
}

export async function apiRequest(path, options = {}) {
  const url = `${API_BASE_URL}/api${path}`;
  const token = getStoredAuthToken();

  const response = await fetch(url, {
    credentials: 'include',
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    if (response.status === 401 && !path.startsWith('/auth/')) {
      setStoredAuthToken(null);
    }
    const errMsg = data?.error || data?.message || `Request failed (${response.status})`;
    const err = new Error(errMsg);
    err.status = response.status;
    throw err;
  }

  return data;
}

export const authApi = {
  sendRegisterOtp: (payload) =>
    apiRequest('/auth/register/send-otp', { method: 'POST', body: JSON.stringify(payload) }),
  register: (payload) => apiRequest('/users/register', { method: 'POST', body: JSON.stringify(payload) }),
  registerAdmin: (payload) => apiRequest('/auth/admin/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: async (payload) => {
    const data = await apiRequest('/auth/login', { method: 'POST', body: JSON.stringify(payload) });
    if (data?.token) {
      setStoredAuthToken(data.token);
    }
    return data;
  },
  logout: async () => {
    try {
      return await apiRequest('/auth/logout', { method: 'POST' });
    } finally {
      setStoredAuthToken(null);
    }
  },
  requestResetOtp: (payload) =>
    apiRequest('/auth/forgot-password/request-otp', { method: 'POST', body: JSON.stringify(payload) }),
  resetPassword: (payload) =>
    apiRequest('/auth/forgot-password/reset', { method: 'POST', body: JSON.stringify(payload) }),
};

export const userApi = {
  getProfile: () => apiRequest('/users/me'),
  updateProfile: (payload) => apiRequest('/users/me', { method: 'PUT', body: JSON.stringify(payload) }),
};

export const addressApi = {
  list: () => apiRequest('/addresses'),
  add: (payload) => apiRequest('/addresses', { method: 'POST', body: JSON.stringify(payload) }),
  setDefault: (id) => apiRequest(`/addresses/${id}/default`, { method: 'PATCH' }),
  remove: (id) => apiRequest(`/addresses/${id}`, { method: 'DELETE' }),
};

export const productApi = {
  list: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.q) qs.set('q', params.q);
    if (params.category) qs.set('category', params.category);
    if (params.sort) qs.set('sort', params.sort);
    if (params.minPrice) qs.set('minPrice', params.minPrice);
    if (params.maxPrice) qs.set('maxPrice', params.maxPrice);
    const queryStr = qs.toString();
    return apiRequest(`/products${queryStr ? `?${queryStr}` : ''}`);
  },
  categories: () => apiRequest('/categories'),
  details: (id) => apiRequest(`/products/${id}`),
  addReview: (id, payload) => apiRequest(`/products/${id}/reviews`, { method: 'POST', body: JSON.stringify(payload) }),
  visualSearch: (payload) =>
    apiRequest('/products/visual-search', { method: 'POST', body: JSON.stringify(payload) }),
};

export const cartApi = {
  get: () => apiRequest('/cart'),
  count: () => apiRequest('/cart/count'),
  add: (productId, quantity = 1) =>
    apiRequest('/cart/add', { method: 'POST', body: JSON.stringify({ productId, quantity }) }),
  update: (productId, quantity) =>
    apiRequest('/cart/update', { method: 'PUT', body: JSON.stringify({ productId, quantity }) }),
  remove: (productId) =>
    apiRequest(`/cart/remove?productId=${encodeURIComponent(productId)}`, { method: 'DELETE' }),
};

export const orderApi = {
  place: (payload) => apiRequest('/orders', { method: 'POST', body: JSON.stringify(payload) }),
  list: (params = {}) => {
    const qs = new URLSearchParams();
    if (params.status && params.status !== 'SUCCESS') qs.set('status', params.status);
    if (params.q) qs.set('q', params.q);
    const queryStr = qs.toString();
    return apiRequest(`/orders${queryStr ? `?${queryStr}` : ''}`);
  },
  summary: () => apiRequest('/orders/summary'),
  details: (id) => apiRequest(`/orders/${id}`),
  tracking: (id) => apiRequest(`/orders/${id}/tracking`),
  requestCancelOtp: (id) =>
    apiRequest(`/orders/${encodeURIComponent(id)}/cancel/request-otp`, { method: 'POST' }),
  cancel: (id, reason = '', otp = '') =>
    apiRequest(`/orders/${encodeURIComponent(id)}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason, otp }),
    }),
  returnOrder: (id, reason = '') =>
    apiRequest(`/orders/${id}/return`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  paymentHistory: () => apiRequest('/orders/payments/history'),
};

export const paymentApi = {
  createOrder: (payload) =>
    apiRequest('/payments/create-order', { method: 'POST', body: JSON.stringify(payload) }),
  verify: (payload) =>
    apiRequest('/payments/verify', { method: 'POST', body: JSON.stringify(payload) }),
  fail: (payload) =>
    apiRequest('/payments/fail', { method: 'POST', body: JSON.stringify(payload) }),
  history: () => apiRequest('/payments/history'),
  details: (id) => apiRequest(`/payments/${id}`),
};

export const adminApi = {
  analytics: () => apiRequest('/admin/analytics'),
  users: () => apiRequest('/admin/users'),
  getUserById: (userId) => apiRequest(`/admin/user/getbyid?userId=${encodeURIComponent(userId)}`),
  modifyUser: (payload) =>
    apiRequest('/admin/user/modify', { method: 'PUT', body: JSON.stringify(payload) }),
  orders: () => apiRequest('/admin/orders'),
  updateOrderStatus: (orderId, payload = {}) =>
    apiRequest(`/admin/orders/${encodeURIComponent(orderId)}/status`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  verifyDeliveryOtp: (orderId, otp, note = '') =>
    apiRequest(`/admin/orders/${encodeURIComponent(orderId)}/verify-delivery-otp`, {
      method: 'POST',
      body: JSON.stringify({ otp, note }),
    }),
  payments: () => apiRequest('/admin/payments'),
  products: () => apiRequest('/admin/products'),
  addProduct: (payload) =>
    apiRequest('/admin/products/add', { method: 'POST', body: JSON.stringify(payload) }),
  createProduct: (payload) =>
    apiRequest('/admin/products/add', { method: 'POST', body: JSON.stringify(payload) }),
  updateProduct: (id, payload) =>
    apiRequest(`/admin/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  deleteProduct: (id) =>
    apiRequest(`/admin/products/delete?productId=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
  categories: () => apiRequest('/admin/categories'),
  createCategory: (categoryName) =>
    apiRequest('/admin/categories', { method: 'POST', body: JSON.stringify({ categoryName }) }),
  dailyReport: (date) =>
    apiRequest(`/admin/business/daily${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  monthlyReport: (month, year) =>
    apiRequest(`/admin/business/monthly?month=${encodeURIComponent(month)}&year=${encodeURIComponent(year)}`),
  yearlyReport: (year) =>
    apiRequest(`/admin/business/yearly?year=${encodeURIComponent(year)}`),
  overallReport: () => apiRequest('/admin/business/overall'),
  coupons: () => apiRequest('/admin/coupons'),
  createCoupon: (payload) =>
    apiRequest('/admin/coupons', { method: 'POST', body: JSON.stringify(payload) }),
  toggleCoupon: (id) =>
    apiRequest(`/admin/coupons/${encodeURIComponent(id)}/toggle`, { method: 'PATCH' }),
  deleteCoupon: (id) =>
    apiRequest(`/admin/coupons/${encodeURIComponent(id)}`, { method: 'DELETE' }),
};

export const couponApi = {
  active: () => apiRequest('/coupons/active'),
  validate: (code, subtotal) =>
    apiRequest('/coupons/validate', { method: 'POST', body: JSON.stringify({ code, subtotal }) }),
};

export const walletApi = {
  get: () => apiRequest('/wallet'),
};

export const wishlistApi = {
  list: () => apiRequest('/wishlist'),
  ids: () => apiRequest('/wishlist/ids'),
  toggle: (productId) =>
    apiRequest(`/wishlist/toggle/${encodeURIComponent(productId)}`, { method: 'POST' }),
  remove: (productId) =>
    apiRequest(`/wishlist/${encodeURIComponent(productId)}`, { method: 'DELETE' }),
};

export const notificationsApi = {
  list: () => apiRequest('/notifications'),
  markRead: (id) => apiRequest(`/notifications/${encodeURIComponent(id)}/read`, { method: 'PATCH' }),
  markAllRead: () => apiRequest('/notifications/read-all', { method: 'PATCH' }),
};

export const chatApi = {
  status: () => apiRequest('/chat/status'),
  rag: (payload) => apiRequest('/chat/rag', { method: 'POST', body: JSON.stringify(payload) }),
};

export const sellerApi = adminApi;
