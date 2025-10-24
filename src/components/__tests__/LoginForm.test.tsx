import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LoginForm } from '../LoginForm';

// Mock the services
jest.mock('../../services/smsService', () => ({
  SMSService: {
    getInstance: () => ({
      sendOTP: jest.fn().mockResolvedValue(true),
    }),
  },
}));

jest.mock('../../data/students', () => ({
  findStudentByCredentials: jest.fn(),
}));

jest.mock('../../data/staff', () => ({
  findStaffByMobile: jest.fn(),
}));

describe('LoginForm', () => {
  const mockOnLogin = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders login form with student tab active by default', () => {
    render(<LoginForm onLogin={mockOnLogin} />);
    
    expect(screen.getByText('Student')).toBeInTheDocument();
    expect(screen.getByText('Staff')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter your full name')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter your registration number')).toBeInTheDocument();
  });

  it('switches to staff tab when clicked', async () => {
    const user = userEvent.setup();
    render(<LoginForm onLogin={mockOnLogin} />);
    
    await user.click(screen.getByText('Staff'));
    
    expect(screen.getByPlaceholderText('Enter your mobile number')).toBeInTheDocument();
  });

  it('shows validation error for empty student form', async () => {
    const user = userEvent.setup();
    render(<LoginForm onLogin={mockOnLogin} />);
    
    await user.click(screen.getByText('Sign In'));
    
    // Form validation should prevent submission
    expect(mockOnLogin).not.toHaveBeenCalled();
  });

  it('handles student login with valid credentials', async () => {
    const user = userEvent.setup();
    const { findStudentByCredentials } = require('../../data/students');
    
    findStudentByCredentials.mockReturnValue({
      id: 'test-id',
      name: 'Test Student',
      registration_number: 'TEST123',
    });

    render(<LoginForm onLogin={mockOnLogin} />);
    
    await user.type(screen.getByPlaceholderText('Enter your full name'), 'Test Student');
    await user.type(screen.getByPlaceholderText('Enter your registration number'), 'TEST123');
    
    await user.click(screen.getByText('Sign In'));
    
    // Should show face capture interface
    await waitFor(() => {
      expect(screen.getByText('Register Your Face')).toBeInTheDocument();
    });
  });

  it('shows error for invalid student credentials', async () => {
    const user = userEvent.setup();
    const { findStudentByCredentials } = require('../../data/students');
    
    findStudentByCredentials.mockReturnValue(null);

    render(<LoginForm onLogin={mockOnLogin} />);
    
    await user.type(screen.getByPlaceholderText('Enter your full name'), 'Invalid Student');
    await user.type(screen.getByPlaceholderText('Enter your registration number'), 'INVALID');
    
    await user.click(screen.getByText('Sign In'));
    
    await waitFor(() => {
      expect(screen.getByText('Student not found. Please check your name and registration number.')).toBeInTheDocument();
    });
  });

  it('handles staff login flow', async () => {
    const user = userEvent.setup();
    const { findStaffByMobile } = require('../../data/staff');
    
    findStaffByMobile.mockReturnValue({
      id: 'staff-id',
      name: 'Test Staff',
      mobile_number: '+1234567890',
    });

    render(<LoginForm onLogin={mockOnLogin} />);
    
    await user.click(screen.getByText('Staff'));
    await user.type(screen.getByPlaceholderText('Enter your mobile number'), '+1234567890');
    await user.click(screen.getByText('Sign In'));
    
    // Should show OTP input
    await waitFor(() => {
      expect(screen.getByText('Verify OTP')).toBeInTheDocument();
    });
  });

  it('shows loading state during form submission', async () => {
    const user = userEvent.setup();
    render(<LoginForm onLogin={mockOnLogin} isLoading={true} />);
    
    const submitButton = screen.getByRole('button', { name: /sign in/i });
    expect(submitButton).toBeDisabled();
  });
});