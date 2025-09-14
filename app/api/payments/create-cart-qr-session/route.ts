import { NextRequest, NextResponse } from 'next/server';
import { productionDb, Settings, Order, Course } from '@/lib/productionDb';
import { verifyToken as verifyJwt, extractTokenFromHeader } from '@/lib/auth';

// Product type
interface Product {
  id: string;
  name: string;
  title: string;
  description?: string;
  price: number;
  currency: string;
  status: 'ACTIVE' | 'INACTIVE';
  images?: string[];
  stock?: number;
  category?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface CartItem {
  id: string;
  userId: string;
  productId: string;
  quantity: number;
  createdAt: string;
}

export async function POST(request: NextRequest) {
  try {
    const { currency = 'THB' } = await request.json().catch(() => ({ currency: 'THB' }));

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

    const [settings, products, cartItems] = await Promise.all([
      productionDb.readData<Settings>('settings', {} as Settings),
      productionDb.readData<Product[]>('products', []),
      productionDb.readData<CartItem[]>('cart', [])
    ]);

    // Build user cart with product details
    const userCartItems = cartItems
      .filter(item => item.userId === userId)
      .map(item => {
        const product = products.find(p => p.id === item.productId);
        return product ? {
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
      .filter((v): v is NonNullable<typeof v> => !!v)
      .filter(v => v.product.status === 'ACTIVE')
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    if (userCartItems.length === 0) {
      return NextResponse.json(
        { error: 'ກະຕ່າສິນຄ້າວ່າງ' },
        { status: 400 }
      );
    }

    // Calculate totals (VAT 7%) in THB first
    const subtotalTHB = userCartItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
    const taxTHB = Math.round(subtotalTHB * 0.07);
    const totalTHB = subtotalTHB + taxTHB; // shipping 0

    // Convert to selected currency if needed
  let amount = totalTHB;
  let paymentMethod: 'QR_CODE_THB' | 'QR_CODE_LAK' = 'QR_CODE_THB';
    if (currency === 'LAK') {
      const rate = settings.exchangeRate || 2800; // LAK per THB
      amount = Math.round(totalTHB * rate);
      paymentMethod = 'QR_CODE_LAK';
    }

    // Check if QR payment is enabled and QR code exists
    if (!settings.enableQRPayment) {
      return NextResponse.json(
        { error: 'ລະບົບການຊຳລະເງິນຍັງບໍ່ເປີດໃຊ້ງານ' },
        { status: 400 }
      );
    }

    const qrCode = currency === 'THB' ? settings.qrCodeTHB : settings.qrCodeLAK;
    const bankName = currency === 'THB' ? settings.bankNameTHB : settings.bankNameLAK;
    const bankAccount = currency === 'THB' ? settings.bankAccountTHB : settings.bankAccountLAK;

    if (!qrCode) {
      return NextResponse.json(
        { error: `ຍັງບໍ່ໄດ້ຕັ້ງຄ່າ QR Code ສຳລັບ ${currency}` },
        { status: 400 }
      );
    }

    // Create pending order with itemized products
    const orders = await productionDb.readData<Order[]>('orders', []);
    const newOrder: Order = {
      id: productionDb.generateId(),
      userId,
      items: userCartItems.map(ci => ({
        productId: ci.product.id,
        name: ci.product.name,
        price: ci.product.price,
        quantity: ci.quantity,
        image: ci.product.images?.[0] || ''
      })),
      amount,
      totalAmount: amount,
      currency,
      status: 'pending',
      paymentMethod,
      createdAt: new Date().toISOString(),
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
      items: userCartItems.map(ci => ({
        product: { id: ci.product.id, name: ci.product.name, price: ci.product.price, image: ci.product.images?.[0] || '' },
        quantity: ci.quantity,
        lineTotal: ci.product.price * ci.quantity,
      })),
      paymentInstructions: {
        th: currency === 'THB'
          ? `ກະລຸນາຊຳລະເງິນຈຳນວນ ${amount.toLocaleString()} ບາດ ຜ່ານ QR Code`
          : `ກະລຸນາຊຳລະເງິນຈຳນວນ ${amount.toLocaleString()} ກີບ ຜ່ານ QR Code`,
        en: currency === 'THB'
          ? `Please pay ${amount.toLocaleString()} THB via QR Code`
          : `Please pay ${amount.toLocaleString()} LAK via QR Code`,
      },
    });

  } catch (error) {
    console.error('Error creating cart payment session:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການສ້າງເຊສຊັນຊຳລະເງິນ' },
      { status: 500 }
    );
  }
}
