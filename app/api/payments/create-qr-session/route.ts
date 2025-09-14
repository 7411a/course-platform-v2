import { NextRequest, NextResponse } from 'next/server';
import { productionDb, Course, Enrollment, User, Settings, Order } from '@/lib/productionDb';
import { verifyToken as verifyJwt, extractTokenFromHeader } from '@/lib/auth';
import { sendOrderConfirmationEmail } from '@/lib/email';

// Default data arrays
const defaultCourses: Course[] = [];

const defaultUsers: User[] = [];

const defaultEnrollments: Enrollment[] = [];

export async function POST(request: NextRequest) {
  try {
    const { courseId, currency = 'THB' } = await request.json();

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

    if (currency !== 'THB' && currency !== 'LAK') {
      return NextResponse.json(
        { error: 'ສະກຸນເງິນບໍ່ຖືກຕ້ອງ: ຕ້ອງເປັນ THB ຫຼື LAK' },
        { status: 400 }
      );
    }

    // Get settings and courses from ProductionDatabase
    const [settings, courses, users] = await Promise.all([
      productionDb.readData<Settings>('settings', {} as Settings),
      productionDb.readData<Course[]>('courses', defaultCourses),
      productionDb.readData<User[]>('users', defaultUsers)
    ]);
    
    const course = courses.find(c => c.id === courseId && c.isActive);

    if (!course) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບຄອສນີ້' },
        { status: 404 }
      );
    }

    // ກວດສອບວ່າລົງທະບຽນແລ້ວຫຼືບໍ່
    const enrollments = await productionDb.readData<Enrollment[]>('enrollments', defaultEnrollments);
    const existingEnrollment = enrollments.find(e => e.userId === userId && e.courseId === courseId);

    if (existingEnrollment) {
      return NextResponse.json(
        { error: 'ທ່ານໄດ້ລົງທະບຽນຄອສນີ້ແລ້ວ' },
        { status: 400 }
      );
    }

    // ດຶງຂໍ້ມູນຜູ້ໃຊ້ຈາກ ProductionDatabase
    const user = users.find(u => u.id === userId);

    if (!user) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບຂໍ້ມູນຜູ້ໃຊ້' },
        { status: 404 }
      );
    }

    // ຊອກຫາຜູ້ສອນ
    const instructor = users.find(u => u.id === course.instructorId);

    // Calculate price based on currency
    let amount = course.price;
    let paymentMethod: 'QR_CODE_THB' | 'QR_CODE_LAK' = 'QR_CODE_THB';
    
    if (currency === 'LAK') {
      amount = course.price * (settings.exchangeRate || 2800);
      paymentMethod = 'QR_CODE_LAK';
    }

    // Check if QR payment is enabled and QR code exists
    if (settings.enableQRPayment) {
      // Support both object and string formats for QR settings
      const qrDataRaw = currency === 'THB' ? (settings as any).qrCodeTHB : (settings as any).qrCodeLAK;
      let qrCode: string | null = null;
      let bankName: string | undefined = currency === 'THB' ? (settings as any).bankNameTHB : (settings as any).bankNameLAK;
      let bankAccount: string | undefined = currency === 'THB' ? (settings as any).bankAccountTHB : (settings as any).bankAccountLAK;

      if (typeof qrDataRaw === 'string') {
        qrCode = qrDataRaw;
      } else if (qrDataRaw && typeof qrDataRaw === 'object') {
        qrCode = qrDataRaw.code || null;
        bankName = bankName || qrDataRaw.bankName;
        bankAccount = bankAccount || qrDataRaw.accountNumber;
      }

      if (!qrCode) {
        return NextResponse.json(
          { error: `ຍັງບໍ່ໄດ້ຕັ້ງຄ່າ QR Code ສຳລັບ ${currency}` },
          { status: 400 }
        );
      }

      // Create pending order
      const orders = await productionDb.readData<Order[]>('orders', []);
      const newOrder: Order = {
        id: productionDb.generateId(),
        userId,
        totalAmount: amount,
        amount,
        currency,
        status: 'pending',
        paymentMethod,
        createdAt: new Date().toISOString()
      };

      orders.push(newOrder);
      await productionDb.writeData('orders', orders);

      // ສົ່ງອີເມລຢືນຢັນການສັ່ງຊື້
      try {
        await sendOrderConfirmationEmail(user.email, {
          id: newOrder.id,
          amount,
          currency,
          courseTitle: course.title,
          customerName: user.name,
        });
        console.log('✅ Order confirmation email sent to:', user.email);
      } catch (emailError) {
        console.error('❌ Failed to send order confirmation email:', emailError);
        // ບໍ່ໃຫ້ email error ເຮັດໃຫ້ order ລົ້ມເຫລວ
      }

      return NextResponse.json({
        orderId: newOrder.id,
        amount,
        currency,
        qrCode,
        bankName,
        bankAccount,
        course: {
          id: course.id,
          title: course.title,
          description: course.description,
          instructor: instructor?.name || 'ຜູ້ສອນ'
        },
        // Back-compat simple instructions string for client UI
        instructions: currency === 'THB'
          ? `ກະລຸນາຊຳລະເງິນຈຳນວນ ${amount.toLocaleString()} ບາດ ຜ່ານ QR Code`
          : `ກະລຸນາຊຳລະເງິນຈຳນວນ ${amount.toLocaleString()} ກີບ ຜ່ານ QR Code`,
        paymentInstructions: {
          th: currency === 'THB' 
            ? `ກະລຸນາຊຳລະເງິນຈຳນວນ ${amount.toLocaleString()} ບາດ ຜ່ານ QR Code`
            : `ກະລຸນາຊຳລະເງິນຈຳນວນ ${amount.toLocaleString()} ກີບ ຜ່ານ QR Code`,
          en: currency === 'THB'
            ? `ກະລຸນາຊຳລະ ${amount.toLocaleString()} THB ຜ່ານ QR Code`
            : `ກະລຸນາຊຳລະ ${amount.toLocaleString()} LAK ຜ່ານ QR Code`
        }
      });
    }

    // Fallback: QR payment not enabled
    return NextResponse.json(
      { error: 'ລະບົບການຊຳລະເງິນຍັງບໍ່ເປີດໃຊ້ງານ ກະລຸນາຕິດຕໍ່ຜູ້ດູແລລະບົບ' },
      { status: 400 }
    );

  } catch (error) {
    console.error('Error creating payment session:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການສ້າງຄຳສັ່ງຊື້' },
      { status: 500 }
    );
  }
}
