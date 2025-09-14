import { NextRequest, NextResponse } from 'next/server';
import { productionDb, Order, User, Course } from '@/lib/productionDb';
import { verifyToken, extractTokenFromHeader } from '@/lib/auth';

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '') || request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });

    const payload = verifyToken(token);
    if (!payload) {
      return NextResponse.json({ error: 'Token ບໍ່ຖືກຕ້ອງ' }, { status: 401 });
    }

  const [orders, users, courses, settings] = await Promise.all([
      productionDb.readData<Order[]>('orders', []),
      productionDb.readData<User[]>('users', []),
      productionDb.readData<Course[]>('courses', []),
      productionDb.readData<any>('settings', {} as any),
    ]);

    const order = orders.find(o => o.id === params.id);
    if (!order) return NextResponse.json({ error: 'ບໍ່ພົບຄຳສັ່ງຊື້' }, { status: 404 });

    // Allow only admin or the order owner
    if (payload.role !== 'ADMIN' && order.userId !== payload.userId) {
      return NextResponse.json({ error: 'ບໍ່ໄດ້ຮັບອະນຸຍາດ' }, { status: 403 });
    }

  const user = users.find(u => u.id === order.userId);
  const course = order.courseId ? courses.find(c => c.id === order.courseId) : undefined;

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
        type: order.orderType || (order.courseId ? 'COURSE' : 'CART'),
      },
      customer: user ? { id: user.id, name: user.name, email: user.email } : null,
      item: course ? { id: course.id, title: course.title, price: course.price } : null,
      items: !course ? (order.items || []) : undefined,
      organization: org,
    };

    return NextResponse.json({ invoice });
  } catch (error) {
    console.error('Error generating invoice:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດ' }, { status: 500 });
  }
}
