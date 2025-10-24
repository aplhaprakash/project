import express from 'express';
import jwt from 'jsonwebtoken';
import { body, validationResult } from 'express-validator';
import User from '../models/User';
import OTPSession from '../models/OTPSession';
import smsService from '../services/sms';
import redisService from '../services/redis';
import { authenticateToken } from '../middleware/auth';
import rateLimit from 'express-rate-limit';

const router = express.Router();

// Rate limiting for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  message: 'Too many authentication attempts, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});

// Register new user
router.post('/register', [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('name').trim().isLength({ min: 2, max: 100 }),
  body('mobile_number').matches(/^\+?[1-9]\d{1,14}$/),
  body('role').isIn(['student', 'staff']),
  body('registration_number').optional().trim(),
  body('parent_mobile').optional().matches(/^\+?[1-9]\d{1,14}$/),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password, name, mobile_number, role, registration_number, parent_mobile } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
      where: {
        $or: [
          { email },
          { mobile_number },
          ...(registration_number ? [{ registration_number }] : [])
        ]
      }
    });

    if (existingUser) {
      return res.status(409).json({ message: 'User already exists with this email, mobile number, or registration number' });
    }

    // Create new user
    const user = await User.create({
      email,
      password,
      name,
      mobile_number,
      role,
      registration_number: role === 'student' ? registration_number : undefined,
      parent_mobile: role === 'student' ? parent_mobile : undefined,
    });

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    // Store session in Redis
    await redisService.storeSession(`session:${user.id}`, {
      userId: user.id,
      role: user.role,
      loginTime: new Date(),
    });

    res.status(201).json({
      message: 'User registered successfully',
      user: user.toJSON(),
      token,
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Login with mobile number (sends OTP)
router.post('/login/request-otp', authLimiter, [
  body('mobile_number').matches(/^\+?[1-9]\d{1,14}$/),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { mobile_number } = req.body;

    // Find user by mobile number
    const user = await User.findOne({ where: { mobile_number, is_active: true } });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Generate OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    // Store OTP in database
    await OTPSession.create({
      user_id: user.id,
      otp_code: otp,
      otp_type: 'login',
      expires_at: expiresAt,
    });

    // Send OTP via SMS
    const smsSent = await smsService.sendOTP(mobile_number, otp, 'login');
    
    if (!smsSent) {
      return res.status(500).json({ message: 'Failed to send OTP' });
    }

    res.json({
      message: 'OTP sent successfully',
      expires_at: expiresAt,
    });
  } catch (error) {
    console.error('OTP request error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Verify OTP and login
router.post('/login/verify-otp', authLimiter, [
  body('mobile_number').matches(/^\+?[1-9]\d{1,14}$/),
  body('otp').isLength({ min: 6, max: 6 }).isNumeric(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { mobile_number, otp } = req.body;

    // Find user
    const user = await User.findOne({ where: { mobile_number, is_active: true } });
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Find valid OTP session
    const otpSession = await OTPSession.findOne({
      where: {
        user_id: user.id,
        otp_code: otp,
        otp_type: 'login',
        is_used: false,
      },
      order: [['created_at', 'DESC']],
    });

    if (!otpSession) {
      return res.status(400).json({ message: 'Invalid OTP' });
    }

    if (!otpSession.canAttempt()) {
      return res.status(400).json({ message: 'OTP expired or maximum attempts exceeded' });
    }

    // Mark OTP as used
    await otpSession.markAsUsed();

    // Update last login
    user.last_login = new Date();
    await user.save();

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    // Store session in Redis
    await redisService.storeSession(`session:${user.id}`, {
      userId: user.id,
      role: user.role,
      loginTime: new Date(),
    });

    res.json({
      message: 'Login successful',
      user: user.toJSON(),
      token,
    });
  } catch (error) {
    console.error('OTP verification error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get current user profile
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({ user: user.toJSON() });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Update user profile
router.put('/profile', authenticateToken, [
  body('name').optional().trim().isLength({ min: 2, max: 100 }),
  body('email').optional().isEmail().normalizeEmail(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const user = await User.findByPk(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    const { name, email } = req.body;
    
    if (name) user.name = name;
    if (email) user.email = email;

    await user.save();

    res.json({
      message: 'Profile updated successfully',
      user: user.toJSON(),
    });
  } catch (error) {
    console.error('Profile update error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Logout
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    // Remove session from Redis
    await redisService.deleteSession(`session:${req.user.userId}`);

    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Refresh token
router.post('/refresh', authenticateToken, async (req, res) => {
  try {
    const user = await User.findByPk(req.user.userId);
    if (!user || !user.is_active) {
      return res.status(401).json({ message: 'Invalid user' });
    }

    // Generate new token
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );

    res.json({ token });
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;