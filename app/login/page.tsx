'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Eye, EyeOff, Mail, Lock, ArrowRight, BookOpen } from 'lucide-react';
import { usePopup } from '@/hooks/usePopup';

export default function LoginPage() {
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const popup = usePopup();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      // Try real login API
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          rememberMe
        })
      });

      const data = await response.json();

      if (response.ok) {
        // Store authentication data
        localStorage.setItem('token', data.token);
        localStorage.setItem('userRole', data.user.role);
        localStorage.setItem('userName', data.user.name);
        localStorage.setItem('userEmail', data.user.email);
        localStorage.setItem('userId', data.user.id);
        
        console.log('✅ Login successful for user:', data.user.name);
        console.log('👤 User role:', data.user.role);
        console.log('🔄 Redirect URL:', data.redirectTo);
        
        // Show success notification
        if (data.notification) {
          popup.success(data.notification.title, data.notification.message);
        } else {
          popup.loginSuccess(data.user.name);
        }
        
        // Trigger auth state change event
        if (typeof window !== 'undefined') {
          const authEvent = new CustomEvent('authStateChange');
          const loginEvent = new CustomEvent('loginSuccess');
          window.dispatchEvent(authEvent);
          window.dispatchEvent(loginEvent);
        }
        
        // Redirect based on user role
        setTimeout(() => {
          if (data.redirectTo) {
            window.location.href = data.redirectTo;
          } else {
            const userRole = data.user.role.toLowerCase();
            if (userRole === 'admin') {
              window.location.href = '/admin';
            } else {
              window.location.href = '/dashboard';
            }
          }
        }, 1000); // Reduced delay for faster redirect
        
      } else {
        // Show error notification
        if (data.notification) {
          if (data.notification.persistent) {
            popup.persistent(
              data.notification.title,
              data.notification.message,
              data.notification.type,
              data.notification.action?.onClick === 'reload' ? {
                label: data.notification.action.label,
                onClick: () => window.location.reload()
              } : undefined
            );
          } else {
            popup.error(data.notification.title, data.notification.message);
          }
        } else {
          popup.loginError(data.error || 'ການເຂົ້າສູ່ລະບົບລົ້ມເຫຼວ');
        }
      }
    } catch (error) {
      console.error('Login error:', error);
      popup.connectionError();
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8">
        {/* Logo and Header */}
        <div className="text-center">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center">
              <BookOpen className="w-8 h-8 text-white" />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
            ເຂົ້າສູ່ລະບົບ
          </h2>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            ຍິນດີຕ້ອນຮັບກັບຄືນສູ່ CourseHub Pro
          </p>
        </div>

        {/* Login Form */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                ອີເມວ
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="ໃສ່ອີເມວຂອງທ່ານ"
                />
              </div>
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                ລະຫັດຜ່ານ
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  className="w-full pl-10 pr-12 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="ໃສ່ລະຫັດຜ່ານຂອງທ່ານ"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Remember Me and Forgot Password */}
            <div className="flex items-center justify-between">
              <div className="flex items-center">
                <input
                  id="remember-me"
                  name="remember-me"
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                />
                <label htmlFor="remember-me" className="ml-2 text-sm text-gray-600 dark:text-gray-400">
                  ຈື່ຂ້ອຍໄວ້
                </label>
              </div>
              <Link 
                href="/forgot-password" 
                className="text-sm text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
              >
                ລືມລະຫັດຜ່ານ?
              </Link>
            </div>

            {/* Login Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ກຳລັງເຂົ້າສູ່ລະບົບ...
                </>
              ) : (
                <>
                  ເຂົ້າສູ່ລະບົບ
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          {/* Divider */}
          <div className="mt-6">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-300 dark:border-gray-600" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400">ຫຼື</span>
              </div>
            </div>
          </div>

          {/* Social Login */}
          <div className="mt-6 grid grid-cols-2 gap-3">
            <button
              type="button"
              className="w-full inline-flex justify-center py-2 px-4 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm bg-white dark:bg-gray-700 text-sm font-medium text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
            >
              <span className="text-lg">📘</span>
              <span className="ml-2">Facebook</span>
            </button>
            <button
              type="button"
              className="w-full inline-flex justify-center py-2 px-4 border border-gray-300 dark:border-gray-600 rounded-lg shadow-sm bg-white dark:bg-gray-700 text-sm font-medium text-gray-500 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-600 transition-colors"
            >
              <span className="text-lg">🔍</span>
              <span className="ml-2">Google</span>
            </button>
          </div>

          {/* Sign Up Link */}
          <div className="mt-6 text-center">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              ຍັງບໍ່ມີບັນຊີ?{' '}
              <Link 
                href="/register" 
                className="font-medium text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
              >
                ລົງທະບຽນດຽວນີ້
              </Link>
            </p>
          </div>
        </div>

        {/* Demo Accounts */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
            🔑 ບັນຊີທົດລອງ (ກົດເພື່ອເຮັດການ login):
          </h4>
          <div className="space-y-2">
            <button
              type="button"
              onClick={() => {
                setFormData({ email: 'johnnckr@gmail.com', password: '97959398@Johnny' });
              }}
              className="w-full text-left p-2 rounded bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/30 transition-colors"
            >
              <div className="text-sm text-red-700 dark:text-red-300">
                ⚙️ <strong>ແອດມິນ</strong>: johnnckr@gmail.com / 97959398@Johnny
              </div>
              <div className="text-xs text-red-600 dark:text-red-400">
                → ຈະເດ້ງໄປໜ້າຈັດການລະບົບ (/admin)
              </div>
            </button>
            <div className="w-full p-2 rounded bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-400">
              <div className="text-sm text-blue-700 dark:text-blue-300">
                👨‍🎓 <strong>ນັກຮຽນ</strong>: ສາມາດລົງທະບຽນບັນຊີໃໝ່ໄດ້
              </div>
              <div className="text-xs text-blue-600 dark:text-blue-400">
                → ກົດ "ລົງທະບຽນດຽວນີ້" ເພື່ອສ້າງບັນຊີນັກຮຽນ
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
