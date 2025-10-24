import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { AttendanceStats } from '../types';

interface AttendanceChartProps {
  stats: AttendanceStats;
  studentName?: string;
}

export const AttendanceChart: React.FC<AttendanceChartProps> = ({ stats, studentName }) => {
  const pieData = [
    { name: 'Present', value: stats.attendedClasses, color: '#10B981' },
    { name: 'Absent', value: stats.totalClasses - stats.attendedClasses, color: '#EF4444' }
  ];

  const getAttendanceColor = (percentage: number) => {
    if (percentage >= 75) return '#10B981';
    if (percentage >= 60) return '#F59E0B';
    return '#EF4444';
  };

  return (
    <div className="space-y-6">
      {/* Overall Attendance */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">
          {studentName ? `${studentName}'s Attendance Overview` : 'Overall Attendance'}
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Pie Chart */}
          <div>
            <h4 className="text-sm font-medium text-gray-700 mb-3">Attendance Distribution</h4>
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {pieData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex justify-center space-x-4 mt-2">
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                <span className="text-sm text-gray-600">Present ({stats.attendedClasses})</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                <span className="text-sm text-gray-600">Absent ({stats.totalClasses - stats.attendedClasses})</span>
              </div>
            </div>
          </div>

          {/* Percentage Display */}
          <div className="flex flex-col justify-center items-center">
            <div className="relative w-32 h-32">
              <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 120 120">
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  stroke="#E5E7EB"
                  strokeWidth="8"
                  fill="none"
                />
                <circle
                  cx="60"
                  cy="60"
                  r="50"
                  stroke={getAttendanceColor(stats.percentage)}
                  strokeWidth="8"
                  fill="none"
                  strokeDasharray={`${(stats.percentage / 100) * 314} 314`}
                  strokeLinecap="round"
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <div className="text-2xl font-bold" style={{ color: getAttendanceColor(stats.percentage) }}>
                    {stats.percentage.toFixed(1)}%
                  </div>
                  <div className="text-xs text-gray-500">Attendance</div>
                </div>
              </div>
            </div>
            <div className="mt-4 text-center">
              <p className="text-sm text-gray-600">
                {stats.attendedClasses} out of {stats.totalClasses} classes
              </p>
              <p className={`text-xs font-medium mt-1 ${
                stats.percentage >= 75 ? 'text-green-600' : 
                stats.percentage >= 60 ? 'text-yellow-600' : 'text-red-600'
              }`}>
                {stats.percentage >= 75 ? 'Good Attendance' : 
                 stats.percentage >= 60 ? 'Average Attendance' : 'Poor Attendance'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Monthly Trend */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <h4 className="text-lg font-semibold text-gray-900 mb-4">Monthly Attendance Trend</h4>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={stats.monthlyData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip 
              formatter={(value, name) => [
                `${value} classes`, 
                name === 'attendance' ? 'Attended' : 'Total'
              ]}
            />
            <Bar dataKey="total" fill="#E5E7EB" name="total" />
            <Bar dataKey="attendance" fill="#3B82F6" name="attendance" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Attendance Line Chart */}
      <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
        <h4 className="text-lg font-semibold text-gray-900 mb-4">Attendance Percentage Trend</h4>
        <ResponsiveContainer width="100%" height={250}>
          <LineChart data={stats.monthlyData.map(item => ({
            ...item,
            percentage: item.total > 0 ? (item.attendance / item.total) * 100 : 0
          }))}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis domain={[0, 100]} />
            <Tooltip formatter={(value) => [`${Number(value).toFixed(1)}%`, 'Attendance']} />
            <Line 
              type="monotone" 
              dataKey="percentage" 
              stroke="#10B981" 
              strokeWidth={3}
              dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};