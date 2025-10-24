import express from 'express';
import { body, query, validationResult } from 'express-validator';
import { Op } from 'sequelize';
import AttendanceRecord from '../models/AttendanceRecord';
import User from '../models/User';
import OTPSession from '../models/OTPSession';
import { authenticateToken, requireStaff, requireStudent } from '../middleware/auth';
import redisService from '../services/redis';
import smsService from '../services/sms';
import { io } from '../server';

const router = express.Router();

// Mark attendance (students only)
router.post('/mark', authenticateToken, requireStudent, [
  body('otp').isLength({ min: 6, max: 6 }).isNumeric(),
  body('verification_method').isIn(['otp', 'face', 'both']),
  body('location').optional().isString(),
  body('face_data').optional().isObject(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { otp, verification_method, location, face_data } = req.body;
    const userId = req.user!.userId;

    // Check if already marked attendance today
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const existingAttendance = await AttendanceRecord.findOne({
      where: {
        user_id: userId,
        date: {
          [Op.gte]: today,
          [Op.lt]: tomorrow,
        },
      },
    });

    if (existingAttendance) {
      return res.status(409).json({ message: 'Attendance already marked for today' });
    }

    // Verify OTP
    const storedOTP = await redisService.getOTP('attendance_otp:default');
    if (!storedOTP || storedOTP !== otp) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    // If face verification is required, validate face data
    if (verification_method === 'face' || verification_method === 'both') {
      if (!face_data) {
        return res.status(400).json({ message: 'Face data required for face verification' });
      }
      
      // Here you would implement actual face verification
      // For now, we'll assume it's valid
    }

    // Create attendance record
    const attendanceRecord = await AttendanceRecord.create({
      user_id: userId,
      date: new Date(),
      time: new Date().toTimeString().split(' ')[0],
      verification_method,
      location,
      ip_address: req.ip,
      device_info: req.get('User-Agent'),
    });

    // Get user details for response
    const user = await User.findByPk(userId);

    // Emit real-time update to staff
    io.to('staff').emit('attendance_marked', {
      attendanceId: attendanceRecord.id,
      student: {
        id: user!.id,
        name: user!.name,
        registration_number: user!.registration_number,
      },
      timestamp: attendanceRecord.created_at,
      verification_method,
      location,
    });

    res.status(201).json({
      message: 'Attendance marked successfully',
      attendance: {
        id: attendanceRecord.id,
        date: attendanceRecord.date,
        time: attendanceRecord.time,
        verification_method: attendanceRecord.verification_method,
        location: attendanceRecord.location,
      },
    });
  } catch (error) {
    console.error('Mark attendance error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get attendance records (with role-based filtering)
router.get('/', authenticateToken, [
  query('date').optional().isISO8601(),
  query('start_date').optional().isISO8601(),
  query('end_date').optional().isISO8601(),
  query('user_id').optional().isUUID(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const {
      date,
      start_date,
      end_date,
      user_id,
      page = 1,
      limit = 20,
    } = req.query;

    const offset = (Number(page) - 1) * Number(limit);

    // Build where clause
    const whereClause: any = {};

    // Role-based filtering
    if (req.user!.role === 'student') {
      whereClause.user_id = req.user!.userId;
    } else if (user_id) {
      whereClause.user_id = user_id;
    }

    // Date filtering
    if (date) {
      const targetDate = new Date(date as string);
      targetDate.setHours(0, 0, 0, 0);
      const nextDay = new Date(targetDate);
      nextDay.setDate(nextDay.getDate() + 1);

      whereClause.date = {
        [Op.gte]: targetDate,
        [Op.lt]: nextDay,
      };
    } else if (start_date && end_date) {
      whereClause.date = {
        [Op.gte]: new Date(start_date as string),
        [Op.lte]: new Date(end_date as string),
      };
    }

    const { rows: attendanceRecords, count } = await AttendanceRecord.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'User',
          attributes: ['id', 'name', 'registration_number', 'role'],
        },
      ],
      order: [['created_at', 'DESC']],
      limit: Number(limit),
      offset,
    });

    res.json({
      attendance_records: attendanceRecords,
      pagination: {
        current_page: Number(page),
        total_pages: Math.ceil(count / Number(limit)),
        total_records: count,
        per_page: Number(limit),
      },
    });
  } catch (error) {
    console.error('Get attendance records error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get attendance statistics
router.get('/stats', authenticateToken, [
  query('start_date').optional().isISO8601(),
  query('end_date').optional().isISO8601(),
  query('user_id').optional().isUUID(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { start_date, end_date, user_id } = req.query;

    // Build where clause
    const whereClause: any = {};

    // Role-based filtering
    if (req.user!.role === 'student') {
      whereClause.user_id = req.user!.userId;
    } else if (user_id) {
      whereClause.user_id = user_id;
    }

    // Date filtering (default to current month)
    const startDate = start_date 
      ? new Date(start_date as string)
      : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    
    const endDate = end_date
      ? new Date(end_date as string)
      : new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0);

    whereClause.date = {
      [Op.gte]: startDate,
      [Op.lte]: endDate,
    };

    // Get attendance records
    const attendanceRecords = await AttendanceRecord.findAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'User',
          attributes: ['id', 'name', 'registration_number'],
        },
      ],
      order: [['date', 'ASC']],
    });

    // Calculate statistics
    const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const attendedDays = attendanceRecords.length;
    const attendancePercentage = totalDays > 0 ? (attendedDays / totalDays) * 100 : 0;

    // Group by verification method
    const verificationMethodStats = attendanceRecords.reduce((acc, record) => {
      acc[record.verification_method] = (acc[record.verification_method] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Monthly breakdown
    const monthlyStats = attendanceRecords.reduce((acc, record) => {
      const month = record.date.toISOString().substring(0, 7); // YYYY-MM
      acc[month] = (acc[month] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    res.json({
      period: {
        start_date: startDate,
        end_date: endDate,
        total_days: totalDays,
      },
      attendance: {
        attended_days: attendedDays,
        absent_days: totalDays - attendedDays,
        percentage: Math.round(attendancePercentage * 100) / 100,
      },
      verification_methods: verificationMethodStats,
      monthly_breakdown: monthlyStats,
      recent_records: attendanceRecords.slice(-10),
    });
  } catch (error) {
    console.error('Get attendance stats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Send absent notifications (staff only)
router.post('/notify-absent', authenticateToken, requireStaff, [
  body('date').optional().isISO8601(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { date } = req.body;
    const targetDate = date ? new Date(date) : new Date();
    targetDate.setHours(0, 0, 0, 0);
    const nextDay = new Date(targetDate);
    nextDay.setDate(nextDay.getDate() + 1);

    // Get all students
    const allStudents = await User.findAll({
      where: { role: 'student', is_active: true },
      attributes: ['id', 'name', 'parent_mobile'],
    });

    // Get students who attended
    const attendedStudents = await AttendanceRecord.findAll({
      where: {
        date: {
          [Op.gte]: targetDate,
          [Op.lt]: nextDay,
        },
      },
      attributes: ['user_id'],
    });

    const attendedUserIds = new Set(attendedStudents.map(record => record.user_id));

    // Find absent students
    const absentStudents = allStudents.filter(student => !attendedUserIds.has(student.id));

    // Send notifications
    const notifications = absentStudents
      .filter(student => student.parent_mobile)
      .map(student => ({
        mobile: student.parent_mobile!,
        message: `Dear Parent, your child ${student.name} was absent from college on ${targetDate.toLocaleDateString()}. Please contact the college for more information. - College Attendance System`,
      }));

    const result = await smsService.sendBulkNotifications(notifications);

    res.json({
      message: 'Absent notifications sent',
      total_absent: absentStudents.length,
      notifications_sent: result.success,
      notifications_failed: result.failed,
      absent_students: absentStudents.map(student => ({
        id: student.id,
        name: student.name,
        has_parent_mobile: !!student.parent_mobile,
      })),
    });
  } catch (error) {
    console.error('Send absent notifications error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;