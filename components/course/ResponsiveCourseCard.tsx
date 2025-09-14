'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Star, Clock, Users, Play, BookOpen, Heart, Share2, User } from 'lucide-react';

interface CourseCardProps {
  course: {
    id: string;
    title: string;
    description: string;
    thumbnail?: string;
    price: number;
    category: string;
    level: string;
    duration?: number;
    instructor: {
      name: string;
      avatar?: string;
    };
    _count: {
      enrollments: number;
      reviews: number;
    };
    averageRating?: number;
    isEnrolled?: boolean;
    progress?: number;
  };
  variant?: 'default' | 'compact' | 'featured';
}

export default function ResponsiveCourseCard({ course, variant = 'default' }: CourseCardProps) {
  const [imageError, setImageError] = useState(false);
  const [isFavorited, setIsFavorited] = useState(false);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('lo-LA', {
      style: 'currency',
      currency: 'THB'
    }).format(price);
  };

  const formatDuration = (minutes: number) => {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    return hours > 0 ? `${hours} ຊົ່ວໂມງ ${mins} ນາທີ` : `${mins} ນາທີ`;
  };

  const getLevelColor = (level: string) => {
    switch (level) {
      case 'BEGINNER':
        return 'bg-green-100 text-green-800';
      case 'INTERMEDIATE':
        return 'bg-yellow-100 text-yellow-800';
      case 'ADVANCED':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getLevelText = (level: string) => {
    switch (level) {
      case 'BEGINNER':
        return 'ເລີ່ມຕົ້ນ';
      case 'INTERMEDIATE':
        return 'ກາງ';
      case 'ADVANCED':
        return 'ສູງ';
      default:
        return level;
    }
  };

  if (variant === 'compact') {
    return (
      <div className="bg-white rounded-lg shadow hover:shadow-md transition-shadow border">
        <div className="flex p-4 gap-4">
          {/* Thumbnail */}
          <div className="w-20 h-20 sm:w-24 sm:h-24 bg-gray-200 rounded-lg flex items-center justify-center flex-shrink-0">
            {!imageError && course.thumbnail && course.thumbnail.trim() !== '' ? (
              <Image
                src={course.thumbnail}
                alt={course.title}
                width={96}
                height={96}
                className="w-full h-full object-cover rounded-lg"
                onError={() => setImageError(true)}
              />
            ) : (
              <BookOpen className="h-8 w-8 text-gray-400" />
            )}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between mb-1">
              <h3 className="font-semibold text-gray-900 text-sm sm:text-base line-clamp-2">
                {course.title}
              </h3>
              <button
                onClick={() => setIsFavorited(!isFavorited)}
                className="p-1 text-gray-400 hover:text-red-500 flex-shrink-0 ml-2"
              >
                <Heart className={`h-4 w-4 ${isFavorited ? 'fill-red-500 text-red-500' : ''}`} />
              </button>
            </div>

            <p className="text-xs text-gray-600 mb-2">{course.instructor.name}</p>

            <div className="flex items-center gap-2 text-xs text-gray-500 mb-2">
              {course.averageRating && (
                <div className="flex items-center gap-1">
                  <Star className="h-3 w-3 fill-yellow-400 text-yellow-400" />
                  <span>{course.averageRating.toFixed(1)}</span>
                </div>
              )}
              <div className="flex items-center gap-1">
                <Users className="h-3 w-3" />
                <span>{Number((course as any)?._count?.enrollments ?? 0)}</span>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <span className="font-bold text-blue-600 text-sm">
                {formatPrice(course.price)}
              </span>
              {course.isEnrolled ? (
                <Link
                  href={`/course/${course.id}`}
                  className="px-3 py-1 bg-green-600 text-white text-xs rounded hover:bg-green-700 transition-colors"
                >
                  ຮຽນຕໍ່
                </Link>
              ) : (
                <Link
                  href={`/course/${course.id}`}
                  className="px-3 py-1 bg-blue-600 text-white text-xs rounded hover:bg-blue-700 transition-colors"
                >
                  ເບິ່ງລາຍລະອຽດ
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Progress Bar (if enrolled) */}
        {course.isEnrolled && course.progress !== undefined && (
          <div className="px-4 pb-4">
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-green-600 h-2 rounded-full transition-all duration-300" 
                style={{ width: `${course.progress}%` }}
              ></div>
            </div>
            <p className="text-xs text-gray-600 mt-1">ຄວາມຄືບໜ້າ {course.progress}%</p>
          </div>
        )}
      </div>
    );
  }

  if (variant === 'featured') {
    return (
      <div className="bg-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border overflow-hidden">
        {/* Thumbnail */}
        <div className="relative">
          <div className="aspect-video bg-gray-200 relative overflow-hidden">
            {!imageError && course.thumbnail && course.thumbnail.trim() !== '' ? (
              <Image
                src={course.thumbnail}
                alt={course.title}
                width={320}
                height={180}
                className="w-full h-full object-cover"
                onError={() => setImageError(true)}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <BookOpen className="h-16 w-16 text-gray-400" />
              </div>
            )}
          </div>

          {/* Overlay Actions */}
          <div className="absolute top-4 right-4 flex gap-2">
            <button
              onClick={() => setIsFavorited(!isFavorited)}
              className="p-2 bg-white/90 rounded-full shadow hover:bg-white transition-colors"
            >
              <Heart className={`h-4 w-4 ${isFavorited ? 'fill-red-500 text-red-500' : 'text-gray-600'}`} />
            </button>
            <button className="p-2 bg-white/90 rounded-full shadow hover:bg-white transition-colors">
              <Share2 className="h-4 w-4 text-gray-600" />
            </button>
          </div>

          {/* Level Badge */}
          <div className="absolute top-4 left-4">
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${getLevelColor(course.level)}`}>
              {getLevelText(course.level)}
            </span>
          </div>

          {/* Play Button (if enrolled) */}
          {course.isEnrolled && (
            <div className="absolute inset-0 flex items-center justify-center">
              <Link
                href={`/course/${course.id}/learn`}
                className="p-4 bg-white/90 rounded-full shadow-lg hover:bg-white transition-all duration-200 hover:scale-110"
              >
                <Play className="h-8 w-8 text-blue-600" />
              </Link>
            </div>
          )}
        </div>

        {/* Content */}
        <div className="p-6">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1">
              <h3 className="font-bold text-gray-900 text-lg mb-2 line-clamp-2">
                {course.title}
              </h3>
              <p className="text-gray-600 text-sm line-clamp-3 mb-4">
                {course.description}
              </p>
            </div>
          </div>

          {/* Instructor */}
          <div className="flex items-center gap-3 mb-4">
            <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
              {course.instructor.avatar && course.instructor.avatar.trim() !== '' ? (
                <Image
                  src={course.instructor.avatar}
                  alt={course.instructor.name}
                  width={32}
                  height={32}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <User className="h-4 w-4 text-gray-400" />
              )}
            </div>
            <div>
              <p className="text-sm font-medium text-gray-900">{course.instructor.name}</p>
              <p className="text-xs text-gray-500">ຜູ້ສອນ</p>
            </div>
          </div>

          {/* Stats */}
          <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
            {course.averageRating && (
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                <span>{course.averageRating.toFixed(1)}</span>
                <span>({Number((course as any)?._count?.reviews ?? 0)})</span>
              </div>
            )}
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              <span>{Number((course as any)?._count?.enrollments ?? 0)} ຄົນ</span>
            </div>
            {course.duration && (
              <div className="flex items-center gap-1">
                <Clock className="h-4 w-4" />
                <span>{formatDuration(course.duration)}</span>
              </div>
            )}
          </div>

          {/* Progress (if enrolled) */}
          {course.isEnrolled && course.progress !== undefined && (
            <div className="mb-4">
              <div className="flex justify-between text-sm text-gray-600 mb-1">
                <span>ຄວາມຄືບໜ້າ</span>
                <span>{course.progress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-green-600 h-2 rounded-full transition-all duration-300" 
                  style={{ width: `${course.progress}%` }}
                ></div>
              </div>
            </div>
          )}

          {/* Price and Action */}
          <div className="flex items-center justify-between">
            <span className="text-2xl font-bold text-blue-600">
              {formatPrice(course.price)}
            </span>
            {course.isEnrolled ? (
              <Link
                href={`/course/${course.id}`}
                className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
              >
                ຮຽນຕໍ່
              </Link>
            ) : (
              <Link
                href={`/course/${course.id}`}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                ເບິ່ງລາຍລະອຽດ
              </Link>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Default variant
  return (
    <div className="bg-white rounded-lg shadow hover:shadow-lg transition-all duration-200 border overflow-hidden">
      {/* Thumbnail */}
      <div className="relative">
        <div className="aspect-video bg-gray-200">
          {!imageError && course.thumbnail && course.thumbnail.trim() !== '' ? (
            <Image
              src={course.thumbnail}
              alt={course.title}
              width={320}
              height={180}
              className="w-full h-full object-cover"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              <BookOpen className="h-12 w-12 text-gray-400" />
            </div>
          )}
        </div>

        {/* Level Badge */}
        <div className="absolute top-3 left-3">
          <span className={`px-2 py-1 rounded-full text-xs font-medium ${getLevelColor(course.level)}`}>
            {getLevelText(course.level)}
          </span>
        </div>

        {/* Favorite Button */}
        <button
          onClick={() => setIsFavorited(!isFavorited)}
          className="absolute top-3 right-3 p-2 bg-white/90 rounded-full shadow hover:bg-white transition-colors"
        >
          <Heart className={`h-4 w-4 ${isFavorited ? 'fill-red-500 text-red-500' : 'text-gray-600'}`} />
        </button>
      </div>

      {/* Content */}
      <div className="p-4 sm:p-6">
        <h3 className="font-semibold text-gray-900 text-base sm:text-lg mb-2 line-clamp-2">
          {course.title}
        </h3>
        
        <p className="text-gray-600 text-sm mb-3 line-clamp-2">
          {course.description}
        </p>
        
        <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
          <span>{course.instructor.name}</span>
          <span>•</span>
          <span>{course.category}</span>
        </div>

        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3 text-sm text-gray-500">
            {course.averageRating && (
              <div className="flex items-center gap-1">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                <span>{course.averageRating.toFixed(1)}</span>
              </div>
            )}
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              <span>{Number((course as any)?._count?.enrollments ?? 0)} ຄົນ</span>
            </div>
            {course.duration && (
              <div className="items-center gap-1 hidden sm:flex">
                <Clock className="h-4 w-4" />
                <span>{formatDuration(course.duration)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Progress (if enrolled) */}
        {course.isEnrolled && course.progress !== undefined && (
          <div className="mb-4">
            <div className="flex justify-between text-sm text-gray-600 mb-1">
              <span>ຄວາມຄືບໜ້າ</span>
              <span>{course.progress}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div 
                className="bg-green-600 h-2 rounded-full transition-all duration-300" 
                style={{ width: `${course.progress}%` }}
              ></div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between">
          <span className="text-lg sm:text-xl font-bold text-blue-600">
            {formatPrice(course.price)}
          </span>
          {course.isEnrolled ? (
            <Link
              href={`/course/${course.id}`}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
            >
              ຮຽນຕໍ່
            </Link>
          ) : (
            <Link
              href={`/course/${course.id}`}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
            >
              ເບິ່ງລາຍລະອຽດ
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
