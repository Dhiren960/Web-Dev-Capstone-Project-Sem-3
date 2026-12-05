const mongoose = require('mongoose');
const Product = require('../models/Product');
const Category = require('../models/Category');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { uniqueSlug } = require('../utils/slugify');

const SORT_OPTIONS = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  rating: { averageRating: -1, ratingCount: -1 },
  popular: { soldCount: -1, averageRating: -1 },
};

// @desc    List products with search, filters, sorting, and pagination
// @route   GET /api/products
// @access  Public (non-active status visible only to admin/seller)
const getProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    sellerId,
    minPrice,
    maxPrice,
    minRating,
    inStock,
    featured,
    status,
    sort = 'newest',
    page = 1,
    limit = 12,
  } = req.query;

  const filter = {};

  const isPrivileged = req.user && ['admin', 'seller'].includes(req.user.role);
  if (isPrivileged && status === 'all') {
    // Allow admin/seller dashboard queries to view all statuses
  } else if (isPrivileged && status && ['active', 'draft', 'archived'].includes(status)) {
    filter.status = status;
  } else {
    filter.status = 'active';
  }

  if (search && String(search).trim()) {
    const term = String(search).trim();
    const regex = new RegExp(term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { brand: regex }, { description: regex }, { tags: regex }];
  }

  if (category && category !== 'all') {
    if (mongoose.Types.ObjectId.isValid(category)) {
      filter.categoryId = category;
    } else {
      const catDoc = await Category.findOne({ slug: String(category).toLowerCase() });
      if (catDoc) {
        filter.categoryId = catDoc._id;
      } else {
        return res.json({
          success: true,
          products: [],
          pagination: { page: 1, limit: Number(limit), total: 0, totalPages: 1 },
        });
      }
    }
  }

  if (sellerId && mongoose.Types.ObjectId.isValid(sellerId)) {
    filter.sellerId = sellerId;
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined && minPrice !== '') filter.price.$gte = Number(minPrice);
    if (maxPrice !== undefined && maxPrice !== '') filter.price.$lte = Number(maxPrice);
  }

  if (minRating !== undefined && minRating !== '') {
    filter.averageRating = { $gte: Number(minRating) };
  }

  if (inStock === 'true') {
    filter.stock = { $gt: 0 };
  }

  if (featured === 'true') {
    filter.isFeatured = true;
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;
  const sortOrder = SORT_OPTIONS[sort] || SORT_OPTIONS.newest;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate('categoryId', 'name slug')
      .populate('sellerId', 'name storeName')
      .sort(sortOrder)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Product.countDocuments(filter),
  ]);

  res.json({
    success: true,
    products,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.max(1, Math.ceil(total / limitNum)),
    },
  });
});

// @desc    Get single product by ID or slug
// @route   GET /api/products/:idOrSlug
// @access  Public
const getProductById = asyncHandler(async (req, res) => {
  const { idOrSlug } = req.params;
  const query = mongoose.Types.ObjectId.isValid(idOrSlug)
    ? { _id: idOrSlug }
    : { slug: idOrSlug.toLowerCase() };

  const product = await Product.findOne(query)
    .populate('categoryId', 'name slug')
    .populate('sellerId', 'name storeName storeDescription avatarUrl')
    .lean();

  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const isPrivilegedOwner =
    req.user &&
    (req.user.role === 'admin' || String(product.sellerId?._id) === String(req.user._id));

  if (product.status !== 'active' && !isPrivilegedOwner) {
    throw new ApiError(404, 'Product is currently unavailable.');
  }

  res.json({
    success: true,
    product,
  });
});

// @desc    Get products belonging to logged-in seller
// @route   GET /api/products/seller/mine
// @access  Seller / Admin
const getMySellerProducts = asyncHandler(async (req, res) => {
  const products = await Product.find({ sellerId: req.user._id })
    .populate('categoryId', 'name slug')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    products,
  });
});

