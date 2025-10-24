import { Staff } from '../types';

// Pre-registered staff database
export const STAFF_DATABASE: Staff[] = [
  {
    id: 'staff-001',
    mobile_number: '+919840258008',
    name: 'Dr. S Brindha',
    created_at: '2024-01-01T00:00:00Z'
  },
  {
    id: 'staff-002',
    mobile_number: '+919876543221',
    name: 'Prof. Sunita Sharma',
    created_at: '2024-01-01T00:00:00Z'
  },
  {
    id: 'staff-003',
    mobile_number: '+919876543222',
    name: 'Dr. Anil Gupta',
    created_at: '2024-01-01T00:00:00Z'
  }
];

export const findStaffByMobile = (mobileNumber: string): Staff | null => {
  return STAFF_DATABASE.find(staff => staff.mobile_number === mobileNumber) || null;
};