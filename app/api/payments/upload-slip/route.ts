import { NextRequest, NextResponse } from 'next/server';
import { productionDb, Order } from '@/lib/productionDb';
import { verifyToken as verifyJwt, extractTokenFromHeader } from '@/lib/auth';
import { sendAdminPaymentNotification } from '@/lib/email';
import { promises as fs } from 'fs';
import path from 'path';

export async function POST(request: NextRequest) {
  try {
    // Resolve user from Authorization header, cookie token, or x-user-id (dev)
    let userId: string | null = null;
    const authHeader = request.headers.get('authorization');
    const bearer = extractTokenFromHeader(authHeader);
    if (bearer) {
      const payload = verifyJwt(bearer);
      if (payload?.userId) userId = String(payload.userId);
    }
    if (!userId) {
      const cookieToken = request.cookies.get('token')?.value;
      if (cookieToken) {
        const payload = verifyJwt(cookieToken);
        if (payload?.userId) userId = String(payload.userId);
      }
    }
    if (!userId) {
      userId = request.headers.get('x-user-id');
    }
    
    if (!userId) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບຂໍ້ມູນຜູ້ໃຊ້' },
        { status: 401 }
      );
    }

    // Accept both multipart/form-data and JSON, and support query param orderId
    const contentType = request.headers.get('content-type') || '';
    let orderId: string | null = request.nextUrl.searchParams.get('orderId');
    let base64Slip: string | null = null;

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      orderId = orderId || (formData.get('orderId') as string) || null;
      // Support multiple field names for slip: paymentSlip, image, slip
      const paymentSlip = (formData.get('paymentSlip') || formData.get('image') || formData.get('slip')) as File | null;

      if (paymentSlip) {
        const bytes = await paymentSlip.arrayBuffer();
        const buffer = Buffer.from(bytes);
        base64Slip = `data:${paymentSlip.type};base64,${buffer.toString('base64')}`;
      }
    } else {
      const body = await request.json().catch(() => null);
      orderId = orderId || (body?.orderId ?? null);
      // Support different property names for the base64/image payload
      base64Slip = body?.paymentSlip || body?.image || body?.slip || null;
    }

    if (!orderId || !base64Slip) {
      return NextResponse.json(
        { error: 'ຂໍ້ມູນບໍ່ຄົບຖ້ວນ: ຕ້ອງມີ Order ID ແລະຫຼັກຖານການຊຳລະເງິນ' },
        { status: 400 }
      );
    }

    // Get orders
    const orders = await productionDb.readData<Order[]>('orders', []);
    const orderIndex = orders.findIndex(o => o.id === orderId && o.userId === userId);

    if (orderIndex === -1) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບຄຳສັ່ງຊື້' },
        { status: 404 }
      );
    }

    if (orders[orderIndex].status !== 'pending') {
      return NextResponse.json(
        { error: 'ຄໍາສັ່ງຊື້ນີ້ບໍ່ຢູ່ໃນສະຖານະລໍຖ້າການຊຳລະເງິນ' },
        { status: 400 }
      );
    }

    // Save the image file to filesystem
    let savedFileName: string | null = null;
    try {
      if (base64Slip.startsWith('data:')) {
        // Extract base64 data and file extension
        const matches = base64Slip.match(/^data:image\/([^;]+);base64,(.+)$/);
        if (matches) {
          const [, fileExtension, base64Data] = matches;
          const buffer = Buffer.from(base64Data, 'base64');
          
          // Generate unique filename
          const timestamp = Date.now();
          const randomString = Math.random().toString(36).substring(2, 15);
          savedFileName = `qr_${timestamp}_${randomString}.${fileExtension}`;
          
          // Ensure uploads directory exists
          const uploadsDir = path.join(process.cwd(), 'public', 'uploads', 'qr-codes');
          await fs.mkdir(uploadsDir, { recursive: true });
          
          // Save file
          const filePath = path.join(uploadsDir, savedFileName);
          await fs.writeFile(filePath, buffer);
          
          console.log('✅ Payment slip saved as file:', savedFileName);
        }
      }
    } catch (fileError) {
      console.error('❌ Failed to save payment slip file:', fileError);
      // Continue with database storage even if file saving fails
    }

    // Update order with payment slip
    orders[orderIndex] = {
      ...orders[orderIndex],
      paymentId: base64Slip,
      status: 'pending', // Will be changed to completed by admin verification
      updatedAt: new Date().toISOString()
    };

    await productionDb.writeData('orders', orders);

    // ສົ່ງອີເມລແຈ້ງເຕືອນ Admin ເມື່ອມີການອັບໂຫຼດສະລິບ
    try {
      const [users, courses] = await Promise.all([
        productionDb.readData<any[]>('users', []),
        productionDb.readData<any[]>('courses', [])
      ]);

      const user = users.find(u => u.id === userId);
      const firstItem = orders[orderIndex].items?.[0];
      const course = firstItem ? courses.find(c => c.id === firstItem.productId) : null;

      if (user && course) {
        await sendAdminPaymentNotification({
          id: orders[orderIndex].id,
          amount: orders[orderIndex].amount,
          customerEmail: user.email,
          customerName: user.name,
          courseTitle: course.title,
        });
        console.log('✅ Admin notification email sent for order:', orders[orderIndex].id);
      }
    } catch (emailError) {
      console.error('❌ Failed to send admin notification email:', emailError);
      // ບໍ່ໃຫ້ email error ເຮັດໃຫ້ upload ລົ້ມເຫຼວ
    }

    return NextResponse.json({
      success: true,
      message: 'ອັບໂຫຼດຫຼັກຖານການຊຳລະເງິນສຳເລັດ ລໍຖ້າການກວດສອບຈາກຜູ້ດູແລລະບົບ',
      orderId,
      status: 'PENDING'
    });

  } catch (error) {
    console.error('Error uploading payment slip:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການອັບໂຫຼດຫຼັກຖານການຊຳລະເງິນ' },
      { status: 500 }
    );
  }
}
