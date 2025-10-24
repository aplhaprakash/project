# Complete Setup Instructions for VS Code

This guide will help you set up the complete OTP-Based College Attendance System in VS Code.

## 📋 Prerequisites

Before starting, ensure you have the following installed:

- **Node.js** (v16 or higher) - [Download here](https://nodejs.org/)
- **PostgreSQL** (v12 or higher) - [Download here](https://www.postgresql.org/download/)
- **Redis** (v6 or higher) - [Download here](https://redis.io/download)
- **Git** - [Download here](https://git-scm.com/)
- **VS Code** - [Download here](https://code.visualstudio.com/)

## 🚀 Quick Start

### 1. Open Project in VS Code

1. **Open VS Code**
2. **File → Open Folder**
3. **Select the project folder**
4. **Install recommended extensions** (VS Code will prompt you)

### 2. Install Dependencies

Open VS Code terminal (`Ctrl+`` ` or `View → Terminal`) and run:

```bash
# Install frontend dependencies
npm install

# Install backend dependencies
cd server
npm install
cd ..
```

Or use the VS Code task:
- **Ctrl+Shift+P** → **Tasks: Run Task** → **Install Dependencies**

### 3. Environment Setup

#### Frontend Environment
1. Copy `.env.example` to `.env`
2. Update the values:
```env
VITE_API_URL=http://localhost:3001/api
VITE_SOCKET_URL=http://localhost:3001
VITE_APP_NAME=College Attendance System
VITE_APP_VERSION=1.0.0
```

#### Backend Environment
1. Copy `server/.env.example` to `server/.env`
2. Update with your credentials:
```env
# Database
DATABASE_URL=postgresql://username:password@localhost:5432/attendance_db

# JWT
JWT_SECRET=your-super-secret-jwt-key-here

# Twilio (for SMS)
TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-token
TWILIO_PHONE_NUMBER=+1234567890

# AWS (for file storage)
AWS_ACCESS_KEY_ID=your-aws-key
AWS_SECRET_ACCESS_KEY=your-aws-secret
AWS_S3_BUCKET=your-bucket-name

# Redis
REDIS_URL=redis://localhost:6379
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

Or use VS Code tasks:
- **Ctrl+Shift+P** → **Tasks: Run Task** → **Database Migration**
- **Ctrl+Shift+P** → **Tasks: Run Task** → **Database Seed**

### 5. Start Development Servers

#### Option 1: Start Both Servers Together
```bash
npm run dev:full
```

#### Option 2: Start Separately
```bash
# Terminal 1: Frontend
npm run dev

# Terminal 2: Backend
cd server
npm run dev
```

#### Option 3: Use VS Code Tasks
- **Ctrl+Shift+P** → **Tasks: Run Task** → **Start Full Stack**

### 6. Start External Services

#### Redis
```bash
# Windows (if installed via installer)
redis-server

# macOS (via Homebrew)
brew services start redis

# Linux
sudo systemctl start redis
```

## 🔧 VS Code Configuration

### Recommended Extensions (Auto-installed)

The project includes `.vscode/extensions.json` with recommended extensions:

- **ESLint** - Code linting
- **Prettier** - Code formatting
- **Tailwind CSS IntelliSense** - CSS class suggestions
- **TypeScript and JavaScript Language Features** - Enhanced TS support
- **Thunder Client** - API testing
- **GitLens** - Git integration
- **Docker** - Container support

### VS Code Settings

The project includes optimized settings in `.vscode/settings.json`:

- **Auto-format on save**
- **ESLint auto-fix**
- **Tailwind CSS IntelliSense**
- **TypeScript suggestions**
- **Path IntelliSense**

### Debugging Configuration

Use the pre-configured debug settings:

1. **F5** or **Run → Start Debugging**
2. Choose from:
   - **Launch Frontend** - Debug React app
   - **Launch Backend** - Debug Node.js server
   - **Debug Tests** - Debug Jest tests

### Tasks Configuration

Pre-configured tasks available via **Ctrl+Shift+P** → **Tasks: Run Task**:

- **Install Dependencies**
- **Start Frontend**
- **Start Backend**
- **Start Full Stack**
- **Build Frontend**
- **Build Backend**
- **Run Tests**
- **Database Migration**
- **Database Seed**

## 🧪 Testing

### Run Tests
```bash
# Frontend tests
npm test

# Backend tests
cd server
npm test

# Run all tests
npm run test:all
```

### Test Coverage
```bash
# Frontend coverage
npm run test:coverage

# Backend coverage
cd server
npm run test:coverage
```

## 📁 Project Structure

```
otp-attendance-system/
├── .vscode/                 # VS Code configuration
│   ├── settings.json        # Editor settings
│   ├── extensions.json      # Recommended extensions
│   ├── launch.json         # Debug configuration
│   └── tasks.json          # Task definitions
├── src/                    # Frontend source code
│   ├── components/         # React components
│   ├── services/          # API services
│   ├── types/             # TypeScript types
│   └── __tests__/         # Frontend tests
├── server/                # Backend source code
│   ├── src/               # Server source
│   │   ├── models/        # Database models
│   │   ├── routes/        # API routes
│   │   ├── services/      # External services
│   │   └── __tests__/     # Backend tests
│   └── package.json       # Backend dependencies
├── presentation/          # PowerPoint presentation
├── docker-compose.yml     # Docker configuration
├── package.json          # Frontend dependencies
└── README.md             # Project documentation
```

## 🐛 Troubleshooting

### Common Issues

#### 1. Port Already in Use
```bash
# Kill process on port 3000 (frontend)
npx kill-port 3000

# Kill process on port 3001 (backend)
npx kill-port 3001
```

#### 2. Database Connection Error
- Ensure PostgreSQL is running
- Check database credentials in `.env`
- Verify database exists: `psql -l`

#### 3. Redis Connection Error
- Ensure Redis is running: `redis-cli ping`
- Check Redis URL in `.env`

#### 4. Module Not Found Errors
```bash
# Clear node_modules and reinstall
rm -rf node_modules server/node_modules
npm install
cd server && npm install
```

#### 5. TypeScript Errors
- Restart TypeScript server: **Ctrl+Shift+P** → **TypeScript: Restart TS Server**
- Check `tsconfig.json` configuration

### VS Code Specific Issues

#### 1. Extensions Not Working
- **Ctrl+Shift+P** → **Developer: Reload Window**
- Check if extensions are enabled

#### 2. IntelliSense Not Working
- **Ctrl+Shift+P** → **TypeScript: Restart TS Server**
- Check workspace trust settings

#### 3. Debugging Not Working
- Check `.vscode/launch.json` configuration
- Ensure correct Node.js version

## 🔍 Development Workflow

### 1. Daily Development
1. **Open VS Code**
2. **Pull latest changes**: `git pull`
3. **Start services**: **Ctrl+Shift+P** → **Tasks: Run Task** → **Start Full Stack**
4. **Make changes**
5. **Run tests**: `npm test`
6. **Commit changes**: Use VS Code Git integration

### 2. Adding New Features
1. **Create feature branch**: `git checkout -b feature/new-feature`
2. **Write tests first** (TDD approach)
3. **Implement feature**
4. **Run all tests**: `npm run test:all`
5. **Create pull request**

### 3. Debugging
1. **Set breakpoints** in VS Code
2. **Press F5** to start debugging
3. **Use Debug Console** for inspection
4. **Step through code** with F10/F11

## 📚 Additional Resources

### Documentation
- [React Documentation](https://reactjs.org/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs)
- [Express.js Guide](https://expressjs.com/en/guide/routing.html)
- [PostgreSQL Documentation](https://www.postgresql.org/docs)

### VS Code Resources
- [VS Code Tips and Tricks](https://code.visualstudio.com/docs/getstarted/tips-and-tricks)
- [Debugging in VS Code](https://code.visualstudio.com/docs/editor/debugging)
- [VS Code Extensions](https://marketplace.visualstudio.com/vscode)

### Project Resources
- **README.md** - Complete project overview
- **DEPLOYMENT_GUIDE.md** - Production deployment
- **CONTRIBUTING.md** - Contribution guidelines
- **presentation/index.html** - Project presentation

## 🎯 Next Steps

1. **Explore the codebase** using VS Code's file explorer
2. **Run the application** and test all features
3. **Check the presentation** in `presentation/index.html`
4. **Read the documentation** for detailed information
5. **Start customizing** for your specific needs

## 📞 Support

If you encounter any issues:

1. **Check this guide** for common solutions
2. **Search existing issues** in the project
3. **Create a new issue** with detailed information
4. **Contact the development team**

---

**Happy coding! 🚀**