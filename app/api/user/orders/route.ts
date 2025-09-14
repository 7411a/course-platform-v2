import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User, Order, Course } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

// Default users (same as in other routes)
const defaultUsers: User[] = [];

// Empty default data - use real database data
const defaultCourses: Course[] = [];

// Empty default data - use real database data
const defaultOrders: Order[] = [];

// ຟັງຊັນກວດສອບ JWT Token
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

    // Get user's orders from database
    const orders = await productionDb.readData<Order[]>('orders', defaultOrders);
    const courses = await productionDb.readData<Course[]>('courses', defaultCourses);
    
    // Filter orders for current user
    const userOrders = orders.filter(order => String(order.userId) === String(user.id));
    
    // Transform orders to include course information
    const ordersWithDetails = userOrders.map(order => {
      // Get course from the first item (assuming single course per order)
      const firstItem = order.items && order.items.length > 0 ? order.items[0] : null;
      const course = firstItem && firstItem.courseId 
        ? courses.find(c => c.id === firstItem.courseId)
        : null;
        
      return {
        id: order.id,
        total: order.amount,
        status: order.status,
        createdAt: new Date(order.createdAt),
        paymentMethod: order.paymentMethod,
        items: order.items,
        course: course ? {
          id: course.id,
          title: course.title,
          description: course.description,
          price: course.price,
          thumbnail: course.thumbnail || '/placeholder-course.jpg'
        } : null
      };
    });

    return NextResponse.json({
      success: true,
      orders: ordersWithDetails
    });

  } catch (error) {
    console.error('Error fetching user orders:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
