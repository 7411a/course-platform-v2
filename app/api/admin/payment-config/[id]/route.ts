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

// PUT: Update payment method
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { name, type, accountName, accountNumber, bankName, qrCodeImage, instructions, isActive } = body;

    if (!name || !type || !accountName || !accountNumber) {
      return NextResponse.json(
        { error: 'ກະລຸນາຕື່ມຂໍ້ມູນທີ່ຈຳເປັນໃຫ້ຄົບຖ້ວນ' },
        { status: 400 }
      );
    }

    const methods = await productionDb.readData<PaymentMethod[]>('payment_methods', []);
    const methodIndex = methods.findIndex(m => m.id === id);

    if (methodIndex === -1) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບວິທີການຊຳລະທີ່ຕ້ອງການແກ້ໄຂ' },
        { status: 404 }
      );
    }

    const updatedMethod: PaymentMethod = {
      ...methods[methodIndex],
      name: name.trim(),
      type,
      accountName: accountName.trim(),
      accountNumber: accountNumber.trim(),
      bankName: bankName?.trim() || '',
      qrCodeImage: qrCodeImage?.trim() || '',
      instructions: instructions?.trim() || '',
      isActive: isActive !== false,
      updatedAt: new Date().toISOString()
    };

    methods[methodIndex] = updatedMethod;
    await productionDb.writeData('payment_methods', methods);

    return NextResponse.json({
      success: true,
      method: updatedMethod,
      message: 'ອັບເດດວິທີການຊຳລະສຳເລັດແລ້ວ'
    });

  } catch (error) {
    console.error('Error updating payment method:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການອັບເດດວິທີການຊຳລະ' },
      { status: 500 }
    );
  }
}

// DELETE: Delete payment method
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const methods = await productionDb.readData<PaymentMethod[]>('payment_methods', []);
    const methodIndex = methods.findIndex(m => m.id === id);

    if (methodIndex === -1) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບວິທີການຊຳລະທີ່ຕ້ອງການລົບ' },
        { status: 404 }
      );
    }

    const deletedMethod = methods[methodIndex];
    
    // Delete QR code file if exists
    if (deletedMethod.qrCodeImage) {
      try {
        const fs = require('fs');
        const path = require('path');
        const filename = deletedMethod.qrCodeImage.split('/').pop();
        const filepath = path.join(process.cwd(), 'public', 'uploads', 'qr-codes', filename);
        if (fs.existsSync(filepath)) {
          fs.unlinkSync(filepath);
        }
      } catch (error) {
        console.warn('Failed to delete QR code file:', error);
      }
    }

    methods.splice(methodIndex, 1);
    await productionDb.writeData('payment_methods', methods);

    return NextResponse.json({
      success: true,
      message: 'ລົບວິທີການຊຳລະສຳເລັດແລ້ວ'
    });

  } catch (error) {
    console.error('Error deleting payment method:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການລົບວິທີການຊຳລະ' },
      { status: 500 }
    );
  }
}

// PATCH: Toggle payment method active status
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { isActive } = body;

    const methods = await productionDb.readData<PaymentMethod[]>('payment_methods', []);
    const methodIndex = methods.findIndex(m => m.id === id);

    if (methodIndex === -1) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບວິທີການຊຳລະທີ່ຕ້ອງການອັບເດດ' },
        { status: 404 }
      );
    }

    methods[methodIndex].isActive = isActive;
    methods[methodIndex].updatedAt = new Date().toISOString();
    
    await productionDb.writeData('payment_methods', methods);

    return NextResponse.json({
      success: true,
      method: methods[methodIndex],
      message: `${isActive ? 'ເປີດ' : 'ປິດ'}ການໃຊ້ງານວິທີການຊຳລະສຳເລັດແລ້ວ`
    });

  } catch (error) {
    console.error('Error toggling payment method:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການອັບເດດສະຖານະວິທີການຊຳລະ' },
      { status: 500 }
    );
  }
}
