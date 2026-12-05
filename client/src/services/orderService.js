import api from './api';

export const orderService = {
  validateCoupon: (code) => api.post('/orders/validate-coupon', { code }).then((r) => r.data),
  createOrder: (data) => api.post('/orders', data).then((r) => r.data),
  mockPay: (orderId, data) => api.post(`/orders/${orderId}/mock-pay`, data).then((r) => r.data),
  getMyOrders: (params = {}) => api.get('/orders/my', { params }).then((r) => r.data),
  getSellerOrders: () => api.get('/orders/seller/mine').then((r) => r.data),
  getOrderById: (id) => api.get(`/orders/${id}`).then((r) => r.data),
  cancelOrder: (id, reason) => api.patch(`/orders/${id}/cancel`, { reason }).then((r) => r.data),
  updateStatus: (id, data) => api.patch(`/orders/${id}/status`, data).then((r) => r.data),
};
