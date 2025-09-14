'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Menu, X, User, ShoppingCart } from 'lucide-react';
import CurrencySelector from '@/components/ui/CurrencySelector';

interface SiteSettings {
  siteName: string;
  logoUrl?: string;
  theme: {
    primaryColor: string;
    secondaryColor: string;
  };
  social: {
    facebook?: string;
    twitter?: string;
    instagram?: string;
  };
}

interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: string;
}

export default function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Load site settings
    const loadSettings = async () => {
      try {
        // Add timestamp to prevent caching
        const response = await fetch('/api/settings?' + new Date().getTime(), {
          cache: 'no-store',
          headers: {
            'Cache-Control': 'no-cache',
            'Pragma': 'no-cache'
          }
        });
        if (response.ok) {
          const data = await response.json();
          setSettings(data);
        }
      } catch (error) {
        console.error('Failed to load settings:', error);
        // Fallback settings
        setSettings({
          siteName: 'Course Platform',
          logoUrl: null,
          theme: {
            primaryColor: '#3B82F6',
            secondaryColor: '#64748B'
          },
          social: {}
        });
      }
    };

    // Load user profile
    const loadUser = async () => {
      try {
        console.log('🔍 Header: Loading user profile...');
        
        // Get token from localStorage
        const token = localStorage.getItem('token');
        console.log('🔑 Header: Token from localStorage:', token ? `Present (${token.length} chars)` : 'Missing');
        
        const headers: any = {
          'Content-Type': 'application/json',
        };
        
        // Add authorization header if token exists
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
        
        const response = await fetch('/api/auth/profile', {
          method: 'GET',
          credentials: 'include', // This ensures cookies are sent
          headers: headers,
        });
        
        console.log('🔍 Header: Profile response status:', response.status);
        
        if (response.ok) {
          const data = await response.json();
          console.log('✅ Header: User profile loaded:', data.name, data.email, data.role);
          setUser(data);
        } else {
          const errorText = await response.text();
          console.log('❌ Header: User not authenticated or profile not found:', errorText);
          setUser(null);
        }
      } catch (error) {
        console.error('❌ Header: Failed to load user profile:', error);
        // User not logged in or error occurred
        setUser(null);
      } finally {
        setIsLoading(false);
      }
    };

    // Listen for auth state changes
    const handleAuthStateChange = () => {
      console.log('🔄 Header: Auth state changed, reloading user...');
      setIsLoading(true);
      // Add small delay to ensure localStorage is updated
      setTimeout(() => {
        loadUser();
      }, 100);
    };

    // Listen for login success event
    const handleLoginSuccess = () => {
      console.log('🔄 Header: Login success event received, reloading user...');
      setIsLoading(true);
      // Add small delay to ensure localStorage is updated
      setTimeout(() => {
        loadUser();
      }, 100);
    };

    // Listen for settings changes
    const handleSettingsChange = () => {
      console.log('Settings changed, reloading settings...');
      loadSettings();
    };

    loadSettings();
    loadUser();

    // Add event listeners
    window.addEventListener('authStateChange', handleAuthStateChange);
    window.addEventListener('loginSuccess', handleLoginSuccess);
    window.addEventListener('settingsChange', handleSettingsChange);
    
    // Cleanup event listeners
    return () => {
      window.removeEventListener('authStateChange', handleAuthStateChange);
      window.removeEventListener('loginSuccess', handleLoginSuccess);
      window.removeEventListener('settingsChange', handleSettingsChange);
    };
  }, []);

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const handleLogout = async () => {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
      
      if (response.ok) {
        // Clear localStorage
        localStorage.removeItem('token');
        localStorage.removeItem('userRole');
        localStorage.removeItem('userName');
        localStorage.removeItem('userEmail');
        localStorage.removeItem('userId');
        
        setUser(null);
        
        // Trigger auth state change event
        if (typeof window !== 'undefined') {
          const event = new CustomEvent('authStateChange');
          window.dispatchEvent(event);
        }
        
        window.location.href = '/';
      }
    } catch (error) {
      console.error('Logout error:', error);
      // Even if API fails, clear local state
      localStorage.removeItem('token');
      localStorage.removeItem('userRole');
      localStorage.removeItem('userName');
      localStorage.removeItem('userEmail');
      localStorage.removeItem('userId');
      
      setUser(null);
      window.location.href = '/';
    }
  };

  if (isLoading) {
    return (
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="h-8 w-32 bg-gray-200 rounded animate-pulse"></div>
            </div>
            <div className="hidden md:flex items-center space-x-4">
              <div className="h-8 w-16 bg-gray-200 rounded animate-pulse"></div>
              <div className="h-8 w-16 bg-gray-200 rounded animate-pulse"></div>
            </div>
          </div>
        </div>
      </header>
    );
  }

  return (
    <header className="bg-white shadow-sm border-b">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link href="/" className="flex items-center space-x-2">
              {settings?.logoUrl && (
                <img 
                  src={settings.logoUrl.startsWith('/api') ? settings.logoUrl : `/api${settings.logoUrl}`} 
                  alt={settings.siteName || 'Course Platform'} 
                  className="h-8 w-8 object-contain"
                />
              )}
              <span className="text-xl font-bold text-gray-900">
                {settings?.siteName || 'Course Platform'}
              </span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center space-x-8">
            <Link href="/courses" className="text-gray-600 hover:text-gray-900 font-medium">
              ຄອດສ໌
            </Link>
            <Link href="/shop" className="text-gray-600 hover:text-gray-900 font-medium flex items-center gap-2">
              <ShoppingCart className="h-4 w-4" />
              ຮ້ານຄ້າ
            </Link>
            <CurrencySelector />
          </nav>

          {/* Desktop Auth/Profile */}
          <div className="hidden md:flex items-center space-x-4">
            {isLoading ? (
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                <span className="text-sm text-gray-600">ກຳລັງໂຫລດ...</span>
              </div>
            ) : user ? (
              <div className="flex items-center space-x-4">
                <Link 
                  href="/profile" 
                  className="flex items-center space-x-2 text-gray-600 hover:text-gray-900 bg-gray-100 hover:bg-gray-200 px-3 py-2 rounded-md transition-colors"
                  title="ໂປຣໄຟລ໌"
                >
                  <User className="h-4 w-4" />
                  <span className="text-sm font-medium">ໂປຣໄຟລ໌</span>
                </Link>
                <span className="text-sm text-gray-600">ສະບາຍດີ, {user.name}</span>
                {user.role === 'ADMIN' && (
                  <Link 
                    href="/admin"
                    className="bg-red-600 text-white px-3 py-2 rounded-md text-sm font-medium hover:bg-red-700"
                  >
                    ແອດມິນ
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="text-gray-600 hover:text-gray-900 text-sm font-medium hover:bg-gray-100 px-3 py-2 rounded-md transition-colors"
                >
                  ອອກຈາກລະບົບ
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <Link 
                  href="/login"
                  className="text-gray-600 hover:text-gray-900 font-medium"
                >
                  ເຂົ້າສູ່ລະບົບ
                </Link>
                <Link 
                  href="/register"
                  className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700"
                >
                  ລົງທະບຽນ
                </Link>
              </div>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden">
            <button
              onClick={toggleMenu}
              className="text-gray-600 hover:text-gray-900 focus:outline-none focus:text-gray-900"
            >
              {isMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMenuOpen && (
          <div className="md:hidden">
            <div className="px-2 pt-2 pb-3 space-y-1 sm:px-3 border-t">
              <Link
                href="/courses"
                className="block px-3 py-2 text-base font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-md"
                onClick={() => setIsMenuOpen(false)}
              >
                ຄອດສ໌
              </Link>
              <Link
                href="/shop"
                className="block px-3 py-2 text-base font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-md"
                onClick={() => setIsMenuOpen(false)}
              >
                ຮ້ານຄ້າ
              </Link>
              
              {/* Currency Selector for Mobile */}
              <div className="px-3 py-2">
                <div className="text-sm text-gray-500 mb-2">ສະກຸນເງິນ:</div>
                <CurrencySelector />
              </div>
              
              <div className="border-t pt-3 mt-3">
                {isLoading ? (
                  <div className="px-3 py-2 flex items-center space-x-2">
                    <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-sm text-gray-600">ກຳລັງໂຫລດ...</span>
                  </div>
                ) : user ? (
                  <div>
                    <div className="px-3 py-2 text-base font-medium text-gray-900">
                      ສະບາຍດີ, {user.name}
                    </div>
                    <Link
                      href="/profile"
                      className="flex items-center space-x-2 px-3 py-2 text-base font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-md"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      <User className="h-4 w-4" />
                      <span>ໂປຣໄຟລ໌ຜູ້ໃຊ້</span>
                    </Link>
                    {user.role === 'ADMIN' && (
                      <Link
                        href="/admin"
                        className="block px-3 py-2 text-base font-medium text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md"
                        onClick={() => setIsMenuOpen(false)}
                      >
                        ແອດມິນ
                      </Link>
                    )}
                    <button
                      onClick={() => {
                        setIsMenuOpen(false);
                        handleLogout();
                      }}
                      className="block w-full text-left px-3 py-2 text-base font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-md"
                    >
                      ອອກຈາກລະບົບ
                    </button>
                  </div>
                ) : (
                  <div>
                    <Link
                      href="/login"
                      className="block px-3 py-2 text-base font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-md"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      ເຂົ້າສູ່ລະບົບ
                    </Link>
                    <Link
                      href="/register"
                      className="block px-3 py-2 text-base font-medium bg-blue-600 text-white hover:bg-blue-700 rounded-md mt-2"
                      onClick={() => setIsMenuOpen(false)}
                    >
                      ລົງທະບຽນ
                    </Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
