import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User } from '@/lib/productionDb';
import { sendEmail } from '@/lib/email';
import crypto from 'crypto';

// Extended User interface for password reset
interface UserWithReset extends User {
  resetPasswordToken?: string;
  resetPasswordExpires?: string;
}

export async function POST(request: NextRequest) {
  try {
    const { email } = await request.json();

    if (!email) {
      return NextResponse.json(
        { error: 'ກະລຸນາປ້ອນອີເມລ' },
        { status: 400 }
      );
    }

    // Get users from ProductionDatabase
    const users = await productionDb.readData<UserWithReset[]>('users', []);
    const userIndex = users.findIndex(u => u.email === email);

    if (userIndex === -1) {
      // ບໍ່ໃຫ້ຮູ້ວ່າອີເມລບໍ່ມີໃນລະບົບ (ເພື່ອຄວາມປອດໄພ)
      return NextResponse.json(
        { message: 'ຫາກອີເມລນີ້ມີໃນລະບົບ ທ່ານຈະໄດ້ຮັບລິງຄ໌ຣີເຊັດລະຫັດຜ່ານ' },
        { status: 200 }
      );
    }

    // ສ້າງ reset token
    const resetToken = crypto.randomBytes(32).toString('hex');
    const resetTokenExpiry = new Date(Date.now() + 3600000); // 1 ຊົ່ວໂມງ

    // ອັບເດດ user ດ້ວຍ reset token
    users[userIndex] = {
      ...users[userIndex],
      resetPasswordToken: resetToken,
      resetPasswordExpires: resetTokenExpiry.toISOString(),
      updatedAt: new Date().toISOString()
    };

    await productionDb.writeData('users', users);

    console.log('📧 Sending password reset email to:', email);

    // ສົ່ງອີເມລຣີເຊັດລະຫັດຜ່ານ
    try {
      const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
      const resetUrl = `${baseUrl}/reset-password?token=${resetToken}`;
      
      console.log('🔗 Reset URL generated:', resetUrl);
      
      const emailSent = await sendEmail({
        to: email,
        subject: '🔒 ຣີເຊັດລະຫັດຜ່ານ - Course Platform',
        html: `
          <!DOCTYPE html>
          <html>
            <head>
              <meta charset="utf-8">
              <title>ຣີເຊັດລະຫັດຜ່ານ</title>
              <style>
                body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; background-color: #f4f4f4; margin: 0; padding: 0; }
                .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 0; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); overflow: hidden; }
                .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
                .header h1 { margin: 0; font-size: 28px; font-weight: 300; }
                .content { padding: 30px; }
                .button { display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 14px 30px; text-decoration: none; border-radius: 6px; font-weight: 600; text-align: center; margin: 20px 0; transition: transform 0.2s; }
                .button:hover { transform: translateY(-2px); }
                .warning { background-color: #fff3cd; border: 1px solid #ffeaa7; color: #856404; padding: 15px; border-radius: 6px; margin: 20px 0; }
                .footer { background-color: #f8f9fa; padding: 20px; text-align: center; font-size: 14px; color: #6c757d; border-top: 1px solid #e9ecef; }
              </style>
            </head>
            <body>
              <div class="container">
                <div class="header">
                  <h1>🔒 ຣີເຊັດລະຫັດຜ່ານ</h1>
                  <p style="margin: 10px 0 0 0; opacity: 0.9;">Course Platform</p>
                </div>
                
                <div class="content">
                  <h2 style="color: #333; margin-top: 0;">ສະບາຍດີ,</h2>
                  
                  <p>ພວກເຮົາໄດ້ຮັບຄຳຂໍຣີເຊັດລະຫັດຜ່ານສຳລັບບັນຊີຂອງທ່ານ ຫາກທ່ານເປັນຜູ້ທຳການຂໍຣີເຊັດ ກະລຸນາຄລິກປຸ່ມດ້ານລຸ່ມເພື່ອຕັ້ງລະຫັດຜ່ານໃໝ່:</p>
                  
                  <div style="text-align: center; margin: 30px 0;">
                    <a href="${resetUrl}" class="button">ຣີເຊັດລະຫັດຜ່ານ</a>
                  </div>
                  
                  <p>ຫຼືທ່ານສາມາດຄັດລອກລິງຄ໌ນີ້ໄປວາງໃນເບຣົາເຊີ:</p>
                  <p style="background-color: #f8f9fa; padding: 10px; border-radius: 4px; word-break: break-all; font-size: 14px;">
                    ${resetUrl}
                  </p>
                  
                  <div class="warning">
                    <strong>⚠️ ຂໍ້ມູນສຳຄັນ:</strong>
                    <ul style="margin: 10px 0 0 0; padding-left: 20px;">
                      <li>ລິງຄ໌ນີ້ຈະໝົດອາຍຸພາຍໃນ <strong>1 ຊົ່ວໂມງ</strong></li>
                      <li>ຫາກທ່ານບໍ່ໄດ້ເປັນຜູ້ຂໍຣີເຊັດລະຫັດຜ່ານ ກະລຸນາເພີກເສີຍຕໍ່ອີເມລນີ້</li>
                      <li>ບໍ່ຄວນແບ່ງປັນລິງຄ໌ນີ້ກັບຜູ້ອື່ນ</li>
                    </ul>
                  </div>
                </div>
                
                <div class="footer">
                  <p><strong>Course Platform</strong></p>
                  <p>ລະບົບການຮຽນອອນລາຍທີ່ທັນສະໄໝ</p>
                  <p style="margin-top: 15px; font-size: 12px;">
                    ອີເມລນີ້ຖືກສົ່ງໂດຍອັດຕະໂນມັດ ກະລຸນາຢ່າຕອບກັບ
                  </p>
                </div>
              </div>
            </body>
          </html>
        `
      });
      
      if (emailSent) {
        console.log('✅ Password reset email sent successfully to:', email);
      } else {
        console.error('❌ Failed to send password reset email to:', email);
        // Still return success for security (don't reveal if email exists)
      }
    } catch (emailError) {
      console.error('❌ Error sending password reset email:', emailError);
      // Still return success for security (don't reveal if email exists)
    }

    return NextResponse.json(
      { message: 'ຫາກອີເມລນີ້ມີໃນລະບົບ ທ່ານຈະໄດ້ຮັບລິງ້ລີເຊັດລະຫັດຜ່ານ' },
      { status: 200 }
    );

  } catch (error) {
    console.error('Error in forgot password:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການສົ່ງອີເມລ' },
      { status: 500 }
    );
  }
}
