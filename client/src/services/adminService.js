import api from './api';

export const adminService = {
  getAnalytics: () => api.get('/admin/analytics').then((r) => r.data),
  getAllOrders: (params = {}) => api.get('/admin/orders', { params }).then((r) => r.data),
  getUsers: (params = {}) => api.get('/admin/users', { params }).then((r) => r.data),
  updateUser: (id, data) => api.patch(`/admin/users/${id}`, data).then((r) => r.data),
  getCoupons: () => api.get('/admin/coupons').then((r) => r.data),
  createCoupon: (data) => api.post('/admin/coupons', data).then((r) => r.data),
  toggleCoupon: (id) => api.patch(`/admin/coupons/${id}`).then((r) => r.data),
  deleteCoupon: (id) => api.delete(`/admin/coupons/${id}`).then((r) => r.data),

  getNotifications: () => api.get('/notifications').then((r) => r.data),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => api.patch('/notifications/read-all').then((r) => r.data),
  deleteNotification: (id) => api.delete(`/notifications/${id}`).then((r) => r.data),
};
