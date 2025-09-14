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

// PUT /api/cart/update - Update cart item quantity
export async function PUT(request: NextRequest) {
  try {
    const user = await verifyToken(request);
    if (!user) {
      return NextResponse.json(
        { error: 'ກະລຸນາເຂົ້າສູ່ລະບົບ' },
        { status: 401 }
      );
    }

    const { itemId, quantity } = await request.json();

    if (!itemId || quantity < 1) {
      return NextResponse.json(
        { error: 'ຂໍ້ມູນບໍ່ຖືກຕ້ອງ' },
        { status: 400 }
      );
    }

    // Get cart items from database
    const cartItems = await productionDb.readData<CartItem[]>('cart', []);
    
    // Find and update the item
    const itemIndex = cartItems.findIndex(
      item => item.id === itemId
    );

    if (itemIndex === -1) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບລາຍການໃນກະຕ່າ' },
        { status: 404 }
      );
    }

    cartItems[itemIndex].quantity = quantity;

    // Save updated cart
    await productionDb.writeData('cart', cartItems);

    return NextResponse.json({
      success: true,
      message: 'ອັບເດດຈຳນວນແລ້ວ'
    });

  } catch (error) {
    console.error('Error updating cart item:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການອັບເດດ' },
      { status: 500 }
    );
  }
}
