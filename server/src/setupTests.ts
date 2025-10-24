import { config } from 'dotenv';

// Load test environment variables
config({ path: '.env.test' });

// Mock external services for testing
jest.mock('./services/sms', () => ({
  default: {
    sendOTP: jest.fn().mockResolvedValue(true),
    sendAbsentNotification: jest.fn().mockResolvedValue(true),
    sendBulkNotifications: jest.fn().mockResolvedValue({ success: 5, failed: 0 }),
  },
}));

jest.mock('./services/aws', () => ({
  default: {
    uploadFaceImage: jest.fn().mockResolvedValue('mock-image-key'),
    getFaceImage: jest.fn().mockResolvedValue(Buffer.from('mock-image')),
    deleteFaceImage: jest.fn().mockResolvedValue(undefined),
  },
}));

// Set test environment variables
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/test_db';
process.env.REDIS_URL = 'redis://localhost:6379/1';