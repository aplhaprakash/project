import React, { useState, useEffect } from 'react';
import { Layout } from './Layout';
import { CheckCircle, Clock, Hash, Calendar, User, Camera, TrendingUp } from 'lucide-react';
import { AttendanceRecord, AttendanceStats } from '../types';
import { AttendanceChart } from './AttendanceChart';
import { FaceCapture } from './FaceCapture';
import { FaceRecognitionService } from '../services/faceRecognitionService';

interface StudentDashboardProps {
  studentName: string;
  registrationNumber: string;
  onLogout: () => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({ 
  studentName, 
  registrationNumber, 
  onLogout 
}) => {
  const [otpInput, setOtpInput] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [attendanceHistory, setAttendanceHistory] = useState<AttendanceRecord[]>([]);
  const [todayAttendance, setTodayAttendance] = useState<AttendanceRecord | null>(null);
  const [showFaceVerification, setShowFaceVerification] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState(false);
  const [studentStats, setStudentStats] = useState<AttendanceStats>({
    totalClasses: 0,
    attendedClasses: 0,
    percentage: 0,
    monthlyData: []
  });
  const [verificationMethod, setVerificationMethod] = useState<'otp' | 'face' | 'both'>('otp');

  const faceService = FaceRecognitionService.getInstance();

  useEffect(() => {
    // Load attendance history for this student
    const savedRecords = localStorage.getItem('attendanceRecords');
    if (savedRecords) {
      const allRecords: AttendanceRecord[] = JSON.parse(savedRecords);
      const studentRecords = allRecords.filter(record => 
        record.registration_number === registrationNumber
      );
      setAttendanceHistory(studentRecords);
      
      // Check if already marked attendance today
      const today = new Date().toDateString();
      const todayRecord = studentRecords.find(record => 
        new Date(record.date).toDateString() === today
      );
      setTodayAttendance(todayRecord || null);
    }

    // Calculate student stats
    calculateStudentStats();
  }, [registrationNumber]);

  const calculateStudentStats = () => {
    const totalClasses = 30; // Assume 30 total classes
    const attendedClasses = attendanceHistory.length;
    
    // Generate monthly data for this student
    const monthlyData = [
      { month: 'Jan', attendance: attendanceHistory.filter(r => new Date(r.date).getMonth() === 0).length, total: 6 },
      { month: 'Feb', attendance: attendanceHistory.filter(r => new Date(r.date).getMonth() === 1).length, total: 6 },
      { month: 'Mar', attendance: attendanceHistory.filter(r => new Date(r.date).getMonth() === 2).length, total: 6 },
      { month: 'Apr', attendance: attendanceHistory.filter(r => new Date(r.date).getMonth() === 3).length, total: 6 },
      { month: 'May', attendance: attendanceHistory.filter(r => new Date(r.date).getMonth() === 4).length, total: 6 }
    ];

    setStudentStats({
      totalClasses,
      attendedClasses,
      percentage: totalClasses > 0 ? (attendedClasses / totalClasses) * 100 : 0,
      monthlyData
    });
  };

  const handleOTPSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (verificationMethod === 'face' || verificationMethod === 'both') {
      setShowFaceVerification(true);
      return;
    }

    processAttendance('otp');
  };

  const processAttendance = (method: 'otp' | 'face' | 'both') => {
    setIsSubmitting(true);
    setMessage(null);

    // Check if already marked attendance today
    if (todayAttendance) {
      setMessage({ type: 'error', text: 'You have already marked attendance for today.' });
      setIsSubmitting(false);
      return;
    }

    // Validate OTP
    const savedOTP = localStorage.getItem('currentOTP');
    if (!savedOTP) {
      setMessage({ type: 'error', text: 'No active OTP found. Please contact your instructor.' });
      setIsSubmitting(false);
      return;
    }

    const otpData = JSON.parse(savedOTP);
    if (new Date(otpData.expiry) <= new Date()) {
      setMessage({ type: 'error', text: 'OTP has expired. Please get a new one from your instructor.' });
      setIsSubmitting(false);
      return;
    }

    if (otpInput !== otpData.code) {
      setMessage({ type: 'error', text: 'Invalid OTP. Please try again.' });
      setIsSubmitting(false);
      return;
    }

    // Mark attendance
    const now = new Date();
    const attendanceRecord: AttendanceRecord = {
      id: Date.now().toString(),
      student_id: `${registrationNumber}-${studentName}`,
      student_name: studentName,
      registration_number: registrationNumber,
      date: now.toISOString(),
      time: now.toLocaleTimeString(),
      verification_method: method,
      created_at: now.toISOString()
    };

    // Save attendance
    const savedRecords = localStorage.getItem('attendanceRecords');
    const allRecords: AttendanceRecord[] = savedRecords ? JSON.parse(savedRecords) : [];
    allRecords.push(attendanceRecord);
    localStorage.setItem('attendanceRecords', JSON.stringify(allRecords));

    // Update local state
    setAttendanceHistory(prev => [...prev, attendanceRecord]);
    setTodayAttendance(attendanceRecord);
    setMessage({ type: 'success', text: 'Attendance marked successfully!' });
    setOtpInput('');
    
    setTimeout(() => {
      setIsSubmitting(false);
    }, 1000);
  };

