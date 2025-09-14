import { NextRequest, NextResponse } from 'next/server';
import { productionDb, Course, Enrollment, User, Settings, Order } from '@/lib/productionDb';
import { verifyToken as verifyJwt, extractTokenFromHeader } from '@/lib/auth';
import { sendOrderConfirmationEmail } from '@/lib/email';

// Product type
interface Product {
  id: string;
  name?: string;
  title?: string;
  images?: string[];
  price: number;
  stock?: number;
  status?: string;
}

interface CartItem {
  id: string;
  userId: string;
  productId: string;
  quantity: number;
  createdAt: string;
}

// Default data arrays
const defaultCourses: Course[] = [];

const defaultUsers: User[] = [];

const defaultEnrollments: Enrollment[] = [];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (process.env.NODE_ENV !== 'production') {
      console.log('🔍 DEBUG: Received request body:', body);
    }
    
    const { 
      type = 'course', // 'course' หรือ 'cart' หรือ 'mixed'
      courseId, 
      currency = 'THB',
      includeCart = false, // ถ้าเป็น true จะรวมสินค้าในตะกร้าด้วย
      cartItems: requestCartItems = [], // cartItems ที่ส่งมาจาก request
      amount: requestAmount // amount ที่ส่งมาจาก request (สำหรับ cart payment)
    } = body;
    
    if (process.env.NODE_ENV !== 'production') {
      console.log('🔍 DEBUG: Parsed values:', { type, courseId, currency, includeCart, requestCartItems, requestAmount });
    }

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
        { error: 'ກະລຸນາເຂົ້າສູ່ລະບົບກ່ອນສັ່ງຊື້' },
        { status: 401 }
      );
    }

    if (currency !== 'THB' && currency !== 'LAK') {
      return NextResponse.json(
        { error: 'ສະກຸນເງິນບໍ່ຖືກຕ້ອງ: ຕ້ອງເປັນ THB ຫຼື LAK' },
        { status: 400 }
      );
    }

    // Get all necessary data
    const [settings, courses, users, products, cartItems] = await Promise.all([
      productionDb.readData<Settings>('settings', {} as Settings),
      productionDb.readData<Course[]>('courses', defaultCourses),
      productionDb.readData<User[]>('users', defaultUsers),
      productionDb.readData<Product[]>('products', []),
      productionDb.readData<CartItem[]>('cart', [])
    ]);

    let orderItems: any[] = [];
    let totalAmount = 0;
    let orderType = 'MIXED';

    // Add course if specified
    if (type === 'course' || type === 'mixed') {
      if (process.env.NODE_ENV !== 'production') {
        console.log('🔍 DEBUG: Checking course requirement, courseId:', courseId);
      }
      if (!courseId) {
        if (process.env.NODE_ENV !== 'production') {
          console.log('❌ ERROR: courseId is required but not provided');
        }
        return NextResponse.json(
          { error: 'ຂໍ້ມູນຄອສບໍ່ຄົບຖ້ວນ - courseId is required for course/mixed type' },
          { status: 400 }
        );
      }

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
          { status: 409 }
        );
      }

      orderItems.push({
        type: 'COURSE',
        productId: course.id,
        name: course.title,
        price: course.price,
        quantity: 1,
        image: course.thumbnail || ''
      });
      totalAmount += course.price;
      orderType = 'COURSE';
    }

    // Add cart items if specified
    if (type === 'cart' || type === 'mixed' || includeCart) {
      // ถ้ามี cartItems ส่งมาจาก request ให้ใช้ข้อมูลนั้น (สำหรับ checkout)
      if (requestCartItems && requestCartItems.length > 0) {
        requestCartItems.forEach((item: any) => {
          orderItems.push({
            type: 'PRODUCT',
            productId: item.productId || item.product?.id,
            name: item.product?.name || item.product?.title || 'Unknown Product',
            price: item.product?.price || 0,
            quantity: item.quantity || 1,
            image: item.product?.image || item.product?.images?.[0] || ''
          });
          totalAmount += (item.product?.price || 0) * (item.quantity || 1);
        });
        
        if (orderType === 'COURSE') {
          orderType = 'MIXED';
        } else {
          orderType = 'CART';
        }
      } else {
        // ถ้าไม่มี cartItems ส่งมา ให้ดึงจากฐานข้อมูล
        const userCartItems = cartItems
          .filter(item => item.userId === userId)
          .map(item => {
            const product = products.find(p => p.id === item.productId);
            return product && (product.status === 'ACTIVE' || !product.status) ? {
              id: item.id,
              product: {
                id: product.id,
                name: product.name || product.title,
                images: product.images || [],
                price: product.price,
                stock: product.stock || 100,
                status: product.status || 'ACTIVE',
              },
              quantity: item.quantity,
              createdAt: item.createdAt,
            } : null;
          })
          .filter((v): v is NonNullable<typeof v> => !!v);

        if (userCartItems.length > 0) {
          userCartItems.forEach(ci => {
            orderItems.push({
              type: 'PRODUCT',
              productId: ci.product.id,
              name: ci.product.name,
              price: ci.product.price,
              quantity: ci.quantity,
              image: ci.product.images?.[0] || ''
            });
            totalAmount += ci.product.price * ci.quantity;
          });
          
          if (orderType === 'COURSE') {
            orderType = 'MIXED';
          } else {
            orderType = 'CART';
          }
        }
      }
    }

    if (orderItems.length === 0) {
      return NextResponse.json(
        { error: 'ບໍ່ມີສິນຄ້າສຳລັບສັ່ງຊື້' },
        { status: 400 }
      );
    }

    // Apply VAT (7%)
    const vat = totalAmount * 0.07;
    const amount = totalAmount + vat;

    // Convert to requested currency if LAK
    let finalAmount = amount;
    let exchangeRate = 1;
    if (currency === 'LAK') {
      exchangeRate = (settings as any).exchangeRate || 400;
      finalAmount = Math.round(amount * exchangeRate);
    }

    // Generate simple QR Code data (mock for development)
    const qrCode = `PAYMENT_${currency}_${finalAmount}_${Date.now()}`;
    const bankName = currency === 'THB' ? 'ທະນາຄານກະສິກອນ' : 'BCEL Bank';
    const bankAccount = currency === 'THB' ? '123-456-7890' : '987-654-3210';
    
    if (process.env.NODE_ENV !== 'production') {
      console.log(`✅ DEBUG: Generated QR data for ${currency}:`, {
        qrCodeLength: qrCode.length,
        bankName,
        bankAccount,
        finalAmount
      });
    }
    
    const paymentMethodType = 'QR'; // Use simple QR type

    // Create pending order
    const orders = await productionDb.readData<Order[]>('orders', []);
    const newOrder: Order = {
      id: Date.now().toString(), // Use timestamp as ID
      userId,
      items: orderItems.map(item => ({
        productId: item.productId,
        name: item.name,
        price: item.price,
        quantity: item.quantity
      })),
      amount: finalAmount,
      currency: 'LAK',
      totalAmount: finalAmount,
      status: 'pending',
      paymentMethod: paymentMethodType,
      createdAt: new Date().toISOString()
    };

    orders.push(newOrder);
    await productionDb.writeData('orders', orders);

    // If cart items were included, clear the cart
    if (type === 'cart' || type === 'mixed' || includeCart) {
      const updatedCartItems = cartItems.filter(item => item.userId !== userId);
      await productionDb.writeData('cart', updatedCartItems);
    }

    return NextResponse.json({
      orderId: newOrder.id,
      orderType,
      amount: finalAmount,
      currency,
      qrCode,
      bankName,
      bankAccount,
      items: orderItems.map(item => ({
        type: item.type || 'PRODUCT',
        product: { 
          id: item.productId, 
          name: item.name, 
          price: item.price, 
          image: item.image || ''
        },
        quantity: item.quantity,
        lineTotal: item.price * item.quantity,
      })),
      summary: {
        subtotal: totalAmount,
        vat: totalAmount * 0.07,
        total: amount,
        finalAmount,
        exchangeRate: currency === 'LAK' ? exchangeRate : 1
      },
      paymentInstructions: {
        th: currency === 'THB'
          ? `ກະລຸນາຊຳລະເງິນຈຳນວນ ${finalAmount.toLocaleString()} ບາດ ຜ່ານ QR Code`
          : `ກະລຸນາຊຳລະເງິນຈຳນວນ ${finalAmount.toLocaleString()} ກີບ ຜ່ານ QR Code`,
        en: currency === 'THB'
          ? `Please pay ${finalAmount.toLocaleString()} THB via QR Code`
          : `Please pay ${finalAmount.toLocaleString()} LAK via QR Code`
      }
    });

  } catch (error) {
    console.error('Error creating unified payment session:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການສ້າງເຊສຊັນການຊຳລະເງິນ' },
      { status: 500 }
    );
  }
}
