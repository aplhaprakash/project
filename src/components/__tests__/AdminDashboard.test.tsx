import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AdminDashboard } from '../AdminDashboard';

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
};
global.localStorage = localStorageMock as any;

// Mock SMS service
jest.mock('../../services/smsService', () => ({
  SMSService: {
    getInstance: () => ({
      sendAbsentNotification: jest.fn().mockResolvedValue(true),
    }),
  },
}));

describe('AdminDashboard', () => {
  const mockOnLogout = jest.fn();
  const defaultProps = {
    staffName: 'Dr. Test Staff',
    onLogout: mockOnLogout,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
  });

  it('renders admin dashboard with staff name', () => {
    render(<AdminDashboard {...defaultProps} />);
    
    expect(screen.getByText('Admin Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Dr. Test Staff')).toBeInTheDocument();
    expect(screen.getByText('OTP Management')).toBeInTheDocument();
  });

  it('displays stats cards with correct information', () => {
    render(<AdminDashboard {...defaultProps} />);
    
    expect(screen.getByText('Total Students')).toBeInTheDocument();
    expect(screen.getByText("Today's Attendance")).toBeInTheDocument();
    expect(screen.getByText('Attendance Rate')).toBeInTheDocument();
  });

  it('generates OTP when button is clicked', async () => {
    const user = userEvent.setup();
    render(<AdminDashboard {...defaultProps} />);
    
    const generateButton = screen.getByText('Generate New OTP');
    await user.click(generateButton);
    
    await waitFor(() => {
      expect(screen.getByText('Current OTP')).toBeInTheDocument();
    });
  });

  it('shows no active OTP message initially', () => {
    render(<AdminDashboard {...defaultProps} />);
    
    expect(screen.getByText('No active OTP')).toBeInTheDocument();
  });

  it('displays attendance records table', () => {
    render(<AdminDashboard {...defaultProps} />);
    
    expect(screen.getByText('Attendance Records')).toBeInTheDocument();
    expect(screen.getByText('Student')).toBeInTheDocument();
    expect(screen.getByText('Registration')).toBeInTheDocument();
    expect(screen.getByText('Method')).toBeInTheDocument();
  });

  it('shows analytics when view analytics button is clicked', async () => {
    const user = userEvent.setup();
    render(<AdminDashboard {...defaultProps} />);
    
    const analyticsButton = screen.getByText('View Analytics');
    await user.click(analyticsButton);
    
    expect(screen.getByText('Attendance Analytics')).toBeInTheDocument();
  });

  it('handles logout when logout button is clicked', async () => {
    const user = userEvent.setup();
    render(<AdminDashboard {...defaultProps} />);
    
    const logoutButton = screen.getByText('Logout');
    await user.click(logoutButton);
    
    expect(mockOnLogout).toHaveBeenCalled();
  });

  it('copies OTP to clipboard when copy button is clicked', async () => {
    const user = userEvent.setup();
    
    // Mock clipboard API
    Object.assign(navigator, {
      clipboard: {
        writeText: jest.fn().mockResolvedValue(undefined),
      },
    });

    // Mock localStorage to return an active OTP
    localStorageMock.getItem.mockReturnValue(JSON.stringify({
      code: '123456',
      expiry: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    }));

    render(<AdminDashboard {...defaultProps} />);
    
    const copyButton = screen.getByText('Copy');
    await user.click(copyButton);
    
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith('123456');
    });
  });

  it('sends absent notifications when button is clicked', async () => {
    const user = userEvent.setup();
    
    // Mock window.alert
    window.alert = jest.fn();
    
    render(<AdminDashboard {...defaultProps} />);
    
    const notifyButton = screen.getByText('Send Absent Notifications');
    await user.click(notifyButton);
    
    await waitFor(() => {
      expect(window.alert).toHaveBeenCalled();
    });
  });
});