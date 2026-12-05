const express = require('express');
const {
  getAnalytics,
  getAllOrders,
  getUsers,
  updateUser,
  getCoupons,
  createCoupon,
  toggleCoupon,
  deleteCoupon,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/analytics', getAnalytics);
router.get('/orders', getAllOrders);
router.get('/users', getUsers);
router.patch('/users/:id', updateUser);

router.get('/coupons', getCoupons);
router.post('/coupons', createCoupon);
router.patch('/coupons/:id', toggleCoupon);
router.delete('/coupons/:id', deleteCoupon);

module.exports = router;
