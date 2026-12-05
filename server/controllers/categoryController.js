const Category = require('../models/Category');
const Product = require('../models/Product');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { slugify } = require('../utils/slugify');

// @desc    Get all categories with active product counts
// @route   GET /api/categories
// @access  Public
const getCategories = asyncHandler(async (req, res) => {
  const includeInactive = req.query.includeInactive === 'true' && req.user?.role === 'admin';
  const filter = includeInactive ? {} : { isActive: true };

  const [categories, productCounts] = await Promise.all([
    Category.find(filter).sort({ name: 1 }).lean(),
    Product.aggregate([
      { $match: { status: 'active' } },
      { $group: { _id: '$categoryId', count: { $sum: 1 } } },
    ]),
  ]);

  const countMap = new Map(productCounts.map((c) => [String(c._id), c.count]));
  const enriched = categories.map((cat) => ({
    ...cat,
    productCount: countMap.get(String(cat._id)) || 0,
  }));

  res.json({
    success: true,
    categories: enriched,
  });
});

// @desc    Create a new category
// @route   POST /api/categories
// @access  Admin
const createCategory = asyncHandler(async (req, res) => {
  const { name, description, icon, imageUrl } = req.body;
  if (!name || !String(name).trim()) {
    throw new ApiError(400, 'Category name is required.');
  }

  const slug = slugify(name);
  const existing = await Category.findOne({ $or: [{ name: name.trim() }, { slug }] });
  if (existing) {
    throw new ApiError(409, 'A category with this name already exists.');
  }

  const category = await Category.create({
    name: String(name).trim(),
    slug,
    description: description ? String(description).trim() : '',
    icon: icon || 'Package',
    imageUrl: imageUrl || '',
  });

  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    category,
  });
});

// @desc    Update a category
// @route   PUT /api/categories/:id
// @access  Admin
const updateCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  const { name, description, icon, imageUrl, isActive } = req.body;
  if (name !== undefined && String(name).trim()) {
    category.name = String(name).trim();
    category.slug = slugify(name);
  }
  if (description !== undefined) category.description = String(description).trim();
  if (icon !== undefined) category.icon = icon;
  if (imageUrl !== undefined) category.imageUrl = imageUrl;
  if (isActive !== undefined) category.isActive = Boolean(isActive);

  await category.save();

  res.json({
    success: true,
    message: 'Category updated successfully.',
    category,
  });
});

// @desc    Delete a category
// @route   DELETE /api/categories/:id
// @access  Admin
const deleteCategory = asyncHandler(async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) {
    throw new ApiError(404, 'Category not found.');
  }

  const productCount = await Product.countDocuments({ categoryId: category._id });
  if (productCount > 0) {
    throw new ApiError(
      400,
      `Cannot delete "${category.name}" while ${productCount} product(s) are assigned to it. Reassign or remove those products first.`
    );
  }

  await category.deleteOne();

  res.json({
    success: true,
    message: 'Category deleted successfully.',
  });
});

module.exports = {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
};
