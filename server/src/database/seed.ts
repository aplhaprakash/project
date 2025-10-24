import User from '../models/User';
import AttendanceRecord from '../models/AttendanceRecord';
import OTPSession from '../models/OTPSession';

async function seed() {
  try {
    console.log('🌱 Starting database seeding...');

    // Create admin user
    const adminUser = await User.findOrCreate({
      where: { email: 'admin@college.edu' },
      defaults: {
        email: 'admin@college.edu',
        password: 'admin123',
        name: 'System Administrator',
        mobile_number: '+919999999999',
        role: 'admin',
      },
    });

    if (adminUser[1]) {
      console.log('✅ Admin user created');
    } else {
      console.log('ℹ️ Admin user already exists');
    }

    // Create sample staff members
    const staffMembers = [
      {
        email: 'brindha@college.edu',
        password: 'staff123',
        name: 'Dr. S Brindha',
        mobile_number: '+919840258008',
        role: 'staff' as const,
      },
      {
        email: 'sunita@college.edu',
        password: 'staff123',
        name: 'Prof. Sunita Sharma',
        mobile_number: '+919876543221',
        role: 'staff' as const,
      },
      {
        email: 'anil@college.edu',
        password: 'staff123',
        name: 'Dr. Anil Gupta',
        mobile_number: '+919876543222',
        role: 'staff' as const,
      },
    ];

    for (const staff of staffMembers) {
      const [user, created] = await User.findOrCreate({
        where: { email: staff.email },
        defaults: staff,
      });

      if (created) {
        console.log(`✅ Staff member created: ${staff.name}`);
      }
    }

    // Create sample students
    const students = [
      {
        email: 'vprakash@student.college.edu',
        password: 'student123',
        name: 'V prakash',
        mobile_number: '+918523963447',
        role: 'student' as const,
        registration_number: 'SP23CPU070',
        parent_mobile: '+918523963447',
      },
      {
        email: 'hsolai@student.college.edu',
        password: 'student123',
        name: 'H solai pandiyan',
        mobile_number: '+918110017748',
        role: 'student' as const,
        registration_number: 'SP23CPU101',
        parent_mobile: '+918110017748',
      },
      {
        email: 'amit@student.college.edu',
        password: 'student123',
        name: 'Amit Singh',
        mobile_number: '+919876543212',
        role: 'student' as const,
        registration_number: 'CS2024003',
        parent_mobile: '+919876543212',
      },
      {
        email: 'sneha@student.college.edu',
        password: 'student123',
        name: 'Sneha Patel',
        mobile_number: '+919876543213',
        role: 'student' as const,
        registration_number: 'CS2024004',
        parent_mobile: '+919876543213',
      },
      {
        email: 'vikram@student.college.edu',
        password: 'student123',
        name: 'Vikram Reddy',
        mobile_number: '+919876543214',
        role: 'student' as const,
        registration_number: 'CS2024005',
        parent_mobile: '+919876543214',
      },
    ];

    const createdStudents = [];
    for (const student of students) {
      const [user, created] = await User.findOrCreate({
        where: { email: student.email },
        defaults: student,
      });

      if (created) {
        console.log(`✅ Student created: ${student.name}`);
        createdStudents.push(user);
      } else {
        createdStudents.push(user);
      }
    }

    // Create sample attendance records for the last 30 days
    const today = new Date();
    const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

    for (let i = 0; i < 30; i++) {
      const date = new Date(thirtyDaysAgo.getTime() + i * 24 * 60 * 60 * 1000);
      
      // Skip weekends
      if (date.getDay() === 0 || date.getDay() === 6) continue;

      // Randomly select 60-80% of students to have attendance
      const attendingStudents = createdStudents
        .sort(() => 0.5 - Math.random())
        .slice(0, Math.floor(createdStudents.length * (0.6 + Math.random() * 0.2)));

      for (const student of attendingStudents) {
        const verificationMethods = ['otp', 'face', 'both'];
        const randomMethod = verificationMethods[Math.floor(Math.random() * verificationMethods.length)];

        await AttendanceRecord.findOrCreate({
          where: {
            user_id: student.id,
            date: date.toISOString().split('T')[0],
          },
          defaults: {
            user_id: student.id,
            date: date.toISOString().split('T')[0],
            time: `${9 + Math.floor(Math.random() * 2)}:${Math.floor(Math.random() * 60).toString().padStart(2, '0')}:00`,
            verification_method: randomMethod as 'otp' | 'face' | 'both',
            location: 'Main Campus',
            ip_address: '192.168.1.' + Math.floor(Math.random() * 255),
          },
        });
      }
    }

    console.log('✅ Sample attendance records created');

    console.log('🎉 Database seeding completed successfully!');
    console.log('\n📋 Default Credentials:');
    console.log('Admin: admin@college.edu / admin123');
    console.log('Staff: brindha@college.edu / staff123');
    console.log('Student: vprakash@student.college.edu / student123');

  } catch (error) {
    console.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

// Run seeding if this file is executed directly
if (require.main === module) {
  seed();
}

export default seed;