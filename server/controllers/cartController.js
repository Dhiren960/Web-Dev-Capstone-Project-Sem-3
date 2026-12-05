const Cart = require('../models/Cart');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { roundCurrency } = require('../utils/pricing');

const formatCartResponse = async (userId) => {
  let cart = await Cart.findOne({ userId }).populate({
    path: 'items.productId',
    select: 'name slug price compareAtPrice images stock status brand sellerId colors sizes',
  });

  if (!cart) {
    cart = await Cart.create({ userId, items: [] });
  }

  // Filter out items whose products were deleted or archived
  const validItems = cart.items.filter(
    (item) => item.productId && item.productId.status === 'active'
  );

  if (validItems.length !== cart.items.length) {
    cart.items = validItems.map((i) => ({
      _id: i._id,
      productId: i.productId._id,
      quantity: i.quantity,
      selectedColor: i.selectedColor,
      selectedSize: i.selectedSize,
    }));
    await cart.save();
  }

  const formattedItems = validItems.map((item) => {
    const prod = item.productId;
    const boundedQty = Math.min(item.quantity, Math.max(1, prod.stock));
    const lineTotal = roundCurrency(prod.price * boundedQty);
    return {
      _id: item._id,
      productId: prod._id,
      name: prod.name,
      slug: prod.slug,
      brand: prod.brand,
      price: prod.price,
      compareAtPrice: prod.compareAtPrice,
      image: prod.images?.[0] || '/products/placeholder.svg',
      stock: prod.stock,
      quantity: boundedQty,
      selectedColor: item.selectedColor,
      selectedSize: item.selectedSize,
      lineTotal,
    };
  });

  const subtotal = roundCurrency(
    formattedItems.reduce((sum, item) => sum + item.lineTotal, 0)
  );
  const itemCount = formattedItems.reduce((sum, item) => sum + item.quantity, 0);

  return {
    items: formattedItems,
    subtotal,
    itemCount,
  };
};

// @desc    Get current user's persisted cart
// @route   GET /api/cart
// @access  Private
const getCart = asyncHandler(async (req, res) => {
  const cartData = await formatCartResponse(req.user._id);
  res.json({ success: true, cart: cartData });
});

// @desc    Add item to cart or increment quantity
// @route   POST /api/cart
// @access  Private
const addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1, selectedColor = '', selectedSize = '' } = req.body;

  if (!productId) {
    throw new ApiError(400, 'Product ID is required.');
  }
  const qty = parseInt(quantity, 10);
  if (!Number.isInteger(qty) || qty < 1) {
    throw new ApiError(400, 'Quantity must be a positive integer.');
  }

  const product = await Product.findById(productId);
  if (!product || product.status !== 'active') {
    throw new ApiError(404, 'Product not found or currently unavailable.');
  }
  if (product.stock < 1) {
    throw new ApiError(400, 'This product is currently out of stock.');
  }

  let cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    cart = new Cart({ userId: req.user._id, items: [] });
  }

  const colorVal = String(selectedColor || product.colors?.[0] || '').trim();
  const sizeVal = String(selectedSize || product.sizes?.[0] || '').trim();

  const existingIndex = cart.items.findIndex(
    (item) =>
      item.productId.equals(product._id) &&
      item.selectedColor === colorVal &&
      item.selectedSize === sizeVal
  );

  if (existingIndex > -1) {
    const nextQty = cart.items[existingIndex].quantity + qty;
    if (nextQty > product.stock) {
      throw new ApiError(
        400,
        `Only ${product.stock} unit(s) of "${product.name}" are available in stock.`
      );
    }
    cart.items[existingIndex].quantity = nextQty;
  } else {
    if (qty > product.stock) {
      throw new ApiError(
        400,
        `Only ${product.stock} unit(s) of "${product.name}" are available in stock.`
      );
    }
    cart.items.push({
      productId: product._id,
      quantity: qty,
      selectedColor: colorVal,
      selectedSize: sizeVal,
    });
  }

  await cart.save();
  const cartData = await formatCartResponse(req.user._id);

  res.status(201).json({
    success: true,
    message: 'Added to cart.',
    cart: cartData,
  });
});

