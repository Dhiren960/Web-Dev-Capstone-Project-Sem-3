import api from './api';

export const authService = {
  register: (data) => api.post('/auth/register', data).then((r) => r.data),
  login: (data) => api.post('/auth/login', data).then((r) => r.data),
  logout: () => api.post('/auth/logout').then((r) => r.data),
  getMe: () => api.get('/auth/me').then((r) => r.data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }).then((r) => r.data),
  resetPassword: (data) => api.post('/auth/reset-password', data).then((r) => r.data),
  updateProfile: (data) => {
    const isForm = data instanceof FormData;
    return api
      .put('/users/profile', data, isForm ? { headers: { 'Content-Type': 'multipart/form-data' } } : {})
      .then((r) => r.data);
  },
  changePassword: (data) => api.put('/users/change-password', data).then((r) => r.data),
  getAddresses: () => api.get('/users/addresses').then((r) => r.data),
  createAddress: (data) => api.post('/users/addresses', data).then((r) => r.data),
  updateAddress: (id, data) => api.put(`/users/addresses/${id}`, data).then((r) => r.data),
  deleteAddress: (id) => api.delete(`/users/addresses/${id}`).then((r) => r.data),
};
