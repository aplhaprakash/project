import express from 'express';
import { body, validationResult } from 'express-validator';
import OTPSession from '../models/OTPSession';
import { authenticateToken, requireStaff } from '../middleware/auth';
import redisService from '../services/redis';
import { io } from '../server';

const router = express.Router();

// Generate attendance OTP (staff only)
router.post('/generate', authenticateToken, requireStaff, [
  body('class_id').optional().isString(),
  body('expires_in').optional().isInt({ min: 300, max: 3600 }), // 5 minutes to 1 hour
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { class_id = 'default', expires_in = 600 } = req.body; // Default 10 minutes
    const userId = req.user!.userId;

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + expires_in * 1000);

    // Store OTP in database
    const otpSession = await OTPSession.create({
      user_id: userId,
      otp_code: otp,
      otp_type: 'attendance',
      expires_at: expiresAt,
    });

    // Store OTP in Redis for quick access
    await redisService.storeOTP(`attendance_otp:${class_id}`, otp, expires_in);

    // Broadcast OTP to all connected staff members via Socket.IO
    io.to('staff').emit('otp_generated', {
      otp,
      class_id,
      expires_at: expiresAt,
      generated_by: userId,
      session_id: otpSession.id,
    });

    res.json({
      otp,
      expires_at: expiresAt,
      message: 'OTP generated successfully',
    });

    console.log(`✅ Attendance OTP generated: ${otp} (expires at ${expiresAt})`);
  } catch (error) {
    console.error('Generate OTP error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get current active OTP (staff only)
router.get('/current', authenticateToken, requireStaff, async (req, res) => {
  try {
    const { class_id = 'default' } = req.query;

    // Get OTP from Redis
    const otp = await redisService.getOTP(`attendance_otp:${class_id}`);

    if (!otp) {
      return res.status(404).json({ message: 'No active OTP found' });
    }

    // Get OTP session details from database
    const otpSession = await OTPSession.findOne({
      where: {
        otp_code: otp,
        otp_type: 'attendance',
        is_used: false,
      },
      order: [['created_at', 'DESC']],
    });

    if (!otpSession || otpSession.isExpired()) {
      // Clean up expired OTP from Redis
      await redisService.deleteOTP(`attendance_otp:${class_id}`);
      return res.status(404).json({ message: 'No active OTP found' });
    }

    res.json({
      otp: otpSession.otp_code,
      expires_at: otpSession.expires_at,
      is_active: otpSession.canAttempt(),
      class_id,
    });
  } catch (error) {
    console.error('Get current OTP error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Validate OTP (for internal use by attendance marking)
router.post('/validate', authenticateToken, [
  body('otp').isLength({ min: 6, max: 6 }).isNumeric(),
  body('class_id').optional().isString(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { otp, class_id = 'default' } = req.body;

    // Check OTP in Redis first (faster)
    const storedOTP = await redisService.getOTP(`attendance_otp:${class_id}`);

    if (!storedOTP || storedOTP !== otp) {
      return res.status(400).json({ 
        message: 'Invalid or expired OTP',
        valid: false 
      });
    }

    // Verify in database
    const otpSession = await OTPSession.findOne({
      where: {
        otp_code: otp,
        otp_type: 'attendance',
        is_used: false,
      },
      order: [['created_at', 'DESC']],
    });

    if (!otpSession || !otpSession.canAttempt()) {
      return res.status(400).json({ 
        message: 'Invalid or expired OTP',
        valid: false 
      });
    }

    res.json({
      message: 'OTP is valid',
      valid: true,
      expires_at: otpSession.expires_at,
      session_id: otpSession.id,
    });
  } catch (error) {
    console.error('Validate OTP error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Deactivate current OTP (staff only)
router.post('/deactivate', authenticateToken, requireStaff, [
  body('class_id').optional().isString(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { class_id = 'default' } = req.body;

    // Remove OTP from Redis
    await redisService.deleteOTP(`attendance_otp:${class_id}`);

    // Mark database sessions as used
    await OTPSession.update(
      { is_used: true },
      {
        where: {
          otp_type: 'attendance',
          is_used: false,
          user_id: req.user!.userId,
        },
      }
    );

    // Broadcast deactivation to staff
    io.to('staff').emit('otp_deactivated', {
      class_id,
      deactivated_by: req.user!.userId,
      timestamp: new Date(),
    });

    res.json({
      message: 'OTP deactivated successfully',
    });

    console.log(`✅ Attendance OTP deactivated for class: ${class_id}`);
  } catch (error) {
    console.error('Deactivate OTP error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get OTP history (staff only)
router.get('/history', authenticateToken, requireStaff, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    const { rows: otpSessions, count } = await OTPSession.findAndCountAll({
      where: {
        otp_type: 'attendance',
        user_id: req.user!.userId,
      },
      order: [['created_at', 'DESC']],
      limit: Number(limit),
      offset,
      attributes: ['id', 'otp_code', 'expires_at', 'is_used', 'attempts', 'created_at'],
    });

    res.json({
      otp_sessions: otpSessions,
      pagination: {
        current_page: Number(page),
        total_pages: Math.ceil(count / Number(limit)),
        total_records: count,
        per_page: Number(limit),
      },
    });
  } catch (error) {
    console.error('Get OTP history error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get OTP usage statistics (staff only)
router.get('/stats', authenticateToken, requireStaff, async (req, res) => {
  try {
    const { start_date, end_date } = req.query;

    const whereClause: any = {
      otp_type: 'attendance',
      user_id: req.user!.userId,
    };

    if (start_date && end_date) {
      whereClause.created_at = {
        [Op.gte]: new Date(start_date as string),
        [Op.lte]: new Date(end_date as string),
      };
    }

    const totalOTPs = await OTPSession.count({ where: whereClause });
    const usedOTPs = await OTPSession.count({ 
      where: { ...whereClause, is_used: true } 
    });
    const expiredOTPs = await OTPSession.count({
      where: {
        ...whereClause,
        is_used: false,
        expires_at: { [Op.lt]: new Date() },
      },
    });

    const usageRate = totalOTPs > 0 ? (usedOTPs / totalOTPs) * 100 : 0;

    res.json({
      total_generated: totalOTPs,
      total_used: usedOTPs,
      total_expired: expiredOTPs,
      usage_rate: Math.round(usageRate * 100) / 100,
      period: {
        start_date: start_date || null,
        end_date: end_date || null,
      },
    });
  } catch (error) {
    console.error('Get OTP stats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;