  const handleFaceVerification = async (faceDescriptor: number[]) => {
    setShowFaceVerification(false);
    
    // Get stored face descriptor
    const storedFace = localStorage.getItem(`face_${registrationNumber}-${studentName}`);
    
    if (!storedFace) {
      // First time face registration
      localStorage.setItem(`face_${registrationNumber}-${studentName}`, JSON.stringify(faceDescriptor));
      processAttendance(verificationMethod);
      return;
    }

    try {
      const storedDescriptor = JSON.parse(storedFace);
      const similarity = await faceService.compareFaces(storedDescriptor, faceDescriptor);
      
      if (faceService.isFaceMatch(similarity)) {
        processAttendance(verificationMethod);
      } else {
        setMessage({ type: 'error', text: 'Face verification failed. Please try again or use OTP only.' });
        setIsSubmitting(false);
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Face verification error. Please try again.' });
      setIsSubmitting(false);
    }
  };

  if (showFaceVerification) {
    const storedFace = localStorage.getItem(`face_${registrationNumber}-${studentName}`);
    const existingDescriptor = storedFace ? JSON.parse(storedFace) : undefined;

    return (
      <FaceCapture
        onFaceCapture={handleFaceVerification}
        onCancel={() => setShowFaceVerification(false)}
        mode={existingDescriptor ? 'verify' : 'register'}
        existingDescriptor={existingDescriptor}
      />
    );
  }

  if (showAnalytics) {
    return (
      <Layout
        title="My Attendance Analytics"
        userRole="student"
        userName={studentName}
        onLogout={onLogout}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900">My Attendance Report</h2>
            <button
              onClick={() => setShowAnalytics(false)}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Back to Dashboard
            </button>
          </div>
          <AttendanceChart stats={studentStats} studentName={studentName} />
        </div>
      </Layout>
    );
  }

  return (
    <Layout
      title="Student Dashboard"
      userRole="student"
      userName={studentName}
      onLogout={onLogout}
    >
      <div className="space-y-6">
        {/* Action Button */}
        <div className="flex justify-end">
          <button
            onClick={() => setShowAnalytics(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            <TrendingUp className="w-4 h-4" />
            <span>View My Analytics</span>
          </button>
        </div>

        {/* Student Info */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <div className="flex items-center space-x-4">
            <div className="bg-blue-100 p-3 rounded-full">
              <User className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">{studentName}</h3>
              <p className="text-sm text-gray-600">Registration: {registrationNumber}</p>
            </div>
          </div>
        </div>

        {/* Today's Attendance Status */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Today's Attendance</h3>
          
          {todayAttendance ? (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-center space-x-3">
                <CheckCircle className="w-8 h-8 text-green-600" />
                <div>
                  <p className="font-medium text-green-800">Attendance Marked</p>
                  <p className="text-sm text-green-600">
                    Marked at {todayAttendance.time} on {new Date(todayAttendance.date).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-center space-x-3">
                <Clock className="w-8 h-8 text-yellow-600" />
                <div>
                  <p className="font-medium text-yellow-800">Attendance Pending</p>
                  <p className="text-sm text-yellow-600">
                    You haven't marked attendance for today yet.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* OTP Entry Form */}
        {!todayAttendance && (
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Mark Attendance</h3>
            
            {/* Verification Method Selection */}
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Choose Verification Method
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setVerificationMethod('otp')}
                  className={`p-3 border rounded-lg text-sm font-medium transition-colors ${
                    verificationMethod === 'otp'
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Hash className="w-5 h-5 mx-auto mb-1" />
                  OTP Only
                </button>
                <button
                  type="button"
                  onClick={() => setVerificationMethod('face')}
                  className={`p-3 border rounded-lg text-sm font-medium transition-colors ${
                    verificationMethod === 'face'
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <Camera className="w-5 h-5 mx-auto mb-1" />
                  Face Only
                </button>
                <button
                  type="button"
                  onClick={() => setVerificationMethod('both')}
                  className={`p-3 border rounded-lg text-sm font-medium transition-colors ${
                    verificationMethod === 'both'
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-gray-300 text-gray-700 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center justify-center space-x-1 mb-1">
                    <Hash className="w-4 h-4" />
                    <Camera className="w-4 h-4" />
                  </div>
                  Both
                </button>
              </div>
            </div>

            <form onSubmit={handleOTPSubmit} className="space-y-4">
              {(verificationMethod === 'otp' || verificationMethod === 'both') && (
                <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Enter OTP
                </label>
                <div className="relative">
                  <Hash className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    maxLength={6}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-lg tracking-wider"
                    required
                  />
                </div>
                </div>
              )}

              {message && (
                <div className={`p-3 rounded-lg ${
                  message.type === 'success' 
                    ? 'bg-green-50 border border-green-200 text-green-800' 
                    : 'bg-red-50 border border-red-200 text-red-800'
                }`}>
                  {message.text}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || ((verificationMethod === 'otp' || verificationMethod === 'both') && otpInput.length !== 6)}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2"
              >
                {isSubmitting ? (
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    {verificationMethod === 'face' ? <Camera className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                    <span>Mark Attendance</span>
                  </>
                )}
              </button>
            </form>
          </div>
        )}

        {/* Attendance History */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="p-6 border-b border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900">Your Attendance History</h3>
          </div>
          
          <div className="p-6">
            {attendanceHistory.length === 0 ? (
              <div className="text-center py-8">
                <Calendar className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-500">No attendance records found</p>
              </div>
            ) : (
              <div className="space-y-3">
                {attendanceHistory.map((record) => (
                  <div key={record.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <CheckCircle className="w-5 h-5 text-green-600" />
                      <div>
                        <p className="font-medium text-gray-900">
                          {new Date(record.date).toLocaleDateString()}
                        </p>
                        <p className="text-sm text-gray-600">
                          Marked at {record.time}
                        </p>
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full mt-1 ${
                          record.verification_method === 'both' ? 'bg-green-100 text-green-800' :
                          record.verification_method === 'face' ? 'bg-blue-100 text-blue-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {record.verification_method === 'both' ? 'OTP + Face' :
                           record.verification_method === 'face' ? 'Face' : 'OTP'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
};