import api from './api';

export const cartService = {
  getCart: () => api.get('/cart').then((r) => r.data),
  addToCart: (data) => api.post('/cart', data).then((r) => r.data),
  mergeGuestCart: (items) => api.post('/cart/merge', { items }).then((r) => r.data),
  updateItem: (itemId, quantity) =>
    api.put(`/cart/items/${itemId}`, { quantity }).then((r) => r.data),
  removeItem: (itemId) => api.delete(`/cart/items/${itemId}`).then((r) => r.data),
  clearCart: () => api.delete('/cart').then((r) => r.data),

  getWishlist: () => api.get('/wishlist').then((r) => r.data),
  toggleWishlist: (productId) => api.post(`/wishlist/${productId}`).then((r) => r.data),
  removeFromWishlist: (productId) => api.delete(`/wishlist/${productId}`).then((r) => r.data),
};
