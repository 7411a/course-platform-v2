import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';

// Handle GET requests for login form info
export async function GET() {
  return NextResponse.json({
    message: 'Login endpoint ready',
    method: 'POST',
    fields: ['email', 'password'],
    database: 'MySQL',
    engine: 'InnoDB',
    authentication: 'JWT'
  });
}

export async function POST(request: NextRequest) {
  console.log('🔐 LOGIN API CALLED');
  try {
    const { email, password } = await request.json();
    console.log('📧 Login attempt for:', email);

    if (!email || !password) {
      console.log('❌ Missing email or password');
      return NextResponse.json(
        { error: 'ຈຳເປັນຕ້ອງມີອີເມລແລະລະຫັດຜ່ານ' },
        { status: 400 }
      );
    }

    // Require database connection - no fallback to mock data
    try {
      const { findUserByEmail } = await import('../../../../lib/database');
      const user = await findUserByEmail(email);
      
      if (!user) {
        console.log('❌ User not found in database:', email);
        return NextResponse.json(
          { error: 'ອີເມລຫຼືລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ' },
          { status: 401 }
        );
      }

      // Verify password (assuming bcrypt is used)
      const bcrypt = await import('bcryptjs');
      const isValidPassword = await bcrypt.compare(password, user.password);
      
      if (!isValidPassword) {
        console.log('❌ Invalid password for:', email);
        return NextResponse.json(
          { error: 'ອີເມລຫຼືລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ' },
          { status: 401 }
        );
      }

      console.log('✅ Database login successful for:', email);
      console.log('👤 User role:', user.role);
      
      // Determine redirect URL based on role
      let redirectTo = '/dashboard'; // default
      const userRole = user.role.toLowerCase();
      if (userRole === 'admin') {
        redirectTo = '/admin';
        console.log('🔑 Admin user detected, redirecting to /admin');
      } else if (userRole === 'instructor') {
        redirectTo = '/instructor';
        console.log('👨‍🏫 Instructor user detected, redirecting to /instructor');
      } else {
        console.log('👨‍🎓 Regular user detected, redirecting to /dashboard');
      }
      
      const jwtSecret = process.env.JWT_SECRET || 'your-super-secret-key-for-course-platform-2024';
      const token = jwt.sign(
        { 
          userId: user.id, 
          email: user.email, 
          name: user.name,
          role: user.role 
        },
        jwtSecret,
        { expiresIn: '7d' }
      );

      const response = NextResponse.json({
        message: 'ເຂົ້າສູ່ລະບົບສຳເລັດ',
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role
        },
        redirectTo,
        notification: {
          type: 'success',
          title: 'ເຂົ້າສູ່ລະບົບສຳເລັດ',
          message: `ຍິນດີຕ້ອນຮັບ ${user.name}!`
        }
      });

      response.cookies.set('token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        maxAge: 7 * 24 * 60 * 60 // 7 days
      });

      return response;
      
    } catch (dbError) {
      console.error('❌ Database connection failed:', dbError);
      
      // No fallback to mock data - require database connection
      return NextResponse.json(
        { 
          error: 'ບໍ່ສາມາດເຊື່ອມຕໍ່ຖານຂໍ້ມູນໄດ້ ກະລຸນາກວດສອບການຕັ້ງຄ່າຖານຂໍ້ມູນ',
          details: 'ຕ້ອງເປີດ XAMPP ແລະສ້າງຖານຂໍ້ມູນກ່ອນ',
          dbError: process.env.NODE_ENV === 'development' ? dbError.message : undefined,
          notification: {
            type: 'error',
            title: 'ບໍ່ສາມາດເຊື່ອມຕໍ່ຖານຂໍ້ມູນ',
            message: 'ກະລຸນາກວດສອບການຕັ້ງຄ່າຖານຂໍ້ມູນ ຫຼື ເປີດ XAMPP',
            persistent: true,
            action: {
              label: 'ລອງໃໝ່',
              onClick: 'reload'
            }
          }
        },
        { status: 503 } // Service Unavailable
      );
    }

    return NextResponse.json(
      { error: 'ລະຫັດຜ່ານບໍ່ຖືກຕ້ອງ' },
      { status: 401 }
    );

  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດພາຍໃນເຊີເວີ' },
      { status: 500 }
    );
  }
}