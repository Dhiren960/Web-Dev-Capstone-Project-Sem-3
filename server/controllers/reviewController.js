const mongoose = require('mongoose');
const Review = require('../models/Review');
const Product = require('../models/Product');
const Order = require('../models/Order');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const recalculateProductRating = async (productId) => {
  const stats = await Review.aggregate([
    { $match: { productId: new mongoose.Types.ObjectId(productId) } },
    {
      $group: {
        _id: '$productId',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Product.findByIdAndUpdate(productId, {
      averageRating: Math.round(stats[0].avgRating * 10) / 10,
      ratingCount: stats[0].count,
    });
  } else {
    await Product.findByIdAndUpdate(productId, {
      averageRating: 0,
      ratingCount: 0,
    });
  }
};

// @desc    Get reviews and rating breakdown for a product
// @route   GET /api/products/:id/reviews
// @access  Public
const getProductReviews = asyncHandler(async (req, res) => {
  const productId = req.params.id;
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    throw new ApiError(400, 'Invalid product ID.');
  }

  const [reviews, distributionRaw] = await Promise.all([
    Review.find({ productId })
      .populate('userId', 'name avatarUrl')
      .sort({ createdAt: -1 })
      .lean(),
    Review.aggregate([
      { $match: { productId: new mongoose.Types.ObjectId(productId) } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]),
  ]);

  const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  distributionRaw.forEach((d) => {
    distribution[d._id] = d.count;
  });

  res.json({
    success: true,
    reviews,
    distribution,
  });
});

// @desc    Create a review for a product
// @route   POST /api/products/:id/reviews
// @access  Private
const createReview = asyncHandler(async (req, res) => {
  const productId = req.params.id;
  const { rating, title, comment } = req.body;

  if (!rating || Number(rating) < 1 || Number(rating) > 5) {
    throw new ApiError(400, 'Please provide a rating between 1 and 5.');
  }
  if (!comment || !String(comment).trim()) {
    throw new ApiError(400, 'Please share a review comment.');
  }

  const product = await Product.findById(productId);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const existing = await Review.findOne({ userId: req.user._id, productId });
  if (existing) {
    throw new ApiError(409, 'You have already reviewed this product.');
  }

  const hasOrdered = await Order.exists({
    userId: req.user._id,
    orderStatus: { $ne: 'Cancelled' },
    'itemsSnapshot.productId': product._id,
  });

  const review = await Review.create({
    userId: req.user._id,
    productId: product._id,
    rating: Number(rating),
    title: title ? String(title).trim() : '',
    comment: String(comment).trim(),
    isVerifiedPurchase: Boolean(hasOrdered),
  });

  await recalculateProductRating(product._id);

  const populated = await Review.findById(review._id).populate('userId', 'name avatarUrl');

  res.status(201).json({
    success: true,
    message: 'Thank you for your review!',
    review: populated,
  });
});

// @desc    Delete a review
// @route   DELETE /api/products/reviews/:reviewId
// @access  Review Author / Admin
const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.reviewId);
  if (!review) {
    throw new ApiError(404, 'Review not found.');
  }

  if (!review.userId.equals(req.user._id) && req.user.role !== 'admin') {
    throw new ApiError(403, 'You are not authorized to delete this review.');
  }

  const productId = review.productId;
  await review.deleteOne();
  await recalculateProductRating(productId);

  res.json({
    success: true,
    message: 'Review deleted.',
  });
});

module.exports = {
  getProductReviews,
  createReview,
  deleteReview,
};
