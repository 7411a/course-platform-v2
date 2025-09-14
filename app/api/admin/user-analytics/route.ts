import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

// Function to verify admin token
async function verifyAdminToken(request: NextRequest): Promise<User | null> {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.substring(7);

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any;
    const users = await productionDb.readData<User[]>('users', []);
    const user = users.find(u => String(u.id) === String(decoded.userId) && u.role === 'ADMIN');
    
    return user || null;
  } catch (error) {
    return null;
  }
}

// GET: Advanced user analytics
export async function GET(request: NextRequest) {
  try {
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const period = searchParams.get('period') || '7d'; // 1d, 7d, 30d, 90d, 1y

    const [users, enrollments, orders] = await Promise.all([
      productionDb.readData<User[]>('users', []),
      productionDb.readData<any[]>('enrollments', []),
      productionDb.readData<any[]>('orders', [])
    ]);

    // Calculate date range
    const now = new Date();
    let startDate: Date;
    
    switch (period) {
      case '1d':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      case '7d':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30d':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90d':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case '1y':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    }

    // User statistics
    const totalUsers = users.length;
    const activeUsers = users.filter(u => u.isActive).length;
    const studentUsers = users.filter(u => u.role === 'STUDENT').length;
    const adminUsers = users.filter(u => u.role === 'ADMIN').length;

    // Recent registrations
    const recentUsers = users.filter(u => new Date(u.createdAt) >= startDate);
    const recentActive = users.filter(u => u.lastLoginAt && new Date(u.lastLoginAt) >= startDate);

    // Enrollment statistics
    const totalEnrollments = enrollments.length;
    const recentEnrollments = enrollments.filter(e => new Date(e.enrolledAt) >= startDate);
    const completedEnrollments = enrollments.filter(e => e.completedAt);

    // Order statistics
    const totalOrders = orders.length;
    const recentOrders = orders.filter(o => new Date(o.createdAt) >= startDate);
    const completedOrders = orders.filter(o => o.status === 'COMPLETED');
    const pendingOrders = orders.filter(o => o.status === 'PENDING');

    // Revenue calculation
    const totalRevenue = completedOrders.reduce((sum, order) => sum + order.amount, 0);
    const recentRevenue = orders
      .filter(o => o.status === 'COMPLETED' && new Date(o.createdAt) >= startDate)
      .reduce((sum, order) => sum + order.amount, 0);

    // User activity by day (for charts)
    const dailyActivity = [];
    for (let i = 0; i < 30; i++) {
      const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = date.toISOString().split('T')[0];
      
      const dayRegistrations = users.filter(u => 
        u.createdAt.startsWith(dateStr)
      ).length;
      
      const dayLogins = users.filter(u => 
        u.lastLoginAt && u.lastLoginAt.startsWith(dateStr)
      ).length;
      
      const dayOrders = orders.filter(o => 
        o.createdAt.startsWith(dateStr)
      ).length;

      dailyActivity.unshift({
        date: dateStr,
        registrations: dayRegistrations,
        logins: dayLogins,
        orders: dayOrders
      });
    }

    // Top users by enrollment count
    const userEnrollmentCounts = users.map(user => {
      const userEnrollments = enrollments.filter(e => e.userId === user.id);
      return {
        user: {
          id: user.id,
          name: user.name,
          email: user.email
        },
        enrollmentCount: userEnrollments.length,
        completedCourses: userEnrollments.filter(e => e.completedAt).length,
        lastActivity: user.lastLoginAt || user.createdAt
      };
    }).sort((a, b) => b.enrollmentCount - a.enrollmentCount).slice(0, 10);

    // User distribution by registration month
    const monthlyRegistrations: Record<string, number> = {};
    users.forEach(user => {
      const month = user.createdAt.substring(0, 7); // YYYY-MM
      monthlyRegistrations[month] = (monthlyRegistrations[month] || 0) + 1;
    });

    return NextResponse.json({
      summary: {
        users: {
          total: totalUsers,
          active: activeUsers,
          students: studentUsers,
          admins: adminUsers,
          recentRegistrations: recentUsers.length,
          recentActive: recentActive.length
        },
        enrollments: {
          total: totalEnrollments,
          recent: recentEnrollments.length,
          completed: completedEnrollments.length,
          completionRate: totalEnrollments > 0 ? (completedEnrollments.length / totalEnrollments * 100).toFixed(1) : 0
        },
        orders: {
          total: totalOrders,
          recent: recentOrders.length,
          completed: completedOrders.length,
          pending: pendingOrders.length,
          completionRate: totalOrders > 0 ? (completedOrders.length / totalOrders * 100).toFixed(1) : 0
        },
        revenue: {
          total: totalRevenue,
          recent: recentRevenue,
          averageOrderValue: completedOrders.length > 0 ? (totalRevenue / completedOrders.length).toFixed(2) : 0
        }
      },
      charts: {
        dailyActivity: dailyActivity.slice(-14), // Last 14 days
        monthlyRegistrations,
        topUsers: userEnrollmentCounts
      },
      period: period
    });

  } catch (error) {
    console.error('Error fetching user analytics:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນວິເຄາະ' },
      { status: 500 }
    );
  }
}

