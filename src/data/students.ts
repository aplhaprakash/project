import { Student } from '../types';

// Pre-registered student database
export const STUDENTS_DATABASE: Student[] = [
  {
    id: 'std-001',
    name: 'V prakash',
    registration_number: 'SP23CPU070',
    parent_mobile: '+918523963447',
    created_at: '2024-01-15T00:00:00Z'
  },
  {
    id: 'std-002',
    name: 'H solai pandiyan',
    registration_number: 'SP23CPU101',
    parent_mobile: '+918110017748',
    created_at: '2024-01-15T00:00:00Z'
  },
  {
    id: 'std-003',
    name: 'Amit Singh',
    registration_number: 'CS2024003',
    parent_mobile: '+919876543212',
    created_at: '2024-01-15T00:00:00Z'
  },
  {
    id: 'std-004',
    name: 'Sneha Patel',
    registration_number: 'CS2024004',
    parent_mobile: '+919876543213',
    created_at: '2024-01-15T00:00:00Z'
  },
  {
    id: 'std-005',
    name: 'Vikram Reddy',
    registration_number: 'CS2024005',
    parent_mobile: '+919876543214',
    created_at: '2024-01-15T00:00:00Z'
  },
  {
    id: 'std-006',
    name: 'Anita Gupta',
    registration_number: 'CS2024006',
    parent_mobile: '+919876543215',
    created_at: '2024-01-15T00:00:00Z'
  },
  {
    id: 'std-007',
    name: 'Ravi Verma',
    registration_number: 'CS2024007',
    parent_mobile: '+919876543216',
    created_at: '2024-01-15T00:00:00Z'
  },
  {
    id: 'std-008',
    name: 'Kavya Nair',
    registration_number: 'CS2024008',
    parent_mobile: '+919876543217',
    created_at: '2024-01-15T00:00:00Z'
  },
  {
    id: 'std-009',
    name: 'Arjun Mehta',
    registration_number: 'CS2024009',
    parent_mobile: '+919876543218',
    created_at: '2024-01-15T00:00:00Z'
  },
  {
    id: 'std-010',
    name: 'Deepika Joshi',
    registration_number: 'CS2024010',
    parent_mobile: '+919876543219',
    created_at: '2024-01-15T00:00:00Z'
  }
];

export const findStudentByCredentials = (name: string, registrationNumber: string): Student | null => {
  return STUDENTS_DATABASE.find(
    student => 
      student.name.toLowerCase() === name.toLowerCase() && 
      student.registration_number.toLowerCase() === registrationNumber.toLowerCase()
  ) || null;
};