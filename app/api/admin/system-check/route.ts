import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User, Course } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

// Admin verification (matches other admin routes' behavior)
async function verifyAdminToken(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;

    const token = authHeader.substring(7);

    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any;
    const users = await productionDb.readData<User[]>('users', []);
    const user = users.find(u => String(u.id) === String(decoded.userId) && u.role === 'ADMIN');
    
    return user || null;
  } catch (error) {
    return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    // Verify admin token
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('🔍 System check started by admin:', admin.id);

    const systemStatus = {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      services: {} as Record<string, any>,
      statistics: {} as Record<string, any>
    };

    // Check database connectivity
    try {
      await productionDb.ensureDataDirectory();
      console.log('✅ Database: Connected');
      systemStatus.services.database = {
        status: 'connected',
        type: 'JSON File System'
      };
    } catch (error) {
      console.error('❌ Database: Failed', error);
      systemStatus.services.database = {
        status: 'error',
        error: error instanceof Error ? error.message : 'Unknown error'
      };
      systemStatus.status = 'degraded';
    }

    // Check data statistics
    try {
      const [users, courses, orders, enrollments] = await Promise.all([
        productionDb.readData<User[]>('users', []),
        productionDb.readData<Course[]>('courses', []),
        productionDb.readData<any[]>('orders', []),
        productionDb.readData<any[]>('enrollments', [])
      ]);

      systemStatus.statistics = {
        users: {
          total: users.length,
          active: users.filter(u => u.isActive).length,
          admins: users.filter(u => u.role === 'ADMIN').length
        },
        courses: {
          total: courses.length,
          active: courses.filter(c => c.isActive).length
        },
        orders: {
          total: orders.length,
          completed: orders.filter(o => o.status === 'COMPLETED').length,
          pending: orders.filter(o => o.status === 'PENDING').length
        },
        enrollments: {
          total: enrollments.length
        }
      };

      console.log('📊 Statistics collected');
    } catch (error) {
      console.error('❌ Statistics collection failed:', error);
      systemStatus.statistics.error = error instanceof Error ? error.message : 'Failed to collect statistics';
      systemStatus.status = 'degraded';
    }

    // Check file system permissions
    try {
      const testData = { test: true, timestamp: new Date().toISOString() };
      await productionDb.writeData('_system_check', testData);
      
      systemStatus.services.fileSystem = {
        status: 'writable',
        permissions: 'read/write'
      };
      console.log('✅ File System: Writable');
    } catch (error) {
      console.error('❌ File System: Write failed', error);
      systemStatus.services.fileSystem = {
        status: 'error',
        error: error instanceof Error ? error.message : 'Write permission denied'
      };
      systemStatus.status = 'degraded';
    }

    // Check environment variables
    const envVars = {
      JWT_SECRET: !!process.env.JWT_SECRET,
      NEXTAUTH_SECRET: !!process.env.NEXTAUTH_SECRET,
      SMTP_HOST: !!process.env.SMTP_HOST,
      SMTP_USER: !!process.env.SMTP_USER
    };

    systemStatus.services.environment = {
      status: Object.values(envVars).every(Boolean) ? 'configured' : 'incomplete',
      variables: envVars
    };

    console.log('🔍 System check completed:', systemStatus.status);

    return NextResponse.json({
      message: 'System check completed',
      ...systemStatus
    });

  } catch (error) {
    console.error('💥 System check failed:', error);
    return NextResponse.json({
      error: 'System check failed',
      details: error instanceof Error ? error.message : 'Unknown error',
      status: 'error',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}
