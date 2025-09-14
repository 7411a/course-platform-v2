import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User } from '@/lib/productionDb';
import jwt from 'jsonwebtoken';

// Default users (same as in users route)
const defaultUsers: User[] = [];

// ຟັງຊັນກວດສອບ JWT Token
async function verifyToken(request: NextRequest) {
  try {
    // ລອງໃຊ້ Authorization header ກ່ອນ
    const authHeader = request.headers.get('authorization');
    let token = '';
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
    } else {
      // ຖ້າບໍ່ມີ header ໃຫ້ລອງຈາກ cookie
      token = request.cookies.get('token')?.value || '';
    }
    
    if (!token) {
      return null;
    }
    
    // Verify real JWT token (from login API)
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024') as any;
      
      // Return the decoded user info directly for efficiency
      return {
        id: decoded.userId,
        email: decoded.email,
        role: decoded.role
      };
    } catch (jwtError) {
      console.error('JWT token verification failed:', jwtError);
      console.error('Token that failed:', token.substring(0, 50) + '...');
      return null;
    }
  } catch (error) {
    console.error('Token verification error:', error);
    return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    const user = await verifyToken(request);
    console.log('🔍 Verified user:', user);
    
    if (!user) {
      // Create response with clear error type
      const response = NextResponse.json(
        { error: 'ບໍ່ໄດ້ຮັບອະນຸຍາດ', code: 'TOKEN_INVALID' },
        { status: 401 }
      );
      // Add header to indicate token should be cleared
      response.headers.set('X-Token-Status', 'invalid');
      return response;
    }

    // Always query database so updates persist for both mock and real tokens
    const users = await productionDb.readData<User[]>('users', defaultUsers);
    console.log('🔍 Available users:', users.map(u => ({ id: u.id, email: u.email })));
    console.log('🔍 Looking for user ID:', user.id);
    
    // Ensure consistent string comparison for user ID
    let userProfile = users.find(u => String(u.id) === String(user.id));
    console.log('🔍 Found user profile:', userProfile ? 'YES' : 'NO');

    if (!userProfile) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບຜູ້ໃຊ້' },
        { status: 404 }
      );
    }

    // Remove password from response
    const { password: _, ...safeUserProfile } = userProfile;

    return NextResponse.json({
      success: true,
      user: safeUserProfile
    });

  } catch (error) {
    console.error('Error fetching user profile:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດພາຍໃນເຊີເວີ' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const user = await verifyToken(request);
    if (!user) {
      return NextResponse.json(
        { error: 'ບໍ່ໄດ້ຮັບອະນຸຍາດ' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { name, email } = body;

    // Validate required fields
    if (!name || !email) {
      return NextResponse.json(
        { error: 'ຈຳເປັນຕ້ອງມີຊື່ແລະອີເມລ' },
        { status: 400 }
      );
    }

    // Check if email is already taken by another user
    const users = await productionDb.readData<User[]>('users', defaultUsers);
    const existingUser = users.find(u => u.email === email && u.id !== user.id);

    if (existingUser) {
      return NextResponse.json(
        { error: 'ອີເມລນີ້ຖືກໃຊ້ແລ້ວ' },
        { status: 400 }
      );
    }

    // Find and update user profile
    const userIndex = users.findIndex(u => u.id === user.id);
    if (userIndex === -1) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບຜູ້ໃຊ້' },
        { status: 404 }
      );
    }

    // Update user data
    const updatedUser = {
      ...users[userIndex],
      name,
      email,
      updatedAt: new Date().toISOString()
    };

    // Replace user in array
    users[userIndex] = updatedUser;
    await productionDb.writeData('users', users);

    // Remove password from response
    const { password: _, ...safeUser } = updatedUser;

    return NextResponse.json({
      success: true,
      user: safeUser,
      message: 'ອັບເດດໂປຣໄຟລ໌ສຳເລັດແລ້ວ'
    });

  } catch (error) {
    console.error('Error updating user profile:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດພາຍໃນເຊີເວີ' },
      { status: 500 }
    );
  }
}
