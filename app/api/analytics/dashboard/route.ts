import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User, Order, Course, Enrollment } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

// ຟັງຊັນກວດສອບ JWT Token
async function verifyToken(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.substring(7);
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024') as any;
    
    const users = await productionDb.readData<User[]>('users', []);
    const user = users.find(u => String(u.id) === String(decoded.userId));

    return user ? { id: user.id, email: user.email, role: user.role } : null;
  } catch (error) {
    return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    const userRole = request.headers.get('x-user-role');
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບຂໍ້ມູນຜູ້ໃຊ້' },
        { status: 401 }
      );
    }

    // Check authorization
    if (userRole !== 'ADMIN' && userRole !== 'INSTRUCTOR') {
      return NextResponse.json(
        { error: 'ບໍ່ມີສິດເຂົ້າເຖິງຂໍ້ມູນນີ້' },
        { status: 403 }
      );
    }

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // ດຶງຂໍ້ມູນຈາກ ProductionDatabase
    const [users, courses, enrollments, orders] = await Promise.all([
      productionDb.readData<User[]>('users', []),
      productionDb.readData<Course[]>('courses', []),
      productionDb.readData<Enrollment[]>('enrollments', []),
      productionDb.readData<Order[]>('orders', [])
    ]);

    // Filter courses by instructor if needed
    const filteredCourses = userRole === 'INSTRUCTOR' 
      ? courses.filter(c => c.instructorId === userId)
      : courses;

    // Filter enrollments by instructor courses
    const courseIds = filteredCourses.map(c => c.id);
    const filteredEnrollments = enrollments.filter(e => courseIds.includes(e.courseId));

    // 1. Overview Statistics
    const totalUsers = userRole === 'ADMIN' ? users.length : 0;
    const totalCourses = filteredCourses.length;
    const totalEnrollments = filteredEnrollments.length;
    
    // Calculate total revenue from orders
    const relevantOrders = orders; // Show all orders for both admin and instructor
    const totalRevenue = relevantOrders.reduce((sum, order) => sum + (order.amount || 0), 0);

    // New users this month
    const newUsersThisMonth = userRole === 'ADMIN' 
      ? users.filter(u => new Date(u.createdAt) >= thirtyDaysAgo).length 
      : 0;

    // New enrollments this week
    const newEnrollmentsThisWeek = filteredEnrollments.filter(e => 
      new Date(e.enrolledAt) >= sevenDaysAgo
    ).length;

    // Active users (users with recent enrollments)
    const activeUsers = userRole === 'ADMIN' 
      ? users.filter(u => new Date(u.createdAt) >= sevenDaysAgo).length
      : 0;

    // 2. Course Performance
    const coursesWithMetrics = filteredCourses.map(course => {
      const courseEnrollments = filteredEnrollments.filter(e => e.courseId === course.id);
      // Note: Orders are not linked to specific courses in current schema
      const revenue = 0; // Cannot calculate course-specific revenue without courseId in orders

      return {
        id: course.id,
        title: course.title,
        enrollments: courseEnrollments.length,
        revenue: revenue,
        averageRating: 0, // No rating system implemented
        reviewCount: 0 // No review system implemented yet
      };
    }).sort((a, b) => b.enrollments - a.enrollments).slice(0, 10);

    // 3. Enrollment Trends (Last 30 days)
    const enrollmentTrends: any[] = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      const enrollmentsCount = filteredEnrollments.filter(e => 
        e.enrolledAt.startsWith(dateStr)
      ).length;
      
      enrollmentTrends.push({
        date: dateStr,
        enrollments: enrollmentsCount
      });
    }

    // 4. Revenue Trends (Last 30 days)
    const revenueTrends: any[] = [];
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      const dayRevenue = relevantOrders
        .filter(o => o.createdAt.startsWith(dateStr))
        .reduce((sum, order) => sum + (order.amount || 0), 0);
      
      revenueTrends.push({
        date: dateStr,
        revenue: dayRevenue
      });
    }

    // 5. User Activity (Admin only)
    const userActivity: any[] = [];
    if (userRole === 'ADMIN') {
      for (let i = 29; i >= 0; i--) {
        const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dateStr = date.toISOString().split('T')[0];
        const newUsersCount = users.filter(u => 
          u.createdAt.startsWith(dateStr)
        ).length;
        
        userActivity.push({
          date: dateStr,
          newUsers: newUsersCount
        });
      }
    }

    // 6. Category Performance
    const categoryMap = new Map();
    filteredCourses.forEach(course => {
      const category = course.category || 'Other';
      if (!categoryMap.has(category)) {
        categoryMap.set(category, { count: 0, totalPrice: 0 });
      }
      const stats = categoryMap.get(category);
      stats.count += 1;
      stats.totalPrice += course.price || 0;
    });

    const categoryStats = Array.from(categoryMap.entries()).map(([category, stats]) => ({
      category,
      _count: { id: stats.count },
      _sum: { price: stats.totalPrice }
    }));

    // 7. Recent Activity
    const recentEnrollments = filteredEnrollments
      .sort((a, b) => new Date(b.enrolledAt).getTime() - new Date(a.enrolledAt).getTime())
      .slice(0, 10)
      .map(enrollment => {
        const user = users.find(u => u.id === enrollment.userId);
        const course = courses.find(c => c.id === enrollment.courseId);
        return {
          id: enrollment.id,
          enrolledAt: enrollment.enrolledAt,
          user: {
            name: user?.name || 'Unknown User',
            email: user?.email || 'unknown@email.com'
          },
          course: {
            title: course?.title || 'Unknown Course',
            price: course?.price || 0
          }
        };
      });

    // 8. Completion Rates
    const completionRates = filteredCourses.map(course => {
      const courseEnrollments = filteredEnrollments.filter(e => e.courseId === course.id);
      const completedEnrollments = courseEnrollments.filter(e => e.progress >= 100);
      
      return {
        courseId: course.id,
        totalEnrollments: courseEnrollments.length,
        completedEnrollments: completedEnrollments.length,
        completionRate: courseEnrollments.length > 0 
          ? (completedEnrollments.length / courseEnrollments.length) * 100 
          : 0
      };
    });

    return NextResponse.json({
      overview: {
        totalUsers: userRole === 'ADMIN' ? totalUsers : null,
        totalCourses,
        totalEnrollments,
        totalRevenue,
        newUsersThisMonth: userRole === 'ADMIN' ? newUsersThisMonth : null,
        newEnrollmentsThisWeek,
        activeUsers: userRole === 'ADMIN' ? activeUsers : null
      },
      coursePerformance: coursesWithMetrics,
      trends: {
        enrollments: enrollmentTrends,
        revenue: revenueTrends,
        userActivity: userRole === 'ADMIN' ? userActivity : []
      },
      categoryStats,
      recentActivity: recentEnrollments,
      completionRates
    });

  } catch (error) {
    console.error('Analytics error:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນ Analytics' },
      { status: 500 }
    );
  }
}
