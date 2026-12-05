const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const populateWishlist = async (userId) => {
  let wishlist = await Wishlist.findOne({ userId }).populate({
    path: 'productIds',
    match: { status: 'active' },
    select: 'name slug price compareAtPrice images stock brand averageRating ratingCount colors sizes categoryId',
    populate: { path: 'categoryId', select: 'name slug' },
  });

  if (!wishlist) {
    wishlist = await Wishlist.create({ userId, productIds: [] });
  }

  return wishlist.productIds.filter(Boolean);
};

// @desc    Get user's wishlist
// @route   GET /api/wishlist
// @access  Private
const getWishlist = asyncHandler(async (req, res) => {
  const products = await populateWishlist(req.user._id);
  res.json({ success: true, products });
});

// @desc    Toggle product in wishlist
// @route   POST /api/wishlist/:productId
// @access  Private
const toggleWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const product = await Product.findById(productId);
  if (!product || product.status !== 'active') {
    throw new ApiError(404, 'Product not found.');
  }

  let wishlist = await Wishlist.findOne({ userId: req.user._id });
  if (!wishlist) {
    wishlist = new Wishlist({ userId: req.user._id, productIds: [] });
  }

  const index = wishlist.productIds.findIndex((id) => id.equals(product._id));
  let added = false;

  if (index > -1) {
    wishlist.productIds.splice(index, 1);
  } else {
    wishlist.productIds.push(product._id);
    added = true;
  }

  await wishlist.save();
  const products = await populateWishlist(req.user._id);

  res.json({
    success: true,
    added,
    message: added ? 'Saved to wishlist.' : 'Removed from wishlist.',
    products,
  });
});

// @desc    Remove product from wishlist
// @route   DELETE /api/wishlist/:productId
// @access  Private
const removeFromWishlist = asyncHandler(async (req, res) => {
  const wishlist = await Wishlist.findOne({ userId: req.user._id });
  if (wishlist) {
    wishlist.productIds = wishlist.productIds.filter(
      (id) => String(id) !== String(req.params.productId)
    );
    await wishlist.save();
  }
  const products = await populateWishlist(req.user._id);
  res.json({
    success: true,
    message: 'Removed from wishlist.',
    products,
  });
});

module.exports = { getWishlist, toggleWishlist, removeFromWishlist };
