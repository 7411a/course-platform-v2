'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Users, 
  BookOpen, 
  ShoppingBag, 
  ShoppingCart, 
  BarChart3, 
  Settings, 
  Bell,
  Menu,
  X,
  LogOut,
  Home,
  CheckCircle,
  Database
} from 'lucide-react';

interface AdminLayoutProps {
  children: React.ReactNode;
}

const navigation = [
  { name: 'Dashboard', href: '/admin/dashboard', icon: Home },
  { name: 'ຜູ້ໃຊ້ງານ', href: '/admin/users', icon: Users },
  { name: 'ຄອຣສຮຽນ', href: '/admin/courses', icon: BookOpen },
  { name: 'ສິນຄ້າ', href: '/admin/products', icon: ShoppingBag },
  { name: 'ຄຳສັ່ງຊື້', href: '/admin/orders', icon: ShoppingCart },
  { name: 'ກວດສອບການຊຳລະເງິນ', href: '/admin/payment-verification', icon: CheckCircle },
  { name: 'ວິເຄາະ', href: '/admin/analytics', icon: BarChart3 },
  { name: 'ການແຈ້ງເຕືອນ', href: '/admin/notifications', icon: Bell },
  { name: 'ສຳຮອງຂໍ້ມູນ', href: '/admin/backup', icon: Database },
  { name: 'ຕັ້ງຄ່າ', href: '/admin/settings', icon: Settings },
];

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={() => setSidebarOpen(false)} />
        </div>
      )}

      {/* Sidebar */}
      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-white shadow-lg transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} transition-transform duration-300 ease-in-out lg:translate-x-0 lg:static lg:inset-0`}>
        <div className="flex h-16 items-center justify-between px-6 border-b">
          <h1 className="text-xl font-bold text-gray-900">Admin Panel</h1>
          <button
            className="lg:hidden"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        <nav className="mt-6 px-3">
          <div className="space-y-1">
            {navigation.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  <item.icon className="mr-3 h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
          </div>

          <div className="mt-6 pt-6 border-t">
            <Link
              href="/"
              className="flex items-center px-3 py-2 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-100"
            >
              <Home className="mr-3 h-5 w-5" />
              ກັບສູ່ເວັບໄຊທ໌
            </Link>
            <button className="flex items-center w-full px-3 py-2 rounded-lg text-sm font-medium text-red-600 hover:bg-red-50 mt-1">
              <LogOut className="mr-3 h-5 w-5" />
              ອອກຈາກລະບົບ
            </button>
          </div>
        </nav>
      </div>

      {/* Main content */}
      <div className="lg:pl-64">
        {/* Top bar */}
        <div className="flex h-16 items-center justify-between border-b bg-white px-6">
          <button
            className="lg:hidden"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>
          
          <div className="flex items-center space-x-4">
            <span className="text-sm text-gray-500">ຍິນດີຕ້ອນຮັບ, Admin</span>
          </div>
        </div>

        {/* Page content */}
        <main className="p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
