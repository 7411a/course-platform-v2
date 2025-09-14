'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  BookOpen, 
  Play, 
  Clock, 
  CheckCircle, 
  Search,
  Filter,
  Star,
  Calendar,
  MoreVertical
} from 'lucide-react';

interface Course {
  id: number;
  title: string;
  instructor: string;
  thumbnail: string;
  totalLessons: number;
  completedLessons: number;
  totalDuration: string;
  lastAccessed: string;
  status: 'completed' | 'not-started';
  enrolledDate: string;
  completionDate?: string;
  rating?: number;
}

export default function MyCoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simulate loading courses data
    setTimeout(() => {
      setCourses([
        {
          id: 1,
          title: "Next.js Full-Stack Development",
          instructor: "ທ່ານ ສົມຊາຍ",
          thumbnail: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=400&h=250&fit=crop",
          totalLessons: 24,
          completedLessons: 16,
          totalDuration: "12 ຊົ່ວໂມງ",
          lastAccessed: "2 ຊົ່ວໂມງທີ່ແລ້ວ",
          status: 'not-started',
          enrolledDate: "15 ມັງກອນ 2025"
        },
        {
          id: 2,
          title: "React Native Mobile App",
          instructor: "ທ່ານ ນາງ ມາລາ",
          thumbnail: "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=400&h=250&fit=crop",
          totalLessons: 18,
          completedLessons: 5,
          totalDuration: "16 ຊົ່ວໂມງ",
          lastAccessed: "1 ມື້ທີ່ແລ້ວ",
          status: 'not-started',
          enrolledDate: "20 ມັງກອນ 2025"
        },
        {
          id: 3,
          title: "UI/UX Design Fundamentals",
          instructor: "ທ່ານ ວັນນະ",
          thumbnail: "https://images.unsplash.com/photo-1581291518857-4e27b48ff24e?w=400&h=250&fit=crop",
          totalLessons: 12,
          completedLessons: 12,
          totalDuration: "8 ຊົ່ວໂມງ",
          lastAccessed: "3 ມື້ທີ່ແລ້ວ",
          status: 'completed',
          enrolledDate: "10 ມັງກອນ 2025",
          completionDate: "25 ມັງກອນ 2025",
          rating: 5
        },
        {
          id: 4,
          title: "JavaScript Advanced Concepts",
          instructor: "ທ່ານ ບຸນມີ",
          thumbnail: "https://images.unsplash.com/photo-1627398242454-45a1465c2479?w=400&h=250&fit=crop",
          totalLessons: 20,
          completedLessons: 0,
          totalDuration: "14 ຊົ່ວໂມງ",
          lastAccessed: "ຍັງບໍ່ທັນເລີ່ມ",
          status: 'not-started',
          enrolledDate: "28 ມັງກອນ 2025"
        },
        {
          id: 5,
          title: "Python for Data Science",
          instructor: "ທ່ານ ນາງ ສີດາ",
          thumbnail: "https://images.unsplash.com/photo-1526379095098-d400fd0bf935?w=400&h=250&fit=crop",
          totalLessons: 15,
          completedLessons: 15,
          totalDuration: "10 ຊົ່ວໂມງ",
          lastAccessed: "1 ອາທິດທີ່ແລ້ວ",
          status: 'completed',
          enrolledDate: "5 ມັງກອນ 2025",
          completionDate: "18 ມັງກອນ 2025",
          rating: 4
        }
      ]);
      setIsLoading(false);
    }, 800);
  }, []);

  const filteredCourses = courses.filter(course => {
    const matchesSearch = course.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         course.instructor.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFilter = filterStatus === 'all' || course.status === filterStatus;
    return matchesSearch && matchesFilter;
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-200 rounded-full">
            <CheckCircle className="w-3 h-3" />
            ຮຽນຈົບແລ້ວ
          </span>
        );
      case 'not-started':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium bg-gray-100 dark:bg-gray-700 text-gray-800 dark:text-gray-200 rounded-full">
            <Clock className="w-3 h-3" />
            ຍັງບໍ່ເລີ່ມ
          </span>
        );
      default:
        return null;
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">ກຳລັງໂຫຼດຄອດສ໌ຂອງທ່ານ...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            ຄອດສ໌ຂອງຂ້ອຍ
          </h1>
          <p className="text-gray-600 dark:text-gray-400">
            ຈັດການ ແລະ ຮຽນຕໍ່ຄອດສ໌ທີ່ທ່ານລົງທະບຽນໄວ້
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">ທັງໝົດ</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">{courses.length}</p>
              </div>
              <BookOpen className="w-8 h-8 text-blue-600 dark:text-blue-400" />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 dark:text-gray-400">ຮຽນຈົບ</p>
                <p className="text-2xl font-bold text-gray-900 dark:text-white">
                  {courses.filter(c => c.status === 'completed').length}
                </p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 mb-8">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="ຊອກຫາຄອດສ໌, ຄູສອນ..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
              />
            </div>
            
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="pl-10 pr-8 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white appearance-none"
              >
                <option value="all">ທັງໝົດ</option>
                <option value="completed">ຮຽນຈົບແລ້ວ</option>
                <option value="not-started">ຍັງບໍ່ເລີ່ມ</option>
              </select>
            </div>
          </div>
        </div>

        {/* Courses Grid */}
        {filteredCourses.length === 0 ? (
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-12 text-center">
            <BookOpen className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
              ບໍ່ພົບຄອດສ໌
            </h3>
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              ທ່ານຍັງບໍ່ມີຄອດສ໌ທີ່ຕົງກັບການຊອກຫາ
            </p>
            <Link
              href="/courses"
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
            >
              <BookOpen className="w-5 h-5" />
              ເບິ່ງຄອດສ໌ທັງໝົດ
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCourses.map((course) => (
              <div key={course.id} className="bg-white dark:bg-gray-800 rounded-xl shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                <div className="relative">
                  <img 
                    src={course.thumbnail} 
                    alt={course.title}
                    className="w-full h-48 object-cover"
                  />
                  <div className="absolute top-4 left-4">
                    {getStatusBadge(course.status)}
                  </div>
                </div>

                <div className="p-6">
                  <h3 className="font-bold text-gray-900 dark:text-white mb-2 line-clamp-2">
                    {course.title}
                  </h3>
                  
                  <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                    ໂດຍ {course.instructor}
                  </p>

                  {/* Course Info */}
                  <div className="space-y-2 mb-4">
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <span>{course.completedLessons}/{course.totalLessons} ບົດຮຽນ</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <Clock className="w-4 h-4" />
                      <span>{course.totalDuration}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
                      <Calendar className="w-4 h-4" />
                      <span>ລົງທະບຽນ: {course.enrolledDate}</span>
                    </div>
                    {course.completionDate && (
                      <div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400">
                        <CheckCircle className="w-4 h-4" />
                        <span>ຮຽນຈົບ: {course.completionDate}</span>
                      </div>
                    )}
                    {course.rating && (
                      <div className="flex items-center gap-2 text-sm text-yellow-600 dark:text-yellow-400">
                        <Star className="w-4 h-4 fill-current" />
                        <span>{course.rating}/5 ດາວ</span>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    {course.status === 'not-started' ? (
                      <Link
                        href={`/courses/${course.id}/learn`}
                        className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg font-medium transition-colors text-center"
                      >
                        ເລີ່ມຮຽນ
                      </Link>
                    ) : (
                      <div className="flex-1 flex gap-2">
                        <Link
                          href={`/courses/${course.id}/learn`}
                          className="flex-1 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg font-medium transition-colors text-center flex items-center justify-center gap-2"
                        >
                          <CheckCircle className="w-4 h-4" />
                          ທົບທວນ
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
