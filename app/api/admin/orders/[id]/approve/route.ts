import { NextRequest, NextResponse } from 'next/server';
import { productionDb, Order, Enrollment, User } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

function verifyToken(token: string) {
  try {
    // For development - accept mock admin tokens
    if (token.startsWith('admin-jwt-token-')) {
      return {
        userId: '',
        email: '',
        role: 'ADMIN'
      };
    }
    
    // For production - verify real JWT
    const secret = process.env.JWT_SECRET || 'your-secret-key';
    return jwt.verify(token, secret) as any;
  } catch {
    throw new Error('Invalid token');
  }
}

// ອະນຸມັດຫຼືປະຕິເສດການຊຳລະເງິນ
export async function PUT(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  try {
    const bearer = request.headers.get('authorization')?.replace('Bearer ', '');
    const token = bearer || request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });
    }

    const payload = verifyToken(token);
    const userRole = payload.role;

    if (userRole !== 'ADMIN') {
      return NextResponse.json({ error: 'ບໍ່ມີສິດເຂົ້າເຖິງ' }, { status: 403 });
    }

    const { action, reason } = await request.json(); // action: 'approve' | 'reject'

    const { id } = await ctx.params;

    const orders = await productionDb.readData<Order[]>('orders', []);
    const idx = orders.findIndex(o => o.id === id);
    if (idx === -1) {
      return NextResponse.json({ error: 'ບໍ່ພົບຄຳສັ່ງຊື້' }, { status: 404 });
    }

    const order = orders[idx];
    if (order.status !== 'pending') {
      return NextResponse.json({ 
        error: 'ຄຳສັ່ງຊື້ນີ້ບໍ່ໄດ້ຢູ່ໃນສະຖານະລໍລການອະນຸມັດ' 
      }, { status: 400 });
    }

    if (action === 'approve') {
      orders[idx] = { ...order, status: 'completed', updatedAt: new Date().toISOString() };
      await productionDb.writeData('orders', orders);

      // If this is a course order, create enrollment
      if (order.courseId) {
        const enrollments = await productionDb.readData<Enrollment[]>('enrollments', []);
        const already = enrollments.some(e => e.userId === order.userId && e.courseId === order.courseId);
        if (!already) {
          const newEnrollment: Enrollment = {
            id: productionDb.generateId(),
            userId: order.userId,
            courseId: order.courseId,
            progress: 0,
            enrolledAt: new Date().toISOString(),
          };
          enrollments.push(newEnrollment);
          await productionDb.writeData('enrollments', enrollments);
        }
      }

      const [users, courses] = await Promise.all([
        productionDb.readData<User[]>('users', []),
        productionDb.readData<any[]>('courses', []),
      ]);
      const user = users.find(u => u.id === order.userId);
      const course = order.courseId ? courses.find(c => c.id === order.courseId) : undefined;

      return NextResponse.json({
        message: 'ອະນຸມັດການຊຳລະເງິນເລີຽບຮ້ອຍແລ້ວ',
        order: {
          ...orders[idx],
          user: user ? { id: user.id, name: user.name, email: user.email } : null,
          course: course ? { id: course.id, title: course.title, price: course.price } : null,
        },
      });
    }

    if (action === 'reject') {
      orders[idx] = { ...order, status: 'cancelled', updatedAt: new Date().toISOString() };
      await productionDb.writeData('orders', orders);
      return NextResponse.json({ message: 'ປະຕິເສດການຊຳລະເງິນ', order: orders[idx], reason: reason || 'ບໍ່ລະບຸເຫດຜົນ' });
    }

    return NextResponse.json({ error: 'ການດຳເນີນການບໍ່ຖືກຕ້ອງ' }, { status: 400 });
  } catch (error) {
    console.error('Error processing payment approval:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດ' }, { status: 500 });
  }
}