// @desc    Merge guest cart items into logged-in user's cart
// @route   POST /api/cart/merge
// @access  Private
const mergeGuestCart = asyncHandler(async (req, res) => {
  const { items = [] } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    const cartData = await formatCartResponse(req.user._id);
    return res.json({ success: true, cart: cartData });
  }

  let cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    cart = new Cart({ userId: req.user._id, items: [] });
  }

  for (const guestItem of items) {
    if (!guestItem?.productId) continue;
    const product = await Product.findById(guestItem.productId);
    if (!product || product.status !== 'active' || product.stock < 1) continue;

    const qty = Math.max(1, parseInt(guestItem.quantity, 10) || 1);
    const colorVal = String(guestItem.selectedColor || product.colors?.[0] || '').trim();
    const sizeVal = String(guestItem.selectedSize || product.sizes?.[0] || '').trim();

    const existing = cart.items.find(
      (i) =>
        i.productId.equals(product._id) &&
        i.selectedColor === colorVal &&
        i.selectedSize === sizeVal
    );

    if (existing) {
      existing.quantity = Math.min(product.stock, existing.quantity + qty);
    } else {
      cart.items.push({
        productId: product._id,
        quantity: Math.min(product.stock, qty),
        selectedColor: colorVal,
        selectedSize: sizeVal,
      });
    }
  }

  await cart.save();
  const cartData = await formatCartResponse(req.user._id);
  res.json({ success: true, cart: cartData });
});

// @desc    Update cart item quantity
// @route   PUT /api/cart/items/:itemId
// @access  Private
const updateCartItem = asyncHandler(async (req, res) => {
  const { quantity } = req.body;
  const qty = parseInt(quantity, 10);

  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    throw new ApiError(404, 'Cart not found.');
  }

  const item = cart.items.id(req.params.itemId);
  if (!item) {
    throw new ApiError(404, 'Cart item not found.');
  }

  if (!Number.isInteger(qty) || qty <= 0) {
    item.deleteOne();
    await cart.save();
    const cartData = await formatCartResponse(req.user._id);
    return res.json({ success: true, message: 'Item removed from cart.', cart: cartData });
  }

  const product = await Product.findById(item.productId);
  if (!product || product.status !== 'active') {
    item.deleteOne();
    await cart.save();
    throw new ApiError(404, 'Product is no longer available.');
  }

  if (qty > product.stock) {
    throw new ApiError(400, `Only ${product.stock} unit(s) available in stock.`);
  }

  item.quantity = qty;
  await cart.save();

  const cartData = await formatCartResponse(req.user._id);
  res.json({ success: true, message: 'Cart updated.', cart: cartData });
});

// @desc    Remove single item from cart
// @route   DELETE /api/cart/items/:itemId
// @access  Private
const removeCartItem = asyncHandler(async (req, res) => {
  const cart = await Cart.findOne({ userId: req.user._id });
  if (!cart) {
    throw new ApiError(404, 'Cart not found.');
  }

  const item = cart.items.id(req.params.itemId);
  if (!item) {
    throw new ApiError(404, 'Cart item not found.');
  }

  item.deleteOne();
  await cart.save();

  const cartData = await formatCartResponse(req.user._id);
  res.json({ success: true, message: 'Item removed from cart.', cart: cartData });
});

// @desc    Clear entire cart
// @route   DELETE /api/cart
// @access  Private
const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate({ userId: req.user._id }, { $set: { items: [] } });
  res.json({
    success: true,
    message: 'Cart cleared.',
    cart: { items: [], subtotal: 0, itemCount: 0 },
  });
});

module.exports = {
  getCart,
  addToCart,
  mergeGuestCart,
  updateCartItem,
  removeCartItem,
  clearCart,
};
