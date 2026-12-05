const Address = require('../models/Address');
const Cart = require('../models/Cart');
const Coupon = require('../models/Coupon');
const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { calculateOrderTotals, roundCurrency } = require('../utils/pricing');
const { createNotification } = require('../utils/notificationHelper');

const generateOrderNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randPart = Math.floor(1000 + Math.random() * 9000);
  return `EM-${datePart}-${randPart}`;
};

const formatInr = (val) => `₹${Number(val || 0).toLocaleString('en-IN')}`;

const resolveActiveCoupon = async (code, subtotal) => {
  if (!code || !String(code).trim()) return null;
  const normalized = String(code).trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalized });

  if (!coupon || !coupon.isActive) {
    throw new ApiError(404, `Promo code "${normalized}" is invalid or inactive.`);
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    throw new ApiError(400, `Promo code "${normalized}" has expired.`);
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    throw new ApiError(400, `Promo code "${normalized}" has reached its redemption limit.`);
  }
  if (subtotal < Number(coupon.minOrderAmount || 0)) {
    throw new ApiError(
      400,
      `Promo code "${normalized}" requires a minimum subtotal of ${formatInr(
        coupon.minOrderAmount
      )}.`
    );
  }
  return coupon;
};

const restoreOrderStock = async (order) => {
  for (const item of order.itemsSnapshot) {
    await Product.findByIdAndUpdate(item.productId, {
      $inc: { stock: item.quantity, soldCount: -item.quantity },
    });
  }
};

// @desc    Validate coupon code and preview totals for user's cart
// @route   POST /api/orders/validate-coupon
// @access  Private
const validateCoupon = asyncHandler(async (req, res) => {
  const { code } = req.body;
  const cart = await Cart.findOne({ userId: req.user._id }).populate('items.productId');
  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, 'Your cart is empty.');
  }

  const lineItems = cart.items
    .filter((i) => i.productId && i.productId.status === 'active')
    .map((i) => ({
      unitPrice: i.productId.price,
      quantity: i.quantity,
    }));

  const rawSubtotal = lineItems.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const coupon = await resolveActiveCoupon(code, rawSubtotal);
  const totals = calculateOrderTotals(lineItems, coupon);

  res.json({
    success: true,
    message: coupon ? `Coupon ${coupon.code} applied!` : 'Totals calculated.',
    coupon: coupon
      ? {
          code: coupon.code,
          description: coupon.description,
          discountType: coupon.discountType,
          discountValue: coupon.discountValue,
        }
      : null,
    totals,
  });
});

