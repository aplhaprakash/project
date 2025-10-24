import React, { useState } from 'react';
import { Users, UserCheck, Phone, User, Hash, ArrowRight, Camera } from 'lucide-react';
import { findStudentByCredentials } from '../data/students';
import { findStaffByMobile } from '../data/staff';
import { SMSService } from '../services/smsService';
import { FaceCapture } from './FaceCapture';
import { SMSOTPSession } from '../types';

interface LoginFormProps {
  onLogin: (credentials: any, role: 'staff' | 'student') => void;
  isLoading?: boolean;
}

export const LoginForm: React.FC<LoginFormProps> = ({ onLogin, isLoading }) => {
  const [activeTab, setActiveTab] = useState<'staff' | 'student'>('student');
  const [formData, setFormData] = useState({
    mobile_number: '',
    name: '',
    registration_number: ''
  });
  const [showOTPInput, setShowOTPInput] = useState(false);
  const [otpInput, setOtpInput] = useState('');
  const [smsOTPSession, setSmsOTPSession] = useState<SMSOTPSession | null>(null);
  const [verifiedStudent, setVerifiedStudent] = useState<any>(null);
  const [error, setError] = useState<string>('');
  const [showFaceCapture, setShowFaceCapture] = useState(false);

  const smsService = SMSService.getInstance();

  const handleOTPVerification = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!smsOTPSession) return;

    if (new Date() > new Date(smsOTPSession.expires_at)) {
      setError('OTP has expired. Please request a new one.');
      return;
    }

    if (otpInput !== smsOTPSession.otp_code) {
      setError('Invalid OTP. Please try again.');
      setSmsOTPSession(prev => prev ? { ...prev, attempts: prev.attempts + 1 } : null);
      
      if (smsOTPSession.attempts >= 2) {
        setError('Too many failed attempts. Please try again later.');
        setSmsOTPSession(null);
        setShowOTPInput(false);
      }
      return;
    }

    // OTP verified, login staff
    const staff = findStaffByMobile(smsOTPSession.mobile_number);
    if (staff) {
      setSmsOTPSession(null);
      setShowOTPInput(false);
      setOtpInput('');
      onLogin(staff, 'staff');
    } else {
      setError('Staff member not found. Please contact administrator.');
    }
  };

  const handleFaceCapture = (faceDescriptor: number[]) => {
    if (verifiedStudent) {
      // Store face descriptor for future verification
      const updatedStudent = { ...verifiedStudent, face_descriptor: faceDescriptor };
      
      // In production, save to database
      localStorage.setItem(`face_${verifiedStudent.id}`, JSON.stringify(faceDescriptor));
      
      onLogin(updatedStudent, 'student');
    }
    setShowFaceCapture(false);
  };

  const handleFaceCancel = () => {
    setShowFaceCapture(false);
    setVerifiedStudent(null);
  };

  if (showFaceCapture && verifiedStudent) {
    return (
      <FaceCapture
        onFaceCapture={handleFaceCapture}
        onCancel={handleFaceCancel}
        mode="register"
      />
    );
  }

  if (showOTPInput && activeTab === 'staff') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
        <div className="w-full max-w-md">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="text-center mb-8">
              <div className="bg-blue-600 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
                <Phone className="w-8 h-8 text-white" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Verify OTP</h2>
              <p className="text-gray-600 mt-2">
                Enter the OTP sent to {formData.mobile_number}
              </p>
            </div>

            <form onSubmit={handleOTPVerification} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Enter OTP
                </label>
                <input
                  type="text"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  placeholder="Enter 6-digit OTP"
                  maxLength={6}
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-center text-2xl tracking-widest"
                  required
                />
              </div>

              {error && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
                  {error}
                </div>
              )}

              <div className="flex space-x-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowOTPInput(false);
                    setSmsOTPSession(null);
                    setOtpInput('');
                    setError('');
                  }}
                  className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={otpInput.length !== 6}
                  className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  Verify
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (activeTab === 'staff') {
      handleStaffLogin();
    } else {
      handleStudentLogin();
    }
  };

  const handleStaffLogin = async () => {
    const staff = findStaffByMobile(formData.mobile_number);
    if (!staff) {
      setError('Staff member not found. Please check your mobile number.');
      return;
    }

    // Generate and send OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    const success = await smsService.sendOTP(formData.mobile_number, otp);
    if (success) {
      setSmsOTPSession({
        mobile_number: formData.mobile_number,
        otp_code: otp,
        expires_at: expiry.toISOString(),
        attempts: 0
      });
      setShowOTPInput(true);
    } else {
      setError('Failed to send OTP. Please try again.');
    }
  };

  const handleStudentLogin = () => {
    const student = findStudentByCredentials(formData.name, formData.registration_number);
    if (!student) {
      setError('Student not found. Please check your name and registration number.');
      return;
    }

    setVerifiedStudent(student);
    setShowFaceCapture(true);
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }));
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 px-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="text-center mb-8">
            <div className="bg-blue-600 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4">
              <UserCheck className="w-8 h-8 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900">Attendance System</h2>
            <p className="text-gray-600 mt-2">Sign in to continue</p>
          </div>

          <div className="flex mb-6 bg-gray-100 rounded-lg p-1">
            <button
              type="button"
              onClick={() => setActiveTab('student')}
              className={`flex-1 flex items-center justify-center space-x-2 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                activeTab === 'student'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Student</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('staff')}
              className={`flex-1 flex items-center justify-center space-x-2 py-2 px-4 rounded-md text-sm font-medium transition-all ${
                activeTab === 'staff'
                  ? 'bg-white text-blue-600 shadow-sm'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>Staff</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {activeTab === 'staff' ? (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Mobile Number
                </label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="tel"
                    name="mobile_number"
                    value={formData.mobile_number}
                    onChange={handleInputChange}
                    placeholder="Enter your mobile number"
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      placeholder="Enter your full name"
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Registration Number
                  </label>
                  <div className="relative">
                    <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                    <input
                      type="text"
                      name="registration_number"
                      value={formData.registration_number}
                      onChange={handleInputChange}
                      placeholder="Enter your registration number"
                      className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>
                </div>
              </>
            )}

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>Sign In</span>
                  {activeTab === 'student' ? <Camera className="w-4 h-4" /> : <ArrowRight className="w-4 h-4" />}
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};