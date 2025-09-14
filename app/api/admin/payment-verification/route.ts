import { NextRequest, NextResponse } from 'next/server';
import { productionDb, Order, Enrollment } from '@/lib/productionDb';
import { sendPaymentConfirmationEmail } from '@/lib/email';
import { User, Course } from '@/types';
import jwt from 'jsonwebtoken';

// Function to verify admin token
async function verifyAdminToken(request: NextRequest): Promise<User | null> {
  try {
    const authHeader = request.headers.get('authorization');
    console.log('🔍 Auth header:', authHeader ? 'Present' : 'Missing');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      console.log('❌ No valid authorization header');
      return null;
    }

    const token = authHeader.substring(7);
    console.log('🔑 Token extracted, length:', token.length);
    
    const jwtSecret = process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024';
    console.log('🔑 Using JWT secret length:', jwtSecret.length);
    
    const decoded = jwt.verify(token, jwtSecret) as jwt.JwtPayload & { userId: string };
    console.log('✅ Token decoded successfully, userId:', decoded.userId);
    
    const users = await productionDb.readData<User[]>('users', []);
    console.log('👥 Total users in database:', users.length);
    console.log('👤 Looking for userId:', decoded.userId, 'type:', typeof decoded.userId);
    
    // Convert both to string for comparison
    const user = users.find(u => u.id.toString() === decoded.userId.toString());
    
    if (user) {
      console.log('👤 Found user:', user.email, 'role:', user.role);
    } else {
      console.log('❌ User not found for userId:', decoded.userId);
    }
    
    // Check for both uppercase ADMIN and lowercase admin in role field
    const userRole = user?.role?.toString().toUpperCase();
    const isAdmin = user && userRole === 'ADMIN';
    console.log('🔍 Is admin?', isAdmin, 'User role:', userRole);
    
    return isAdmin ? user : null;
  } catch (error) {
    console.log('❌ Token verification failed:', error.message);
    return null;
  }
}

// GET: Get all pending payments for admin review
export async function GET(request: NextRequest) {
  try {
    console.log('🔍 Payment verification API called');
    const admin = await verifyAdminToken(request);
    if (!admin) {
      console.log('❌ Unauthorized access to payment verification');
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    console.log('✅ Admin verified for payment verification');
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'PENDING';
    console.log('📊 Fetching payment status:', status);

    // Get orders, users, and courses
    const [orders, users, courses] = await Promise.all([
      productionDb.readData<Order[]>('orders', []),
      productionDb.readData<User[]>('users', []),
      productionDb.readData<Course[]>('courses', [])
    ]);

    // Filter orders by status and include payment slip
    const filteredOrders = orders
      .filter(order => order.status === status && order.paymentSlip)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    console.log(`📋 Found ${filteredOrders.length} payment slips with status: ${status}`);

    // Map to UI-friendly shape expected by admin page (payments array)
    const payments = filteredOrders.map(order => {
      const user = users.find(u => u.id === order.userId);
      const course = courses.find(c => c.id === order.courseId);

      // Map order.status (PENDING/COMPLETED/CANCELLED) to UI status (pending/approved/rejected)
      const statusMap: Record<string, 'pending' | 'approved' | 'rejected'> = {
        PENDING: 'pending',
        PAID: 'approved',
        COMPLETED: 'approved',
        CANCELLED: 'rejected'
      };

      return {
        id: order.id,
        orderId: order.id,
        userId: order.userId,
        userName: user?.name ?? 'ບໍ່ຮູ້ຊື່',
        userEmail: user?.email ?? '-',
        courseTitle: course?.title ?? 'ບໍ່ຮູ້ຄອສ',
        amount: order.amount || order.totalAmount || 0,
        currency: order.currency || 'LAK',
        paymentMethod: order.paymentMethod,
        paymentSlip: order.paymentSlip,
        status: statusMap[order.status] ?? 'pending',
        createdAt: order.createdAt,
        notes: undefined
      };
    });

    console.log(`✅ Returning ${payments.length} payments to frontend`);
    return NextResponse.json({
      payments, // UI expects this key
      slips: payments, // Backward compatibility for 'slips' key
      orders: filteredOrders, // Backward compatibility for any other callers
      total: payments.length
    });

  } catch (error) {
    console.error('Error fetching payment verifications:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນການຊຳລະເງິນ' },
      { status: 500 }
    );
  }
}

