const express = require('express');
const {
  validateCoupon,
  createOrder,
  processMockPayment,
  getMyOrders,
  getSellerOrders,
  getOrderById,
  cancelOrder,
  updateOrderStatus,
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect);

router.post('/validate-coupon', validateCoupon);
router.get('/my', getMyOrders);
router.get('/seller/mine', authorize('seller', 'admin'), getSellerOrders);
router.post('/', createOrder);
router.get('/:id', getOrderById);
router.post('/:id/mock-pay', processMockPayment);
router.patch('/:id/cancel', cancelOrder);
router.patch('/:id/status', authorize('admin'), updateOrderStatus);

module.exports = router;
