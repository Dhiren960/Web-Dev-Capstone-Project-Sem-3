const User = require('../models/User');
const Address = require('../models/Address');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { sanitizeUser } = require('./authController');

// @desc    Update logged-in user's profile
// @route   PUT /api/users/profile
// @access  Private
const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, storeName, storeDescription, avatarUrl } = req.body;

  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (name !== undefined) {
    if (String(name).trim().length < 2) {
      throw new ApiError(400, 'Name must be at least 2 characters.');
    }
    user.name = String(name).trim();
  }
  if (phone !== undefined) user.phone = String(phone).trim();
  if (avatarUrl !== undefined) user.avatarUrl = String(avatarUrl).trim();
  if (req.file) {
    user.avatarUrl = `/uploads/${req.file.filename}`;
  }

  if (user.role === 'seller') {
    if (storeName !== undefined) user.storeName = String(storeName).trim();
    if (storeDescription !== undefined) user.storeDescription = String(storeDescription).trim();
  }

  await user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: sanitizeUser(user),
  });
});

// @desc    Change logged-in user's password
// @route   PUT /api/users/change-password
// @access  Private
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    throw new ApiError(400, 'Current password and new password are required.');
  }
  if (String(newPassword).length < 6) {
    throw new ApiError(400, 'New password must be at least 6 characters.');
  }

  const user = await User.findById(req.user._id).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.passwordHash = newPassword;
  await user.save();

  res.json({
    success: true,
    message: 'Password updated successfully.',
  });
});

// @desc    List saved addresses for current user
// @route   GET /api/users/addresses
// @access  Private
const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ userId: req.user._id }).sort({
    isDefault: -1,
    createdAt: -1,
  });

  res.json({
    success: true,
    addresses,
  });
});

// @desc    Create a saved address
// @route   POST /api/users/addresses
// @access  Private
const createAddress = asyncHandler(async (req, res) => {
  const {
    label,
    fullName,
    phone,
    street,
    apartment,
    city,
    state,
    postalCode,
    country,
    isDefault,
  } = req.body;

  if (!fullName || !phone || !street || !city || !state || !postalCode) {
    throw new ApiError(400, 'All required address fields must be provided.');
  }

  const existingCount = await Address.countDocuments({ userId: req.user._id });
  const shouldBeDefault = Boolean(isDefault) || existingCount === 0;

  if (shouldBeDefault) {
    await Address.updateMany({ userId: req.user._id }, { $set: { isDefault: false } });
  }

  const address = await Address.create({
    userId: req.user._id,
    label: label || 'Home',
    fullName: String(fullName).trim(),
    phone: String(phone).trim(),
    street: String(street).trim(),
    apartment: apartment ? String(apartment).trim() : '',
    city: String(city).trim(),
    state: String(state).trim(),
    postalCode: String(postalCode).trim(),
    country: country ? String(country).trim() : 'India',
    isDefault: shouldBeDefault,
  });

  res.status(201).json({
    success: true,
    message: 'Address saved.',
    address,
  });
});

// @desc    Update a saved address
// @route   PUT /api/users/addresses/:id
// @access  Private
const updateAddress = asyncHandler(async (req, res) => {
  const address = await Address.findById(req.params.id);
  if (!address) {
    throw new ApiError(404, 'Address not found.');
  }
  if (!address.userId.equals(req.user._id)) {
    throw new ApiError(403, 'You are not authorized to edit this address.');
  }

  const fields = [
    'label',
    'fullName',
    'phone',
    'street',
    'apartment',
    'city',
    'state',
    'postalCode',
    'country',
  ];
  fields.forEach((field) => {
    if (req.body[field] !== undefined) {
      address[field] = String(req.body[field]).trim();
    }
  });

  if (req.body.isDefault === true) {
    await Address.updateMany({ userId: req.user._id }, { $set: { isDefault: false } });
    address.isDefault = true;
  }

  await address.save();

  res.json({
    success: true,
    message: 'Address updated.',
    address,
  });
});

// @desc    Delete a saved address
// @route   DELETE /api/users/addresses/:id
// @access  Private
const deleteAddress = asyncHandler(async (req, res) => {
  const address = await Address.findById(req.params.id);
  if (!address) {
    throw new ApiError(404, 'Address not found.');
  }
  if (!address.userId.equals(req.user._id)) {
    throw new ApiError(403, 'You are not authorized to delete this address.');
  }

  const wasDefault = address.isDefault;
  await address.deleteOne();

  if (wasDefault) {
    const nextAddress = await Address.findOne({ userId: req.user._id }).sort({ createdAt: -1 });
    if (nextAddress) {
      nextAddress.isDefault = true;
      await nextAddress.save();
    }
  }

  res.json({
    success: true,
    message: 'Address deleted.',
  });
});

module.exports = {
  updateProfile,
  changePassword,
  getAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
};