// POST: Approve or reject payment
export async function POST(request: NextRequest) {
  try {
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { orderId, action, reason } = await request.json();

    if (!orderId || !action || (action !== 'approve' && action !== 'reject')) {
      return NextResponse.json(
        { error: 'ຂໍ້ມູນບໍ່ຖືກຕ້ອງ: ຕ້ອງມີ orderId ແລະ action (approve/reject)' },
        { status: 400 }
      );
    }

    // Get orders and enrollments
    const [orders, enrollments] = await Promise.all([
      productionDb.readData<Order[]>('orders', []),
      productionDb.readData<Enrollment[]>('enrollments', [])
    ]);

    const orderIndex = orders.findIndex(o => o.id === orderId);

    if (orderIndex === -1) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບຄຳສັ່ງຊື້' },
        { status: 404 }
      );
    }

    const order = orders[orderIndex];

    if (order.status !== 'pending') {
      return NextResponse.json(
        { error: 'ຄຳສັ່ງຊື້ນີ້ບໍ່ຢູ່ໃນສະຖານະລໍລການຕົວຈສອບ' },
        { status: 400 }
      );
    }

    if (action === 'approve') {
      // Get user and course data for email
      const [users, courses] = await Promise.all([
        productionDb.readData<User[]>('users', []),
        productionDb.readData<Course[]>('courses', [])
      ]);

      const user = users.find(u => u.id === order.userId);
      const course = courses.find(c => c.id === order.courseId);

      if (!user || !course) {
        return NextResponse.json(
          { error: 'ບໍ່ພົບຂໍ້ມູນຜູ້ໃຊ້ຫຼືຄອສ' },
          { status: 404 }
        );
      }

      // Approve payment
      orders[orderIndex] = {
        ...order,
        status: 'completed',
        updatedAt: new Date().toISOString()
      };

      // Create enrollment
      const newEnrollment: Enrollment = {
        id: productionDb.generateId(),
        userId: order.userId,
        courseId: order.courseId!,
        progress: 0,
        enrolledAt: new Date().toISOString()
      };

      enrollments.push(newEnrollment);

      // Save both orders and enrollments
      await Promise.all([
        productionDb.writeData('orders', orders),
        productionDb.writeData('enrollments', enrollments)
      ]);

      // ສົ່ງອີເມລຢືນຢັນການຊຳລະເງິນໃຫ້ຜູ້ໃຊ້
      try {
        await sendPaymentConfirmationEmail(user.email, {
          userName: user.name,
          courseTitle: course.title,
          orderId: order.id,
          amount: order.totalAmount
        });
        console.log('✅ Payment confirmation email sent to:', user.email);
      } catch (emailError) {
        console.error('❌ Failed to send payment confirmation email:', emailError);
      }

      // ພິມໃບເສັດອັດຕະໂນມັດຫາກເປີດໃຊ້ງານ
      try {
        // ສ້າງຂໍ້ມູນສຳລັບພິມ
        const printData = {
          orderId: order.id,
          customerName: user.name,
          customerPhone: user.phone || '',
          customerEmail: user.email,
          items: [
            {
              name: course.title,
              quantity: 1,
              price: order.amount,
              total: order.amount
            }
          ],
          subtotal: order.amount,
          total: order.amount,
          paymentMethod: order.paymentMethod || 'ໂອນເງິນ',
          orderDate: order.createdAt,
          notes: 'ໄດ້ຮັບການອະນຸມັດການຊຳລະເງິນແລ້ວ'
        };

        // ເພີ່ມງານພິມລົງໃນ queue
        const printJobs = await productionDb.readData<any[]>('printJobs', []);
        const newPrintJob = {
          id: productionDb.generateId(),
          orderId: order.id,
          customerName: user.name,
          customerPhone: user.phone || '',
          customerEmail: user.email,
          items: printData.items,
          subtotal: order.amount,
          total: order.amount,
          paymentMethod: order.paymentMethod || 'ໂອນເງິນ',
          orderDate: order.createdAt,
          notes: 'ໄດ້ຮັບການອະນຸມັດການຊຳລະເງິນແລ້ວ',
          status: 'pending',
          createdAt: new Date().toISOString()
        };
        
        printJobs.push(newPrintJob);
        await productionDb.writeData('printJobs', printJobs);
        
        console.log('📄 Print job added to queue:', newPrintJob.id);
        
      } catch (printError) {
        console.error('❌ Failed to add print job to queue:', printError);
      }

      return NextResponse.json({
        success: true,
        message: 'ອະນຸມັດການຊຳລະເງິນສຳເລັດ ຜູ້ໃຊ້ສາມາດເຂົ້າຮຽນໄດ້ແລ້ວ',
        orderId,
        enrollmentId: newEnrollment.id
      });

    } else if (action === 'reject') {
      // Reject payment
      orders[orderIndex] = {
        ...order,
        status: 'cancelled',
        updatedAt: new Date().toISOString()
      };

      await productionDb.writeData('orders', orders);

      return NextResponse.json({
        success: true,
        message: 'ປະຕິເສດການຊຳລະເງິນ',
        orderId,
        reason: reason || 'ບໍ່ລະບຸເຫດຜົນ'
      });
    }

  } catch (error) {
    console.error('Error processing payment verification:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການຕິດຕາມການຊຳລະເງິນ' },
      { status: 500 }
    );
  }
}
