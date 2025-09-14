'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import ProtectedRoute from '@/components/ProtectedRoute';
import { 
  BookOpen, 
  Users, 
  Clock, 
  Play, 
  CheckCircle,
  ChevronRight,
  BarChart3,
  Zap
} from 'lucide-react';

interface DashboardStats {
  enrolledCourses: number;
  completedCourses: number;
  totalStudyHours: number;
  currentStreak: number;
}

interface RecentCourse {
  id: number;
  title: string;
  thumbnail: string;
  lastAccessed: string;
  instructor: string;
}

interface Achievement {
  id: number;
  title: string;
  description: string;
  icon: string;
  earned: boolean;
  earnedDate?: string;
}

function DashboardContent() {
  const [stats, setStats] = useState<DashboardStats>({
    enrolledCourses: 0,
    completedCourses: 0,
    totalStudyHours: 0,
    currentStreak: 0
  });

  const [recentCourses, setRecentCourses] = useState<RecentCourse[]>([]);
  const [achievements, setAchievements] = useState<Achievement[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setIsLoading(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;
      
      // Fetch user stats and courses
      const [statsResponse, coursesResponse] = await Promise.all([
        fetch('/api/user/profile', { headers, credentials: 'include' }),
        fetch('/api/user/courses', { headers, credentials: 'include' })
      ]);
      
      if (statsResponse.ok && coursesResponse.ok) {
        const userData = await statsResponse.json();
        const coursesData = await coursesResponse.json();
        
        // Set real data or defaults
        setStats({
          enrolledCourses: coursesData.courses?.length || 0,
          completedCourses: coursesData.courses?.filter((c: { completed: boolean }) => c.completed)?.length || 0,
          totalStudyHours: coursesData.totalHours || 0,
          currentStreak: userData.streak || 0
        });
        
        setRecentCourses(coursesData.courses?.slice(0, 3) || []);
        
        // Set default achievements
        setAchievements([]);
      } else {
        // Set default values if API fails
        setStats({
          enrolledCourses: 0,
          completedCourses: 0,
          totalStudyHours: 0,
          currentStreak: 0
        });
        setRecentCourses([]);
        setAchievements([]);
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      setStats({
        enrolledCourses: 0,
        completedCourses: 0,
        totalStudyHours: 0,
        currentStreak: 0
      });
      setRecentCourses([]);
      setAchievements([]);
    } finally {
      setIsLoading(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">ກຳລັງໂຫຼດ...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Welcome Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            ສະບາຍດີ, ນັກຮຽນ! 👋
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            ມາເບິ່ງຄວາມຄືບໜ້າການຮຽນຂອງທ່ານກັນ
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">ຄອດສ໌ທີ່ລົງທະບຽນ</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.enrolledCourses}</p>
              </div>
              <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-lg flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">ຄອດສ໌ທີ່ຮຽນຈົບ</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.completedCourses}</p>
              </div>
              <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-lg flex items-center justify-center">
                <CheckCircle className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">ຊົ່ວໂມງຮຽນ</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.totalStudyHours}h</p>
              </div>
              <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900 rounded-lg flex items-center justify-center">
                <Clock className="w-6 h-6 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">Streak ປັດຈຸບັນ</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{stats.currentStreak} ມື້</p>
              </div>
              <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900 rounded-lg flex items-center justify-center">
                <Zap className="w-6 h-6 text-orange-600 dark:text-orange-400" />
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Recent Courses */}
          <div className="lg:col-span-2">
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm">
              <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                    ຄອດສ໌ຫຼ້າສຸດ
                  </h2>
                  <Link 
                    href="/my-courses"
                    className="text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300 text-sm font-medium flex items-center gap-1"
                  >
                    ເບິ່ງທັງໝົດ
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
              
              <div className="p-6">
                <div className="space-y-4">
                  {recentCourses.map((course) => (
                    <div key={course.id} className="flex items-center gap-4 p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors">
                      <Image 
                        src={course.thumbnail} 
                        alt={course.title}
                        width={64}
                        height={64}
                        className="w-16 h-16 rounded-lg object-cover"
                      />
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 dark:text-white mb-1">
                          {course.title}
                        </h3>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                          ໂດຍ {course.instructor} • {course.lastAccessed}
                        </p>
                      </div>
                      <Link
                        href={`/courses/${course.id}/learn`}
                        className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors flex items-center gap-2"
                      >
                        <Play className="w-4 h-4" />
                        ຮຽນຕໍ່
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Achievements & Quick Actions */}
          <div className="space-y-6">
            {/* Achievements */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm">
              <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  ລາງວັນ
                </h2>
              </div>
              <div className="p-6">
                <div className="space-y-3">
                  {achievements.map((achievement) => (
                    <div 
                      key={achievement.id}
                      className={`flex items-center gap-3 p-3 rounded-lg ${
                        achievement.earned 
                          ? 'bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800' 
                          : 'bg-gray-50 dark:bg-gray-700 border border-gray-200 dark:border-gray-600'
                      }`}
                    >
                      <div className="text-2xl">{achievement.icon}</div>
                      <div className="flex-1">
                        <h4 className={`font-medium ${
                          achievement.earned 
                            ? 'text-green-800 dark:text-green-200' 
                            : 'text-gray-600 dark:text-gray-400'
                        }`}>
                          {achievement.title}
                        </h4>
                        <p className={`text-xs ${
                          achievement.earned 
                            ? 'text-green-600 dark:text-green-300' 
                            : 'text-gray-500 dark:text-gray-500'
                        }`}>
                          {achievement.description}
                        </p>
                        {achievement.earned && achievement.earnedDate && (
                          <p className="text-xs text-green-500 dark:text-green-400 mt-1">
                            {achievement.earnedDate}
                          </p>
                        )}
                      </div>
                      {achievement.earned && (
                        <CheckCircle className="w-5 h-5 text-green-600 dark:text-green-400" />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm">
              <div className="p-6 border-b border-gray-200 dark:border-gray-700">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  ການກະທຳດ່ວນ
                </h2>
              </div>
              <div className="p-6">
                <div className="space-y-3">
                  <Link
                    href="/courses"
                    className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <BookOpen className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    <span className="text-gray-900 dark:text-white font-medium">ຊອກຫາຄອດສ໌</span>
                  </Link>
                  
                  <Link
                    href="/profile"
                    className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <Users className="w-5 h-5 text-green-600 dark:text-green-400" />
                    <span className="text-gray-900 dark:text-white font-medium">ແກ້ໄຂໂປຣໄຟລ໌</span>
                  </Link>
                  
                  <Link
                    href="/orders"
                    className="flex items-center gap-3 p-3 rounded-lg border border-gray-200 dark:border-gray-600 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                  >
                    <BarChart3 className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                    <span className="text-gray-900 dark:text-white font-medium">ປະຫວັດການສັ່ງຊື້</span>
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}
