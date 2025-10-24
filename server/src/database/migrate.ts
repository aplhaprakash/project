import sequelize from './connection';
import User from '../models/User';
import AttendanceRecord from '../models/AttendanceRecord';
import OTPSession from '../models/OTPSession';

async function migrate() {
  try {
    console.log('🔄 Starting database migration...');

    // Test database connection
    await sequelize.authenticate();
    console.log('✅ Database connection established');

    // Sync all models
    await sequelize.sync({ alter: true });
    console.log('✅ Database models synchronized');

    // Create indexes for better performance
    await createIndexes();
    console.log('✅ Database indexes created');

    console.log('🎉 Migration completed successfully!');
  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

async function createIndexes() {
  try {
    // User indexes
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS idx_users_mobile_number ON users(mobile_number);
      CREATE INDEX IF NOT EXISTS idx_users_registration_number ON users(registration_number);
      CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
      CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);
    `);

    // Attendance record indexes
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS idx_attendance_user_id ON attendance_records(user_id);
      CREATE INDEX IF NOT EXISTS idx_attendance_date ON attendance_records(date);
      CREATE INDEX IF NOT EXISTS idx_attendance_verification_method ON attendance_records(verification_method);
      CREATE INDEX IF NOT EXISTS idx_attendance_created_at ON attendance_records(created_at);
    `);

    // OTP session indexes
    await sequelize.query(`
      CREATE INDEX IF NOT EXISTS idx_otp_sessions_user_id ON otp_sessions(user_id);
      CREATE INDEX IF NOT EXISTS idx_otp_sessions_otp_code ON otp_sessions(otp_code);
      CREATE INDEX IF NOT EXISTS idx_otp_sessions_expires_at ON otp_sessions(expires_at);
      CREATE INDEX IF NOT EXISTS idx_otp_sessions_is_used ON otp_sessions(is_used);
      CREATE INDEX IF NOT EXISTS idx_otp_sessions_otp_type ON otp_sessions(otp_type);
    `);

    console.log('✅ Performance indexes created');
  } catch (error) {
    console.warn('⚠️ Some indexes may already exist:', error.message);
  }
}

// Run migration if this file is executed directly
if (require.main === module) {
  migrate();
}

export default migrate;