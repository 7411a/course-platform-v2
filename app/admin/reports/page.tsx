'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  BarChart, 
  LineChart, 
  TrendingUp, 
  TrendingDown,
  Users, 
  BookOpen, 
  DollarSign, 
  Calendar,
  Download,
  Filter,
  RefreshCw,
  Eye,
  Target,
  Activity,
  Award,
  Clock
} from 'lucide-react';

interface ReportData {
  overview: {
    totalRevenue: number;
    totalUsers: number;
    totalCourses: number;
    totalOrders: number;
    revenueGrowth: number;
    userGrowth: number;
    courseGrowth: number;
    orderGrowth: number;
  };
  monthlyRevenue: Array<{
    month: string;
    revenue: number;
    orders: number;
  }>;
  topCourses: Array<{
    id: string;
    title: string;
    enrollments: number;
    revenue: number;
    rating: number;
  }>;
  userStats: Array<{
    month: string;
    newUsers: number;
    activeUsers: number;
  }>;
  recentActivity: Array<{
    id: string;
    type: 'enrollment' | 'payment' | 'completion' | 'review';
    user: string;
    course: string;
    amount?: number;
    rating?: number;
    timestamp: string;
  }>;
}

export default function AdminReportsPage() {
  const [reportData, setReportData] = useState<ReportData>({
    overview: {
      totalRevenue: 0,
      totalUsers: 0,
      totalCourses: 0,
      totalOrders: 0,
      revenueGrowth: 0,
      userGrowth: 0,
      courseGrowth: 0,
      orderGrowth: 0
    },
    monthlyRevenue: [],
    topCourses: [],
    userStats: [],
    recentActivity: []
  });

  const [selectedPeriod, setSelectedPeriod] = useState('thisMonth');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    // Simulate data refresh
    await new Promise(resolve => setTimeout(resolve, 1000));
    setIsRefreshing(false);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('lo-LA').format(amount) + ' ກີບ';
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'payment':
        return <DollarSign className="w-4 h-4 text-green-600" />;
      case 'enrollment':
        return <BookOpen className="w-4 h-4 text-blue-600" />;
      case 'completion':
        return <Award className="w-4 h-4 text-purple-600" />;
      case 'review':
        return <Target className="w-4 h-4 text-orange-600" />;
      default:
        return <Activity className="w-4 h-4 text-gray-600" />;
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'payment':
        return 'bg-green-100 dark:bg-green-900';
      case 'enrollment':
        return 'bg-blue-100 dark:bg-blue-900';
      case 'completion':
        return 'bg-purple-100 dark:bg-purple-900';
      case 'review':
        return 'bg-orange-100 dark:bg-orange-900';
      default:
        return 'bg-gray-100 dark:bg-gray-900';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              ລາຍງານ ແລະ ສະຖິຕິ
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              ຂໍ້ມູນສະຖິຕິ ແລະ ລາຍງານການດຳເນີນງານ
            </p>
          </div>
          
          <div className="flex gap-3">
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value)}
              className="px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
            >
              <option value="thisWeek">ອາທິດນີ້</option>
              <option value="thisMonth">ເດືອນນີ້</option>
              <option value="thisYear">ປີນີ້</option>
              <option value="custom">ກຳນົດເອງ</option>
            </select>
            
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              ອັບເດດ
            </button>
            
            <button className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2">
              <Download className="w-4 h-4" />
              ດາວໂຫຼດ
            </button>
            
            <Link
              href="/admin"
              className="bg-gray-600 hover:bg-gray-700 text-white px-4 py-2 rounded-lg font-medium transition-colors"
            >
              ກັບໄປແດຊບອດ
            </Link>
          </div>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-green-100 dark:bg-green-900 rounded-lg">
                <DollarSign className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
                <TrendingUp className="w-4 h-4" />
                <span className="text-sm font-medium">+{reportData.overview.revenueGrowth}%</span>
              </div>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
              {formatCurrency(reportData.overview.totalRevenue)}
            </h3>
            <p className="text-gray-600 dark:text-gray-400">ລາຍຮັບລວມ</p>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-blue-100 dark:bg-blue-900 rounded-lg">
                <Users className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
                <TrendingUp className="w-4 h-4" />
                <span className="text-sm font-medium">+{reportData.overview.userGrowth}%</span>
              </div>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
              {reportData.overview.totalUsers.toLocaleString()}
            </h3>
            <p className="text-gray-600 dark:text-gray-400">ຜູ້ໃຊ້ທັງໝົດ</p>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-purple-100 dark:bg-purple-900 rounded-lg">
                <BookOpen className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
              <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
                <TrendingUp className="w-4 h-4" />
                <span className="text-sm font-medium">+{reportData.overview.courseGrowth}%</span>
              </div>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
              {reportData.overview.totalCourses}
            </h3>
            <p className="text-gray-600 dark:text-gray-400">ຄໍສຮຽນ</p>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-2 bg-orange-100 dark:bg-orange-900 rounded-lg">
                <Calendar className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
              <div className="flex items-center gap-1 text-green-600 dark:text-green-400">
                <TrendingUp className="w-4 h-4" />
                <span className="text-sm font-medium">+{reportData.overview.orderGrowth}%</span>
              </div>
            </div>
            <h3 className="text-2xl font-bold text-gray-900 dark:text-white">
              {reportData.overview.totalOrders.toLocaleString()}
            </h3>
            <p className="text-gray-600 dark:text-gray-400">ຄຳສັ່ງຊື້</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          {/* Revenue Chart */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">ລາຍຮັບຕາມເດືອນ</h2>
              <BarChart className="w-5 h-5 text-gray-500" />
            </div>
            
            <div className="space-y-4">
              {reportData.monthlyRevenue.map((data, index) => {
                const maxRevenue = Math.max(...reportData.monthlyRevenue.map(d => d.revenue));
                const percentage = (data.revenue / maxRevenue) * 100;
                
                return (
                  <div key={index} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{data.month}</span>
                      <div className="text-right">
                        <span className="text-sm font-bold text-gray-900 dark:text-white">
                          {formatCurrency(data.revenue)}
                        </span>
                        <span className="text-xs text-gray-500 block">{data.orders} ຄຳສັ່ງ</span>
                      </div>
                    </div>
                    <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all duration-1000"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top Courses */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">ຄໍສຮຽນຍອດນິຍົມ</h2>
              <Award className="w-5 h-5 text-gray-500" />
            </div>
            
            <div className="space-y-4">
              {reportData.topCourses.map((course, index) => (
                <div key={course.id} className="flex items-center gap-4 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <div className="flex-shrink-0 w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center font-bold text-sm">
                    {index + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-gray-900 dark:text-white truncate">
                      {course.title}
                    </h3>
                    <div className="flex items-center gap-4 mt-1">
                      <span className="text-sm text-gray-500">
                        {course.enrollments} ຄົນລົງທະບຽນ
                      </span>
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <div
                            key={i}
                            className={`w-3 h-3 rounded-full ${
                              i < Math.floor(course.rating)
                                ? 'bg-yellow-400'
                                : 'bg-gray-300 dark:bg-gray-600'
                            }`}
                          />
                        ))}
                        <span className="text-xs text-gray-500 ml-1">{course.rating}</span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-sm font-bold text-gray-900 dark:text-white">
                      {formatCurrency(course.revenue)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* User Growth */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">ການເຕີບໂຕຜູ້ໃຊ້</h2>
              <LineChart className="w-5 h-5 text-gray-500" />
            </div>
            
            <div className="space-y-4">
              {reportData.userStats.map((stat, index) => (
                <div key={index} className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{stat.month}</span>
                  <div className="text-right">
                    <div className="text-sm font-bold text-blue-600 dark:text-blue-400">
                      +{stat.newUsers}
                    </div>
                    <div className="text-xs text-gray-500">
                      ທັງໝົດ {stat.activeUsers}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recent Activity */}
          <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white">ກິດຈະກຳລ່າສຸດ</h2>
              <Activity className="w-5 h-5 text-gray-500" />
            </div>
            
            <div className="space-y-4">
              {reportData.recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-start gap-4 p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                  <div className={`p-2 rounded-full ${getActivityColor(activity.type)}`}>
                    {getActivityIcon(activity.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-medium text-gray-900 dark:text-white">
                        {activity.user}
                      </span>
                      {activity.type === 'payment' && (
                        <span className="text-sm text-green-600 dark:text-green-400 font-medium">
                          {formatCurrency(activity.amount!)}
                        </span>
                      )}
                      {activity.type === 'review' && (
                        <div className="flex items-center gap-1">
                          {[...Array(activity.rating)].map((_, i) => (
                            <div key={i} className="w-3 h-3 bg-yellow-400 rounded-full" />
                          ))}
                        </div>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {activity.type === 'payment' && 'ຊຳລະສຳລັບ'}
                      {activity.type === 'enrollment' && 'ລົງທະບຽນເຂົ້າຮຽນ'}
                      {activity.type === 'completion' && 'ຮຽນຈົບ'}
                      {activity.type === 'review' && 'ໃຫ້ຄະແນນ'}
                      {' '}
                      <span className="font-medium">{activity.course}</span>
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <Clock className="w-3 h-3 text-gray-400" />
                      <span className="text-xs text-gray-500">{activity.timestamp}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            
            <div className="mt-4 text-center">
              <button className="text-blue-600 dark:text-blue-400 hover:underline text-sm font-medium">
                ເບິ່ງທັງໝົດ
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
