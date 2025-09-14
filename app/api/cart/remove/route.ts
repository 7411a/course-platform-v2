import { NextRequest, NextResponse } from 'next/server';
import { productionDb, CartItem } from '@/lib/productionDb';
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

// DELETE /api/cart/remove - Remove item from cart
export async function DELETE(request: NextRequest) {
  try {
    const user = await verifyToken(request);
    if (!user) {
      return NextResponse.json(
        { error: 'ກະລຸນາເຂົ້າສູ່ລະບົບ' },
        { status: 401 }
      );
    }

    const { itemId } = await request.json();

    if (!itemId) {
      return NextResponse.json(
        { error: 'ບໍ່ມີລາຍການທີ່ຈະລຶບ' },
        { status: 400 }
      );
    }

    // Get cart items from database
    const cartItems = await productionDb.readData<CartItem[]>('cart', []);
    
    // Filter out the item to remove  
    const updatedCartItems = cartItems.filter(
      item => item.id !== itemId
    );

    // Save updated cart
    await productionDb.writeData('cart', updatedCartItems);

    return NextResponse.json({
      success: true,
      message: 'ລຶບລາຍການອອກຈາກກະຕ່າແລ້ວ'
    });

  } catch (error) {
    console.error('Error removing cart item:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການລຶບລາຍການ' },
      { status: 500 }
    );
  }
}
