const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

class ApiService {
  private baseURL: string;
  private token: string | null = null;

  constructor() {
    this.baseURL = API_BASE_URL;
    this.token = localStorage.getItem('authToken');
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;
    
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...(this.token && { Authorization: `Bearer ${this.token}` }),
        ...options.headers,
      },
      ...options,
    };

    try {
      const response = await fetch(url, config);
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('API request failed:', error);
      throw error;
    }
  }

  // Auth methods
  async register(userData: {
    email: string;
    password: string;
    name: string;
    mobile_number: string;
    role: 'student' | 'staff';
    registration_number?: string;
    parent_mobile?: string;
  }) {
    const response = await this.request<{
      user: any;
      token: string;
      message: string;
    }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });

    this.setToken(response.token);
    return response;
  }

  async requestOTP(mobile_number: string) {
    return this.request<{ message: string; expires_at: string }>('/auth/login/request-otp', {
      method: 'POST',
      body: JSON.stringify({ mobile_number }),
    });
  }

  async verifyOTP(mobile_number: string, otp: string) {
    const response = await this.request<{
      user: any;
      token: string;
      message: string;
    }>('/auth/login/verify-otp', {
      method: 'POST',
      body: JSON.stringify({ mobile_number, otp }),
    });

    this.setToken(response.token);
    return response;
  }

  async getProfile() {
    return this.request<{ user: any }>('/auth/profile');
  }

  async updateProfile(profileData: { name?: string; email?: string }) {
    return this.request<{ user: any; message: string }>('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(profileData),
    });
  }

  async logout() {
    const response = await this.request<{ message: string }>('/auth/logout', {
      method: 'POST',
    });
    this.clearToken();
    return response;
  }

  // Attendance methods
  async markAttendance(attendanceData: {
    otp: string;
    verification_method: 'otp' | 'face' | 'both';
    location?: string;
    face_data?: any;
  }) {
    return this.request<{
      message: string;
      attendance: any;
    }>('/attendance/mark', {
      method: 'POST',
      body: JSON.stringify(attendanceData),
    });
  }

  async getAttendanceRecords(params?: {
    date?: string;
    start_date?: string;
    end_date?: string;
    user_id?: string;
    page?: number;
    limit?: number;
  }) {
    const queryString = params ? '?' + new URLSearchParams(
      Object.entries(params).reduce((acc, [key, value]) => {
        if (value !== undefined) {
          acc[key] = String(value);
        }
        return acc;
      }, {} as Record<string, string>)
    ).toString() : '';

    return this.request<{
      attendance_records: any[];
      pagination: {
        current_page: number;
        total_pages: number;
        total_records: number;
        per_page: number;
      };
    }>(`/attendance${queryString}`);
  }

  async getAttendanceStats(params?: {
    start_date?: string;
    end_date?: string;
    user_id?: string;
  }) {
    const queryString = params ? '?' + new URLSearchParams(
      Object.entries(params).reduce((acc, [key, value]) => {
        if (value !== undefined) {
          acc[key] = String(value);
        }
        return acc;
      }, {} as Record<string, string>)
    ).toString() : '';

    return this.request<{
      period: {
        start_date: string;
        end_date: string;
        total_days: number;
      };
      attendance: {
        attended_days: number;
        absent_days: number;
        percentage: number;
      };
      verification_methods: Record<string, number>;
      monthly_breakdown: Record<string, number>;
      recent_records: any[];
    }>(`/attendance/stats${queryString}`);
  }

  async sendAbsentNotifications(date?: string) {
    return this.request<{
      message: string;
      total_absent: number;
      notifications_sent: number;
      notifications_failed: number;
      absent_students: any[];
    }>('/attendance/notify-absent', {
      method: 'POST',
      body: JSON.stringify({ date }),
    });
  }

  // OTP methods
  async generateAttendanceOTP() {
    return this.request<{
      otp: string;
      expires_at: string;
      message: string;
    }>('/otp/generate', {
      method: 'POST',
    });
  }

  async getCurrentOTP() {
    return this.request<{
      otp: string;
      expires_at: string;
      is_active: boolean;
    }>('/otp/current');
  }

  // Face recognition methods
  async uploadFaceData(faceData: FormData) {
    return this.request<{
      message: string;
      face_id: string;
    }>('/face/upload', {
      method: 'POST',
      headers: {
        ...(this.token && { Authorization: `Bearer ${this.token}` }),
      },
      body: faceData,
    });
  }

  async verifyFace(faceData: FormData) {
    return this.request<{
      message: string;
      match: boolean;
      confidence: number;
    }>('/face/verify', {
      method: 'POST',
      headers: {
        ...(this.token && { Authorization: `Bearer ${this.token}` }),
      },
      body: faceData,
    });
  }

  // Token management
  setToken(token: string) {
    this.token = token;
    localStorage.setItem('authToken', token);
  }

  clearToken() {
    this.token = null;
    localStorage.removeItem('authToken');
  }

  getToken(): string | null {
    return this.token;
  }

  isAuthenticated(): boolean {
    return !!this.token;
  }
}

export default new ApiService();