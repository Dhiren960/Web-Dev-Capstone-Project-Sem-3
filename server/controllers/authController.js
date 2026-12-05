const crypto = require('crypto');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const generateToken = require('../utils/generateToken');

const sanitizeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  isActive: user.isActive,
  phone: user.phone,
  avatarUrl: user.avatarUrl,
  storeName: user.storeName,
  storeDescription: user.storeDescription,
  createdAt: user.createdAt,
});

// @desc    Register a new customer or seller account
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role, phone, storeName, storeDescription } = req.body;

  if (!name || !email || !password) {
    throw new ApiError(400, 'Name, email, and password are required.');
  }
  if (String(password).length < 6) {
    throw new ApiError(400, 'Password must be at least 6 characters long.');
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  // Only customer or seller roles can self-register; admin accounts are seeded/managed
  const chosenRole = role === 'seller' ? 'seller' : 'customer';
  if (chosenRole === 'seller' && (!storeName || !String(storeName).trim())) {
    throw new ApiError(400, 'Store name is required when registering as a seller.');
  }

  const user = await User.create({
    name: String(name).trim(),
    email: normalizedEmail,
    passwordHash: password,
    role: chosenRole,
    phone: phone ? String(phone).trim() : '',
    storeName: chosenRole === 'seller' ? String(storeName).trim() : '',
    storeDescription:
      chosenRole === 'seller' && storeDescription ? String(storeDescription).trim() : '',
  });

  const token = generateToken(user._id, user.role);

  res.status(201).json({
    success: true,
    message: 'Registration successful.',
    token,
    user: sanitizeUser(user),
  });
});

// @desc    Authenticate user and return JWT
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    throw new ApiError(400, 'Please provide both email and password.');
  }

  const normalizedEmail = String(email).toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select('+passwordHash');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(
      403,
      'This account has been suspended by an administrator. Contact support for help.'
    );
  }

  const token = generateToken(user._id, user.role);

  res.json({
    success: true,
    message: 'Login successful.',
    token,
    user: sanitizeUser(user),
  });
});

// @desc    Logout current user
// @route   POST /api/auth/logout
// @access  Public
const logout = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
});

// @desc    Get current authenticated user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: sanitizeUser(req.user),
  });
});

// @desc    Request password reset token (simulated email flow in dev)
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  if (!email) {
    throw new ApiError(400, 'Please enter your email address.');
  }

  const user = await User.findOne({ email: String(email).toLowerCase().trim() });
  if (!user) {
    // Return uniform 200 response to avoid user enumeration
    return res.json({
      success: true,
      message: 'If an account matches that email, password reset instructions have been prepared.',
    });
  }

  const rawToken = crypto.randomBytes(20).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const responsePayload = {
    success: true,
    message: 'Password reset token generated (valid for 15 minutes).',
  };

  if (process.env.NODE_ENV !== 'production') {
    responsePayload.devResetToken = rawToken;
  }

  res.json(responsePayload);
});

// @desc    Reset password with valid token
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword) {
    throw new ApiError(400, 'Reset token and new password are required.');
  }
  if (String(newPassword).length < 6) {
    throw new ApiError(400, 'New password must be at least 6 characters.');
  }

  const hashedToken = crypto.createHash('sha256').update(String(token).trim()).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+passwordHash +resetPasswordToken +resetPasswordExpires');

  if (!user) {
    throw new ApiError(400, 'Reset token is invalid or has expired.');
  }

  user.passwordHash = newPassword;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();

  res.json({
    success: true,
    message: 'Password has been reset successfully. You can now sign in.',
  });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
  sanitizeUser,
};
