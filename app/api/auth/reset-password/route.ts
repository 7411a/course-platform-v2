import { NextRequest, NextResponse } from 'next/server';
import { productionDb } from '@/lib/productionDb';
import { sendPasswordChangedEmail } from '@/lib/email';

// Extended User interface for password reset
interface UserWithReset {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'STUDENT';
  password: string;
  phone?: string;
  address?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt?: string;
  lastLoginAt?: string;
  resetPasswordToken?: string;
  resetPasswordExpires?: string;
}

export async function POST(request: NextRequest) {
  try {
    const { token, password } = await request.json();

    if (!token || !password) {
      return NextResponse.json(
        { error: 'ຂໍ້ມູນບໍ່ຄົບຖ້ວນ' },
        { status: 400 }
      );
    }

    // ກວດສອບລະຫັດຜ່ານ
    if (password.length < 8) {
      return NextResponse.json(
        { error: 'ລະຫັດຜ່ານຕ້ອງມີຢ່າງໜ້ອຍ 8 ຕົວອັກສອນ' },
        { status: 400 }
      );
    }

    // Get users from ProductionDatabase
    const users = await productionDb.readData<UserWithReset[]>('users', []);
    
    // ກວດສອບ token ແລະວັນໝົດອາຍຸ
    const userIndex = users.findIndex(user => 
      user.resetPasswordToken === token && 
      user.resetPasswordExpires && 
      new Date(user.resetPasswordExpires) > new Date()
    );

    if (userIndex === -1) {
      return NextResponse.json(
        { error: 'Token expired' },
        { status: 400 }
      );
    }

    // ເຂົ້າລະຫັດລະຫັດຜ່ານໃໝ່
    const hashedPassword = productionDb.hashPassword(password);
    const currentUser = users[userIndex];

    // ອັບເດດລະຫັດຜ່ານແລະລຶບ reset token
    users[userIndex] = {
      ...users[userIndex],
      password: hashedPassword,
      resetPasswordToken: undefined,
      resetPasswordExpires: undefined,
      updatedAt: new Date().toISOString()
    };

    await productionDb.writeData('users', users);

    // Send password changed notification email
    try {
      console.log('📧 Sending password changed email to:', currentUser.email);
      const emailSent = await sendPasswordChangedEmail(currentUser.email, currentUser.name);
      if (emailSent) {
        console.log('✅ Password changed email sent successfully to:', currentUser.email);
      } else {
        console.log('⚠️ Password changed email failed to send to:', currentUser.email);
      }
    } catch (emailError) {
      console.error('❌ Error sending password changed email:', emailError);
      // Don't fail the reset if email fails
    }

    return NextResponse.json(
      { message: 'ຣີເຊັດລະຫັດຜ່ານສຳເລັດ' },
      { status: 200 }
    );

  } catch (error) {
    console.error('Error resetting password:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການຣີເຊັດລະຫັດຜ່ານ' },
      { status: 500 }
    );
  }
}
