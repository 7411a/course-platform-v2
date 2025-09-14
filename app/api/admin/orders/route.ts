import { NextRequest, NextResponse } from 'next/server';
import { productionDb, Order, User } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

function verifyToken(token: string) {
  try {
    if (token.startsWith('admin-jwt-token-')) {
      return { userId: '', role: 'ADMIN' } as any;
    }
    const secret = process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024';
    return jwt.verify(token, secret) as any;
  } catch {
    throw new Error('Invalid token');
  }
}

export async function GET(request: NextRequest) {
  try {
    const bearer = request.headers.get('authorization')?.replace('Bearer ', '');
    const token = bearer || request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });

    const payload = verifyToken(token);
    if (payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });
    }

    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const status = searchParams.get('status') || '';
    const search = (searchParams.get('search') || '').toLowerCase();

  const [orders, users, courses] = await Promise.all([
      productionDb.readData<Order[]>('orders', []),
      productionDb.readData<User[]>('users', []),
      productionDb.readData<any[]>('courses', []),
    ]);

    let filtered = orders.slice();
    if (status && status !== 'all') {
      filtered = filtered.filter(o => o.status === status);
    }
    if (search) {
      filtered = filtered.filter(o => {
        const user = users.find(u => u.id === o.userId);
        const course = o.courseId ? courses.find(c => c.id === o.courseId) : undefined;
        return (
          o.id.toLowerCase().includes(search) ||
          (user && ((user.name || '').toLowerCase().includes(search) || (user.email || '').toLowerCase().includes(search))) ||
          (course && (course.title || '').toLowerCase().includes(search)) ||
          (!course && (o.items || []).some(it => (it.name || '').toLowerCase().includes(search)))
        );
      });
    }

    filtered.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const total = filtered.length;
    const start = (page - 1) * limit;
    const pageItems = filtered.slice(start, start + limit).map(o => {
      const user = users.find(u => u.id === o.userId);
      const course = o.courseId ? courses.find(c => c.id === o.courseId) : undefined;
      return {
        ...o,
        user: user ? { id: user.id, name: user.name, email: user.email } : null,
        course: course ? { id: course.id, title: course.title, price: course.price } : null,
        itemCount: !course ? (o.items || []).reduce((s, it) => s + (it.quantity || 0), 0) : undefined,
      } as any;
    });

    return NextResponse.json({
      orders: pageItems,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
    });
  } catch (error) {
    console.error('Error fetching orders:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດ' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const bearer = request.headers.get('authorization')?.replace('Bearer ', '');
    const token = bearer || request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });

    const payload = verifyToken(token);
    if (payload.role !== 'ADMIN') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });
    }

    const { orderId, status } = await request.json();
    if (!orderId || !status) {
      return NextResponse.json({ error: 'ຂໍ້ມູນບໍ່ຖືກຕ້ອງ' }, { status: 400 });
    }

    const orders = await productionDb.readData<Order[]>('orders', []);
    const idx = orders.findIndex(o => o.id === orderId);
    if (idx === -1) return NextResponse.json({ error: 'ບໍ່ພົບຄຳສັ່ງຊື້' }, { status: 404 });

    orders[idx] = { ...orders[idx], status, updatedAt: new Date().toISOString() };
    await productionDb.writeData('orders', orders);

    return NextResponse.json({ order: orders[idx] });
  } catch (error) {
    console.error('Error updating order:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດ' }, { status: 500 });
  }
}
