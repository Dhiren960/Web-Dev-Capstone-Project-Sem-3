import axios from 'axios';

export const TOKEN_KEY = 'easymart_token';
export const GUEST_CART_KEY = 'easymart_guest_cart';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const getErrorMessage = (error, fallback = 'Something went wrong. Please try again.') => {
  if (error?.response?.data?.message) {
    return error.response.data.message;
  }
  if (error?.message) {
    return error.message;
  }
  return fallback;
};

export const resolveImageUrl = (url) => {
  if (!url) return '/products/placeholder.svg';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/products/')) {
    return url;
  }
  const base = import.meta.env.VITE_ASSET_URL || '';
  return `${base}${url.startsWith('/') ? url : `/${url}`}`;
};

export const formatCurrency = (amount) => {
  const num = Number(amount || 0);
  const hasDecimals = Math.abs(num % 1) > 0.001;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(num);
};

export default api;
