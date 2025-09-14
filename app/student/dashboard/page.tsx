'use client';

import { useState, useEffect } from 'react';
import { Play, Clock, Calendar, Users, CheckCircle, BookOpen } from 'lucide-react';
import NotificationManager from '@/components/notifications/NotificationManager';

interface EnrolledCourse {
  id: string;
  title: string;
  instructor: string;
  thumbnail: string;
  totalLessons: number;
  completedLessons: number;
  lastWatched?: string;
  nextLesson?: {
    id: string;
    title: string;
    duration: number;
  };
}

interface RecentActivity {
  id: string;
  type: 'lesson_completed' | 'course_enrolled' | 'achievement';
  title: string;
  description: string;
  timestamp: string;
  icon?: string;
}

export default function StudentDashboard() {
  const [enrolledCourses, setEnrolledCourses] = useState<EnrolledCourse[]>([]);
  const [recentActivity, setRecentActivity] = useState<RecentActivity[]>([]);
  const [stats, setStats] = useState({
    totalCourses: 0,
    completedCourses: 0,
    totalHours: 0
  });

  // ຈຳລອງຂໍ້ມູນ - ໃນອານາຄົດຈະດຶງຈາກ API
  useEffect(() => {
    setStats({
      totalCourses: 3,
      completedCourses: 1,
      totalHours: 24.5
    });

    setEnrolledCourses([
      {
        id: '1',
        title: 'React Fundamentals',
        instructor: 'ອາຈານສົມຊາຍ ໃຈດີ',
        thumbnail: '/images/courses/react-fundamentals.jpg',
        totalLessons: 5,
        completedLessons: 3,
        lastWatched: '2 ມື້ທີ່ແລ້ວ',
        nextLesson: {
          id: '4',
          title: 'Event Handling',
          duration: 50
        }
      },
      {
        id: '2',
        title: 'Node.js Backend Development',
        instructor: 'ອາຈານວິໄລ ສອນເກັ່ງ',
        thumbnail: '/images/courses/nodejs-backend.jpg',
        totalLessons: 4,
        completedLessons: 1,
        lastWatched: '1 ອາທິດທີ່ແລ້ວ',
        nextLesson: {
          id: '2',
          title: 'Express.js Setup',
          duration: 55
        }
      },
      {
        id: '3',
        title: 'Next.js Advanced Patterns',
        instructor: 'ອາຈານສົມຊາຍ ໃຈດີ',
        thumbnail: '/images/courses/nextjs-advanced.jpg',
        totalLessons: 6,
        completedLessons: 6,
        lastWatched: 'ຮຽນຈົບແລ້ວ'
      }
    ]);

    setRecentActivity([
      {
        id: '1',
        type: 'lesson_completed',
        title: 'ຮຽນຈົບ "State ແລະ Props"',
        description: 'ທ່ານໄດ້ຮຽນຈົບບົດຮຽນໃນ React Fundamentals',
        timestamp: '2 ຊົ່ວໂມງທີ່ແລ້ວ',
        icon: '✅'
      },
      {
        id: '3',
        type: 'course_enrolled',
        title: 'ລົງທະບຽນຄອສໃໝ່',
        description: 'Node.js Backend Development',
        timestamp: '1 ອາທິດທີ່ແລ້ວ',
        icon: '📚'
      }
    ]);
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
              <p className="text-gray-600">ຍິນດີຕ້ອນຮັບກັບມາ! 👋</p>
            </div>
            <div className="flex items-center gap-4">
              <NotificationManager />
              <div className="flex items-center gap-2 text-sm text-gray-600">
                <Calendar className="h-4 w-4" />
                <span>{new Date().toLocaleDateString('lo-LA')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-blue-100 rounded-lg">
                <BookOpen className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">ຄອສທີ່ລົງທະບຽນ</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalCourses}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-green-100 rounded-lg">
                <CheckCircle className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">ຄອສທີ່ຮຽນຈົບ</p>
                <p className="text-2xl font-bold text-gray-900">{stats.completedCourses}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="p-2 bg-purple-100 rounded-lg">
                <Clock className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">ຊົ່ວໂມງການຮຽນ</p>
                <p className="text-2xl font-bold text-gray-900">{stats.totalHours}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Enrolled Courses */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-lg shadow">
              <div className="p-6 border-b">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  ຄອສຂອງຂ້ອຍ
                </h2>
              </div>
              <div className="p-6">
                <div className="space-y-6">
                  {enrolledCourses.map((course) => (
                    <div key={course.id} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                      <div className="flex items-start gap-4">
                        <div className="w-16 h-16 bg-gray-200 rounded-lg flex items-center justify-center">
                          <BookOpen className="h-8 w-8 text-gray-400" />
                        </div>
                        
                        <div className="flex-1">
                          <h3 className="font-medium text-gray-900 mb-1">{course.title}</h3>
                          <p className="text-sm text-gray-600 mb-2">ໂດຍ {course.instructor}</p>
                          
                          {/* Lessons Progress */}
                          <div className="mb-3">
                            <div className="flex justify-between text-sm text-gray-600 mb-1">
                              <span>{course.completedLessons}/{course.totalLessons} ບົດຮຽນ</span>
                            </div>
                            <div className="w-full bg-gray-200 rounded-full h-2">
                              <div 
                                className="h-2 rounded-full bg-primary"
                                style={{ width: `${(course.completedLessons / course.totalLessons) * 100}%` }}
                              ></div>
                            </div>
                          </div>
                          
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-gray-500">
                              ເບິ່ງເທື່ອສຸດທ້າຍ: {course.lastWatched}
                            </span>
                            
                            {course.nextLesson && course.completedLessons < course.totalLessons && (
                              <button className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm flex items-center gap-1">
                                <Play className="h-3 w-3" />
                                ເບິ່ງຕໍ່
                              </button>
                            )}
                            </div>
                          
                          {course.nextLesson && course.completedLessons < course.totalLessons && (
                            <div className="mt-2 p-2 bg-blue-50 rounded text-sm">
                              <span className="text-blue-800">
                                ຖັດໄປ: {course.nextLesson.title} ({course.nextLesson.duration} ນາທີ)
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow">
              <div className="p-6 border-b">
                <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  ກິດຈະກໍາລ່າສຸດ
                </h2>
              </div>
              <div className="p-6">
                <div className="space-y-4">
                  {recentActivity.map((activity) => (
                    <div key={activity.id} className="flex items-start gap-3">
                      <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center text-sm">
                        {activity.icon}
                      </div>
                      <div className="flex-1">
                        <h4 className="text-sm font-medium text-gray-900">{activity.title}</h4>
                        <p className="text-xs text-gray-600">{activity.description}</p>
                        <p className="text-xs text-gray-400 mt-1">{activity.timestamp}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-lg shadow mt-6">
              <div className="p-6 border-b">
                <h2 className="text-lg font-semibold text-gray-900">ການປະຕິບັດດ່ວນ</h2>
              </div>
              <div className="p-6">
                <div className="space-y-3">
                  <button className="w-full bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-md flex items-center justify-center gap-2">
                    <BookOpen className="h-4 w-4" />
                    ຄົ້ນຫາຄອສ
                  </button>
                  <button className="w-full bg-purple-600 hover:bg-purple-700 text-white px-4 py-2 rounded-md flex items-center justify-center gap-2">
                    <Users className="h-4 w-4" />
                    ຊຸມຊົນນັກຮຽນ
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
