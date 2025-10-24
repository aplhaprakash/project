import React, { useState, useEffect } from 'react';
import { Layout } from './Layout';
import { Plus, Copy, Check, Users, Clock, Calendar, BarChart3, MessageSquare, TrendingUp } from 'lucide-react';
import { AttendanceRecord, OTPSession, AttendanceStats } from '../types';
import { AttendanceChart } from './AttendanceChart';
import { STUDENTS_DATABASE } from '../data/students';
import { SMSService } from '../services/smsService';

interface AdminDashboardProps {
  staffName: string;
  onLogout: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({ staffName, onLogout }) => {
  const [currentOTP, setCurrentOTP] = useState<string | null>(null);
  const [otpExpiry, setOtpExpiry] = useState<Date | null>(null);
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([]);
  const [isGeneratingOTP, setIsGeneratingOTP] = useState(false);
  const [copied, setCopied] = useState(false);
  const [stats, setStats] = useState({
    totalStudents: 0,
    todayAttendance: 0,
    attendanceRate: 0
  });
  const [overallStats, setOverallStats] = useState<AttendanceStats>({
    totalClasses: 0,
    attendedClasses: 0,
    percentage: 0,
    monthlyData: []
  });
  const [showAnalytics, setShowAnalytics] = useState(false);

  const smsService = SMSService.getInstance();

  useEffect(() => {
    // Load attendance records from localStorage
    const savedRecords = localStorage.getItem('attendanceRecords');
    if (savedRecords) {
      setAttendanceRecords(JSON.parse(savedRecords));
    }
    
    // Load current OTP session
    const savedOTP = localStorage.getItem('currentOTP');
    if (savedOTP) {
      const otpData = JSON.parse(savedOTP);
      if (new Date(otpData.expiry) > new Date()) {
        setCurrentOTP(otpData.code);
        setOtpExpiry(new Date(otpData.expiry));
      }
    }
  }, []);

  useEffect(() => {
    // Calculate stats
    const today = new Date().toDateString();
    const todayRecords = attendanceRecords.filter(record => 
      new Date(record.date).toDateString() === today
    );
    
    const uniqueStudents = new Set(attendanceRecords.map(r => r.student_id));
    
    setStats({
      totalStudents: STUDENTS_DATABASE.length,
      todayAttendance: todayRecords.length,
      attendanceRate: STUDENTS_DATABASE.length > 0 ? (todayRecords.length / STUDENTS_DATABASE.length) * 100 : 0
    });

    // Calculate overall stats for analytics
    calculateOverallStats();
  }, [attendanceRecords]);

  const calculateOverallStats = () => {
    const totalClasses = 30; // Assume 30 classes so far
    const attendedClasses = attendanceRecords.length;
    
    // Generate monthly data
    const monthlyData = [
      { month: 'Jan', attendance: 25, total: 30 },
      { month: 'Feb', attendance: 28, total: 30 },
      { month: 'Mar', attendance: 22, total: 30 },
      { month: 'Apr', attendance: 26, total: 30 },
      { month: 'May', attendance: attendanceRecords.filter(r => 
        new Date(r.date).getMonth() === 4
      ).length, total: 10 }
    ];

    setOverallStats({
      totalClasses,
      attendedClasses,
      percentage: totalClasses > 0 ? (attendedClasses / (STUDENTS_DATABASE.length * totalClasses)) * 100 : 0,
      monthlyData
    });
  };

  const generateOTP = () => {
    setIsGeneratingOTP(true);
    
    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiry = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    
    setCurrentOTP(otp);
    setOtpExpiry(expiry);
    
    // Save to localStorage
    localStorage.setItem('currentOTP', JSON.stringify({
      code: otp,
      expiry: expiry.toISOString()
    }));
    
    setTimeout(() => setIsGeneratingOTP(false), 500);
  };

  const sendAbsentNotifications = async () => {
    const today = new Date().toDateString();
    const todayRecords = attendanceRecords.filter(record => 
      new Date(record.date).toDateString() === today
    );
    
    const presentStudentIds = new Set(todayRecords.map(r => r.student_id));
    const absentStudents = STUDENTS_DATABASE.filter(student => 
      !presentStudentIds.has(student.id)
    );

    for (const student of absentStudents) {
      await smsService.sendAbsentNotification(
        student.parent_mobile,
        student.name,
        new Date().toLocaleDateString()
      );
    }

    alert(`Sent absence notifications to ${absentStudents.length} parents.`);
  };

  const copyOTP = () => {
    if (currentOTP) {
      navigator.clipboard.writeText(currentOTP);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const isOTPValid = currentOTP && otpExpiry && otpExpiry > new Date();
  const timeRemaining = otpExpiry ? Math.max(0, Math.floor((otpExpiry.getTime() - Date.now()) / 1000)) : 0;

  if (showAnalytics) {
    return (
      <Layout
        title="Attendance Analytics"
        userRole="staff"
        userName={staffName}
        onLogout={onLogout}
      >
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900">Attendance Analytics</h2>
            <button
              onClick={() => setShowAnalytics(false)}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Back to Dashboard
            </button>
          </div>
          <AttendanceChart stats={overallStats} />
        </div>
      </Layout>
    );
  }

  return (
    <Layout
      title="Admin Dashboard"
      userRole="staff"
      userName={staffName}
      onLogout={onLogout}
    >
      <div className="space-y-6">
        {/* Action Buttons */}
        <div className="flex flex-wrap gap-4">
          <button
            onClick={() => setShowAnalytics(true)}
            className="flex items-center space-x-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
          >
            <TrendingUp className="w-4 h-4" />
            <span>View Analytics</span>
          </button>
          <button
            onClick={sendAbsentNotifications}
            className="flex items-center space-x-2 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Send Absent Notifications</span>
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Students</p>
                <p className="text-2xl font-bold text-gray-900">{STUDENTS_DATABASE.length}</p>
              </div>
              <div className="bg-blue-100 p-3 rounded-full">
                <Users className="w-6 h-6 text-blue-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Today's Attendance</p>
                <p className="text-2xl font-bold text-gray-900">{stats.todayAttendance}</p>
              </div>
              <div className="bg-green-100 p-3 rounded-full">
                <Calendar className="w-6 h-6 text-green-600" />
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Attendance Rate</p>
                <p className="text-2xl font-bold text-gray-900">{stats.attendanceRate.toFixed(1)}%</p>
              </div>
              <div className="bg-orange-100 p-3 rounded-full">
                <BarChart3 className="w-6 h-6 text-orange-600" />
              </div>
            </div>
          </div>
        </div>

        {/* OTP Generation */}
        <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">OTP Management</h3>
          
          <div className="space-y-4">
            {isOTPValid ? (
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-green-800">Current OTP</p>
                    <p className="text-3xl font-bold text-green-900 tracking-wider">{currentOTP}</p>
                    <p className="text-sm text-green-600 mt-1">
                      Expires in {Math.floor(timeRemaining / 60)}:{(timeRemaining % 60).toString().padStart(2, '0')}
                    </p>
                  </div>
                  <button
                    onClick={copyOTP}
                    className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 text-center">
                <Clock className="w-12 h-12 text-gray-400 mx-auto mb-2" />
                <p className="text-gray-600">No active OTP</p>
              </div>
            )}
            
            <button
              onClick={generateOTP}
              disabled={isGeneratingOTP}
              className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-medium hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2"
            >
              {isGeneratingOTP ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Plus className="w-4 h-4" />
                  <span>Generate New OTP</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Attendance Records */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="p-6 border-b border-gray-100">
            <h3 className="text-lg font-semibold text-gray-900">Attendance Records</h3>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Student
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Registration
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Method
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Time
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {attendanceRecords.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                      No attendance records found
                    </td>
                  </tr>
                ) : (
                  attendanceRecords.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="font-medium text-gray-900">{record.student_name}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {record.registration_number}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          record.verification_method === 'both' ? 'bg-green-100 text-green-800' :
                          record.verification_method === 'face' ? 'bg-blue-100 text-blue-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {record.verification_method === 'both' ? 'OTP + Face' :
                           record.verification_method === 'face' ? 'Face Only' : 'OTP Only'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {new Date(record.date).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {record.time}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Layout>
  );
};