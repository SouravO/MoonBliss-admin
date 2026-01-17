'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useRouter } from 'next/navigation';

// Define the shape of our auth context
interface AuthContextType {
  isLoggedIn: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  shiprocketCredentials: {
    email: string | null;
    password: string | null;
  };
}

// Create the context with a default undefined value
const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Provider component
export function AuthProvider({ children }: { children: ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [shiprocketCredentials, setShiprocketCredentials] = useState({
    email: null,
    password: null
  });

  const router = useRouter();

  // Check if user is logged in on initial load
  useEffect(() => {
    const storedLoginStatus = localStorage.getItem('isLoggedIn');
    const email = localStorage.getItem('shiprocketEmail');
    const password = localStorage.getItem('shiprocketPassword');
    const token = localStorage.getItem('shiprocketToken');

    if (storedLoginStatus === 'true' && email && password && token) {
      setIsLoggedIn(true);
      setShiprocketCredentials({
        email,
        password
      });
    }
  }, []);

  const login = async (email: string, password: string) => {
    try {
      console.log('Attempting to login with email:', email); // Debug log

      // Call ShipRocket API to authenticate and get JWT token
      const response = await fetch('https://apiv2.shiprocket.in/v1/external/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
        }),
      });

      console.log('Login response status:', response.status); // Debug log

      if (!response.ok) {
        const errorText = await response.text(); // Get error response text
        console.error('Login API error response:', errorText); // Debug log
        throw new Error(`Authentication failed: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log('Login response data:', data); // Debug log

      // Extract token from response
      const token = data.token;

      if (!token) {
        console.error('No token in response:', data); // Debug log
        throw new Error('No token received from ShipRocket API. Response: ' + JSON.stringify(data));
      }

      // Store credentials and token in localStorage
      localStorage.setItem('shiprocketEmail', email);
      localStorage.setItem('shiprocketPassword', password);
      localStorage.setItem('shiprocketToken', token);
      localStorage.setItem('isLoggedIn', 'true');

      setShiprocketCredentials({
        email,
        password
      });

      setIsLoggedIn(true);
      router.push('/'); // Redirect to dashboard after login
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      // Get the JWT token from localStorage
      const token = localStorage.getItem('shiprocketToken');

      if (token) {
        // Call ShipRocket logout API to invalidate the token
        await fetch('https://apiv2.shiprocket.in/v1/external/auth/logout', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          }
        });
      }
    } catch (error) {
      console.error('Logout API error:', error);
      // Even if the API call fails, we should still clear local storage
    } finally {
      // Clear credentials from localStorage regardless of API response
      localStorage.removeItem('shiprocketEmail');
      localStorage.removeItem('shiprocketPassword');
      localStorage.removeItem('shiprocketToken');
      localStorage.removeItem('isLoggedIn');

      setShiprocketCredentials({
        email: null,
        password: null
      });

      setIsLoggedIn(false);
      router.push('/login'); // Redirect to login page after logout
    }
  };

  const value = {
    isLoggedIn,
    login,
    logout,
    shiprocketCredentials
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

// Custom hook to use the auth context
export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}