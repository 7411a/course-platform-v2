import { NextRequest, NextResponse } from 'next/server';
import { productionDb } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

// ฟังก์ชันตรวจสอบ JWT Token
async function verifyToken(request: NextRequest) {
  try {
    const authHeader = request.headers.get('authorization');
    let token = '';
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else {
      token = request.cookies.get('token')?.value || '';
    }
    
    if (!token) {
      return null;
    }
    
    // Verify real JWT token
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default-secret') as any;
    return decoded;
    
  } catch (error) {
    console.error('Token verification error:', error);
    return null;
  }
}

// DELETE /api/cart/clear - Clear all items from user's cart
export async function DELETE(request: NextRequest) {
  try {
    const user = await verifyToken(request);
    if (!user) {
      return NextResponse.json(
        { error: 'ກະລຸນາເຂົ້າສູ່ລະບົບ' },
        { status: 401 }
      );
    }

    // Clear all cart items (since we don't have user-specific carts in this simple implementation)
    await productionDb.writeData('cart', []);

    return NextResponse.json({
      success: true,
      message: 'ລຶບສິນຄ້າທັງໝົດອອກຈາກກະຕ່າແລ້ວ'
    });

  } catch (error) {
    console.error('Error clearing cart:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການລຶບກະຕ່າ' },
      { status: 500 }
    );
  }
}
