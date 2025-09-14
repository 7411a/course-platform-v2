import { NextRequest, NextResponse } from 'next/server';
import { productionDb, Course, Enrollment, User, Settings, Order } from '@/lib/productionDb';

// Default data arrays
const defaultCourses: Course[] = [];

const defaultUsers: User[] = [];

const defaultEnrollments: Enrollment[] = [];

export async function POST(request: NextRequest) {
  try {
    const { courseId, currency = 'THB' } = await request.json();
    const userId = request.headers.get('x-user-id');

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
    const [settings, courses] = await Promise.all([
      productionDb.readData<Settings>('settings', {} as Settings),
      productionDb.readData<Course[]>('courses', defaultCourses)
    ]);
    const users = await productionDb.readData<User[]>('users', defaultUsers);
    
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

    // ຫາຜູ້ສອນ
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
      const qrCode = currency === 'THB' ? settings.qrCodeTHB : settings.qrCodeLAK;
      const bankName = currency === 'THB' ? settings.bankNameTHB : settings.bankNameLAK;
      const bankAccount = currency === 'THB' ? settings.bankAccountTHB : settings.bankAccountLAK;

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
        paymentInstructions: {
          th: currency === 'THB' 
            ? `ກະລຸນາຊຳລະເງິນຈຳນວນ ${amount.toLocaleString()} ບາດ`
            : `ກະລຸນາຊຳລະເງິນຈຳນວນ ${amount.toLocaleString()} ກີບ`,
          en: currency === 'THB'
            ? `Please pay ${amount.toLocaleString()} THB`
            : `Please pay ${amount.toLocaleString()} LAK`
        }
      });
    }

    // If QR payment is not enabled, return error
    return NextResponse.json(
      { error: 'ລະບົບການຊຳລະເງິນຍັງບໍ່ໄດ້ເປີດໃຊ້ງານ' },
      { status: 400 }
    );

  } catch (error) {
    console.error('Create payment session error:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການສ້າງ payment session' },
      { status: 500 }
    );
  }
}
