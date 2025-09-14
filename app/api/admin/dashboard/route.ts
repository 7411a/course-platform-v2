import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User, Order, Course, Enrollment } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

interface JWTPayload {
  userId: number;
  role: string;
  email: string;
  iat?: number;
  exp?: number;
}

function verifyToken(token: string): JWTPayload {
  try {
    console.log('Verifying token:', token.substring(0, 20) + '...');
    
    console.log('Attempting to verify real JWT token');
    // For production - verify real JWT (use same secret as login)
    const secret = process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024';
    return jwt.verify(token, secret) as JWTPayload;
  } catch (error) {
    console.error('Token verification error:', error);
    throw new Error('Invalid token');
  }
}

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '') || request.cookies.get('token')?.value;
    console.log('Dashboard API - Token received:', token ? token.substring(0, 20) + '...' : 'NO TOKEN');
    
    if (!token) {
      return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });
    }

    const payload = verifyToken(token);
    console.log('Dashboard API - Payload userId:', payload.userId, 'role:', payload.role);
    
    if (payload.role !== 'ADMIN' && payload.role !== 'admin') {
      console.log('Dashboard API - Access denied. User role:', payload.role);
      return NextResponse.json({ error: 'ບໍ່ມີສິດທິເຂົ້າເຖິງ' }, { status: 403 });
    }

    // Get current date and date ranges
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    // Fetch data from production database
    const [users, courses, orders, enrollments] = await Promise.all([
      productionDb.readData<User[]>('users', []),
      productionDb.readData<Course[]>('courses', []),
      productionDb.readData<Order[]>('orders', []),
      productionDb.readData<Enrollment[]>('enrollments', []),
    ]);

    // Calculate statistics
    const totalUsers = users.length;
    const totalCourses = courses.length;
    const totalOrders = orders.length;

    const paidOrders = orders.filter(o => o.status === 'completed');
    const totalRevenue = paidOrders.reduce((sum, o) => sum + (o.amount || 0), 0);

    const newUsersThisMonth = users.filter(u => new Date(u.createdAt) >= startOfMonth).length;
    const newUsersLastMonth = users.filter(u => new Date(u.createdAt) >= startOfLastMonth && new Date(u.createdAt) <= endOfLastMonth).length;

    const ordersThisMonth = orders.filter(o => new Date(o.createdAt) >= startOfMonth);
    const ordersLastMonth = orders.filter(o => new Date(o.createdAt) >= startOfLastMonth && new Date(o.createdAt) <= endOfLastMonth);

    const revenueThisMonth = ordersThisMonth.filter(o => o.status === 'completed').reduce((s, o) => s + (o.amount || 0), 0);
    const revenueLastMonth = ordersLastMonth.filter(o => o.status === 'completed').reduce((s, o) => s + (o.amount || 0), 0);

    // Calculate growth percentages
    const calculateGrowth = (current: number, previous: number): number => {
      if (previous === 0) return current > 0 ? 100 : 0;
      return Number((((current - previous) / previous) * 100).toFixed(1));
    };

    // Get recent activities
    const recentUsers = users.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5)
      .map(u => ({ id: u.id, name: u.name, email: u.email, role: u.role, createdAt: u.createdAt }));

    const recentOrders = orders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 5).map(o => ({
      ...o,
      user: users.find(u => u.id === o.userId) ? { name: users.find(u => u.id === o.userId)!.name, email: users.find(u => u.id === o.userId)!.email } : undefined,
    }));

    // Get popular courses
    const popularCourses = courses
      .map(course => ({
        ...course,
        _count: { enrollments: enrollments.filter(e => e.courseId === course.id).length },
        instructor: users.find(u => u.id === course.instructorId) ? { name: users.find(u => u.id === course.instructorId)!.name } : undefined,
      }))
      .sort((a, b) => b._count.enrollments - a._count.enrollments)
      .slice(0, 5);

    return NextResponse.json({
      stats: {
        totalUsers: totalUsers,
        totalCourses: totalCourses,
        totalOrders: totalOrders,
        totalRevenue: totalRevenue,
        totalEnrollments: enrollments.length,
        
        // Growth data
        newUsers: {
          current: newUsersThisMonth,
          previous: newUsersLastMonth,
          growth: calculateGrowth(newUsersThisMonth, newUsersLastMonth)
        },
        orders: {
          current: ordersThisMonth.length,
          previous: ordersLastMonth.length,
          growth: calculateGrowth(ordersThisMonth.length, ordersLastMonth.length)
        },
        revenue: {
          current: revenueThisMonth,
          previous: revenueLastMonth,
          growth: calculateGrowth(revenueThisMonth, revenueLastMonth)
        },
        enrollments: {
          current: enrollments.filter(e => new Date(e.enrolledAt) >= startOfMonth).length
        }
      },
      recentActivities: {
        users: recentUsers,
        orders: recentOrders
      },
      popularCourses
    });

  } catch (error) {
    console.error('Error fetching dashboard analytics:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນສະຖິຕິ' },
      { status: 500 }
    );
  }
}
