import api from './api';

export const productService = {
  getCategories: (params = {}) => api.get('/categories', { params }).then((r) => r.data),
  createCategory: (data) => api.post('/categories', data).then((r) => r.data),
  updateCategory: (id, data) => api.put(`/categories/${id}`, data).then((r) => r.data),
  deleteCategory: (id) => api.delete(`/categories/${id}`).then((r) => r.data),

  getProducts: (params = {}) => api.get('/products', { params }).then((r) => r.data),
  getProduct: (idOrSlug) => api.get(`/products/${idOrSlug}`).then((r) => r.data),
  getMySellerProducts: () => api.get('/products/seller/mine').then((r) => r.data),
  createProduct: (data) => api.post('/products', data).then((r) => r.data),
  updateProduct: (id, data) => api.put(`/products/${id}`, data).then((r) => r.data),
  deleteProduct: (id) => api.delete(`/products/${id}`).then((r) => r.data),
  uploadImage: (formData) =>
    api
      .post('/products/upload-image', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data),

  getReviews: (productId) => api.get(`/products/${productId}/reviews`).then((r) => r.data),
  createReview: (productId, data) =>
    api.post(`/products/${productId}/reviews`, data).then((r) => r.data),
  deleteReview: (reviewId) => api.delete(`/products/reviews/${reviewId}`).then((r) => r.data),
};
