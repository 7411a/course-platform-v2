import { NextRequest, NextResponse } from 'next/server';
import { productionDb, Order, User, Course } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

function verifyToken(token: string) {
  try {
    const secret = process.env.JWT_SECRET || 'your-secret-key';
    return jwt.verify(token, secret) as { userId: string; email: string; role: 'ADMIN' | 'USER' };
  } catch (error) {
    throw new Error('Invalid token');
  }
}

// ອັບໂຫຼດສະລິບການໂອນເງິນ
export async function PUT(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '') || 
                   request.cookies.get('token')?.value;
    
    if (!token) {
      return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });
    }

    const payload = verifyToken(token);
    const contentType = request.headers.get('content-type') || '';
    let base64Slip: string | null = null;

    // Support both JSON body (base64) and multipart form-data (File)
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('paymentSlip') as File | null;
      if (file) {
        const bytes = await file.arrayBuffer();
        const buffer = Buffer.from(bytes);
        base64Slip = `data:${file.type};base64,${buffer.toString('base64')}`;
      }
    } else {
      const json = await request.json().catch(() => null) as any;
      base64Slip = json?.paymentSlip ?? null;
    }

    if (!base64Slip) {
      return NextResponse.json({ error: 'ກະລຸນາແນບສະລິບການໂອນເງິນ' }, { status: 400 });
    }

    const { id } = await ctx.params;

    // ໂຫຼດຄຳສັ່ງຊື້ທັງໝົດ
    const orders = await productionDb.readData<Order[]>('orders', []);
    const idx = orders.findIndex(o => o.id === id && o.userId === payload.userId);

    if (idx === -1) {
      return NextResponse.json({ error: 'ບໍ່ພົບຄຳສັ່ງຊື້' }, { status: 404 });
    }

    // ກວດສອບສະຖານະຄຳສັ່ງຊື້ ຕ້ອງເປັນ PENDING ເທົ່ານັ້ນ
    if (orders[idx].status !== 'pending') {
      return NextResponse.json({ 
        error: 'ຄຳສັ່ງຊື້ນີ້ບໍ່ສາມາດອັບໂຫຼດສະລິບໄດ້ແລ້ວ' 
      }, { status: 400 });
    }

    // ອັບເດດສະລິບການໂອນເງິນ
    orders[idx] = {
      ...orders[idx],
      paymentSlip: base64Slip,
      updatedAt: new Date().toISOString()
    };

    await productionDb.writeData('orders', orders);

    // Return the updated order directly to match client expectations
    return NextResponse.json(orders[idx]);

  } catch (error) {
    console.error('Error uploading payment slip:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດ' }, { status: 500 });
  }
}

// ເບິ່ງລາຍລະອຽດຄຳສັ່ງຊື້
export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const token = request.headers.get('authorization')?.replace('Bearer ', '') || 
                   request.cookies.get('token')?.value;
    
    if (!token) {
      return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });
    }

    const payload = verifyToken(token);

    const { id } = await ctx.params;

    const orders = await productionDb.readData<Order[]>('orders', []);
    const order = orders.find(o => o.id === id);

    if (!order) {
      return NextResponse.json({ error: 'ບໍ່ພົບຄຳສັ່ງຊື້' }, { status: 404 });
    }

    if (payload.role !== 'ADMIN' && order.userId !== payload.userId) {
      return NextResponse.json({ error: 'ບໍ່ໄດ້ຮັບອະນຸຍາດ' }, { status: 403 });
    }

    // ແນບຂໍ້ມູນຜູ້ໃຊ້ແລະຄອສແບບຫຍໍ້ສຳລັບການສະແດງຜົນ
  const users = await productionDb.readData<User[]>('users', []);
  const courses = await productionDb.readData<Course[]>('courses', []);

  const user = users.find(u => u.id === order.userId);
  const course = order.courseId ? courses.find(c => c.id === order.courseId) : undefined;

    return NextResponse.json({ 
      order: {
        ...order,
        user: user ? { name: user.name, email: user.email } : undefined,
        course: course ? { title: course.title, price: course.price } : undefined
      }
    });

  } catch (error) {
    console.error('Error fetching order:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດ' }, { status: 500 });
  }
}
