import { NextRequest, NextResponse } from 'next/server';
import { productionDb, User, Course } from '@/lib/productionDb';
import { sendEmail } from '@/lib/email';
import jwt from 'jsonwebtoken';

// Function to verify admin token
async function verifyAdminToken(request: NextRequest): Promise<User | null> {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.substring(7);
    
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallback-secret') as any;
    const users = await productionDb.readData<User[]>('users', []);
    const user = users.find(u => String(u.id) === String(decoded.userId) && u.role === 'ADMIN');
    
    return user || null;
  } catch {
    return null;
  }
}

// POST: Send newsletter to users
export async function POST(request: NextRequest) {
  try {
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { 
      subject, 
      message, 
      recipients = 'all', // 'all', 'students', 'instructors', 'specific'
      specificEmails = [],
      courseId = null
    } = await request.json();

    if (!subject || !message) {
      return NextResponse.json(
        { error: 'ຕ້ອງລະບຸຫົວຂໍ້ແລະເນື້ອຫາຂໍ້ຄວາມ' },
        { status: 400 }
      );
    }

    const [users, courses] = await Promise.all([
      productionDb.readData<User[]>('users', []),
      productionDb.readData<Course[]>('courses', [])
    ]);

    let targetUsers: User[] = [];

    // Determine target users based on recipients
    switch (recipients) {
      case 'all':
        targetUsers = users.filter(u => u.isActive);
        break;
      case 'students':
        targetUsers = users.filter(u => u.role === 'STUDENT' && u.isActive);
        break;
      case 'instructors':
        // For now, treat admins as instructors since we don't have separate instructor role
        targetUsers = users.filter(u => u.role === 'ADMIN' && u.isActive);
        break;
      case 'course_students':
        if (courseId) {
          // Get enrolled students for specific course
          const enrollments = await productionDb.readData<Array<{courseId: string, userId: string}>>('enrollments', []);
          const enrolledUserIds = enrollments
            .filter(e => e.courseId === courseId)
            .map(e => e.userId);
          targetUsers = users.filter(u => enrolledUserIds.includes(u.id) && u.isActive);
        }
        break;
      case 'specific':
        targetUsers = users.filter(u => specificEmails.includes(u.email) && u.isActive);
        break;
      default:
        targetUsers = users.filter(u => u.isActive);
    }

    if (targetUsers.length === 0) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບຜູ້ຮັບທີ່ເໝາະສົມ' },
        { status: 400 }
      );
    }

    const course = courseId ? courses.find(c => c.id === courseId) : null;

    // Create email HTML template
    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>${subject}</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #3b82f6; color: white; padding: 20px; text-align: center; border-radius: 8px 8px 0 0; }
            .content { background: #f9fafb; padding: 30px; border-radius: 0 0 8px 8px; }
            .course-info { background: #eff6ff; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #3b82f6; }
            .footer { text-align: center; margin-top: 30px; color: #6b7280; font-size: 14px; }
            .button { display: inline-block; background: #3b82f6; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📧 ${subject}</h1>
            </div>
            <div class="content">
              ${course ? `
                <div class="course-info">
                  <h3>ກ່ຽວກັບຄອດ: ${course.title}</h3>
                  <p>${course.description}</p>
                </div>
              ` : ''}
              
              <div style="white-space: pre-line;">${message}</div>
              
              ${courseId ? `
                <div style="text-align: center; margin: 30px 0;">
                  <a href="${process.env.NEXTAUTH_URL}/courses/${courseId}" class="button">ເບິ່ງລາຍລະອຽດຄອດ</a>
                </div>
              ` : `
                <div style="text-align: center; margin: 30px 0;">
                  <a href="${process.env.NEXTAUTH_URL}/courses" class="button">ເບິ່ງຄອດທັງໝົດ</a>
                </div>
              `}
            </div>
            <div class="footer">
              <p>ຫາກມີຄຳຖາມຕິດຕໍ່: ${process.env.SUPPORT_EMAIL}<br>
              © 2025 Course Platform. ສະຫງວນລິຂະສິດ.</p>
            </div>
          </div>
        </body>
      </html>
    `;

    // Send emails to all target users
    const emailPromises = targetUsers.map(async (user) => {
      try {
        const personalizedHtml = emailHtml.replace(/{{name}}/g, user.name);
        await sendEmail({
          to: user.email,
          subject: subject,
          html: personalizedHtml
        });
        return { email: user.email, status: 'sent' };
      } catch (error) {
        console.error(`Failed to send email to ${user.email}:`, error);
        return { 
          email: user.email, 
          status: 'failed', 
          error: error instanceof Error ? error.message : 'Unknown error' 
        };
      }
    });

    const results = await Promise.all(emailPromises);
    const successCount = results.filter(r => r.status === 'sent').length;
    const failureCount = results.filter(r => r.status === 'failed').length;

    return NextResponse.json({
      success: true,
      message: `ສົ່ງອີເມລສຳເລັດ: ${successCount} ລາຍການ${failureCount > 0 ? `, ລົ້ມເຫລວ: ${failureCount} ລາຍການ` : ''}`,
      results: {
        total: targetUsers.length,
        sent: successCount,
        failed: failureCount,
        details: results
      }
    });

  } catch (error) {
    console.error('Error sending newsletter:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການສົ່ງອີເມລ' },
      { status: 500 }
    );
  }
}

// GET: Get email templates for newsletter
export async function GET(request: NextRequest) {
  try {
    const admin = await verifyAdminToken(request);
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const templates = [
      {
        id: 'new-course',
        name: 'ຄອດໃໝ່',
        subject: '🎓 ຄອດໃໝ່ເປີດແລ້ວ: {{courseName}}',
        message: `ສະບາຍດີ {{name}},

ພວກເຮົາມີຄອດໃໝ່ມາແນະນຳ!

ຄອດນີ້ເໝາະສຳລັບ:
- ຜູ້ທີ່ຕ້ອງການຮຽນຮູ້ສິ່ງໃໝ່ ໆ
- ຜູ້ທີ່ຕ້ອງການພັດທະນາທັກສະ

ສິ່ງທີ່ຈະໄດ້ຮຽນຮູ້:
- ເນື້ອຫາຄຸນນະພາບສູງ
- ແບບຝຶກຫັດປະຕິບັດ
- ໃບປະກາດນີຍະບັດ

ລົງທະບຽນວັນນີ້ເພື່ອຮັບສ່ວນຫຼຸດພິເສດ!

ຂອບໃຈທີ່ໄວ້ວາງໃຈ
ທີມ Course Platform`
      },
      {
        id: 'promotion',
        name: 'ໂປຣໂມຊັນ',
        subject: '🎉 ສ່ວນຫຼຸດພິເສດ {{discount}}% ສຳລັບທ່ານ!',
        message: `ສະບາຍດີ {{name}},

🎊 ມີຂ່າວດີມາແຈ້ງ!

ພວກເຮົາມີສ່ວນຫຼຸດພິເສດສຳລັບທ່ານ {{discount}}% ສຳລັບຄອດທັງໝົດ

⏰ ໂປຣໂມຊັນນີ້ມີຮອດວັນທີ່ {{endDate}} ເທົ່ານັ້ນ

ຮີບລົງທະບຽນກ່ອນທີ່ໂປຣໂມຊັນຈະໝົດເວລາ!

ຂອບໃຈທີ່ເປັນລູກຄ້າຂອງພວກເຮົາ
ທີມ Course Platform`
      },
      {
        id: 'welcome',
        name: 'ຕ້ອນຮັບສະມາຊິກໃໝ່',
        subject: '🌟 ຍິນດີຕ້ອນຮັບສູ່ Course Platform',
        message: `ສະບາຍດີ {{name}},

ຍິນດີຕ້ອນຮັບສູ່ Course Platform! 🎉

ພວກເຮົາດີໃຈທີ່ທ່ານເຂົ້າຮ່ວມກັບພວກເຮົາ

ສິ່ງທີ່ທ່ານຈະໄດ້ຮັບ:
✅ ຄອດຄຸນນະພາບສູງຫຼາຍຫຼາຍ
✅ ຮຽນອອນລາຍໄດ້ທຸກເວລາ
✅ ໃບປະກາດນີຍະບັດທີ່ໄດ້ຮັບການຍອມຮັບ
✅ ຊຸມຊົນຜູ້ຮຽນທີ່ເປັນມິດ

ພ້ອມເລີ່ມຕ້ົນການຮຽນຮູ້ແລ້ວຫຼືຍັງ?

ຂອບໃຈທີ່ເລືອກ Course Platform
ທີມງານ Course Platform`
      }
    ];

    return NextResponse.json({ templates });

  } catch (error) {
    console.error('Error fetching email templates:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນເທັມເພລດ' },
      { status: 500 }
    );
  }
}