// @desc    Create a new order from cart with atomic stock validation
// @route   POST /api/orders
// @access  Private
const createOrder = asyncHandler(async (req, res) => {
  const { addressId, address, couponCode, paymentMethod = 'mock_card', notes = '' } = req.body;

  if (!['mock_card', 'mock_upi', 'cod'].includes(paymentMethod)) {
    throw new ApiError(400, 'Invalid payment method selected.');
  }

  // 1. Resolve shipping address snapshot
  let addressSnapshot;
  if (addressId) {
    const saved = await Address.findById(addressId);
    if (!saved || !saved.userId.equals(req.user._id)) {
      throw new ApiError(404, 'Selected delivery address was not found.');
    }
    addressSnapshot = {
      label: saved.label,
      fullName: saved.fullName,
      phone: saved.phone,
      street: saved.street,
      apartment: saved.apartment,
      city: saved.city,
      state: saved.state,
      postalCode: saved.postalCode,
      country: saved.country,
    };
  } else if (address) {
    const { fullName, phone, street, apartment = '', city, state, postalCode, country = 'India', label = 'Home' } = address;
    if (!fullName || !phone || !street || !city || !state || !postalCode) {
      throw new ApiError(400, 'Please fill in all required shipping address fields.');
    }
    addressSnapshot = {
      label,
      fullName: String(fullName).trim(),
      phone: String(phone).trim(),
      street: String(street).trim(),
      apartment: String(apartment).trim(),
      city: String(city).trim(),
      state: String(state).trim(),
      postalCode: String(postalCode).trim(),
      country: String(country).trim(),
    };
  } else {
    throw new ApiError(400, 'Please select or enter a shipping address.');
  }

  // 2. Load cart
  const cart = await Cart.findOne({ userId: req.user._id }).populate('items.productId');
  if (!cart || cart.items.length === 0) {
    throw new ApiError(400, 'Your cart is empty. Add items before checking out.');
  }

  // Filter valid active products
  for (const item of cart.items) {
    if (!item.productId || item.productId.status !== 'active') {
      throw new ApiError(400, 'One or more products in your cart are no longer available.');
    }
    if (item.productId.stock < item.quantity) {
      throw new ApiError(
        409,
        `Insufficient stock for "${item.productId.name}". Only ${item.productId.stock} available.`
      );
    }
  }

  // 3. Atomic stock deduction with rollback on partial failure
  const decremented = [];
  const itemsSnapshot = [];

  try {
    for (const item of cart.items) {
      const updatedProd = await Product.findOneAndUpdate(
        {
          _id: item.productId._id,
          status: 'active',
          stock: { $gte: item.quantity },
        },
        {
          $inc: { stock: -item.quantity, soldCount: item.quantity },
        },
        { new: true }
      );

      if (!updatedProd) {
        throw new ApiError(
          409,
          `Stock changed while checking out "${item.productId.name}". Please review your cart.`
        );
      }

      decremented.push({ productId: updatedProd._id, quantity: item.quantity, updatedProd });

      itemsSnapshot.push({
        productId: updatedProd._id,
        sellerId: updatedProd.sellerId,
        name: updatedProd.name,
        image: updatedProd.images?.[0] || '/products/placeholder.svg',
        sku: updatedProd.sku,
        unitPrice: updatedProd.price,
        quantity: item.quantity,
        selectedColor: item.selectedColor,
        selectedSize: item.selectedSize,
        lineTotal: roundCurrency(updatedProd.price * item.quantity),
      });
    }
  } catch (err) {
    // Rollback any already-decremented stock items
    for (const dec of decremented) {
      await Product.findByIdAndUpdate(dec.productId, {
        $inc: { stock: dec.quantity, soldCount: -dec.quantity },
      });
    }
    throw err;
  }

  // 4. Coupon & Totals
  const rawSubtotal = itemsSnapshot.reduce((sum, i) => sum + i.lineTotal, 0);
  let coupon = null;
  try {
    coupon = await resolveActiveCoupon(couponCode, rawSubtotal);
  } catch (err) {
    for (const dec of decremented) {
      await Product.findByIdAndUpdate(dec.productId, {
        $inc: { stock: dec.quantity, soldCount: -dec.quantity },
      });
    }
    throw err;
  }

  const totals = calculateOrderTotals(itemsSnapshot, coupon);

  // 5. Create Order
  const order = await Order.create({
    orderNumber: generateOrderNumber(),
    userId: req.user._id,
    addressSnapshot,
    itemsSnapshot,
    totals,
    paymentMethod,
    paymentStatus: 'pending',
    orderStatus: 'Placed',
    notes: notes ? String(notes).trim() : '',
    statusHistory: [
      {
        status: 'Placed',
        note:
          paymentMethod === 'cod'
            ? 'Order placed with Cash on Delivery.'
            : 'Order created; awaiting simulated sandbox payment.',
        updatedBy: req.user._id,
      },
    ],
  });

  // 6. Post-order updates: clear cart, increment coupon, notify low stock / customer
  cart.items = [];
  await cart.save();

  if (coupon) {
    coupon.usedCount += 1;
    await coupon.save();
  }

  await createNotification({
    recipientId: req.user._id,
    type: 'order',
    title: `Order ${order.orderNumber} Created`,
    message:
      paymentMethod === 'cod'
        ? `Your Cash on Delivery order for ${formatInr(totals.grandTotal)} has been placed.`
        : `Order created for ${formatInr(totals.grandTotal)}. Complete simulated payment to confirm.`,
    link: `/orders/${order._id}`,
  });

  // Notify admins on low stock
  const admins = await User.find({ role: 'admin', isActive: true }).select('_id');
  for (const dec of decremented) {
    if (dec.updatedProd.stock <= dec.updatedProd.lowStockThreshold) {
      for (const adm of admins) {
        await createNotification({
          recipientId: adm._id,
          type: 'stock',
          title: `Low Stock Alert: ${dec.updatedProd.name}`,
          message: `Only ${dec.updatedProd.stock} unit(s) left after order ${order.orderNumber}.`,
          link: '/admin',
        });
      }
    }
  }

  res.status(201).json({
    success: true,
    message: 'Order placed successfully.',
    order,
  });
});

