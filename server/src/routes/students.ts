import express from 'express';
import { body, query, validationResult } from 'express-validator';
import { Op } from 'sequelize';
import User from '../models/User';
import AttendanceRecord from '../models/AttendanceRecord';
import { authenticateToken, requireStaff } from '../middleware/auth';
import awsService from '../services/aws';
import multer from 'multer';

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: parseInt(process.env.MAX_FACE_UPLOAD_SIZE || '5242880'), // 5MB
  },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

// Get all students (staff only)
router.get('/', authenticateToken, requireStaff, [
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

    const whereClause: any = { role: 'student' };

    if (search) {
      whereClause[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { registration_number: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
      ];
    }

    const { rows: students, count } = await User.findAndCountAll({
      where: whereClause,
      attributes: ['id', 'name', 'email', 'registration_number', 'parent_mobile', 'is_active', 'created_at'],
      order: [['name', 'ASC']],
      limit: Number(limit),
      offset,
    });

    res.json({
      students,
      pagination: {
        current_page: Number(page),
        total_pages: Math.ceil(count / Number(limit)),
        total_records: count,
        per_page: Number(limit),
      },
    });
  } catch (error) {
    console.error('Get students error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get student by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    // Students can only access their own data, staff can access any student
    if (req.user!.role === 'student' && req.user!.userId !== id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const student = await User.findOne({
      where: { id, role: 'student' },
      attributes: ['id', 'name', 'email', 'registration_number', 'parent_mobile', 'is_active', 'created_at'],
      include: [
        {
          model: AttendanceRecord,
          as: 'AttendanceRecords',
          limit: 10,
          order: [['created_at', 'DESC']],
        },
      ],
    });

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    res.json({ student });
  } catch (error) {
    console.error('Get student error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Update student (staff only or student updating own profile)
router.put('/:id', authenticateToken, [
  body('name').optional().trim().isLength({ min: 2, max: 100 }),
  body('email').optional().isEmail().normalizeEmail(),
  body('parent_mobile').optional().matches(/^\+?[1-9]\d{1,14}$/),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { name, email, parent_mobile } = req.body;

    // Students can only update their own profile, staff can update any student
    if (req.user!.role === 'student' && req.user!.userId !== id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const student = await User.findOne({
      where: { id, role: 'student' },
    });

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Update fields
    if (name) student.name = name;
    if (email) student.email = email;
    if (parent_mobile) student.parent_mobile = parent_mobile;

    await student.save();

    res.json({
      message: 'Student updated successfully',
      student: student.toJSON(),
    });
  } catch (error) {
    console.error('Update student error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Upload student face data
router.post('/:id/face', authenticateToken, upload.single('face_image'), async (req, res) => {
  try {
    const { id } = req.params;

    // Students can only upload their own face data, staff can upload for any student
    if (req.user!.role === 'student' && req.user!.userId !== id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'Face image is required' });
    }

    const student = await User.findOne({
      where: { id, role: 'student' },
    });

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Upload image to AWS S3
    const imageKey = await awsService.uploadFaceImage(req.file.buffer, id);

    // Here you would process the face image to extract descriptors
    // For now, we'll store a mock descriptor
    const faceDescriptor = Array.from({ length: 128 }, () => Math.random());

    student.face_descriptor = faceDescriptor;
    await student.save();

    res.json({
      message: 'Face data uploaded successfully',
      face_id: imageKey,
    });
  } catch (error) {
    console.error('Upload face data error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get student attendance statistics
router.get('/:id/stats', authenticateToken, [
  query('start_date').optional().isISO8601(),
  query('end_date').optional().isISO8601(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;
    const { start_date, end_date } = req.query;

    // Students can only access their own stats, staff can access any student's stats
    if (req.user!.role === 'student' && req.user!.userId !== id) {
      return res.status(403).json({ message: 'Access denied' });
    }

    const student = await User.findOne({
      where: { id, role: 'student' },
    });

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Date filtering (default to current month)
    const startDate = start_date 
      ? new Date(start_date as string)
      : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    
    const endDate = end_date
      ? new Date(end_date as string)
      : new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0);

    // Get attendance records
    const attendanceRecords = await AttendanceRecord.findAll({
      where: {
        user_id: id,
        date: {
          [Op.gte]: startDate,
          [Op.lte]: endDate,
        },
      },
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
      student: {
        id: student.id,
        name: student.name,
        registration_number: student.registration_number,
      },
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
    console.error('Get student stats error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Deactivate student (staff only)
router.patch('/:id/deactivate', authenticateToken, requireStaff, async (req, res) => {
  try {
    const { id } = req.params;

    const student = await User.findOne({
      where: { id, role: 'student' },
    });

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    student.is_active = false;
    await student.save();

    res.json({
      message: 'Student deactivated successfully',
      student: student.toJSON(),
    });
  } catch (error) {
    console.error('Deactivate student error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Reactivate student (staff only)
router.patch('/:id/activate', authenticateToken, requireStaff, async (req, res) => {
  try {
    const { id } = req.params;

    const student = await User.findOne({
      where: { id, role: 'student' },
    });

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    student.is_active = true;
    await student.save();

    res.json({
      message: 'Student activated successfully',
      student: student.toJSON(),
    });
  } catch (error) {
    console.error('Activate student error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

export default router;