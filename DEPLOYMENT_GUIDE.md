# Deployment Guide - OTP-Based College Attendance System

This guide provides comprehensive instructions for deploying the OTP-Based College Attendance System to various environments.

## 🎯 Deployment Options

1. **Local Development** - For development and testing
2. **Cloud Deployment** - Production-ready cloud deployment
3. **Docker Deployment** - Containerized deployment
4. **Heroku Deployment** - Quick cloud deployment

## 🏠 Local Development Deployment

### Prerequisites
- Node.js (v16+)
- PostgreSQL (v12+)
- Redis (v6+)
- Git

### Step-by-Step Setup

1. **Clone and Install**
```bash
git clone <repository-url>
cd otp-attendance-system
npm install
cd server && npm install && cd ..
```

2. **Database Setup**
```bash
# Install PostgreSQL and create database
createdb attendance_db

# Run migrations
cd server
npm run db:migrate
npm run db:seed
```

3. **Environment Configuration**
```bash
# Copy environment files
cp .env.example .env
cp server/.env.example server/.env

# Edit environment files with your configurations
```

4. **Start Services**
```bash
# Start Redis
redis-server

# Start development servers
npm run dev:full
```

## ☁️ Cloud Deployment (AWS/DigitalOcean/GCP)

### Infrastructure Requirements

#### Database
- **PostgreSQL**: RDS (AWS), Managed Database (DigitalOcean), Cloud SQL (GCP)
- **Redis**: ElastiCache (AWS), Managed Redis (DigitalOcean), Memorystore (GCP)

#### Compute
- **Backend**: EC2 (AWS), Droplets (DigitalOcean), Compute Engine (GCP)
- **Frontend**: S3 + CloudFront (AWS), Spaces + CDN (DigitalOcean), Storage + CDN (GCP)

#### Storage
- **File Storage**: S3 (AWS), Spaces (DigitalOcean), Cloud Storage (GCP)

### AWS Deployment Example

#### 1. Database Setup (RDS)
```bash
# Create PostgreSQL RDS instance
aws rds create-db-instance \
  --db-instance-identifier attendance-db \
  --db-instance-class db.t3.micro \
  --engine postgres \
  --master-username admin \
  --master-user-password your-password \
  --allocated-storage 20
```

#### 2. Redis Setup (ElastiCache)
```bash
# Create Redis cluster
aws elasticache create-cache-cluster \
  --cache-cluster-id attendance-redis \
  --cache-node-type cache.t3.micro \
  --engine redis \
  --num-cache-nodes 1
```

#### 3. S3 Bucket for Face Data
```bash
# Create S3 bucket
aws s3 mb s3://attendance-face-data-bucket

# Set bucket policy for private access
aws s3api put-bucket-policy \
  --bucket attendance-face-data-bucket \
  --policy file://bucket-policy.json
```

#### 4. EC2 Instance Setup
```bash
# Launch EC2 instance
aws ec2 run-instances \
  --image-id ami-0abcdef1234567890 \
  --count 1 \
  --instance-type t3.small \
  --key-name your-key-pair \
  --security-group-ids sg-12345678
```

#### 5. Deploy Backend to EC2
```bash
# SSH into EC2 instance
ssh -i your-key.pem ec2-user@your-ec2-ip

# Install Node.js and PM2
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs
sudo npm install -g pm2

# Clone and setup application
git clone <repository-url>
cd otp-attendance-system/server
npm install
npm run build

# Configure environment variables
sudo nano /etc/environment

# Start application with PM2
pm2 start dist/server.js --name attendance-backend
pm2 startup
pm2 save
```

#### 6. Deploy Frontend to S3 + CloudFront
```bash
# Build frontend
cd ../
npm run build

# Upload to S3
aws s3 sync dist/ s3://your-frontend-bucket --delete

# Create CloudFront distribution
aws cloudfront create-distribution \
  --distribution-config file://cloudfront-config.json
```

## 🐳 Docker Deployment

### Docker Compose Setup

