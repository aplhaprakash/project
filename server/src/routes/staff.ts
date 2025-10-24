import express from 'express';
import { body, query, validationResult } from 'express-validator';
import { Op } from 'sequelize';
import User from '../models/User';
import AttendanceRecord from '../models/AttendanceRecord';
import { authenticateToken, requireStaff, requireAdmin } from '../middleware/auth';

const router = express.Router();

// Get all staff members (admin only)
router.get('/', authenticateToken, requireAdmin, [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('search').optional().isString(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { page = 1, limit = 20, search } = req.query;
    const offset = (Number(page) - 1) * Number(limit);

    const whereClause: any = { 
      role: { [Op.in]: ['staff', 'admin'] }
    };

    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
        { mobile_number: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const { rows: staff, count } = await User.findAndCountAll({
      where: whereClause,
      attributes: ['id', 'name', 'email', 'mobile_number', 'role', 'is_active', 'last_login', 'created_at'],
      order: [['name', 'ASC']],
      limit: Number(limit),
      offset,
    });

    res.json({
      staff,
      pagination: {
        current_page: Number(page),
        total_pages: Math.ceil(count / Number(limit)),
        total_records: count,
        per_page: Number(limit),
      },
    });
  } catch (error) {
    console.error('Get staff error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get staff member by ID
router.get('/:id', authenticateToken, requireStaff, async (req, res) => {
  try {
    const { id } = req.params;

    // Staff can only access their own data unless they're admin
    if (req.user!.role === 'staff' && req.user!.userId !== id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const staffMember = await User.findOne({
      where: { 
        id, 
        role: { [Op.in]: ['staff', 'admin'] }
      },
      attributes: ['id', 'name', 'email', 'mobile_number', 'role', 'is_active', 'last_login', 'created_at'],
    });

    if (!staffMember) {
      return res.status(404).json({ message: 'Staff member not found' });
    }

    res.json({ staff: staffMember });
  } catch (error) {
    console.error('Get staff member error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Update staff member
router.put('/:id', authenticateToken, requireStaff, [
  body('name').optional().trim().isLength({ min: 2, max: 100 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('mobile_number').optional().matches(/^\+?[1-9]\d{1,14}$/),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { name, email, mobile_number } = req.body;

    // Staff can only update their own profile unless they're admin
    if (req.user!.role === 'staff' && req.user!.userId !== id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const staffMember = await User.findOne({
      where: { 
        id, 
        role: { [Op.in]: ['staff', 'admin'] }
      },
    });

    if (!staffMember) {
      return res.status(404).json({ message: 'Staff member not found' });
    }

    // Update fields
    if (name) staffMember.name = name;
    if (email) staffMember.email = email;
    if (mobile_number) staffMember.mobile_number = mobile_number;

    await staffMember.save();

    res.json({
      message: 'Staff member updated successfully',
      staff: staffMember.toJSON(),
    });
  } catch (error) {
    console.error('Update staff member error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get attendance overview for staff dashboard
router.get('/:id/dashboard', authenticateToken, requireStaff, async (req, res) => {
  try {
    const { id } = req.params;

    // Staff can only access their own dashboard unless they're admin
    if (req.user!.role === 'staff' && req.user!.userId !== id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Get today's attendance count
    const todayAttendance = await AttendanceRecord.count({
      where: {
        date: {
          [Op.gte]: today,
          [Op.lt]: tomorrow,
        },
      },
    });

    // Get total students
    const totalStudents = await User.count({
      where: { role: 'student', is_active: true },
    });

    // Get this week's attendance
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());
    
    const weeklyAttendance = await AttendanceRecord.findAll({
      where: {
        date: {
          [Op.gte]: weekStart,
          [Op.lt]: tomorrow,
        },
      },
      attributes: ['date', 'verification_method'],
      include: [
        {
          model: User,
          as: 'User',
          attributes: ['name', 'registration_number'],
        },
      ],
      order: [['date', 'DESC'], ['created_at', 'DESC']],
      limit: 50,
    });

    // Calculate attendance rate
    const attendanceRate = totalStudents > 0 ? (todayAttendance / totalStudents) * 100 : 0;

    // Group by verification method
    const verificationStats = weeklyAttendance.reduce((acc, record) => {
      acc[record.verification_method] = (acc[record.verification_method] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Daily attendance for the week
    const dailyStats = weeklyAttendance.reduce((acc, record) => {
      const dateKey = record.date.toISOString().split('T')[0];
      acc[dateKey] = (acc[dateKey] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    res.json({
      today: {
        date: today.toISOString().split('T')[0],
        attendance_count: todayAttendance,
        total_students: totalStudents,
        attendance_rate: Math.round(attendanceRate * 100) / 100,
      },
      weekly_stats: {
        total_attendance: weeklyAttendance.length,
        verification_methods: verificationStats,
        daily_breakdown: dailyStats,
      },
      recent_attendance: weeklyAttendance.slice(0, 10),
    });
  } catch (error) {
    console.error('Get staff dashboard error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Create new staff member (admin only)
router.post('/', authenticateToken, requireAdmin, [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }),
  body('name').trim().isLength({ min: 2, max: 100 }),
  body('mobile_number').matches(/^\+?[1-9]\d{1,14}$/),
  body('role').isIn(['staff', 'admin']),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password, name, mobile_number, role } = req.body;

    // Check if staff member already exists
    const existingStaff = await User.findOne({
      where: {
        [Op.or]: [
          { email },
          { mobile_number },
        ]
      }
    });

    if (existingStaff) {
      return res.status(409).json({ message: 'Staff member already exists with this email or mobile number' });
    }

    // Create new staff member
    const staffMember = await User.create({
      email,
      password,
      name,
      mobile_number,
      role,
    });

    res.status(201).json({
      message: 'Staff member created successfully',
      staff: staffMember.toJSON(),
    });
  } catch (error) {
    console.error('Create staff member error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Deactivate staff member (admin only)
router.patch('/:id/deactivate', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const staffMember = await User.findOne({
      where: { 
        id, 
        role: { [Op.in]: ['staff', 'admin'] }
      },
    });

    if (!staffMember) {
      return res.status(404).json({ message: 'Staff member not found' });
    }

    // Prevent deactivating the last admin
    if (staffMember.role === 'admin') {
      const adminCount = await User.count({
        where: { role: 'admin', is_active: true },
      });

      if (adminCount <= 1) {
        return res.status(400).json({ message: 'Cannot deactivate the last admin user' });
      }
    }

    staffMember.is_active = false;
    await staffMember.save();

    res.json({
      message: 'Staff member deactivated successfully',
      staff: staffMember.toJSON(),
    });
  } catch (error) {
    console.error('Deactivate staff member error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Reactivate staff member (admin only)
router.patch('/:id/activate', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    const staffMember = await User.findOne({
      where: { 
        id, 
        role: { [Op.in]: ['staff', 'admin'] }
      },
    });

    if (!staffMember) {
      return res.status(404).json({ message: 'Staff member not found' });
    }

    staffMember.is_active = true;
    await staffMember.save();

    res.json({
      message: 'Staff member activated successfully',
      staff: staffMember.toJSON(),
    });
  } catch (error) {
    console.error('Activate staff member error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;