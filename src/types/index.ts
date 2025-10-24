export interface Staff {
  id: string;
  mobile_number: string;
  name: string;
  created_at: string;
}

export interface Student {
  id: string;
  name: string;
  registration_number: string;
  parent_mobile: string;
  face_descriptor?: number[];
  created_at: string;
}

export interface AttendanceRecord {
  id: string;
  student_id: string;
  student_name: string;
  registration_number: string;
  date: string;
  time: string;
  verification_method: 'otp' | 'face' | 'both';
  created_at: string;
}

export interface OTPSession {
  id: string;
  otp_code: string;
  generated_by: string;
  expires_at: string;
  is_active: boolean;
  created_at: string;
}

export interface SMSOTPSession {
  mobile_number: string;
  otp_code: string;
  expires_at: string;
  attempts: number;
}

export type UserRole = 'staff' | 'student';

export interface AuthState {
  user: Staff | Student | null;
  role: UserRole | null;
  isAuthenticated: boolean;
}

export interface AttendanceStats {
  totalClasses: number;
  attendedClasses: number;
  percentage: number;
  monthlyData: { month: string; attendance: number; total: number }[];
}