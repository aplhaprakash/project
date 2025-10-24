# OTP-Based College Attendance System

A modern, secure attendance management system for educational institutions featuring dual authentication (OTP + Face Recognition), real-time updates, and comprehensive analytics.

## 🚀 Features

### Core Functionality
- **Dual Authentication**: OTP verification combined with face recognition
- **Role-based Access**: Separate dashboards for students, staff, and administrators
- **Real-time Updates**: Live attendance tracking with WebSocket communication
- **Mobile Responsive**: Works seamlessly on all devices
- **Comprehensive Analytics**: Detailed reports and statistics

### Security Features
- JWT-based authentication
- Rate limiting and DDoS protection
- Input validation and sanitization
- Secure file uploads
- Session management with Redis
- Multi-layer security architecture

### Advanced Features
- Face recognition with AWS S3 storage
- SMS notifications via Twilio
- Email fallback for notifications
- Automated absent student alerts
- Performance monitoring and analytics
- Scalable microservices architecture

## 🏗️ Technology Stack

### Frontend
- **React 18** with TypeScript
- **Tailwind CSS** for styling
- **Vite** for build tooling
- **Recharts** for data visualization
- **React Webcam** for camera access
- **Face-api.js** for face recognition

### Backend
- **Node.js** with Express.js
- **TypeScript** for type safety
- **PostgreSQL** with Sequelize ORM
- **Redis** for caching and sessions
- **Socket.IO** for real-time communication
- **JWT** for authentication

### External Services
- **Twilio** for SMS delivery
- **AWS S3** for file storage
- **Nodemailer** for email notifications

### Development Tools
- **ESLint** for code quality
- **Prettier** for code formatting
- **Concurrently** for running multiple processes
- **Nodemon** for development server

## 📋 Prerequisites

- Node.js (v16 or higher)
- PostgreSQL (v12 or higher)
- Redis (v6 or higher)
- AWS Account (for S3 storage)
- Twilio Account (for SMS)

## 🛠️ Installation

### 1. Clone the Repository
```bash
git clone <repository-url>
cd otp-attendance-system
```

### 2. Install Dependencies
```bash
# Install frontend dependencies
npm install

# Install backend dependencies
cd server
npm install
cd ..
```

### 3. Environment Setup

#### Frontend Environment (.env)
```env
VITE_API_URL=http://localhost:3001/api
VITE_SOCKET_URL=http://localhost:3001
VITE_APP_NAME=College Attendance System
VITE_APP_VERSION=1.0.0
```

#### Backend Environment (server/.env)
```env
# Database Configuration
DATABASE_URL=postgresql://username:password@localhost:5432/attendance_db
DB_HOST=localhost
DB_PORT=5432
DB_NAME=attendance_db
DB_USER=username
DB_PASSWORD=password

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRES_IN=7d

# Server Configuration
PORT=3001
NODE_ENV=development
CORS_ORIGIN=http://localhost:5173

# SMS Configuration (Twilio)
TWILIO_ACCOUNT_SID=your-twilio-account-sid
TWILIO_AUTH_TOKEN=your-twilio-auth-token
TWILIO_PHONE_NUMBER=+1234567890

# AWS Configuration
AWS_ACCESS_KEY_ID=your-aws-access-key
AWS_SECRET_ACCESS_KEY=your-aws-secret-key
AWS_REGION=us-east-1
AWS_S3_BUCKET=attendance-face-data

# Redis Configuration
REDIS_URL=redis://localhost:6379
REDIS_HOST=localhost
REDIS_PORT=6379

# Email Configuration
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
```

### 4. Database Setup
```bash
# Create PostgreSQL database
createdb attendance_db

# Run migrations
cd server
npm run db:migrate

# Seed sample data (optional)
npm run db:seed
```

### 5. Start Services
```bash
# Start Redis
redis-server

# Start backend (from server directory)
cd server
npm run dev

# Start frontend (from root directory)
npm run dev

# Or start both simultaneously
npm run dev:full
```

## 📱 Usage

### Default Credentials (after seeding)
- **Admin**: admin@college.edu / admin123
- **Staff**: brindha@college.edu / staff123
- **Student**: vprakash@student.college.edu / student123

### Student Workflow
1. Login with name and registration number
2. Register face data (first time)
3. Enter OTP provided by instructor
4. Complete face verification
5. Attendance marked successfully

### Staff Workflow
1. Login with mobile number + OTP
2. Generate attendance OTP for class
3. Share OTP with students
4. Monitor real-time attendance
5. View analytics and reports

## 🔧 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login/request-otp` - Request login OTP
- `POST /api/auth/login/verify-otp` - Verify OTP and login
- `GET /api/auth/profile` - Get user profile
- `POST /api/auth/logout` - Logout user

### Attendance Endpoints
- `POST /api/attendance/mark` - Mark attendance
- `GET /api/attendance` - Get attendance records
- `GET /api/attendance/stats` - Get attendance statistics
- `POST /api/attendance/notify-absent` - Send absent notifications

### OTP Management
- `POST /api/otp/generate` - Generate attendance OTP
- `GET /api/otp/current` - Get current active OTP
- `POST /api/otp/validate` - Validate OTP

### Face Recognition
- `POST /api/face/upload` - Upload face data
- `POST /api/face/verify` - Verify face match
- `GET /api/face/status` - Get face registration status

## 🧪 Testing

```bash
# Run frontend tests
npm test

# Run backend tests
cd server
npm test

# Run integration tests
npm run test:integration

# Run all tests
npm run test:all
```

## 📊 Monitoring and Analytics

The system provides comprehensive analytics including:
- Real-time attendance tracking
- Student performance metrics
- Verification method statistics
- System performance monitoring
- Monthly/weekly attendance trends

## 🔒 Security Considerations

- All passwords are hashed using bcrypt
- JWT tokens have configurable expiration
- Rate limiting prevents brute force attacks
- Input validation prevents injection attacks
- CORS properly configured
- File uploads are validated and secured
- Face data is encrypted and stored securely

## 🚀 Deployment

### Production Environment Variables
Ensure all environment variables are properly set for production:
- Use strong JWT secrets
- Configure proper CORS origins
- Set up SSL/TLS certificates
- Use production database credentials
- Configure proper logging

### Docker Deployment (Optional)
```bash
# Build and run with Docker Compose
docker-compose up -d
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

For support and questions:
- Create an issue on GitHub
- Email: support@attendance-system.com
- Documentation: See PROJECT_DOCUMENTATION.md

## 🔄 Version History

- **v1.0.0** - Initial release with core features
- **v1.1.0** - Added face recognition
- **v1.2.0** - Real-time updates with Socket.IO
- **v1.3.0** - Comprehensive analytics dashboard

## 🙏 Acknowledgments

- React.js team for the amazing framework
- Tailwind CSS for the utility-first CSS framework
- Twilio for SMS services
- AWS for cloud storage solutions
- All contributors and testers

---

**Built with ❤️ for modern educational institutions**