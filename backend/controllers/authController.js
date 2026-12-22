/**
 * ==========================================================================
 * Authentication Controller
 * Real user registration, login (bcrypt verification), logout, and session.
 * Uses HttpOnly cookie JWT sessions — NO localStorage tokens!
 * ==========================================================================
 */

const User = require('../models/User');
const { signToken, setAuthCookie, clearAuthCookie } = require('../middleware/authMiddleware');
const { validateRegistration, validateLogin } = require('../utils/validators');

/**
 * POST /api/auth/register
 */
async function register(req, res, next) {
  try {
    const check = validateRegistration(req.body);
    if (!check.valid) {
      return res.status(400).json({
        success: false,
        message: check.errors[0],
        errors: check.errors
      });
    }

    const { fullName, email, mobile, password, state, course } = check.data;

    // Prevent duplicate email registration
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email address is already registered. Please log in instead.'
      });
    }

    // Create user (role is ALWAYS 'student' on public registration)
    const user = await User.create({
      fullName,
      email,
      mobile,
      password, // bcrypt-hashed automatically by pre-save hook
      role: 'student',
      state,
      course,
      educationLevel: req.body.educationLevel || ''
    });

    const token = signToken(user);
    setAuthCookie(res, token);

    return res.status(201).json({
      success: true,
      message: 'Account registered successfully.',
      user: user.toSafeJSON()
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/login
 */
async function login(req, res, next) {
  try {
    const check = validateLogin(req.body);
    if (!check.valid) {
      return res.status(400).json({
        success: false,
        message: check.errors[0],
        errors: check.errors
      });
    }

    const { email, password } = check.data;

    // Explicitly select password hash for verification
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'This account has been deactivated. Please contact support.'
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.'
      });
    }

    user.lastLoginAt = new Date();
    await user.save({ validateBeforeSave: false });

    const token = signToken(user);
    setAuthCookie(res, token);

    return res.json({
      success: true,
      message: 'Login successful.',
      user: user.toSafeJSON()
    });
  } catch (err) {
    next(err);
  }
}

/**
 * POST /api/auth/logout
 */
async function logout(req, res) {
  clearAuthCookie(res);
  return res.json({
    success: true,
    message: 'You have been logged out securely.'
  });
}

/**
 * GET /api/auth/me
 */
async function getMe(req, res) {
  return res.json({
    success: true,
    user: req.user.toSafeJSON()
  });
}

module.exports = { register, login, logout, getMe };
