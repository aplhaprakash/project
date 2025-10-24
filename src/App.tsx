import React, { useState, useEffect } from 'react';
import { LoginForm } from './components/LoginForm';
import { AdminDashboard } from './components/AdminDashboard';
import { StudentDashboard } from './components/StudentDashboard';
import { AuthState } from './types';

function App() {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    role: null,
    isAuthenticated: false
  });
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Check for existing session
    const savedAuth = localStorage.getItem('authState');
    if (savedAuth) {
      setAuthState(JSON.parse(savedAuth));
    }
  }, []);

  const handleLogin = async (user: any, role: 'staff' | 'student') => {
    setIsLoading(true);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const newAuthState = {
        user,
        role,
        isAuthenticated: true
      };

      setAuthState(newAuthState);
      localStorage.setItem('authState', JSON.stringify(newAuthState));
    } catch (error) {
      console.error('Login error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = () => {
    setAuthState({
      user: null,
      role: null,
      isAuthenticated: false
    });
    localStorage.removeItem('authState');
  };

  if (!authState.isAuthenticated) {
    return <LoginForm onLogin={handleLogin} isLoading={isLoading} />;
  }

  if (authState.role === 'staff') {
    return (
      <AdminDashboard 
        staffName={authState.user.name}
        onLogout={handleLogout}
      />
    );
  }

  return (
    <StudentDashboard 
      studentName={authState.user.name}
      registrationNumber={authState.user.registration_number}
      onLogout={handleLogout}
    />
  );
}

export default App;