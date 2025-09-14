"use client"

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { User, Settings } from "lucide-react";
import { useState, useEffect } from "react";

interface User {
  name: string;
  email: string;
  role?: string;
}

export default function AuthButtons() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
  const checkAuthStatus = async () => {
      console.log('🔍 AuthButtons: Starting auth check...');
      
      // Check for token in localStorage first
      let token = localStorage.getItem('token');
      console.log('🔍 AuthButtons: localStorage token:', token);
      
      // If not in localStorage, check cookies
      if (!token) {
        const cookies = document.cookie.split(';');
        const tokenCookie = cookies.find(cookie => cookie.trim().startsWith('token='));
        if (tokenCookie) {
          token = tokenCookie.split('=')[1];
          localStorage.setItem('token', token);
          console.log('🔍 AuthButtons: Found token in cookies:', token);
        }
      }
      
      if (token) {
        console.log('🔍 AuthButtons: Token found, processing...');
        try {
          // Always fetch profile from API
          const headers: Record<string, string> = {};
          if (token) headers['Authorization'] = `Bearer ${token}`;
          const res = await fetch('/api/user/profile', {
            headers,
            credentials: 'include',
            cache: 'no-store'
          });
          if (res.ok) {
            const data = await res.json();
            const apiUser = data?.user || {};
            const name = apiUser.name || 'ຜູ້ໃຊ້ງານ';
            const email = apiUser.email || 'user@example.com';
            const role = apiUser.role || 'STUDENT';
            setIsLoggedIn(true);
            setUser({ name, email, role });
            localStorage.setItem('userRole', role);
            localStorage.setItem('userName', name);
            localStorage.setItem('userEmail', email);
          } else {
            console.log('AuthButtons: profile fetch failed, using stored values');
            const userName = localStorage.getItem('userName') || 'ຜູ້ໃຊ້ທົ່ວໄປ';
            const userEmail = localStorage.getItem('userEmail') || 'user@coursehub.com';
            const userRole = localStorage.getItem('userRole') || 'STUDENT';
            setIsLoggedIn(true);
            setUser({ name: userName, email: userEmail, role: userRole });
          }
          console.log('✅ AuthButtons: User login successful, isLoggedIn should be true');
        } catch (error) {
          console.error('❌ AuthButtons: Error processing token:', error);
          localStorage.removeItem('token');
          localStorage.removeItem('userRole');
          localStorage.removeItem('userName');
          localStorage.removeItem('userEmail');
          document.cookie = 'token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
          setIsLoggedIn(false);
          setUser(null);
        }
      } else {
        console.log('❌ AuthButtons: No token found, user not logged in');
        setIsLoggedIn(false);
        setUser(null);
      }
      
      setAuthChecked(true);
      console.log('🔍 AuthButtons: Auth check completed');
    };

    // Initial check immediately
    checkAuthStatus();
    
    // Force check after small delay
    setTimeout(checkAuthStatus, 500);
    
    // Listen for storage changes
    window.addEventListener('storage', checkAuthStatus);
    
    // Custom event listeners for login success
    const handleLoginSuccess = () => {
      console.log('AuthButtons: Login success event received');
      setTimeout(checkAuthStatus, 200);
    };
    
    const handleAuthStateChange = () => {
      console.log('AuthButtons: Auth state change event received');
      setTimeout(checkAuthStatus, 200);
    };
    
    window.addEventListener('loginSuccess', handleLoginSuccess);
    window.addEventListener('authStateChange', handleAuthStateChange);
    
    // Check every 2 seconds for auth state changes (fallback)
    const authCheckInterval = setInterval(() => {
      console.log('AuthButtons: Interval check...');
      checkAuthStatus();
    }, 2000);
    
    return () => {
      window.removeEventListener('storage', checkAuthStatus);
      window.removeEventListener('loginSuccess', handleLoginSuccess);
      window.removeEventListener('authStateChange', handleAuthStateChange);
      clearInterval(authCheckInterval);
    };
  }, []);

  const handleLogout = () => {
    console.log('🚪 AuthButtons: Starting logout process...');
    
    // Clear localStorage completely
    localStorage.removeItem('token');
    localStorage.removeItem('userRole');
    localStorage.removeItem('userName');
    localStorage.removeItem('userEmail');
    
    // Clear all cookies
    document.cookie = 'token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    document.cookie = 'userRole=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    
    // Update component state
    setIsLoggedIn(false);
    setUser(null);
    setAuthChecked(true);
    
    // Dispatch logout event for other components
    window.dispatchEvent(new Event('authStateChange'));
    
    console.log('✅ AuthButtons: Logout completed, redirecting...');
    
    // Redirect to home page
    window.location.href = '/';
  };

  // Show loading state while checking auth
  if (!authChecked) {
    return (
      <div className="flex items-center space-x-2">
        <div className="w-20 h-9 bg-gray-200 rounded animate-pulse"></div>
        <div className="w-24 h-9 bg-gray-200 rounded animate-pulse"></div>
      </div>
    );
  }

  return (
    <>
      {/* Debug info for development */}
      {process.env.NODE_ENV === 'development' && (
        <span className="text-xs text-gray-500 px-2">
          Auth: {authChecked ? 'checked' : 'checking'} | 
          Login: {isLoggedIn ? 'true' : 'false'} | 
          User: {user?.name || 'none'}
        </span>
      )}
      
      {isLoggedIn ? (
        <>
          {/* ສະແດງເມນູໂປຣໄຟລ໌ສໍາລັບ USER/STUDENT */}
          {user?.role !== 'ADMIN' && (
            <Link href="/profile">
              <Button variant="ghost" size="sm">
                <User className="h-4 w-4 mr-2" />
                ໂປຣໄຟລ໌
              </Button>
            </Link>
          )}
          
          {/* ສະແດງເມນູ Admin ສໍາລັບ ADMIN */}
          {user?.role === 'ADMIN' && (
            <Link href="/admin">
              <Button variant="ghost" size="sm">
                <Settings className="h-4 w-4 mr-2" />
                ຈັດການລະບົບ
              </Button>
            </Link>
          )}
          
          <Button variant="outline" size="sm" onClick={handleLogout}>
            ອອກຈາກລະບົບ
          </Button>
        </>
      ) : (
        <>
          <Link href="/login">
            <Button variant="outline" size="sm">
              ເຂົ້າສູ່ລະບົບ
            </Button>
          </Link>
          <Link href="/register">
            <Button size="sm">
              ສະໝັກສະມາຊິກ
            </Button>
          </Link>
        </>
      )}
    </>
  );
}
