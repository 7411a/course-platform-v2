import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { productionDb, User } from '@/lib/productionDb';
import { sendWelcomeEmail } from '@/lib/email';

// Handle GET requests for registration form info
export async function GET() {
  return NextResponse.json({
    message: 'Registration endpoint ready',
    method: 'POST',
    fields: ['email', 'password', 'firstName', 'lastName'],
    database: 'MySQL',
    engine: 'InnoDB'
  });
}

// Handle CORS preflight requests
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Allow-Credentials': 'true',
    },
  });
}

export async function POST(request: NextRequest) {
  try {
    const { name, email, password, confirmPassword } = await request.json();

    // Validate input
    if (!name || !email || !password || !confirmPassword) {
      return NextResponse.json(
        { error: 'ກະລຸນາກໍລະນີຂໍ້ມູນໃຫ້ຄົບທຸກຊ່ອງ' },
        { status: 400 }
      );
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { error: 'ລະຫັດຜ່ານບໍ່ຕົງກັນ' },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'ລະຫັດຜ່ານຕ້ອງມີຢ່າງໜ້ອຍ 6 ຕົວອັກສອນ' },
        { status: 400 }
      );
    }

    const users = await productionDb.readData<User[]>('users', []);
    const existingUser = users.find((u) => u.email === email);
    if (existingUser) {
      return NextResponse.json(
        { error: 'ອີເມລນີ້ຖືກໃຊ້ງານແລ້ວ' },
        { status: 400 }
      );
    }

    const hashedPassword = productionDb.hashPassword(password);

    // Create new user object
    const newUser: User = {
      id: productionDb.generateId(),
      name,
      email,
      password: hashedPassword,
      role: 'STUDENT',
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    // Save user to database
    await productionDb.writeData('users', [...users, newUser]);

    // Create JWT token
    const token = jwt.sign(
      { userId: newUser.id, email: newUser.email, role: newUser.role },
      process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024',
      { expiresIn: '7d' }
    );

    // Send welcome email
    try {
      console.log('📧 Sending welcome email to:', email);
      const emailSent = await sendWelcomeEmail(email, name);
      if (emailSent) {
        console.log('✅ Welcome email sent successfully to:', email);
      } else {
        console.log('⚠️ Welcome email failed to send to:', email);
      }
    } catch (emailError) {
      console.error('❌ Error sending welcome email:', emailError);
      // Don't fail registration if email fails
    }

    // Create response with proper headers
    const response = NextResponse.json({
      message: 'ລົງທະບຽນສຳເລັດແລ້ວ',
      token: token, // Include token in response for frontend
      user: {
        id: newUser.id,
        email: newUser.email,
        name: newUser.name,
        role: newUser.role,
      },
    });

    // Set proper headers
    response.headers.set('Access-Control-Allow-Credentials', 'true');

    // Set HTTP-only cookie
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60, // 7 days
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Register error:', error);

    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນລະບົບ ກະລຸນາລອງໃໝ່ອີກຄັ້ງ' },
      { status: 500 }
    );
  }
}
