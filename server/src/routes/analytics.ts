import express from 'express';
import { query, validationResult } from 'express-validator';
import { Op } from 'sequelize';
import User from '../models/User';
import AttendanceRecord from '../models/AttendanceRecord';
import OTPSession from '../models/OTPSession';
import { authenticateToken, requireStaff } from '../middleware/auth';

const router = express.Router();

// Get overall attendance analytics (staff only)
router.get('/attendance', authenticateToken, requireStaff, [
  query('start_date').optional().isISO8601(),
  query('end_date').optional().isISO8601(),
  query('group_by').optional().isIn(['day', 'week', 'month']),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { start_date, end_date, group_by = 'day' } = req.query;

    // Default to current month if no dates provided
    const startDate = start_date 
      ? new Date(start_date as string)
      : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    
    const endDate = end_date
      ? new Date(end_date as string)
      : new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0);

    // Get total active students
    const totalStudents = await User.count({
      where: { role: 'student', is_active: true },
    });

    // Get attendance records in date range
    const attendanceRecords = await AttendanceRecord.findAll({
      where: {
        date: {
          [Op.gte]: startDate,
          [Op.lte]: endDate,
        },
      },
      include: [
        {
          model: User,
          as: 'User',
          attributes: ['id', 'name', 'registration_number'],
        },
      ],
      order: [['date', 'ASC']],
    });

    // Group attendance by specified period
    const groupedData = groupAttendanceData(attendanceRecords, group_by as string);

    // Calculate verification method statistics
    const verificationStats = attendanceRecords.reduce((acc, record) => {
      acc[record.verification_method] = (acc[record.verification_method] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Calculate daily attendance rates
    const dailyStats = attendanceRecords.reduce((acc, record) => {
      const dateKey = record.date.toISOString().split('T')[0];
      acc[dateKey] = (acc[dateKey] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Calculate average attendance rate
    const totalAttendanceEntries = attendanceRecords.length;
    const uniqueDays = Object.keys(dailyStats).length;
    const averageAttendanceRate = uniqueDays > 0 && totalStudents > 0 
      ? (totalAttendanceEntries / (uniqueDays * totalStudents)) * 100 
      : 0;

    // Find top attending students
    const studentAttendance = attendanceRecords.reduce((acc, record) => {
      const studentId = record.user_id;
      acc[studentId] = (acc[studentId] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const topStudents = Object.entries(studentAttendance)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([userId, count]) => {
        const student = attendanceRecords.find(r => r.user_id === userId)?.User;
        return {
          user_id: userId,
          name: student?.name || 'Unknown',
          registration_number: student?.registration_number || 'Unknown',
          attendance_count: count,
          attendance_rate: totalStudents > 0 ? (count / uniqueDays) * 100 : 0,
        };
      });

    res.json({
      period: {
        start_date: startDate,
        end_date: endDate,
        total_days: uniqueDays,
      },
      summary: {
        total_students: totalStudents,
        total_attendance_entries: totalAttendanceEntries,
        average_attendance_rate: Math.round(averageAttendanceRate * 100) / 100,
        unique_attendance_days: uniqueDays,
      },
      verification_methods: verificationStats,
      grouped_data: groupedData,
      daily_stats: dailyStats,
      top_students: topStudents,
    });
  } catch (error) {
    console.error('Get attendance analytics error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get student performance analytics (staff only)
router.get('/students', authenticateToken, requireStaff, [
  query('start_date').optional().isISO8601(),
  query('end_date').optional().isISO8601(),
  query('min_attendance').optional().isFloat({ min: 0, max: 100 }),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { start_date, end_date, min_attendance } = req.query;

    const startDate = start_date 
      ? new Date(start_date as string)
      : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    
    const endDate = end_date
      ? new Date(end_date as string)
      : new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0);

    // Get all active students
    const students = await User.findAll({
      where: { role: 'student', is_active: true },
      attributes: ['id', 'name', 'registration_number', 'parent_mobile'],
      include: [
        {
          model: AttendanceRecord,
          as: 'AttendanceRecords',
          where: {
            date: {
              [Op.gte]: startDate,
              [Op.lte]: endDate,
            },
          },
          required: false,
        },
      ],
    });

    // Calculate total possible attendance days
    const totalDays = Math.ceil((endDate.getTime() - startDate.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    // Process student data
    const studentAnalytics = students.map(student => {
      const attendanceCount = student.AttendanceRecords?.length || 0;
      const attendanceRate = totalDays > 0 ? (attendanceCount / totalDays) * 100 : 0;

      // Group by verification method
      const verificationMethods = (student.AttendanceRecords || []).reduce((acc, record) => {
        acc[record.verification_method] = (acc[record.verification_method] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      return {
        id: student.id,
        name: student.name,
        registration_number: student.registration_number,
        parent_mobile: student.parent_mobile,
        attendance: {
          total_days: totalDays,
          attended_days: attendanceCount,
          absent_days: totalDays - attendanceCount,
          attendance_rate: Math.round(attendanceRate * 100) / 100,
        },
        verification_methods: verificationMethods,
        recent_attendance: (student.AttendanceRecords || [])
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
          .slice(0, 5),
      };
    });

    // Filter by minimum attendance if specified
    const filteredStudents = min_attendance 
      ? studentAnalytics.filter(s => s.attendance.attendance_rate >= Number(min_attendance))
      : studentAnalytics;

    // Sort by attendance rate (descending)
    filteredStudents.sort((a, b) => b.attendance.attendance_rate - a.attendance.attendance_rate);

    // Calculate summary statistics
    const attendanceRates = studentAnalytics.map(s => s.attendance.attendance_rate);
    const averageAttendance = attendanceRates.length > 0 
      ? attendanceRates.reduce((sum, rate) => sum + rate, 0) / attendanceRates.length 
      : 0;

    const attendanceDistribution = {
      excellent: studentAnalytics.filter(s => s.attendance.attendance_rate >= 90).length,
      good: studentAnalytics.filter(s => s.attendance.attendance_rate >= 75 && s.attendance.attendance_rate < 90).length,
      average: studentAnalytics.filter(s => s.attendance.attendance_rate >= 60 && s.attendance.attendance_rate < 75).length,
      poor: studentAnalytics.filter(s => s.attendance.attendance_rate < 60).length,
    };

    res.json({
      period: {
        start_date: startDate,
        end_date: endDate,
        total_days: totalDays,
      },
      summary: {
        total_students: students.length,
        average_attendance_rate: Math.round(averageAttendance * 100) / 100,
        attendance_distribution: attendanceDistribution,
      },
      students: filteredStudents,
    });
  } catch (error) {
    console.error('Get student analytics error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get OTP usage analytics (staff only)
router.get('/otp', authenticateToken, requireStaff, [
  query('start_date').optional().isISO8601(),
  query('end_date').optional().isISO8601(),
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { start_date, end_date } = req.query;

    const startDate = start_date 
      ? new Date(start_date as string)
      : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    
    const endDate = end_date
      ? new Date(end_date as string)
      : new Date();

    // Get OTP sessions in date range
    const otpSessions = await OTPSession.findAll({
      where: {
        otp_type: 'attendance',
        created_at: {
          [Op.gte]: startDate,
          [Op.lte]: endDate,
        },
      },
      include: [
        {
          model: User,
          as: 'User',
          attributes: ['id', 'name', 'role'],
        },
      ],
      order: [['created_at', 'DESC']],
    });

    // Calculate statistics
    const totalOTPs = otpSessions.length;
    const usedOTPs = otpSessions.filter(session => session.is_used).length;
    const expiredOTPs = otpSessions.filter(session => 
      !session.is_used && new Date() > session.expires_at
    ).length;
    const activeOTPs = otpSessions.filter(session => 
      !session.is_used && new Date() <= session.expires_at
    ).length;

    // Group by staff member
    const staffUsage = otpSessions.reduce((acc, session) => {
      const staffId = session.user_id;
      const staffName = session.User?.name || 'Unknown';
      
      if (!acc[staffId]) {
        acc[staffId] = {
          staff_id: staffId,
          staff_name: staffName,
          total_generated: 0,
          total_used: 0,
          total_expired: 0,
        };
      }
      
      acc[staffId].total_generated++;
      if (session.is_used) acc[staffId].total_used++;
      if (!session.is_used && new Date() > session.expires_at) acc[staffId].total_expired++;
      
      return acc;
    }, {} as Record<string, any>);

    // Daily OTP generation pattern
    const dailyGeneration = otpSessions.reduce((acc, session) => {
      const dateKey = session.created_at.toISOString().split('T')[0];
      acc[dateKey] = (acc[dateKey] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Usage efficiency
    const usageRate = totalOTPs > 0 ? (usedOTPs / totalOTPs) * 100 : 0;

    res.json({
      period: {
        start_date: startDate,
        end_date: endDate,
      },
      summary: {
        total_generated: totalOTPs,
        total_used: usedOTPs,
        total_expired: expiredOTPs,
        currently_active: activeOTPs,
        usage_rate: Math.round(usageRate * 100) / 100,
      },
      staff_usage: Object.values(staffUsage),
      daily_generation: dailyGeneration,
      recent_sessions: otpSessions.slice(0, 20),
    });
  } catch (error) {
    console.error('Get OTP analytics error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Get system performance metrics (staff only)
router.get('/system', authenticateToken, requireStaff, async (req, res) => {
  try {
    // Database statistics
    const totalUsers = await User.count();
    const activeStudents = await User.count({ where: { role: 'student', is_active: true } });
    const activeStaff = await User.count({ where: { role: { [Op.in]: ['staff', 'admin'] }, is_active: true } });
    
    const totalAttendanceRecords = await AttendanceRecord.count();
    const totalOTPSessions = await OTPSession.count();

    // Recent activity (last 24 hours)
    const last24Hours = new Date(Date.now() - 24 * 60 * 60 * 1000);
    
    const recentAttendance = await AttendanceRecord.count({
      where: { created_at: { [Op.gte]: last24Hours } },
    });
    
    const recentOTPs = await OTPSession.count({
      where: { created_at: { [Op.gte]: last24Hours } },
    });

    // Verification method distribution (all time)
    const verificationMethodStats = await AttendanceRecord.findAll({
      attributes: [
        'verification_method',
        [sequelize.fn('COUNT', sequelize.col('verification_method')), 'count'],
      ],
      group: ['verification_method'],
      raw: true,
    });

    // Monthly growth (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyGrowth = await AttendanceRecord.findAll({
      attributes: [
        [sequelize.fn('DATE_TRUNC', 'month', sequelize.col('created_at')), 'month'],
        [sequelize.fn('COUNT', sequelize.col('id')), 'count'],
      ],
      where: {
        created_at: { [Op.gte]: sixMonthsAgo },
      },
      group: [sequelize.fn('DATE_TRUNC', 'month', sequelize.col('created_at'))],
      order: [[sequelize.fn('DATE_TRUNC', 'month', sequelize.col('created_at')), 'ASC']],
      raw: true,
    });

    res.json({
      database_stats: {
        total_users: totalUsers,
        active_students: activeStudents,
        active_staff: activeStaff,
        total_attendance_records: totalAttendanceRecords,
        total_otp_sessions: totalOTPSessions,
      },
      recent_activity: {
        last_24_hours: {
          attendance_marked: recentAttendance,
          otps_generated: recentOTPs,
        },
      },
      verification_methods: verificationMethodStats.reduce((acc, item: any) => {
        acc[item.verification_method] = parseInt(item.count);
        return acc;
      }, {} as Record<string, number>),
      monthly_growth: monthlyGrowth,
      system_health: {
        status: 'healthy',
        uptime: process.uptime(),
        memory_usage: process.memoryUsage(),
        timestamp: new Date(),
      },
    });
  } catch (error) {
    console.error('Get system analytics error:', error);
    res.status(500).json({ message: 'Internal server error' });
  }
});

// Helper function to group attendance data
function groupAttendanceData(records: any[], groupBy: string) {
  const grouped = records.reduce((acc, record) => {
    let key: string;
    const date = new Date(record.date);

    switch (groupBy) {
      case 'week':
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        key = weekStart.toISOString().split('T')[0];
        break;
      case 'month':
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        break;
      case 'day':
      default:
        key = record.date.toISOString().split('T')[0];
        break;
    }

    if (!acc[key]) {
      acc[key] = {
        period: key,
        count: 0,
        verification_methods: {},
      };
    }

    acc[key].count++;
    acc[key].verification_methods[record.verification_method] = 
      (acc[key].verification_methods[record.verification_method] || 0) + 1;

    return acc;
  }, {} as Record<string, any>);

  return Object.values(grouped).sort((a: any, b: any) => a.period.localeCompare(b.period));
}

export default router;