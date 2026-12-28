// FoodStruct API client. Base '/api' hai, Vite proxy usay FastAPI (127.0.0.1:8000) par bhejta hai.
const API_BASE = '/api';

export function getToken() {
  return localStorage.getItem('fs_token');
}

export function setSession(token, user) {
  if (token) localStorage.setItem('fs_token', token);
  if (user) localStorage.setItem('fs_user', JSON.stringify(user));
}

export function getSavedUser() {
  try {
    return JSON.parse(localStorage.getItem('fs_user'));
  } catch {
    return null;
  }
}

export function clearSession() {
  localStorage.removeItem('fs_token');
  localStorage.removeItem('fs_user');
}

export class BackendDownError extends Error {}

async function request(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { ...options, headers });
  } catch {
    throw new BackendDownError(
      'Backend band hai. Pehle backend chalao: uvicorn api:app --reload',
    );
  }

  const text = await response.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { detail: text };
  }

  if (!response.ok) {
    const detail =
      (data && (data.detail || data.message)) || `Request fail (${response.status})`;
    throw new Error(typeof detail === 'string' ? detail : JSON.stringify(detail));
  }
  return data;
}

// Query string helper: khaali values skip ho jati hain.
function qs(params = {}) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '') search.set(key, value);
  });
  const text = search.toString();
  return text ? `?${text}` : '';
}

// File download (reports PDF/DOCX/CSV): auth header ke saath blob lata hai,
// filename Content-Disposition se nikalta hai, warna fallback naam use hota hai.
export async function downloadFile(path, { method = 'GET', body, fallbackName = 'foodstruct-report' } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new BackendDownError(
      'Backend band hai. Pehle backend chalao: uvicorn api:app --reload',
    );
  }

  if (!response.ok) {
    let detail = `Download fail (${response.status})`;
    try {
      const data = await response.json();
      if (data?.detail) detail = typeof data.detail === 'string' ? data.detail : JSON.stringify(data.detail);
    } catch {
      // JSON nahi aaya, status wala message hi chalega.
    }
    throw new Error(detail);
  }

  const disposition = response.headers.get('Content-Disposition') || '';
  let filename = fallbackName;
  const utf8Match = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  const plainMatch = disposition.match(/filename="?([^";]+)"?/i);
  if (utf8Match) filename = decodeURIComponent(utf8Match[1]);
  else if (plainMatch) filename = plainMatch[1];

  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
  return filename;
}

const get = (path) => request(path);
const post = (path, body) =>
  request(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined });
const put = (path, body) =>
  request(path, { method: 'PUT', body: JSON.stringify(body) });
const del = (path) => request(path, { method: 'DELETE' });

export const api = {
  // Auth / session
  register: (body) => post('/auth/register', body),
  login: (body) => post('/auth/login', body),
  me: () => get('/me'),

  // Profile + saved addresses
  profile: () => get('/profile'),
  updateProfile: (body) => put('/profile', body),
  addresses: () => get('/profile/addresses'),
  addAddress: (body) => post('/profile/addresses', body),
  updateAddress: (id, body) => put(`/profile/addresses/${id}`, body),
  deleteAddress: (id) => del(`/profile/addresses/${id}`),

  // Restaurants / menu / search
  restaurants: (algorithm = 'quick') =>
    get(`/restaurants?algorithm=${encodeURIComponent(algorithm)}`),
  restaurantMenu: (id) => get(`/restaurants/${id}/menu`),
  viewRestaurant: (id) => post(`/restaurants/${id}/view`),
  searchItem: (keyword) => get(`/search/item?keyword=${encodeURIComponent(keyword)}`),
  nearestRestaurant: (params) => get(`/nearest-restaurant${qs(params)}`),

  // Recommendations (customer)
  recommendations: (params = {}) => get(`/recommendations${qs(params)}`),

  // Orders
  placeOrder: (body) => post('/orders', body),
  myOrders: () => get('/orders/my'),
  orderById: (id) => get(`/orders/${id}`),
  cancelOrder: (id) => post(`/orders/${id}/cancel`),
  orderAction: (id, action) => post(`/orders/${id}/${action}`),
  reviewOrder: (id, body) => post(`/orders/${id}/review`, body),

  // Restaurant owner
  restaurantOrders: () => get('/restaurant/orders'),
  addMenuItem: (body) => post('/restaurant/menu', body),
  updateMenuItem: (itemId, body) => put(`/restaurant/menu/${itemId}`, body),
  deleteMenuItem: (itemId) => del(`/restaurant/menu/${itemId}`),
  kitchenProcessNext: () => post('/kitchen/process-next'),

  // Rider
  riderDeliveries: () => get('/rider/deliveries'),
  riderAvailability: (online) => post('/rider/availability', { online }),

  // Admin: overview / stats / management
  adminOverview: () => get('/admin/overview'),
  adminStats: (params = {}) => get(`/admin/stats${qs(params)}`),
  adminCustomers: () => get('/admin/customers'),
  adminRestaurants: () => get('/admin/restaurants'),
  adminOrders: () => get('/admin/orders'),
  adminActivity: () => get('/admin/activity'),
  adminAssignRider: (orderId, body) => post(`/admin/orders/${orderId}/assign-rider`, body),
  adminApprove: (email) => post(`/admin/approve/${encodeURIComponent(email)}`),

  // Admin: reports
  adminReports: (params = {}) => get(`/admin/reports${qs(params)}`),
  adminReportHistory: () => get('/admin/reports/history'),
  generateReport: (body) =>
    downloadFile('/admin/reports/generate', {
      method: 'POST',
      body,
      fallbackName: `foodstruct-${body?.period || 'report'}-report.${body?.format || 'pdf'}`,
    }),
  downloadReportFromHistory: (id, fallbackName) =>
    downloadFile(`/admin/reports/history/${id}/download`, {
      fallbackName: fallbackName || `foodstruct-report-${id}`,
    }),

  // Admin: recommendations management
  adminRecommendations: () => get('/admin/recommendations'),
  adminFeature: (body) => post('/admin/recommendations/feature', body),

  // Map / DSA / notifications
  mapState: () => get('/map/state'),
  route: (params) => get(`/route${qs(params)}`),
  dsaRun: (body) => post('/dsa/run', body),
  notifications: () => get('/notifications'),
};