Create `docker-compose.yml`:
```yaml
version: '3.8'

services:
  # PostgreSQL Database
  postgres:
    image: postgres:14
    environment:
      POSTGRES_DB: attendance_db
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  # Redis Cache
  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data

  # Backend API
  backend:
    build:
      context: ./server
      dockerfile: Dockerfile
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://postgres:password@postgres:5432/attendance_db
      - REDIS_URL=redis://redis:6379
      - JWT_SECRET=your-jwt-secret
      - TWILIO_ACCOUNT_SID=your-twilio-sid
      - TWILIO_AUTH_TOKEN=your-twilio-token
      - AWS_ACCESS_KEY_ID=your-aws-key
      - AWS_SECRET_ACCESS_KEY=your-aws-secret
    ports:
      - "3001:3001"
    depends_on:
      - postgres
      - redis
    volumes:
      - ./server/uploads:/app/uploads

  # Frontend
  frontend:
    build:
      context: .
      dockerfile: Dockerfile.frontend
    ports:
      - "80:80"
    depends_on:
      - backend

volumes:
  postgres_data:
  redis_data:
```

### Backend Dockerfile (`server/Dockerfile`)
```dockerfile
FROM node:18-alpine

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci --only=production

# Copy source code
COPY . .

# Build TypeScript
RUN npm run build

# Create uploads directory
RUN mkdir -p uploads

# Expose port
EXPOSE 3001

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD curl -f http://localhost:3001/api/health || exit 1

# Start application
CMD ["npm", "start"]
```

### Frontend Dockerfile (`Dockerfile.frontend`)
```dockerfile
# Build stage
FROM node:18-alpine as build

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# Production stage
FROM nginx:alpine

# Copy built files
COPY --from=build /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

### Deploy with Docker
```bash
# Build and start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Scale backend if needed
docker-compose up -d --scale backend=3
```

## 🚀 Heroku Deployment

### Prerequisites
- Heroku CLI installed
- Git repository

### Step-by-Step Deployment

1. **Create Heroku Apps**
```bash
# Create backend app
heroku create attendance-backend

# Create frontend app (optional, can use Netlify)
heroku create attendance-frontend
```

2. **Add Heroku Add-ons**
```bash
# PostgreSQL database
heroku addons:create heroku-postgresql:hobby-dev -a attendance-backend

# Redis cache
heroku addons:create heroku-redis:hobby-dev -a attendance-backend

# Papertrail for logging
heroku addons:create papertrail:choklad -a attendance-backend
```

3. **Configure Environment Variables**
```bash
heroku config:set NODE_ENV=production -a attendance-backend
heroku config:set JWT_SECRET=your-jwt-secret -a attendance-backend
heroku config:set TWILIO_ACCOUNT_SID=your-twilio-sid -a attendance-backend
heroku config:set TWILIO_AUTH_TOKEN=your-twilio-token -a attendance-backend
heroku config:set AWS_ACCESS_KEY_ID=your-aws-key -a attendance-backend
heroku config:set AWS_SECRET_ACCESS_KEY=your-aws-secret -a attendance-backend
```

4. **Create Procfile** (`server/Procfile`)
```
web: npm start
worker: npm run worker
release: npm run db:migrate
```

5. **Deploy Backend**
```bash
# Add Heroku remote
git remote add heroku https://git.heroku.com/attendance-backend.git

# Deploy
git subtree push --prefix server heroku main

# Or if using separate repo for backend
cd server
git init
git add .
git commit -m "Initial commit"
heroku git:remote -a attendance-backend
git push heroku main
```

6. **Deploy Frontend to Netlify**
```bash
# Build frontend with Heroku backend URL
VITE_API_URL=https://attendance-backend.herokuapp.com/api npm run build

# Deploy to Netlify
npm install -g netlify-cli
netlify deploy --prod --dir=dist
```

## 🔧 Production Configuration

### Environment Variables Checklist

#### Backend (.env)
```env
NODE_ENV=production
PORT=3001

# Database
DATABASE_URL=postgresql://user:pass@host:port/db
REDIS_URL=redis://host:port

# Security
JWT_SECRET=strong-random-secret-key
JWT_EXPIRES_IN=7d
CORS_ORIGIN=https://your-frontend-domain.com

# External Services
TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-token
TWILIO_PHONE_NUMBER=+1234567890

