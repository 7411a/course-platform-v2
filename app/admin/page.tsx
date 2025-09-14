'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Users, 
  BookOpen, 
  DollarSign, 
  TrendingUp,
  Calendar,
  BarChart3,
  PieChart,
  Activity,
  Settings,
  UserCheck,
  ShoppingBag,
  Award,
  AlertCircle,
  Plus
} from 'lucide-react';

interface AdminStats {
  totalUsers: number;
  totalCourses: number;
  totalRevenue: number;
  totalOrders: number;
  activeUsers: number;
  completionRate: number;
  newUsers?: {
    current: number;
    previous: number;
    growth: number;
  };
  orders?: {
    current: number;
    previous: number;
    growth: number;
  };
  revenue?: {
    current: number;
    previous: number;
    growth: number;
  };
}

interface RecentActivity {
  id: number;
  type: 'user_registration' | 'course_purchase' | 'course_completion' | 'new_course';
  description: string;
  time: string;
  user?: string;
}

export default function AdminPage() {
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    totalCourses: 0,
    totalRevenue: 0,
    totalOrders: 0,
    activeUsers: 0,
    completionRate: 0
  });

  const [recentActivities, setRecentActivities] = useState<RecentActivity[]>([]);
  const [isLoading, setIsLoading] = useState(false); // เปลี่ยนจาก true เป็น false
  const [userName, setUserName] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    console.log('Mounting admin component...');
    setMounted(true);
    
    // Get user name from localStorage immediately
    const storedUserName = localStorage.getItem('userName');
    console.log('Stored user name:', storedUserName);
    if (storedUserName) {
      setUserName(storedUserName);
    }
    
    // Start fetching data but don't block UI
    fetchAdminData();
  }, []);

  const fetchAdminData = async () => {
    console.log('fetchAdminData called - mounted:', mounted);
    
    try {
      console.log('Fetching admin data in background...');
      // Don't set loading true - let UI show while fetching
      const token = localStorage.getItem('token');
      console.log('Token from localStorage:', token ? 'Found' : 'Not found');
      
      // If no token, don't redirect immediately - let user see the page first
      if (!token) {
        console.warn('No authentication token found');
        // Set empty stats instead of redirecting
        setStats({
          totalUsers: 0,
          totalCourses: 0,
          totalRevenue: 0,
          totalOrders: 0,
          activeUsers: 0,
          completionRate: 0,
          newUsers: { current: 0, previous: 0, growth: 0 },
          orders: { current: 0, previous: 0, growth: 0 },
          revenue: { current: 0, previous: 0, growth: 0 }
        });
        return;
      }
      
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      };

      console.log('Fetching admin data with token:', token.substring(0, 20) + '...');

      // Add timeout to prevent infinite loading
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

      const response = await fetch('/api/admin/dashboard', { 
        method: 'GET',
        headers,
        credentials: 'include',
        signal: controller.signal
      });
      
      clearTimeout(timeoutId);

      console.log('Response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('Dashboard data received - users:', data.stats?.totalUsers, 'courses:', data.stats?.totalCourses);
        
        setStats({
          totalUsers: data.stats?.totalUsers || 0,
          totalCourses: data.stats?.totalCourses || 0,
          totalRevenue: data.stats?.totalRevenue || 0,
          totalOrders: data.stats?.totalOrders || 0,
          activeUsers: data.stats?.totalUsers || 0, // Use totalUsers as active users
          completionRate: 0, // No completion rate data available
          newUsers: data.stats?.newUsers,
          orders: data.stats?.orders,
          revenue: data.stats?.revenue
        });

        // Clear recent activities for now - will be empty until we implement activity tracking
      } else {
        const errorText = await response.text();
        console.error('Failed to fetch admin data:', response.status, errorText);
        // Set empty data
        setStats({
          totalUsers: 0,
          totalCourses: 0,
          totalRevenue: 0,
          totalOrders: 0,
          activeUsers: 0,
          completionRate: 0,
          newUsers: undefined,
          orders: undefined,
          revenue: undefined
        });
        setRecentActivities([]);
      }
    } catch (error) {
      console.error('Error fetching admin data:', error);
      // Set empty data when there's an error but don't block UI
      setStats({
        totalUsers: 0,
        totalCourses: 0,
        totalRevenue: 0,
        totalOrders: 0,
        activeUsers: 0,
        completionRate: 0,
        newUsers: { current: 0, previous: 0, growth: 0 },
        orders: { current: 0, previous: 0, growth: 0 },
        revenue: { current: 0, previous: 0, growth: 0 }
      });
      setRecentActivities([]);
    }
    // Remove finally block - don't set isLoading to false since we never set it to true
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('lo-LA').format(amount) + ' ₭';
  };

  const formatGrowth = (growth?: number) => {
    if (growth === undefined || growth === null) return '';
    const sign = growth >= 0 ? '+' : '';
    return `${sign}${growth}% ຈາກເດືອນກ່ອນ`;
  };

  const getGrowthColor = (growth?: number) => {
    if (growth === undefined || growth === null) return '';
    return growth >= 0 ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400';
  };

  // Show loading only if not mounted yet
  if (!mounted) {
    console.log('Admin page - mounted:', mounted);
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">ກຳລັງໂຫຼດຂໍ້ມູນ...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              ແຜງຄວບຄຸມແອດມິນ
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              ຈັດການລະບົບ ແລະ ຕິດຕາມສະຖິຕິ
            </p>
          </div>
          
          <div className="flex flex-wrap gap-2">
            <Link
              href="/admin/courses/new"
              className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 text-sm"
            >
              <Plus className="w-4 h-4" />
              ເພີ່ມຄອດສ໌
            </Link>
            <Link
              href="/admin/users"
              className="bg-green-600 hover:bg-green-700 text-white px-3 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 text-sm"
            >
              <Users className="w-4 h-4" />
              ຜູ້ໃຊ້
            </Link>
            <Link
              href="/admin/content"
              className="bg-purple-600 hover:bg-purple-700 text-white px-3 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 text-sm"
            >
              <Settings className="w-4 h-4" />
              ຕັ້ງຄ່າ
            </Link>
          </div>
        </div>

        {/* Navigation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
          <Link
            href="/admin/courses"
            className="group bg-gradient-to-br from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white p-6 rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200"
          >
            <div className="flex items-center justify-between mb-4">
              <BookOpen className="w-10 h-10 group-hover:scale-110 transition-transform" />
              <span className="text-3xl font-bold">{stats.totalCourses}</span>
            </div>
            <h3 className="text-xl font-semibold mb-2">ຈັດການຄອດສ໌</h3>
            <p className="text-blue-100 text-sm">ສ້າງ, ແກ້ໄຂ ແລະ ຈັດການຄອດສ໌ທັງໝົດ</p>
          </Link>

          <Link
            href="/admin/users"
            className="group bg-gradient-to-br from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 text-white p-6 rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200"
          >
            <div className="flex items-center justify-between mb-4">
              <Users className="w-10 h-10 group-hover:scale-110 transition-transform" />
              <span className="text-3xl font-bold">{stats.totalUsers}</span>
            </div>
            <h3 className="text-xl font-semibold mb-2">ຈັດການຜູ້ໃຊ້</h3>
            <p className="text-green-100 text-sm">ຄຸ້ມຄອງບັນຊີຜູ້ໃຊ້ງານທັງໝົດ</p>
          </Link>

          <Link
            href="/admin/products"
            className="group bg-gradient-to-br from-purple-500 to-purple-600 hover:from-purple-600 hover:to-purple-700 text-white p-6 rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200"
          >
            <div className="flex items-center justify-between mb-4">
              <ShoppingBag className="w-10 h-10 group-hover:scale-110 transition-transform" />
              <span className="text-3xl font-bold">📦</span>
            </div>
            <h3 className="text-xl font-semibold mb-2">ຈັດການສິນຄ້າ</h3>
            <p className="text-purple-100 text-sm">ເພີ່ມ ແລະ ຈັດການສິນຄ້າ</p>
          </Link>

          <Link
            href="/admin/orders"
            className="group bg-gradient-to-br from-orange-500 to-orange-600 hover:from-orange-600 hover:to-orange-700 text-white p-6 rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200"
          >
            <div className="flex items-center justify-between mb-4">
              <DollarSign className="w-10 h-10 group-hover:scale-110 transition-transform" />
              <span className="text-3xl font-bold">{stats.totalOrders}</span>
            </div>
            <h3 className="text-xl font-semibold mb-2">ຄຳສັ່ງຊື້</h3>
            <p className="text-orange-100 text-sm">ຕິດຕາມຄຳສັ່ງຊື້ທັງໝົດ</p>
          </Link>

          <Link
            href="/admin/analytics"
            className="group bg-gradient-to-br from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white p-6 rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200"
          >
            <div className="flex items-center justify-between mb-4">
              <BarChart3 className="w-10 h-10 group-hover:scale-110 transition-transform" />
              <span className="text-3xl font-bold">📊</span>
            </div>
            <h3 className="text-xl font-semibold mb-2">ບົດລາຍງານ</h3>
            <p className="text-indigo-100 text-sm">ສະຖິຕິ ແລະ ການວິເຄາະ</p>
          </Link>

          <Link
            href="/admin/content"
            className="group bg-gradient-to-br from-pink-500 to-pink-600 hover:from-pink-600 hover:to-pink-700 text-white p-6 rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200"
          >
            <div className="flex items-center justify-between mb-4">
              <Settings className="w-10 h-10 group-hover:scale-110 transition-transform" />
              <span className="text-3xl font-bold">⚙️</span>
            </div>
            <h3 className="text-xl font-semibold mb-2">ຕັ້ງຄ່າເວັບໄຊ</h3>
            <p className="text-pink-100 text-sm">ປັບແຕ່ງໂລໂກ້, ສີ, ເນື້ອຫາ</p>
          </Link>

          <Link
            href="/admin/payment-settings"
            className="group bg-gradient-to-br from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white p-6 rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200"
          >
            <div className="flex items-center justify-between mb-4">
              <DollarSign className="w-10 h-10 group-hover:scale-110 transition-transform" />
              <span className="text-3xl font-bold">💳</span>
            </div>
            <h3 className="text-xl font-semibold mb-2">ຕັ້ງຄ່າວິທີການຊຳລະ</h3>
            <p className="text-teal-100 text-sm">ຈັດການວິທີການຊຳລະເງິນ</p>
          </Link>

          <Link
            href="/admin/payments"
            className="group bg-gradient-to-br from-emerald-500 to-emerald-600 hover:from-emerald-600 hover:to-emerald-700 text-white p-6 rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200"
          >
            <div className="flex items-center justify-between mb-4">
              <DollarSign className="w-10 h-10 group-hover:scale-110 transition-transform" />
              <span className="text-3xl font-bold">✅</span>
            </div>
            <h3 className="text-xl font-semibold mb-2">ອະນຸມັດການຊຳລະ</h3>
            <p className="text-emerald-100 text-sm">ອະນຸມັດສລິບການຊຳລະ</p>
          </Link>

          <Link
            href="/admin/notifications"
            className="group bg-gradient-to-br from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-white p-6 rounded-xl shadow-lg transform hover:scale-105 transition-all duration-200"
          >
            <div className="flex items-center justify-between mb-4">
              <AlertCircle className="w-10 h-10 group-hover:scale-110 transition-transform" />
              <span className="text-3xl font-bold">🔔</span>
            </div>
            <h3 className="text-xl font-semibold mb-2">ການແຈ້ງເຕືອນ</h3>
            <p className="text-yellow-100 text-sm">ສົ່ງຂໍ້ຄວາມຫາຜູ້ໃຊ້</p>
          </Link>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">ຜູ້ໃຊ້ທັງໝົດ</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalUsers.toLocaleString()}</p>
                {stats.newUsers && (
                  <p className={`text-sm ${getGrowthColor(stats.newUsers.growth)}`}>
                    {formatGrowth(stats.newUsers.growth)}
                  </p>
                )}
              </div>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">ຄອດສ໌ທັງໝົດ</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalCourses}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">ລາຍຮັບທັງໝົດ</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(stats.totalRevenue)}</p>
                {stats.revenue && (
                  <p className={`text-sm ${getGrowthColor(stats.revenue.growth)}`}>
                    {formatGrowth(stats.revenue.growth)}
                  </p>
                )}
              </div>
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">ຄຳສັ່ງຊື້ທັງໝົດ</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalOrders.toLocaleString()}</p>
                {stats.orders && (
                  <p className={`text-sm ${getGrowthColor(stats.orders.growth)}`}>
                    {formatGrowth(stats.orders.growth)}
                  </p>
                )}
              </div>
              <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900 rounded-lg flex items-center justify-center">
                <ShoppingBag className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Additional Stats */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm">
            <div className="p-6 border-b border-gray-200 dark:border-gray-700">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                ສະຖິຕິເພີ່ມເຕີມ
              </h2>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">ຜູ້ໃຊ້ທີ່ມີການເຄື່ອນໄຫວ</span>
                <span className="font-bold text-gray-900 dark:text-white">{stats.activeUsers.toLocaleString()}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">ອັດຕາຮຽນຈົບ</span>
                <span className="font-bold text-green-600 dark:text-green-400">{stats.completionRate}%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600 dark:text-gray-400">ຄ່າເຉລີ່ຍຕໍ່ຄຳສັ່ງ</span>
                <span className="font-bold text-gray-900 dark:text-white">
                  {stats.totalOrders > 0 ? formatCurrency(Math.round(stats.totalRevenue / stats.totalOrders)) : '0 ₭'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
