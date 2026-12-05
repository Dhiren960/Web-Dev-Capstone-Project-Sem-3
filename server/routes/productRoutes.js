const express = require('express');
const {
  getProducts,
  getProductById,
  getMySellerProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImage,
} = require('../controllers/productController');
const {
  getProductReviews,
  createReview,
  deleteReview,
} = require('../controllers/reviewController');
const { protect, optionalAuth, authorize } = require('../middleware/authMiddleware');
const { uploadImage } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/', optionalAuth, getProducts);
router.get('/seller/mine', protect, authorize('seller', 'admin'), getMySellerProducts);
router.post(
  '/upload-image',
  protect,
  authorize('seller', 'admin'),
  uploadImage.single('image'),
  uploadProductImage
);
router.delete('/reviews/:reviewId', protect, deleteReview);

router.get('/:idOrSlug', optionalAuth, getProductById);
router.post('/', protect, authorize('seller', 'admin'), createProduct);
router.put('/:id', protect, authorize('seller', 'admin'), updateProduct);
router.delete('/:id', protect, authorize('seller', 'admin'), deleteProduct);

router.get('/:id/reviews', getProductReviews);
router.post('/:id/reviews', protect, createReview);

module.exports = router;
