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
    
    // For production - verify real JWT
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
    // ກວດສອບ authentication
    const user = await verifyToken(request);
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // ຄຳນວນວັນທີເລີ່ມຕົ້ນຂອງເດືອນປັດຈຸບັນ
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

    // ດຶງຂໍ້ມູນຈາກ ProductionDatabase
    const [users, courses, orders, enrollments] = await Promise.all([
      productionDb.readData<User[]>('users', []),
      productionDb.readData<Course[]>('courses', []),
      productionDb.readData<Order[]>('orders', []),
      productionDb.readData<Enrollment[]>('enrollments', [])
    ]);

    // ຄຳນວນສະຖິຕິຕ່າງໆ
    const totalUsers = users.length;
    const totalCourses = courses.length;
    const totalOrders = orders.length;
    
    // ຜູ້ໃຊ້ໃໝ່ເດືອນນີ້
    const newUsersThisMonth = users.filter(u => 
      new Date(u.createdAt) >= startOfMonth
    ).length;
    
    // ຜູ້ໃຊ້ທີ່ມີກິດຈະກຳໃນ 30 ວັນທີ່ຜ່ານມາ
    const activeUsersCount = users.filter(u => 
      new Date(u.createdAt) >= new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    ).length;
    
    // ຄຳສັ່ງຊື້ເດືອນນີ້
    const ordersThisMonth = orders.filter(o => 
      new Date(o.createdAt) >= startOfMonth
    );
    
    // ຄຳສັ່ງຊື້ເດືອນທີ່ແລ້ວ
    const ordersLastMonth = orders.filter(o => 
      new Date(o.createdAt) >= startOfLastMonth &&
      new Date(o.createdAt) < startOfMonth
    );

    // ຄຳນວນລາຍໄດ້
    const calculateRevenue = (orderList: Order[]) => {
      return orderList.reduce((total, order) => {
        return total + (order.amount || 0);
      }, 0);
    };

    const monthlyRevenue = calculateRevenue(ordersThisMonth);
    const lastMonthRevenue = calculateRevenue(ordersLastMonth);
    const totalRevenue = calculateRevenue(orders);

    // ຈັດຮູບແບບຂໍ້ມູນສຳລັບສົ່ງກັບ
    const dashboardData = {
      totalUsers,
      totalCourses,
      totalProducts: 0, // ບໍ່ມີ products ໃນລະບົບຄອສ
      totalOrders,
      totalRevenue,
      monthlyRevenue,
      lastMonthRevenue,
      newUsersThisMonth,
      activeUsers: activeUsersCount,
      revenueGrowth: lastMonthRevenue === 0 ? 100 : 
        ((monthlyRevenue - lastMonthRevenue) / lastMonthRevenue) * 100,
      stats: {
        ordersThisMonth: ordersThisMonth.length,
        ordersLastMonth: ordersLastMonth.length,
        averageOrderValue: ordersThisMonth.length > 0 ? 
          monthlyRevenue / ordersThisMonth.length : 0,
        totalEnrollments: enrollments.length,
        enrollmentsThisMonth: enrollments.filter(e => 
          new Date(e.enrolledAt) >= startOfMonth
        ).length
      }
    };

    return NextResponse.json(dashboardData);

  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