// @desc    Simulate mock/sandbox payment for an order (never collects real card details)
// @route   POST /api/orders/:id/mock-pay
// @access  Order Owner
const processMockPayment = asyncHandler(async (req, res) => {
  const { outcome = 'success', method } = req.body;
  const order = await Order.findById(req.params.id);

  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }
  if (!order.userId.equals(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'Not authorized to pay for this order.');
  }
  if (order.orderStatus === 'Cancelled') {
    throw new ApiError(400, 'Cannot pay for a cancelled order.');
  }
  if (order.paymentStatus === 'paid') {
    return res.json({
      success: true,
      message: 'This order has already been paid (Test Mode).',
      order,
    });
  }

  if (method && ['mock_card', 'mock_upi', 'cod'].includes(method)) {
    order.paymentMethod = method;
  }

  if (outcome === 'fail') {
    order.paymentStatus = 'failed';
    order.paymentReference = `MOCK-FAIL-${Date.now().toString().slice(-6)}`;
    await order.save();

    return res.json({
      success: true,
      simulatedOutcome: 'failed',
      message: 'Simulated payment declined (Demo Test Mode). You can retry anytime.',
      order,
    });
  }

  const refPrefix = order.paymentMethod === 'mock_upi' ? 'MOCK-UPI' : 'MOCK-TXN';
  order.paymentStatus = order.paymentMethod === 'cod' ? 'pending' : 'paid';
  order.paymentReference =
    order.paymentMethod === 'cod'
      ? `COD-REF-${Date.now().toString().slice(-6)}`
      : `${refPrefix}-${Date.now().toString().slice(-6)}`;

  order.statusHistory.push({
    status: order.orderStatus,
    note:
      order.paymentMethod === 'cod'
        ? 'Confirmed Cash on Delivery checkout.'
        : `Simulated sandbox payment succeeded (${order.paymentReference}).`,
    updatedBy: req.user._id,
  });

  await order.save();

  await createNotification({
    recipientId: order.userId,
    type: 'payment',
    title: `Payment Confirmed: ${order.orderNumber}`,
    message:
      order.paymentMethod === 'cod'
        ? 'Your Cash on Delivery order is confirmed and queued for processing.'
        : `Test payment of ${formatInr(order.totals.grandTotal)} succeeded (Ref: ${order.paymentReference}).`,
    link: `/orders/${order._id}`,
  });

  res.json({
    success: true,
    simulatedOutcome: 'success',
    message: 'Mock payment processed successfully.',
    order,
  });
});

// @desc    Get logged-in customer's orders
// @route   GET /api/orders/my
// @access  Private
const getMyOrders = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  const filter = { userId: req.user._id };
  if (status && status !== 'all') {
    filter.orderStatus = status;
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(30, Math.max(1, parseInt(limit, 10) || 10));

  const [orders, total] = await Promise.all([
    Order.find(filter)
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

// @desc    Get seller's orders (orders containing products owned by this seller)
// @route   GET /api/orders/seller/mine
// @access  Seller / Admin
const getSellerOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ 'itemsSnapshot.sellerId': req.user._id })
    .populate('userId', 'name email')
    .sort({ createdAt: -1 })
    .lean();

  const scopedOrders = orders.map((order) => {
    const sellerItems = order.itemsSnapshot.filter(
      (item) => String(item.sellerId) === String(req.user._id)
    );
    const sellerSubtotal = roundCurrency(
      sellerItems.reduce((sum, item) => sum + item.lineTotal, 0)
    );
    return {
      ...order,
      sellerItems,
      sellerSubtotal,
    };
  });

  res.json({
    success: true,
    orders: scopedOrders,
  });
});

