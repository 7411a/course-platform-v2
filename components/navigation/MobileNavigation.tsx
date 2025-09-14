'use client';

import { useState, useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { Menu, X, GraduationCap, Home, BookOpen, User, ShoppingCart, Settings, LogIn, UserPlus, Search, LogOut } from 'lucide-react';

interface MobileNavigationProps {
  user?: {
    name: string;
    email: string;
    role: string;
  };
  onLogout?: () => void;
}

export default function MobileNavigation({ user, onLogout }: MobileNavigationProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // Check authentication status
    const token = localStorage.getItem('auth_token');
    setIsAuthenticated(!!token || !!user);
  }, [user]);

  const navigationItems = [
    {
      href: '/',
      label: 'ໜ້າຫຼັກ',
      icon: Home,
      color: 'text-blue-600',
      authenticated: false
    },
    {
      href: '/courses',
      label: 'ຄອດສ໌',
      icon: BookOpen,
      color: 'text-green-600',
      authenticated: false
    },
    {
      href: '/shop',
      label: 'ຮ້ານຄ້າ',
      icon: ShoppingCart,
      color: 'text-purple-600',
      authenticated: false
    },
    {
      href: '/dashboard',
      label: 'ແດສບອດ',
      icon: User,
      color: 'text-orange-600',
      authenticated: true
    },
    {
      href: '/my-courses',
      label: 'ຄອດສ໌ຂອງຂ້ອຍ',
      icon: GraduationCap,
      color: 'text-indigo-600',
      authenticated: true
    },
    {
      href: '/orders',
      label: 'ຄຳສັ່ງຊື້',
      icon: ShoppingCart,
      color: 'text-pink-600',
      authenticated: true
    }
  ];

  // Add admin routes
  if (user?.role === 'ADMIN') {
    navigationItems.push({
      href: '/admin/dashboard',
      label: 'ຈັດການລະບົບ',
      icon: Settings,
      color: 'text-red-600',
      authenticated: true
    });
  }

  const authItems = isAuthenticated ? [
    {
      href: '/profile',
      label: 'ໂປຣໄຟລ໌',
      icon: User,
      color: 'text-gray-600'
    },
    {
      href: '/settings',
      label: 'ຕັ້ງຄ່າ',
      icon: Settings,
      color: 'text-gray-600'
    }
  ] : [
    {
      href: '/login',
      label: 'ເຂົ້າສູ່ລະບົບ',
      icon: LogIn,
      color: 'text-blue-600'
    },
    {
      href: '/register',
      label: 'ລົງທະບຽນ',
      icon: UserPlus,
      color: 'text-green-600'
    }
  ];

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    if (onLogout) onLogout();
    setIsAuthenticated(false);
    setIsOpen(false);
    router.push('/');
  };

  const isActivePath = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  const toggleMenu = () => setIsOpen(!isOpen);

  return (
    <>
      {/* Mobile Menu Button */}
      <button
        onClick={toggleMenu}
        className="md:hidden p-2 rounded-lg bg-white/80 backdrop-blur-sm shadow-lg border border-white/20 text-gray-700 hover:text-primary-600 transition-all duration-200"
        aria-label="เปิดเมนู"
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Mobile Navigation Overlay */}
      {isOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={toggleMenu}
          />

          {/* Navigation Panel */}
          <div className="absolute right-0 top-0 h-full w-80 max-w-[85vw] bg-white/95 backdrop-blur-xl shadow-2xl transform transition-transform duration-300">
            {/* Header */}
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center">
                    <GraduationCap className="text-white" size={20} />
                  </div>
                  <div>
                    <h2 className="font-kanit font-semibold text-gray-900">CourseHub Pro</h2>
                    <p className="text-sm text-gray-500">ສູນການຮຽນຮູ້</p>
                  </div>
                </div>
                <button
                  onClick={toggleMenu}
                  className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <X size={20} className="text-gray-500" />
                </button>
              </div>
            </div>

            {/* Navigation Items */}
            <div className="p-6 space-y-2">
              {/* Search */}
              <div className="mb-6">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="text"
                    placeholder="ຄົ້ນຫາຄອດສ໌..."
                    className="w-full pl-10 pr-4 py-3 rounded-xl border border-gray-200 focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-white/80 backdrop-blur-sm"
                  />
                </div>
              </div>

              {/* Main Navigation */}
              <div className="space-y-1">
                <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">ການນຳທາງຫຼັກ</h3>
                {navigationItems
                  .filter(item => !item.authenticated || isAuthenticated)
                  .map((item) => {
                    const Icon = item.icon;
                    const active = isActivePath(item.href);
                    
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={toggleMenu}
                        className={`flex items-center space-x-3 p-3 rounded-xl transition-all duration-200 ${
                          active 
                            ? 'bg-gradient-to-r from-primary-50 to-primary-100 text-primary-700 shadow-sm' 
                            : 'text-gray-700 hover:bg-gray-50'
                        }`}
                      >
                        <Icon 
                          size={20} 
                          className={active ? 'text-primary-600' : item.color}
                        />
                        <span className="font-prompt font-medium">{item.label}</span>
                        {active && (
                          <div className="w-2 h-2 rounded-full bg-primary-500 ml-auto" />
                        )}
                      </Link>
                    );
                  })}
              </div>

              {/* Auth Items */}
              <div className="space-y-1 pt-6 border-t border-gray-100">
                <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">
                  {isAuthenticated ? 'ບັນຊີ' : 'ເຂົ້າສູ່ລະບົບ'}
                </h3>
                {authItems.map((item) => {
                  const Icon = item.icon;
                  const active = isActivePath(item.href);
                  
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={toggleMenu}
                      className={`flex items-center space-x-3 p-3 rounded-xl transition-all duration-200 ${
                        active 
                          ? 'bg-gradient-to-r from-primary-50 to-primary-100 text-primary-700 shadow-sm' 
                          : 'text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <Icon 
                        size={20} 
                        className={active ? 'text-primary-600' : item.color}
                      />
                      <span className="font-prompt font-medium">{item.label}</span>
                    </Link>
                  );
                })}
                
                {isAuthenticated && (
                  <button
                    onClick={handleLogout}
                    className="flex items-center space-x-3 p-3 rounded-xl text-red-600 hover:bg-red-50 transition-all duration-200 w-full text-left"
                  >
                    <LogOut size={20} className="text-red-500" />
                    <span className="font-prompt font-medium">ອອກຈາກລະບົບ</span>
                  </button>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="absolute bottom-0 left-0 right-0 p-6 border-t border-gray-100 bg-gray-50/80">
              <p className="text-xs text-gray-500 text-center">
                © 2024 CourseHub Pro
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