AWS_ACCESS_KEY_ID=your-aws-key
AWS_SECRET_ACCESS_KEY=your-aws-secret
AWS_REGION=us-east-1
AWS_S3_BUCKET=your-s3-bucket

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password

# Performance
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

#### Frontend (.env)
```env
VITE_API_URL=https://your-backend-domain.com/api
VITE_SOCKET_URL=https://your-backend-domain.com
VITE_APP_NAME=College Attendance System
VITE_APP_VERSION=1.0.0
```

### SSL/TLS Configuration

#### Nginx Configuration
```nginx
server {
    listen 80;
    server_name your-domain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-domain.com;

    ssl_certificate /path/to/certificate.crt;
    ssl_certificate_key /path/to/private.key;

    # Frontend
    location / {
        root /var/www/html;
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # WebSocket for Socket.IO
    location /socket.io/ {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

## 📊 Monitoring and Logging

### Application Monitoring
```bash
# Install monitoring tools
npm install -g pm2
pm2 install pm2-logrotate

# Start with monitoring
pm2 start server.js --name attendance-backend
pm2 monit
```

### Log Management
```javascript
// Add to server configuration
import winston from 'winston';

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'error.log', level: 'error' }),
    new winston.transports.File({ filename: 'combined.log' }),
  ],
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple()
  }));
}
```

## 🔒 Security Checklist

- [ ] Environment variables properly configured
- [ ] Database credentials secured
- [ ] JWT secrets are strong and unique
- [ ] CORS properly configured
- [ ] Rate limiting enabled
- [ ] Input validation implemented
- [ ] File upload restrictions in place
- [ ] SSL/TLS certificates installed
- [ ] Security headers configured
- [ ] Database backups scheduled
- [ ] Monitoring and alerting set up

## 🚨 Troubleshooting

### Common Issues

1. **Database Connection Failed**
```bash
# Check database status
pg_isready -h localhost -p 5432

# Test connection
psql -h localhost -p 5432 -U username -d attendance_db
```

2. **Redis Connection Failed**
```bash
# Check Redis status
redis-cli ping

# Check Redis logs
tail -f /var/log/redis/redis-server.log
```

3. **File Upload Issues**
```bash
# Check disk space
df -h

# Check permissions
ls -la uploads/
chmod 755 uploads/
```

4. **SMS Not Working**
```bash
# Test Twilio credentials
curl -X POST https://api.twilio.com/2010-04-01/Accounts/YOUR_SID/Messages.json \
  --data-urlencode "From=+1234567890" \
  --data-urlencode "Body=Test message" \
  --data-urlencode "To=+0987654321" \
  -u YOUR_SID:YOUR_AUTH_TOKEN
```

## 📈 Performance Optimization

### Database Optimization
```sql
-- Create indexes for better performance
CREATE INDEX CONCURRENTLY idx_attendance_user_date ON attendance_records(user_id, date);
CREATE INDEX CONCURRENTLY idx_users_mobile ON users(mobile_number);
CREATE INDEX CONCURRENTLY idx_otp_sessions_code ON otp_sessions(otp_code, expires_at);
```

### Caching Strategy
```javascript
// Implement Redis caching
const cacheMiddleware = (duration) => {
  return async (req, res, next) => {
    const key = req.originalUrl;
    const cached = await redisClient.get(key);
    
    if (cached) {
      return res.json(JSON.parse(cached));
    }
    
    res.sendResponse = res.json;
    res.json = (body) => {
      redisClient.setex(key, duration, JSON.stringify(body));
      res.sendResponse(body);
    };
    
    next();
  };
};
```

## 🔄 Backup and Recovery

### Database Backup
```bash
# Create backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
pg_dump -h localhost -U username attendance_db > backup_$DATE.sql

# Upload to S3
aws s3 cp backup_$DATE.sql s3://your-backup-bucket/

# Keep only last 30 days
find . -name "backup_*.sql" -mtime +30 -delete
```

### Automated Backups
```bash
# Add to crontab
0 2 * * * /path/to/backup-script.sh
```

This deployment guide provides comprehensive instructions for deploying your OTP-Based College Attendance System to various environments. Choose the deployment method that best fits your requirements and infrastructure.

---

**Need help with deployment? Contact support or create an issue on GitHub.**