// @desc    Get single order detail
// @route   GET /api/orders/:id
// @access  Order Owner / Admin / Involved Seller
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('userId', 'name email phone')
    .lean();

  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  const isOwner = String(order.userId?._id) === String(req.user._id);
  const isAdmin = req.user.role === 'admin';
  const isInvolvedSeller =
    req.user.role === 'seller' &&
    order.itemsSnapshot.some((i) => String(i.sellerId) === String(req.user._id));

  if (!isOwner && !isAdmin && !isInvolvedSeller) {
    throw new ApiError(403, 'You are not authorized to view this order.');
  }

  res.json({
    success: true,
    order,
  });
});

// @desc    Cancel an order (customer allowed only before Shipped)
// @route   PATCH /api/orders/:id/cancel
// @access  Order Owner / Admin
const cancelOrder = asyncHandler(async (req, res) => {
  const { reason = 'Cancelled by customer' } = req.body;
  const order = await Order.findById(req.params.id);

  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  const isOwner = order.userId.equals(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to cancel this order.');
  }

  if (order.orderStatus === 'Cancelled') {
    throw new ApiError(400, 'This order is already cancelled.');
  }

  if (['Shipped', 'Delivered'].includes(order.orderStatus) && req.user.role !== 'admin') {
    throw new ApiError(
      400,
      `Orders with status "${order.orderStatus}" cannot be cancelled by the customer.`
    );
  }

  await restoreOrderStock(order);
  order.orderStatus = 'Cancelled';
  if (order.paymentStatus === 'paid') {
    order.paymentStatus = 'refunded';
  }
  order.statusHistory.push({
    status: 'Cancelled',
    note: String(reason).trim() || 'Order cancelled.',
    updatedBy: req.user._id,
  });

  await order.save();

  await createNotification({
    recipientId: order.userId,
    type: 'order',
    title: `Order ${order.orderNumber} Cancelled`,
    message:
      order.paymentStatus === 'refunded'
        ? 'Your order has been cancelled and simulated payment has been marked refunded.'
        : 'Your order has been cancelled.',
    link: `/orders/${order._id}`,
  });

  res.json({
    success: true,
    message: 'Order cancelled and inventory restored.',
    order,
  });
});

// @desc    Update order fulfillment status
// @route   PATCH /api/orders/:id/status
// @access  Admin
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note = '', trackingNumber } = req.body;
  const validStatuses = ['Placed', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'];

  if (!validStatuses.includes(status)) {
    throw new ApiError(400, `Invalid status. Allowed values: ${validStatuses.join(', ')}`);
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    throw new ApiError(404, 'Order not found.');
  }

  if (order.orderStatus === 'Cancelled' && status !== 'Cancelled') {
    throw new ApiError(400, 'Cannot reactivate a cancelled order once stock was restored.');
  }

  if (status === 'Cancelled' && order.orderStatus !== 'Cancelled') {
    await restoreOrderStock(order);
    if (order.paymentStatus === 'paid') {
      order.paymentStatus = 'refunded';
    }
  }

  order.orderStatus = status;
  if (trackingNumber !== undefined) {
    order.trackingNumber = String(trackingNumber).trim();
  }
  if (status === 'Delivered' && order.paymentMethod === 'cod') {
    order.paymentStatus = 'paid';
  }

  order.statusHistory.push({
    status,
    note: String(note).trim() || `Order status updated to ${status}.`,
    updatedBy: req.user._id,
  });

  await order.save();

  await createNotification({
    recipientId: order.userId,
    type: 'order',
    title: `Order ${order.orderNumber}: ${status}`,
    message:
      note && String(note).trim()
        ? String(note).trim()
        : `Your order status is now ${status}.`,
    link: `/orders/${order._id}`,
  });

  res.json({
    success: true,
    message: `Order status updated to ${status}.`,
    order,
  });
});

module.exports = {
  validateCoupon,
  createOrder,
  processMockPayment,
  getMyOrders,
  getSellerOrders,
  getOrderById,
  cancelOrder,
  updateOrderStatus,
};
