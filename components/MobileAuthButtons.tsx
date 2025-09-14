"use client"

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useState, useEffect } from "react";

interface User {
  name: string;
  email: string;
  role?: string;
}

interface MobileAuthButtonsProps {
  onClose: () => void;
}

export default function MobileAuthButtons({ onClose }: MobileAuthButtonsProps) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    const checkAuthStatus = async () => {
      // Check for token in localStorage first
      let token = localStorage.getItem('token');
      
      // If not in localStorage, check cookies
      if (!token) {
        const cookies = document.cookie.split(';');
        const tokenCookie = cookies.find(cookie => cookie.trim().startsWith('token='));
        if (tokenCookie) {
          token = tokenCookie.split('=')[1];
          localStorage.setItem('token', token);
        }
      }
      
      if (token) {
        try {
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
            const userName = localStorage.getItem('userName') || 'ຜູ້ໃຊ້ທົ່ວໄປ';
            const userEmail = localStorage.getItem('userEmail') || 'user@coursehub.com';
            const userRole = localStorage.getItem('userRole') || 'STUDENT';
            setIsLoggedIn(true);
            setUser({ name: userName, email: userEmail, role: userRole });
          }
        } catch (error) {
          localStorage.removeItem('token');
          localStorage.removeItem('userRole');
          localStorage.removeItem('userName');
          localStorage.removeItem('userEmail');
          document.cookie = 'token=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
          setIsLoggedIn(false);
          setUser(null);
        }
      } else {
        setIsLoggedIn(false);
        setUser(null);
      }
      
      setAuthChecked(true);
    };

    checkAuthStatus();
    
    // Listen for auth events
    const handleAuthEvent = () => {
      setTimeout(() => { checkAuthStatus(); }, 200);
    };
    
    window.addEventListener('loginSuccess', handleAuthEvent);
    window.addEventListener('authStateChange', handleAuthEvent);
    window.addEventListener('storage', checkAuthStatus);
    
    return () => {
      window.removeEventListener('loginSuccess', handleAuthEvent);
      window.removeEventListener('authStateChange', handleAuthEvent);
      window.removeEventListener('storage', checkAuthStatus);
    };
  }, []);

  const handleLogout = () => {
    console.log('🚪 MobileAuthButtons: Starting logout process...');
    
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
    
    // Dispatch logout event for other components
    window.dispatchEvent(new Event('authStateChange'));
    
    console.log('✅ MobileAuthButtons: Logout completed, redirecting...');
    
    // Close mobile menu
    onClose();
    
    // Redirect to home page
    window.location.href = '/';
  };

  if (!authChecked) {
    return (
      <div className="grid gap-2 pt-4 border-t">
        <div className="w-full h-10 bg-gray-200 rounded animate-pulse"></div>
        <div className="w-full h-10 bg-gray-200 rounded animate-pulse"></div>
      </div>
    );
  }

  return (
    <>
      {/* Mobile Navigation Menu Items */}
      <nav className="flex flex-col space-y-1">
        {/* ສະແດງເມນູໂປຣໄຟລ໌ສຳລັບ USER/STUDENT */}
        {isLoggedIn && user?.role !== 'ADMIN' && (
          <Link 
            href="/profile" 
            className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100"
            onClick={onClose}
          >
            ໂປຣໄຟລ໌ຂອງຂ້ອຍ
          </Link>
        )}
        
        {/* ສະແດງເມນູ Admin ສຳລັບ ADMIN */}
        {isLoggedIn && user?.role === 'ADMIN' && (
          <Link 
            href="/admin" 
            className="block px-3 py-2 rounded-md text-base font-medium text-gray-700 hover:text-gray-900 hover:bg-gray-100"
            onClick={onClose}
          >
            ຈັດການລະບົບ
          </Link>
        )}
      </nav>

      {/* Mobile Action Buttons */}
      <div className="grid gap-2 pt-4 border-t">
        {isLoggedIn ? (
          <Button 
            variant="outline" 
            className="w-full"
            onClick={handleLogout}
          >
            ອອກຈາກລະບົບ
          </Button>
        ) : (
          <>
            <Link href="/login" onClick={onClose}>
              <Button variant="outline" className="w-full">
                ເຂົ້າສູ່ລະບົບ
              </Button>
            </Link>
            <Link href="/register" onClick={onClose}>
              <Button className="w-full">
                ສະໝັກສະມາຊິກ
              </Button>
            </Link>
          </>
        )}
      </div>
    </>
  );
}
