import request from 'supertest';
import express from 'express';
import authRoutes from '../routes/auth';
import User from '../models/User';
import { connectDatabase } from '../database/connection';

const app = express();
app.use(express.json());
app.use('/auth', authRoutes);

describe('Auth Routes', () => {
  beforeAll(async () => {
    await connectDatabase();
  });

  beforeEach(async () => {
    // Clean up database before each test
    await User.destroy({ where: {}, force: true });
  });

  describe('POST /auth/register', () => {
    it('should register a new user successfully', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
        mobile_number: '+1234567890',
        role: 'student',
        registration_number: 'TEST123',
        parent_mobile: '+0987654321',
      };

      const response = await request(app)
        .post('/auth/register')
        .send(userData)
        .expect(201);

      expect(response.body.message).toBe('User registered successfully');
      expect(response.body.user.email).toBe(userData.email);
      expect(response.body.token).toBeDefined();
    });

    it('should return error for duplicate email', async () => {
      const userData = {
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
        mobile_number: '+1234567890',
        role: 'student',
      };

      // Create first user
      await request(app).post('/auth/register').send(userData);

      // Try to create duplicate
      const response = await request(app)
        .post('/auth/register')
        .send(userData)
        .expect(409);

      expect(response.body.message).toContain('already exists');
    });

    it('should validate required fields', async () => {
      const response = await request(app)
        .post('/auth/register')
        .send({})
        .expect(400);

      expect(response.body.errors).toBeDefined();
    });
  });

  describe('POST /auth/login/request-otp', () => {
    beforeEach(async () => {
      // Create a test user
      await User.create({
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
        mobile_number: '+1234567890',
        role: 'staff',
      });
    });

    it('should send OTP for valid mobile number', async () => {
      const response = await request(app)
        .post('/auth/login/request-otp')
        .send({ mobile_number: '+1234567890' })
        .expect(200);

      expect(response.body.message).toBe('OTP sent successfully');
      expect(response.body.expires_at).toBeDefined();
    });

    it('should return error for non-existent mobile number', async () => {
      const response = await request(app)
        .post('/auth/login/request-otp')
        .send({ mobile_number: '+9999999999' })
        .expect(404);

      expect(response.body.message).toBe('User not found');
    });
  });

  describe('POST /auth/login/verify-otp', () => {
    let user: any;
    let otpCode: string;

    beforeEach(async () => {
      // Create test user and OTP
      user = await User.create({
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
        mobile_number: '+1234567890',
        role: 'staff',
      });

      // Request OTP first
      await request(app)
        .post('/auth/login/request-otp')
        .send({ mobile_number: '+1234567890' });

      // Get the OTP from database (in real test, you'd mock this)
      otpCode = '123456'; // Mock OTP
    });

    it('should login with valid OTP', async () => {
      // Mock the OTP verification
      jest.spyOn(require('../models/OTPSession'), 'findOne').mockResolvedValue({
        user_id: user.id,
        otp_code: otpCode,
        canAttempt: () => true,
        markAsUsed: jest.fn(),
      });

      const response = await request(app)
        .post('/auth/login/verify-otp')
        .send({
          mobile_number: '+1234567890',
          otp: otpCode,
        })
        .expect(200);

      expect(response.body.message).toBe('Login successful');
      expect(response.body.token).toBeDefined();
    });

    it('should reject invalid OTP', async () => {
      const response = await request(app)
        .post('/auth/login/verify-otp')
        .send({
          mobile_number: '+1234567890',
          otp: '999999',
        })
        .expect(400);

      expect(response.body.message).toBe('Invalid OTP');
    });
  });
});