import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { productionDb, User } from '@/lib/productionDb';

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 Profile API called');
    // Try to get token from Authorization header first
    let token = null;
    const authHeader = request.headers.get('authorization');
    
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7);
      console.log('🔑 Token from Authorization header');
    }
    
    // Fallback to cookie
    if (!token) {
      token = request.cookies.get('token')?.value;
      console.log('🔑 Token from cookie');
    }
    
    if (!token) {
      console.log('❌ No token found');
      return NextResponse.json({ error: 'ບໍ່ພົບ token' }, { status: 401 });
    }
    
    console.log('🔑 Token length:', token.length);
    
    // Verify JWT token
    try {
      const jwtSecret = process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024';
      console.log('🔑 JWT secret length:', jwtSecret.length);
      
      const decoded = jwt.verify(token, jwtSecret) as any;
      console.log('✅ Token decoded, userId:', decoded.userId);
      
      const users = await productionDb.readData<User[]>('users', []);
      console.log('👥 Total users in database:', users.length);
      console.log('👤 Looking for userId:', decoded.userId, 'type:', typeof decoded.userId);
      console.log('👥 Available user IDs:', users.map(u => ({ id: u.id, type: typeof u.id, email: u.email })));
      
      // Convert both to string for comparison
      const user = users.find(u => u.id.toString() === decoded.userId.toString());
      
      if (user) {
        console.log('👤 User found:', user.email, 'role:', user.role);
        return NextResponse.json({
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: null,
          preferences: {
            language: 'lo',
            currency: 'LAK',
            notifications: true,
            theme: 'light'
          },
          stats: {
            coursesEnrolled: 0,
            coursesCompleted: 0,
            totalLearningTime: 0
          }
        }, { status: 200 });
      } else {
        console.log('❌ User not found for userId:', decoded.userId);
        return NextResponse.json({ error: 'ບໍ່ພົບຜູ້ໃຊ້' }, { status: 401 });
      }
    } catch (error) {
      console.log('❌ JWT verification failed:', error.message);
      console.error('JWT verification failed:', error);
    }

    return NextResponse.json({ error: 'ບໍ່ພົບຜູ້ໃຊ້' }, { status: 404 });

  } catch (error) {
    console.error('Error in profile API:', error);
    return NextResponse.json({ error: 'ເກີດຂໍ້ຜິດພາດ' }, { status: 500 });
  }
}
