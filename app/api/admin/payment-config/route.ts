import { NextRequest, NextResponse } from 'next/server';
import { productionDb } from '@/lib/productionDb';
import { User } from '@/types';
import jwt from 'jsonwebtoken';

interface PaymentMethod {
  id: string;
  name: string;
  type: 'bank_transfer' | 'mobile_banking' | 'digital_wallet' | 'qr_code' | 'card';
  accountName: string;
  accountNumber: string;
  bankName?: string;
  qrCodeImage?: string;
  instructions: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

// Function to verify admin token
async function verifyAdminToken(request: NextRequest): Promise<User | null> {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.substring(7);
    const jwtSecret = process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024';
    const decoded = jwt.verify(token, jwtSecret) as jwt.JwtPayload & { userId: string };
    
    const users = await productionDb.readData<User[]>('users', []);
    const user = users.find(u => u.id.toString() === decoded.userId.toString());
    
    const userRole = user?.role?.toString().toUpperCase();
    return user && userRole === 'ADMIN' ? user : null;
  } catch {
    return null;
  }
}

// GET: Get all payment methods
export async function GET(request: NextRequest) {
  try {
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const methods = await productionDb.readData<PaymentMethod[]>('payment_methods', []);
    
    return NextResponse.json({
      success: true,
      methods: methods.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    });

  } catch (error) {
    console.error('Error fetching payment methods:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນວິທີການຊຳລະ' },
      { status: 500 }
    );
  }
}

// POST: Create new payment method
export async function POST(request: NextRequest) {
  try {
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, type, accountName, accountNumber, bankName, qrCodeImage, instructions, isActive } = body;

    if (!name || !type || !accountName || !accountNumber) {
      return NextResponse.json(
        { error: 'ກະລຸນາຕື່ມຂໍ້ມູນທີ່ຈຳເປັນໃຫ້ຄົບຖ້ວນ' },
        { status: 400 }
      );
    }

    const methods = await productionDb.readData<PaymentMethod[]>('payment_methods', []);
    
    const newMethod: PaymentMethod = {
      id: Date.now().toString(),
      name: name.trim(),
      type,
      accountName: accountName.trim(),
      accountNumber: accountNumber.trim(),
      bankName: bankName?.trim() || '',
      qrCodeImage: qrCodeImage?.trim() || '',
      instructions: instructions?.trim() || '',
      isActive: isActive !== false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const updatedMethods = [...methods, newMethod];
    await productionDb.writeData('payment_methods', updatedMethods);

    return NextResponse.json({
      success: true,
      method: newMethod,
      message: 'ເພີ່ມວິທີການຊຳລະສຳເລັດແລ້ວ'
    });

  } catch (error) {
    console.error('Error creating payment method:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການເພີ່ມວິທີການຊຳລະ' },
      { status: 500 }
    );
  }
}
