"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Clock, Users, Star, Play } from "lucide-react";
import CoursePrice from "@/components/course/CoursePrice";
import Link from "next/link";
import Image from "next/image";

// Minimal lesson interface for counting
interface Lesson {
  id: string;
  courseId: string;
  title: string;
  duration: number;
  youtubeId?: string;
}

interface Course {
  id: string;
  title: string;
  description: string;
  category: string;
  price: number;
  priceTHB?: number;
  thumbnail?: string;
  status: string;
  lessons?: Lesson[];
  enrollments?: any[];
}

export default function CoursesPage() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch courses from API
  useEffect(() => {
    const fetchCourses = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/courses');
        const data = await response.json();
        
        if (data.success) {
          setCourses(data.courses || []);
        } else {
          console.error('Failed to fetch courses:', data.error);
          setCourses([]);
        }
      } catch (error) {
        console.error('Error fetching courses:', error);
        setCourses([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, []);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">ຄອສຮຽນທັງໝົດ</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            ຮຽນຮູ້ທັກສະໃໝ່ໆ ຈາກຄອສຄຸນະພາບສູງຂອງພວກເຮົາ
          </p>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
              <p className="mt-4 text-gray-600">ກຳລັງໂຫຼດຄອສຮຽນ...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Results Count */}
            <div className="mb-6 text-center">
              <p className="text-gray-600">
                ພົບຄອສຮຽນ {courses.length} ລາຍການ
              </p>
            </div>

            {/* Courses Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
              {courses.map((course) => (
                <Card key={course.id} className="hover:shadow-lg transition-shadow bg-white">
                  <CardHeader>
                    <div className="w-full h-36 sm:h-48 bg-gradient-to-r from-blue-400 to-blue-600 rounded-lg mb-4 flex items-center justify-center relative overflow-hidden">
                      {course.thumbnail ? (
                        <Image 
                          src={course.thumbnail} 
                          alt={course.title}
                          width={320}
                          height={192}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Play className="w-16 h-16 text-white" />
                      )}
                      <div className="absolute top-2 right-2">
                        <Badge variant="secondary" className="bg-white/90 text-gray-900">
                          {course.category}
                        </Badge>
                      </div>
                    </div>
                    <CardTitle className="text-xl">{course.title}</CardTitle>
                    <CardDescription className="text-gray-600">
                      {course.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        <span>{course.lessons?.length || 0} ບົດຮຽນ</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        <span>{course.enrollments?.length || 0} ນັກຮຽນ</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Star className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                        <span>4.8</span>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <div>
                        <CoursePrice priceTHB={course.priceTHB || Number(course.price) / 2800 || 0} className="text-2xl font-bold text-green-600" />
                      </div>
                      <Link href={`/courses/${course.id}`}>
                        <Button>ເບິ່ງລາຍລະອຽດ</Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Empty State */}
            {courses.length === 0 && (
              <div className="text-center py-12">
                <div className="w-24 h-24 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Play className="w-12 h-12 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">ຍັງບໍ່ມີຄອສຮຽນ</h3>
                <p className="text-gray-600">ຄອສຮຽນກຳລັງເຕັບຕົວສຳລັບທ່ານ</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
