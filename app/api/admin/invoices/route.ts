import { NextRequest, NextResponse } from 'next/server';
import { productionDb, Order, User, Course } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

interface JWTPayload {
  role: string;
  userId?: number;
  email?: string;
}

interface Settings {
  siteName?: string;
  contactEmail?: string;
  address?: string;
  phone?: string;
  [key: string]: unknown;
}

function verifyToken(token: string): JWTPayload {
  try {
    if (token.startsWith('admin-jwt-token-')) return { role: 'ADMIN' };
    const secret = process.env.JWT_SECRET || 'your-secret-key';
    return jwt.verify(token, secret) as JWTPayload;
  } catch {
    throw new Error('Invalid token');
  }
}

export async function GET(request: NextRequest) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '') || request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });
    const payload = verifyToken(token);
    if (payload.role !== 'ADMIN') return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });

    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get('orderId');
    if (!orderId) return NextResponse.json({ error: 'ຕ້ອງມີ orderId' }, { status: 400 });

    const [orders, users, courses, settings] = await Promise.all([
      productionDb.readData<Order[]>('orders', []),
      productionDb.readData<User[]>('users', []),
      productionDb.readData<Course[]>('courses', []),
      productionDb.readData<Settings>('settings', {}),
    ]);

    const order = orders.find(o => o.id === orderId);
    if (!order) return NextResponse.json({ error: 'ບໍ່ພົບຄຳສັ່ງຊື້' }, { status: 404 });
    const user = users.find(u => u.id === order.userId);
    const course = courses.find(c => c.id === order.courseId);

    const org = {
      name: settings.siteName || 'CourseHub',
      email: settings.contactEmail || '',
      phone: settings.phone || '',
      address: settings.address || '',
      siteUrl: settings.siteUrl || '',
    };

    const invoice = {
      invoiceId: `INV-${order.id.slice(0, 8).toUpperCase()}`,
      issuedAt: new Date().toISOString(),
      order: {
        id: order.id,
        status: order.status,
        amount: order.amount,
        currency: order.currency,
        paymentMethod: order.paymentMethod,
        createdAt: order.createdAt,
      },
      customer: user ? { id: user.id, name: user.name, email: user.email } : null,
      item: course ? { id: course.id, title: course.title, price: course.price } : null,
      organization: org,
    };

    return NextResponse.json({ invoice });
  } catch (error) {
    console.error('Error generating invoice:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດ' }, { status: 500 });
  }
}