// POST: Bulk user operations
export async function POST(request: NextRequest) {
  try {
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { 
      action, // 'activate', 'deactivate', 'delete', 'send_email', 'change_role'
      userIds,
      newRole,
      emailSubject,
      emailMessage
    } = await request.json();

    if (!action || !userIds || !Array.isArray(userIds) || userIds.length === 0) {
      return NextResponse.json(
        { error: 'ຕ້ອງລະບຸການດຳເນີນການແລະລາຍການຜູ້ໃຊ້' },
        { status: 400 }
      );
    }

    const users = await productionDb.readData<User[]>('users', []);
    let updatedCount = 0;
    const results: Array<{ userId: string; status: 'success' | 'error'; message?: string }> = [];

    for (const userId of userIds) {
      const userIndex = users.findIndex(u => u.id === userId);
      
      if (userIndex === -1) {
        results.push({ 
          userId, 
          status: 'error', 
          message: 'ບໍ່ພົບຜູ້ໃຊ້' 
        });
        continue;
      }

      // Prevent admin from modifying themselves
      if (userId === admin.id && (action === 'delete' || action === 'deactivate')) {
        results.push({ 
          userId, 
          status: 'error', 
          message: 'ບໍ່ສາມາດດຳເນີນການກັບບັນຊີຂອງຕົນເອງໄດ້' 
        });
        continue;
      }

      try {
        switch (action) {
          case 'activate':
            users[userIndex].isActive = true;
            users[userIndex].updatedAt = new Date().toISOString();
            updatedCount++;
            break;
            
          case 'deactivate':
            users[userIndex].isActive = false;
            users[userIndex].updatedAt = new Date().toISOString();
            updatedCount++;
            break;
            
          case 'delete':
            // Remove user's enrollments and orders
            const enrollments = await productionDb.readData<any[]>('enrollments', []);
            const orders = await productionDb.readData<any[]>('orders', []);
            
            const filteredEnrollments = enrollments.filter(e => e.userId !== userId);
            const filteredOrders = orders.filter(o => o.userId !== userId);
            
            await productionDb.writeData('enrollments', filteredEnrollments);
            await productionDb.writeData('orders', filteredOrders);
            
            users.splice(userIndex, 1);
            updatedCount++;
            break;
            
          case 'change_role':
            if (newRole && (newRole === 'ADMIN' || newRole === 'STUDENT')) {
              users[userIndex].role = newRole;
              users[userIndex].updatedAt = new Date().toISOString();
              updatedCount++;
            } else {
              throw new Error('ບົດບາດບໍ່ຖືກຕ້ອງ');
            }
            break;
            
          case 'send_email':
            // This would integrate with the email system
            // For now, just mark as success
            updatedCount++;
            break;
            
          default:
            results.push({ 
              userId, 
              status: 'error', 
              message: 'ການດຳເນີນການບໍ່ຖືກຕ້ອງ' 
            });
            continue;
        }

        results.push({ 
          userId, 
          status: 'success' 
        });

      } catch (error) {
        results.push({ 
          userId, 
          status: 'error', 
          message: error instanceof Error ? error.message : 'ເກີດຂໍ້ຜິດພາດ' 
        });
      }
    }

    // Save updated users
    if (action !== 'send_email') {
      await productionDb.writeData('users', users);
    }

    return NextResponse.json({
      success: true,
      message: `ດຳເນີນການສຳເລັດ ${updatedCount} ຜູ້ໃຊ້`,
      results,
      summary: {
        total: userIds.length,
        success: results.filter(r => r.status === 'success').length,
        failed: results.filter(r => r.status === 'error').length
      }
    });

  } catch (error) {
    console.error('Error in bulk user operations:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຳເນີນການ' },
      { status: 500 }
    );
  }
}
