const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Category = require('../models/Category');
const Coupon = require('../models/Coupon');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { roundCurrency } = require('../utils/pricing');

// @desc    Get storewide analytics for Admin Dashboard
// @route   GET /api/admin/analytics
// @access  Admin
const getAnalytics = asyncHandler(async (req, res) => {
  const [
    totalCustomers,
    totalSellers,
    totalProducts,
    totalCategories,
    totalOrders,
    revenueStats,
    ordersByStatusRaw,
    lowStockProducts,
    topProducts,
    recentOrders,
  ] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'seller' }),
    Product.countDocuments({ status: { $ne: 'archived' } }),
    Category.countDocuments({ isActive: true }),
    Order.countDocuments({}),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totals.grandTotal' },
          avgOrderValue: { $avg: '$totals.grandTotal' },
          validOrderCount: { $sum: 1 },
        },
      },
    ]),
    Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
    Product.find({
      status: 'active',
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    })
      .select('name sku stock lowStockThreshold price images')
      .sort({ stock: 1 })
      .limit(10)
      .lean(),
    Product.find({ status: 'active' })
      .select('name sku price soldCount stock averageRating images')
      .sort({ soldCount: -1 })
      .limit(5)
      .lean(),
    Order.find({})
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
  ]);

  const rev = revenueStats[0] || { totalRevenue: 0, avgOrderValue: 0, validOrderCount: 0 };
  const ordersByStatus = {
    Placed: 0,
    Confirmed: 0,
    Shipped: 0,
    Delivered: 0,
    Cancelled: 0,
  };
  ordersByStatusRaw.forEach((s) => {
    ordersByStatus[s._id] = s.count;
  });

  res.json({
    success: true,
    analytics: {
      totalCustomers,
      totalSellers,
      totalProducts,
      totalCategories,
      totalOrders,
      totalRevenue: roundCurrency(rev.totalRevenue || 0),
      avgOrderValue: roundCurrency(rev.avgOrderValue || 0),
      ordersByStatus,
      lowStockProducts,
      topProducts,
      recentOrders,
    },
  });
});

// @desc    Get all orders with search and status filter
// @route   GET /api/admin/orders
// @access  Admin
const getAllOrders = asyncHandler(async (req, res) => {
  const { status, search, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (status && status !== 'all') {
    filter.orderStatus = status;
  }

  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ orderNumber: regex }, { 'addressSnapshot.fullName': regex }];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 20));

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('userId', 'name email')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    orders,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

// @desc    List users for admin management
// @route   GET /api/admin/users
// @access  Admin
const getUsers = asyncHandler(async (req, res) => {
  const { role, search } = req.query;
  const filter = {};
  if (role && role !== 'all') filter.role = role;
  if (search && String(search).trim()) {
    const regex = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { storeName: regex }];
  }

  const users = await User.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ success: true, users });
});

// @desc    Update user status or role
// @route   PATCH /api/admin/users/:id
// @access  Admin
const updateUser = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (user._id.equals(req.user._id)) {
    throw new ApiError(400, 'You cannot suspend or change your own admin role.');
  }

  const { isActive, role } = req.body;
  if (isActive !== undefined) user.isActive = Boolean(isActive);
  if (role && ['customer', 'seller', 'admin'].includes(role)) {
    user.role = role;
  }

  await user.save();

  res.json({
    success: true,
    message: 'User updated successfully.',
    user,
  });
});

// @desc    Manage Coupons
// @route   GET /api/admin/coupons
// @access  Admin
const getCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find({}).sort({ createdAt: -1 }).lean();
  res.json({ success: true, coupons });
});

// @desc    Create Coupon
// @route   POST /api/admin/coupons
// @access  Admin
const createCoupon = asyncHandler(async (req, res) => {
  const {
    code,
    description,
    discountType = 'percentage',
    discountValue,
    minOrderAmount = 0,
    maxDiscountAmount,
    expiresAt,
    usageLimit = 500,
  } = req.body;

  if (!code || !discountValue) {
    throw new ApiError(400, 'Coupon code and discount value are required.');
  }

  const coupon = await Coupon.create({
    code: String(code).trim().toUpperCase(),
    description: description || '',
    discountType,
    discountValue: Number(discountValue),
    minOrderAmount: Number(minOrderAmount) || 0,
    maxDiscountAmount: maxDiscountAmount ? Number(maxDiscountAmount) : null,
    expiresAt: expiresAt ? new Date(expiresAt) : new Date(Date.now() + 90 * 86400000),
    usageLimit: Number(usageLimit) || 500,
  });

  res.status(201).json({
    success: true,
    message: 'Coupon created.',
    coupon,
  });
});

// @desc    Toggle coupon active state
// @route   PATCH /api/admin/coupons/:id
// @access  Admin
const toggleCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found.');
  coupon.isActive = !coupon.isActive;
  await coupon.save();
  res.json({ success: true, message: 'Coupon updated.', coupon });
});

// @desc    Delete coupon
// @route   DELETE /api/admin/coupons/:id
// @access  Admin
const deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) throw new ApiError(404, 'Coupon not found.');
  await coupon.deleteOne();
  res.json({ success: true, message: 'Coupon deleted.' });
});

module.exports = {
  getAnalytics,
  getAllOrders,
  getUsers,
  updateUser,
  getCoupons,
  createCoupon,
  toggleCoupon,
  deleteCoupon,
};
