import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User, Course, Enrollment } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

// Default users (same as in other routes)
const defaultUsers: User[] = [];

// Empty default data - use real database data
const defaultCourses: Course[] = [];

// Empty default data - use real database data  
const defaultEnrollments: Enrollment[] = [];

// ฟังชันกวดสอบ JWT Token
async function verifyToken(request: NextRequest) {
  try {
    // ລອງໃຊ້ Authorization header ກ່ອນ
    const authHeader = request.headers.get('authorization');
    let token = '';
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else {
      // ຖ້າບໍ່ມີ header ໃຫ້ລອງຈາກ cookie
      token = request.cookies.get('token')?.value || '';
    }
    
    if (!token) {
      return null;
    }
    
    // For production - verify real JWT
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024') as any;
    
    const users = await productionDb.readData<User[]>('users', defaultUsers);
    const user = users.find(u => String(u.id) === String(decoded.userId));

    return user ? { id: user.id, email: user.email, role: user.role } : null;
  } catch (error) {
    console.error('Token verification error:', error);
    return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await verifyToken(request);
    if (!user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get user's enrolled courses from ProductionDatabase
    const enrollments = await productionDb.readData<Enrollment[]>('enrollments', defaultEnrollments);
    const courses = await productionDb.readData<Course[]>('courses', defaultCourses);
    const users = await productionDb.readData<User[]>('users', defaultUsers);

    // Filter enrollments for current user
    const userEnrollments = enrollments.filter(enrollment => String(enrollment.userId) === String(user.id));

    // Calculate progress for each course
    const coursesWithProgress = userEnrollments.map(enrollment => {
      const course = courses.find(c => c.id === enrollment.courseId);
      const instructor = users.find(u => u.id === course?.instructorId);

      if (!course) {
        return null;
      }

      return {
        id: enrollment.id,
        courseId: course.id,
        progress: enrollment.progress || 0,
        enrolledAt: enrollment.enrolledAt,
        completedAt: enrollment.completedAt,
        isCompleted: enrollment.progress === 100,
        course: {
          id: course.id,
          title: course.title,
          description: course.description,
          price: course.price,
          thumbnail: course.thumbnail || '/placeholder-course.jpg',
          category: course.category,
          level: course.level,
          duration: course.duration,
          instructor: {
            name: instructor?.name || 'Unknown Instructor'
          }
        },
        lastAccessedLesson: null,
        certificate: enrollment.progress === 100 ? {
          available: true,
          downloadUrl: `/api/certificates/${enrollment.id}`
        } : null
      };
    }).filter(Boolean);

    return NextResponse.json({
      success: true,
      courses: coursesWithProgress
    });

  } catch (error) {
    console.error('Error fetching user courses:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
