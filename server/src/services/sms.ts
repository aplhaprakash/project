import twilio from 'twilio';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

class SMSService {
  private twilioClient: twilio.Twilio;
  private emailTransporter: nodemailer.Transporter;

  constructor() {
    // Initialize Twilio
    this.twilioClient = twilio(
      process.env.TWILIO_ACCOUNT_SID,
      process.env.TWILIO_AUTH_TOKEN
    );

    // Initialize Email transporter as backup
    this.emailTransporter = nodemailer.createTransporter({
      host: process.env.EMAIL_HOST,
      port: parseInt(process.env.EMAIL_PORT || '587'),
      secure: false,
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }

  async sendOTP(mobileNumber: string, otp: string, type: 'login' | 'attendance' | 'password_reset' = 'login'): Promise<boolean> {
    try {
      const message = this.getOTPMessage(otp, type);
      
      await this.twilioClient.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: mobileNumber,
      });

      console.log(`✅ OTP sent successfully to ${mobileNumber}`);
      return true;
    } catch (error) {
      console.error('❌ Failed to send OTP via SMS:', error);
      
      // Fallback to email if SMS fails and we have email
      try {
        await this.sendOTPViaEmail(mobileNumber, otp, type);
        return true;
      } catch (emailError) {
        console.error('❌ Failed to send OTP via email:', emailError);
        return false;
      }
    }
  }

  async sendAbsentNotification(parentMobile: string, studentName: string, date: string): Promise<boolean> {
    try {
      const message = `Dear Parent, your child ${studentName} was absent from college on ${date}. Please contact the college administration for more information. - College Attendance System`;
      
      await this.twilioClient.messages.create({
        body: message,
        from: process.env.TWILIO_PHONE_NUMBER,
        to: parentMobile,
      });

      console.log(`✅ Absence notification sent to ${parentMobile}`);
      return true;
    } catch (error) {
      console.error('❌ Failed to send absence notification:', error);
      return false;
    }
  }

  async sendBulkNotifications(notifications: Array<{ mobile: string; message: string }>): Promise<{ success: number; failed: number }> {
    let success = 0;
    let failed = 0;

    for (const notification of notifications) {
      try {
        await this.twilioClient.messages.create({
          body: notification.message,
          from: process.env.TWILIO_PHONE_NUMBER,
          to: notification.mobile,
        });
        success++;
      } catch (error) {
        console.error(`❌ Failed to send notification to ${notification.mobile}:`, error);
        failed++;
      }
    }

    return { success, failed };
  }

  private async sendOTPViaEmail(mobileNumber: string, otp: string, type: string): Promise<void> {
    // This assumes we have email mapping for mobile numbers
    // In production, you'd have this in your database
    const emailSubject = `Your ${type} OTP - College Attendance System`;
    const emailBody = `
      <h2>Your OTP Code</h2>
      <p>Your OTP for ${type} is: <strong>${otp}</strong></p>
      <p>This OTP will expire in 10 minutes.</p>
      <p>If you didn't request this, please ignore this email.</p>
      <br>
      <p>Best regards,<br>College Attendance System</p>
    `;

    await this.emailTransporter.sendMail({
      from: process.env.EMAIL_USER,
      to: `${mobileNumber}@example.com`, // This would be actual email in production
      subject: emailSubject,
      html: emailBody,
    });
  }

  private getOTPMessage(otp: string, type: string): string {
    const messages = {
      login: `Your login OTP is: ${otp}. Valid for 10 minutes. Do not share this code. - College Attendance System`,
      attendance: `Your attendance OTP is: ${otp}. Valid for 10 minutes. Use this to mark your attendance. - College Attendance System`,
      password_reset: `Your password reset OTP is: ${otp}. Valid for 10 minutes. Do not share this code. - College Attendance System`,
    };

    return messages[type as keyof typeof messages] || messages.login;
  }

  async validatePhoneNumber(phoneNumber: string): Promise<boolean> {
    try {
      const lookup = await this.twilioClient.lookups.v1.phoneNumbers(phoneNumber).fetch();
      return lookup.phoneNumber !== null;
    } catch (error) {
      console.error('❌ Phone number validation failed:', error);
      return false;
    }
  }
}

export default new SMSService();