// @desc    Create a new product
// @route   POST /api/products
// @access  Seller / Admin
const createProduct = asyncHandler(async (req, res) => {
  const {
    name,
    brand,
    description,
    price,
    compareAtPrice,
    images,
    categoryId,
    stock,
    lowStockThreshold,
    colors,
    sizes,
    specs,
    tags,
    status,
    isFeatured,
    sku,
  } = req.body;

  if (!name || !description || price === undefined || !categoryId) {
    throw new ApiError(400, 'Name, description, price, and category are required.');
  }
  if (Number(price) <= 0) {
    throw new ApiError(400, 'Product price must be greater than zero.');
  }
  if (Number(stock) < 0) {
    throw new ApiError(400, 'Stock quantity cannot be negative.');
  }

  const categoryExists = await Category.findById(categoryId);
  if (!categoryExists) {
    throw new ApiError(404, 'Selected category does not exist.');
  }

  const cleanImages =
    Array.isArray(images) && images.length > 0
      ? images.map((i) => String(i).trim()).filter(Boolean)
      : ['/products/placeholder.svg'];

  const generatedSku =
    sku && String(sku).trim()
      ? String(sku).trim().toUpperCase()
      : `EM-${Date.now().toString().slice(-5)}-${Math.random().toString(36).slice(2, 5).toUpperCase()}`;

  const product = await Product.create({
    name: String(name).trim(),
    slug: uniqueSlug(name),
    sku: generatedSku,
    brand: brand ? String(brand).trim() : req.user.storeName || 'EasyMart',
    description: String(description).trim(),
    price: Number(price),
    compareAtPrice: compareAtPrice ? Number(compareAtPrice) : 0,
    images: cleanImages,
    categoryId,
    sellerId: req.user._id,
    stock: stock !== undefined ? Number(stock) : 0,
    lowStockThreshold: lowStockThreshold !== undefined ? Number(lowStockThreshold) : 5,
    colors: Array.isArray(colors) ? colors.filter(Boolean) : [],
    sizes: Array.isArray(sizes) ? sizes.filter(Boolean) : [],
    specs: Array.isArray(specs) ? specs.filter((s) => s.key && s.value) : [],
    tags: Array.isArray(tags) ? tags.filter(Boolean) : [],
    status: ['active', 'draft', 'archived'].includes(status) ? status : 'active',
    isFeatured: req.user.role === 'admin' ? Boolean(isFeatured) : false,
  });

  const populated = await Product.findById(product._id)
    .populate('categoryId', 'name slug')
    .populate('sellerId', 'name storeName');

  res.status(201).json({
    success: true,
    message: 'Product created successfully.',
    product: populated,
  });
});

// @desc    Update an existing product
// @route   PUT /api/products/:id
// @access  Owner Seller / Admin
const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const isOwner = product.sellerId.equals(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only update products you own.');
  }

  const {
    name,
    brand,
    description,
    price,
    compareAtPrice,
    images,
    categoryId,
    stock,
    lowStockThreshold,
    colors,
    sizes,
    specs,
    tags,
    status,
    isFeatured,
    sku,
  } = req.body;

  if (price !== undefined && Number(price) <= 0) {
    throw new ApiError(400, 'Product price must be greater than zero.');
  }
  if (stock !== undefined && Number(stock) < 0) {
    throw new ApiError(400, 'Stock quantity cannot be negative.');
  }
  if (categoryId !== undefined) {
    const cat = await Category.findById(categoryId);
    if (!cat) throw new ApiError(404, 'Selected category does not exist.');
    product.categoryId = categoryId;
  }

  if (name !== undefined) product.name = String(name).trim();
  if (brand !== undefined) product.brand = String(brand).trim();
  if (description !== undefined) product.description = String(description).trim();
  if (price !== undefined) product.price = Number(price);
  if (compareAtPrice !== undefined) product.compareAtPrice = Number(compareAtPrice) || 0;
  if (Array.isArray(images) && images.length > 0) {
    product.images = images.map((i) => String(i).trim()).filter(Boolean);
  }
  if (stock !== undefined) product.stock = Number(stock);
  if (lowStockThreshold !== undefined) product.lowStockThreshold = Number(lowStockThreshold);
  if (Array.isArray(colors)) product.colors = colors.filter(Boolean);
  if (Array.isArray(sizes)) product.sizes = sizes.filter(Boolean);
  if (Array.isArray(specs)) product.specs = specs.filter((s) => s.key && s.value);
  if (Array.isArray(tags)) product.tags = tags.filter(Boolean);
  if (sku !== undefined && String(sku).trim()) product.sku = String(sku).trim().toUpperCase();
  if (status !== undefined && ['active', 'draft', 'archived'].includes(status)) {
    product.status = status;
  }
  if (isFeatured !== undefined && req.user.role === 'admin') {
    product.isFeatured = Boolean(isFeatured);
  }

  await product.save();

  const updated = await Product.findById(product._id)
    .populate('categoryId', 'name slug')
    .populate('sellerId', 'name storeName');

  res.json({
    success: true,
    message: 'Product updated successfully.',
    product: updated,
  });
});

// @desc    Delete a product
// @route   DELETE /api/products/:id
// @access  Owner Seller / Admin
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    throw new ApiError(404, 'Product not found.');
  }

  const isOwner = product.sellerId.equals(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'You can only delete products you own.');
  }

  await Promise.all([
    product.deleteOne(),
    Cart.updateMany({}, { $pull: { items: { productId: product._id } } }),
    Wishlist.updateMany({}, { $pull: { productIds: product._id } }),
  ]);

  res.json({
    success: true,
    message: 'Product deleted successfully.',
  });
});

// @desc    Upload a product image
// @route   POST /api/products/upload-image
// @access  Seller / Admin
const uploadProductImage = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select an image file to upload.');
  }

  res.status(201).json({
    success: true,
    url: `/uploads/${req.file.filename}`,
  });
});

module.exports = {
  getProducts,
  getProductById,
  getMySellerProducts,
  createProduct,
  updateProduct,
  deleteProduct,
  uploadProductImage,
};
