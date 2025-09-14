import nodemailer from 'nodemailer';

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

// ຟັງຊັນສ້າງ transporter
function createTransporter(): nodemailer.Transporter | null {
  const smtpHost = process.env.SMTP_HOST || 'smtp.gmail.com';
  const smtpPort = parseInt(process.env.SMTP_PORT || '587');
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASSWORD || process.env.SMTP_PASS;
  
  console.log('🔧 [SMTP] Checking SMTP configuration...');
  console.log('🔧 [SMTP] Host:', smtpHost);
  console.log('🔧 [SMTP] Port:', smtpPort);
  console.log('🔧 [SMTP] User:', smtpUser ? smtpUser.substring(0, 3) + '***' + smtpUser.substring(smtpUser.length - 4) : 'NOT SET');
  console.log('🔧 [SMTP] Password:', smtpPass ? '***SET*** (length: ' + smtpPass.length + ')' : 'NOT SET');
  
  // ກວດສອບການກຳນົດຄ່າ
  if (!smtpUser || !smtpPass) {
    console.warn('⚠️  [SMTP] SMTP credentials not configured. Email will be logged instead.');
    console.warn('⚠️  [SMTP] Set SMTP_USER and SMTP_PASSWORD in your .env.local file');
    return null;
  }

  // ກວດສອບວ່າ Gmail App Password ຖືກຕ້ອງຫຼືບໍ່
  if (smtpHost.includes('gmail')) {
    // In production, avoid logging sensitive details
    const isProd = process.env.NODE_ENV === 'production';
    const passLen = smtpPass?.length || 0;
    if (!isProd) {
      console.log('🔧 [GMAIL] Validating Gmail App Password...');
      console.log('🔧 [GMAIL] Password length:', passLen);
    }
    // Basic sanity checks for Gmail App Password
    if (passLen !== 16 || !/^[A-Za-z0-9]{16}$/.test(String(smtpPass))) {
      console.warn('⚠️  [GMAIL] Gmail App Password may be invalid (must be 16 alphanumeric chars).');
      console.warn('⚠️  [GMAIL] Current password format check failed');
      console.warn('🔄 [GMAIL] Switching to development mode (email logging only)');
      return null;
    }
    console.log('✅ [GMAIL] App Password format validation passed');
  }

  const config = {
    host: smtpHost,
    port: smtpPort,
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: smtpUser,
      pass: smtpPass,
    },
    tls: {
      rejectUnauthorized: false
    }
  };

  if (process.env.NODE_ENV !== 'production') {
    console.log('✅ SMTP configuration validated');
  }
  return nodemailer.createTransport(config);
}

// ຟັງຊັນສຳລັບສົ່ງອີເມວທົ່ວໄປ
export async function sendEmail(options: EmailOptions): Promise<boolean> {
  try {
    console.log('📧 [EMAIL] Attempting to send email to:', options.to);
    console.log('📧 [EMAIL] Subject:', options.subject);
    
    const transporter = createTransporter();
    
    // ຫາກບໍ່ມີ SMTP configuration ຫຼື credentials ບໍ່ຖືກຕ້ອງ ໃຫ້ log ແທນ
    if (!transporter) {
      console.log('⚠️  [EMAIL] No SMTP transporter - running in development mode');
      console.log('📧 [DEV MODE] Email would be sent:');
      console.log('📬 To:', options.to);
      console.log('📝 Subject:', options.subject);
      console.log('📄 Content preview:', options.html.substring(0, 100) + '...');
      return true;
    }
    
    console.log('✅ [EMAIL] SMTP transporter created successfully');
  const fromEmail = process.env.FROM_EMAIL || process.env.EMAIL_FROM || 'noreply@localhost';
    
    console.log('📤 [EMAIL] Sending email from:', fromEmail);
    console.log('🔧 [ENV] FROM_EMAIL:', process.env.FROM_EMAIL);
    console.log('🔧 [ENV] EMAIL_FROM:', process.env.EMAIL_FROM);
    
    await transporter.sendMail({
      from: fromEmail,
      to: options.to,
      subject: options.subject,
      html: options.html
    });
    
    console.log('✅ [EMAIL] Email sent successfully to:', options.to);
    return true;
  } catch (error: any) {
    // ຈັດການ SMTP authentication errors
    if (error.code === 'EAUTH') {
      console.error('❌ SMTP Authentication failed. Gmail credentials are invalid.');
      console.error('🔧 Gmail App Password Setup Guide:');
      console.error('   1. Go to https://myaccount.google.com/security');
      console.error('   2. Enable 2-Step Verification');
      console.error('   3. Go to https://myaccount.google.com/apppasswords');
      console.error('   4. Generate App Password for "Mail"');
      console.error('   5. Copy the 16-character password');
      console.error('   6. Update your .env file:');
      console.error('      SMTP_USER=your-email@gmail.com');
      console.error('      SMTP_PASSWORD=your-16-char-app-password');
      if (process.env.NODE_ENV !== 'production') {
        console.log('🔄 Falling back to development mode for this email...');
        console.log('📧 [FALLBACK] Email would be sent:');
        console.log('📬 To:', options.to);
        console.log('📝 Subject:', options.subject);
      }
      return true; // Return true ເພື່ອບໍ່ໃຫ້ລະບົບຢຸດເຮັດວຽກ
    }
    
    console.error('❌ Error sending email:', error.message);
    return false;
  }
}

// ຟັງຊັນສຳລັບສົ່ງອີເມວຢືນຢັນ
export async function sendVerificationEmail(email: string, verificationToken: string): Promise<boolean> {
  const baseUrl = process.env.SITE_URL || process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const verificationUrl = `${baseUrl}/verify-email?token=${verificationToken}`;

  return await sendEmail({
    to: email,
    subject: 'ຢືນຢັນອີເມວຂອງທ່ານ - Course Platform',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>ຢືນຢັນອີເມວ</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #4f46e5; color: white; padding: 20px; text-align: center; }
            .content { background-color: #f9fafb; padding: 30px; }
            .button { 
              display: inline-block; 
              background-color: #10b981; 
              color: white; 
              padding: 12px 24px; 
              text-decoration: none; 
              border-radius: 6px; 
              margin: 20px 0;
            }
            .footer { color: #6b7280; font-size: 14px; text-align: center; margin-top: 30px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Course Platform</h1>
            </div>
            <div class="content">
              <h2>ຢືນຢັນອີເມວຂອງທ່ານ</h2>
              <p>ສະບາຍດີ!</p>
              <p>ກະລຸນາຄລິກປຸ່ມຂ້າງລຸ່ມນີ້ເພື່ອຢືນຢັນອີເມວຂອງທ່ານ:</p>
              <a href="${verificationUrl}" class="button">ຢືນຢັນອີເມວ</a>
              <p>ຫາກທ່ານບໍ່ສາມາດຄລິກປຸ່ມໄດ້, ກະລຸນາສຳເນົາລິ້ງຂ້າງລຸ່ມນີ້ໄປວາງໃນບາວເຊີ:</p>
              <p style="word-break: break-all; color: #4f46e5;">${verificationUrl}</p>
            </div>
            <div class="footer">
              <p>ອີເມວນີ້ຖືກສົ່ງໂດຍອັດຕະໂນມັດ ກະລຸນາຢ່າຕອບກັບ</p>
            </div>
          </div>
        </body>
      </html>
    `
  });
}

// ຟັງຊັນສຳລັບສົ່ງອີເມວຣີເຊັດລະຫັດຜ່ານ
export async function sendPasswordResetEmail(email: string, resetToken: string): Promise<boolean> {
  const baseUrl = process.env.SITE_URL || process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
  const resetUrl = `${baseUrl}/reset-password?token=${resetToken}`;

  return await sendEmail({
    to: email,
    subject: 'ຣີເຊັດລະຫັດຜ່ານ - Course Platform',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>ຣີເຊັດລະຫັດຜ່ານ</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #dc2626; color: white; padding: 20px; text-align: center; }
            .content { background-color: #f9fafb; padding: 30px; }
            .button { 
              display: inline-block; 
              background-color: #dc2626; 
              color: white; 
              padding: 12px 24px; 
              text-decoration: none; 
              border-radius: 6px; 
              margin: 20px 0;
            }
            .footer { color: #6b7280; font-size: 14px; text-align: center; margin-top: 30px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Course Platform</h1>
            </div>
            <div class="content">
              <h2>ຣີເຊັດລະຫັດຜ່ານ</h2>
              <p>ມີການຮ້ອງຂໍໃຫ້ຣີເຊັດລະຫັດຜ່ານສຳລັບບັນຊີຂອງທ່ານ</p>
              <p>ກະລຸນາຄລິກປຸ່ມຂ້າງລຸ່ມນີ້ເພື່ອຕັ້ງລະຫັດຜ່ານໃໝ່:</p>
              <a href="${resetUrl}" class="button">ຣີເຊັດລະຫັດຜ່ານ</a>
              <p>ຫາກທ່ານບໍ່ສາມາດຄລິກປຸ່ມໄດ້, ກະລຸນາສຳເນົາລິ້ງຂ້າງລຸ່ມນີ້ໄປວາງໃນບາວເຊີ:</p>
              <p style="word-break: break-all; color: #dc2626;">${resetUrl}</p>
              <p><strong>ຫມາຍເຫດ:</strong> ລິ້ງນີ້ຈະໝົດອາຍຸຫຼັງຈາກ 1 ຊົ່ວໂມງ</p>
            </div>
            <div class="footer">
              <p>ຫາກທ່ານບໍ່ໄດ້ຮ້ອງຂໍໃຫ້ຣີເຊັດລະຫັດຜ່ານ ກະລຸນາລະເວັ້ນອີເມວນີ້</p>
            </div>
          </div>
        </body>
      </html>
    `
  });
}

// ຟັງຊັນທົດສອບການສົ່ງອີເມວ
export async function testEmailConfiguration(): Promise<boolean> {
  try {
    const transporter = createTransporter();
    
    if (!transporter) {
      console.log('🧪 [DEV MODE] Email test - SMTP not configured or invalid credentials');
      return true;
    }

    await transporter.verify();
    console.log('✅ Email configuration test successful');
    return true;
  } catch (error: any) {
    if (error.code === 'EAUTH') {
      console.error('❌ Email test failed: Invalid Gmail credentials');
      console.error('📧 Please follow the Gmail App Password setup guide above');
    } else {
      console.error('❌ Email configuration test failed:', error.message);
    }
    return false;
  }
}

// ຟັງຊັນສຳລັບສະແດງຄຳແນະນຳການຕັ້ງຄ່າ Gmail App Password
export function showGmailSetupGuide(): void {
  console.log('📧 Gmail App Password Setup Guide:');
  console.log('🔧 Step-by-step instructions:');
  console.log('   1. Go to https://myaccount.google.com/security');
  console.log('   2. Under "How you sign in to Google", select "2-Step Verification"');
  console.log('   3. Enable 2-Step Verification if not already enabled');
  console.log('   4. Go to https://myaccount.google.com/apppasswords');
  console.log('   5. Select "Mail" as the app');
  console.log('   6. Click "Generate"');
  console.log('   7. Copy the 16-character password (e.g., "abcd efgh ijkl mnop")');
  console.log('   8. Remove spaces and use in your .env file:');
  console.log('      SMTP_USER=your-email@gmail.com');
  console.log('      SMTP_PASSWORD=abcdefghijklmnop');
  console.log('   9. Restart your application');
  console.log('');
  console.log('⚠️  Note: Regular Gmail password will NOT work. You must use App Password.');
}

// ຟັງຊັນສຳລັບສົ່ງອີເມວຢືນຢັນການຊຳລະເງິນ
export async function sendPaymentConfirmationEmail(email: string, orderDetails: any): Promise<boolean> {
  return await sendEmail({
    to: email,
    subject: 'ຢືນຢັນການຊຳລະເງິນ - Course Platform',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>ຢືນຢັນການຊຳລະເງິນ</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #10b981; color: white; padding: 20px; text-align: center; }
            .content { background-color: #f9fafb; padding: 30px; }
            .order-details { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .footer { color: #6b7280; font-size: 14px; text-align: center; margin-top: 30px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>✅ ການຊຳລະເງິນສຳເລັດ</h1>
            </div>
            <div class="content">
              <h2>ຂອບໃຈສຳລັບການຊື້ຄອສຂອງທ່ານ!</h2>
              <p>ການຊຳລະເງິນຂອງທ່ານໄດ້ຮັບການຢືນຢັນແລ້ວ</p>
              <div class="order-details">
                <h3>ລາຍລະອຽດຄຳສັ່ງຊື້:</h3>
                <p><strong>Order ID:</strong> ${orderDetails?.id || 'N/A'}</p>
                <p><strong>ຈຳນວນເງິນ:</strong> ${orderDetails?.amount || 'N/A'}</p>
                <p><strong>ວິທີການຊຳລະ:</strong> QR Code Payment</p>
              </div>
              <p>ທ່ານສາມາດເຂົ້າຮຽນໄດ້ທັນທີໃນໜ້າ My Courses</p>
            </div>
            <div class="footer">
              <p>ຂອບໃຈທີ່ໃຊ້ບໍລິການຂອງພວກເຮົາ</p>
            </div>
          </div>
        </body>
      </html>
    `
  });
}

// ຟັງຊັນສຳລັບສົ່ງອີເມວຢືນຢັນຄຳສັ່ງຊື້
export async function sendOrderConfirmationEmail(email: string, orderDetails: any): Promise<boolean> {
  return await sendEmail({
    to: email,
    subject: 'ຢືນຢັນຄຳສັ່ງຊື້ - Course Platform',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>ຢືນຢັນຄຳສັ່ງຊື້</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #3b82f6; color: white; padding: 20px; text-align: center; }
            .content { background-color: #f9fafb; padding: 30px; }
            .order-details { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .footer { color: #6b7280; font-size: 14px; text-align: center; margin-top: 30px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>📋 ຄຳສັ່ງຊື້ໃໝ່</h1>
            </div>
            <div class="content">
              <h2>ຂອບໃຈສຳລັບຄຳສັ່ງຊື້ຂອງທ່ານ!</h2>
              <p>ຄຳສັ່ງຊື້ຂອງທ່ານໄດ້ຮັບການບັນທຶກແລ້ວ</p>
              <div class="order-details">
                <h3>ລາຍລະອຽດຄຳສັ່ງຊື້:</h3>
                <p><strong>Order ID:</strong> ${orderDetails?.id || 'N/A'}</p>
                <p><strong>ຈຳນວນເງິນ:</strong> ${orderDetails?.amount || 'N/A'}</p>
                <p><strong>ສະຖານະ:</strong> ລໍຖ້າການຊຳລະເງິນ</p>
              </div>
              <p>ກະລຸນາເຮັດການຊຳລະເງິນເພື່ອເປີດໃຊ້ງານຄອສຂອງທ່ານ</p>
            </div>
            <div class="footer">
              <p>ຂອບໃຈທີ່ໃຊ້ບໍລິການຂອງພວກເຮົາ</p>
            </div>
          </div>
        </body>
      </html>
    `
  });
}

// ຟັງຊັນສຳລັບສົ່ງອີເມວແຈ້ງເຕືອນແອດມິນກ່ຽວກັບການຊຳລະເງິນ
export async function sendAdminPaymentNotification(orderDetails: any): Promise<boolean> {
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@courseplatform.com';
  
  return await sendEmail({
    to: adminEmail,
    subject: '🔔 ແຈ້ງເຕືອນ: ມີການອັບໂຫລດຫຼັກຖານການຊຳລະເງິນ',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>ແຈ້ງເຕືອນແອດມິນ</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background-color: #f59e0b; color: white; padding: 20px; text-align: center; }
            .content { background-color: #f9fafb; padding: 30px; }
            .order-details { background: white; padding: 20px; border-radius: 8px; margin: 20px 0; }
            .footer { color: #6b7280; font-size: 14px; text-align: center; margin-top: 30px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔔 ແຈ້ງເຕືອນແອດມິນ</h1>
            </div>
            <div class="content">
              <h2>ມີການອັບໂຫລດຫຼັກຖານການຊຳລະເງິນໃໝ່</h2>
              <p>ລູກຄ້າໄດ້ອັບໂຫລດຫຼັກຖານການຊຳລະເງິນແລ້ວ ກະລຸນາກວດສອບແລະອະນຸມັດ</p>
              <div class="order-details">
                <h3>ລາຍລະອຽດຄຳສັ່ງຊື້:</h3>
                <p><strong>Order ID:</strong> ${orderDetails?.id || 'N/A'}</p>
                <p><strong>ລູກຄ້າ:</strong> ${orderDetails?.customerEmail || 'N/A'}</p>
                <p><strong>ຈຳນວນເງິນ:</strong> ${orderDetails?.amount || 'N/A'}</p>
                <p><strong>ເວລາ:</strong> ${new Date().toLocaleString('th-TH')}</p>
              </div>
              <p>ກະລຸນາເຂົ້າສູ່ໜ້າ Admin Panel ເພື່ອກວດສອບແລະອະນຸມັດການຊຳລະເງິນ</p>
            </div>
            <div class="footer">
              <p>ລະບົບແຈ້ງເຕືອນອັດຕະໂນມັດຈາກ Course Platform</p>
            </div>
          </div>
        </body>
      </html>
    `
  });
}

// ฟังก์ชันส่งอีเมลต้อนรับสมาชิกใหม่
export async function sendWelcomeEmail(email: string, name: string): Promise<boolean> {
  const baseUrl = process.env.SITE_URL || process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

  return await sendEmail({
    to: email,
    subject: '🎉 ຍິນດີຕ້ອນຮັບສູ່ Course Platform!',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>ຍິນດີຕ້ອນຮັບ</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; background-color: #f4f4f4; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 0; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); overflow: hidden; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; }
            .header h1 { margin: 0; font-size: 28px; font-weight: 300; }
            .content { padding: 30px; }
            .button { display: inline-block; background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 14px 30px; text-decoration: none; border-radius: 6px; font-weight: 600; text-align: center; margin: 20px 0; transition: transform 0.2s; }
            .button:hover { transform: translateY(-2px); }
            .features { background-color: #f8f9fa; padding: 20px; border-radius: 6px; margin: 20px 0; }
            .feature-item { display: flex; align-items: center; margin: 10px 0; }
            .feature-icon { background-color: #10b981; color: white; border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; margin-right: 15px; font-size: 12px; }
            .footer { background-color: #f8f9fa; padding: 20px; text-align: center; font-size: 14px; color: #6c757d; border-top: 1px solid #e9ecef; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🎉 ຍິນດີຕ້ອນຮັບ!</h1>
              <p style="margin: 10px 0 0 0; opacity: 0.9;">Course Platform</p>
            </div>
            
            <div class="content">
              <h2 style="color: #333; margin-top: 0;">ສະບາຍດີ ${name}!</h2>
              
              <p>ຍິນດີຕ້ອນຮັບທ່ານເຂົ້າສູ່ <strong>Course Platform</strong> - ສູນກາງການຮຽນຮູ້ອອນລາຍທີ່ທັນສະໄໝທີ່ສຸດ!</p>
              
              <p>ບັນຊີຂອງທ່ານໄດ້ຖືກສ້າງສຳເລັດແລ້ວ ແລະ ພ້ອມສຳລັບການເລີ່ມຕົ້ນການຮຽນຮູ້ທີ່ຫນ້າຕື່ນເຕັ້ນ!</p>
              
              <div style="text-align: center; margin: 30px 0;">
                <a href="${baseUrl}/courses" class="button">🎓 ເລີ່ມຮຽນດຽວນີ້</a>
              </div>
              
              <div class="features">
                <h3 style="margin-top: 0; color: #333;">🚀 ທ່ານສາມາດເຮັດອະໄຫ້ດຽວນີ້:</h3>
                <div class="feature-item">
                  <div class="feature-icon">📚</div>
                  <span>ເຂົ້າເຖິງຄໍາຊຸມດ້ວນຄຸນນະພາບສູງນານປະການ</span>
                </div>
                <div class="feature-item">
                  <div class="feature-icon">🛒</div>
                  <span>ຊື້ອຸປະກອນການຮຽນຈາກຮ້ານຄ້າ</span>
                </div>
                <div class="feature-item">
                  <div class="feature-icon">👤</div>
                  <span>ຈັດການໂປຣໄຟລ໌ ແລະ ຕິດຕາມຄວາມຄືບໜ້າ</span>
                </div>
                <div class="feature-item">
                  <div class="feature-icon">💡</div>
                  <span>ຮຽນຮູ້ດ້ວຍເຕັກໂນໂລຊີທີ່ທັນສະໄໝ</span>
                </div>
              </div>
              
              <p>ຫາກທ່ານມີຄຳຖາມຫຼືຕ້ອງການຄວາມຊ່ວຍເຫຼືອ ຢ່າລັງເລທີ່ຈະຕິດຕໍ່ພວກເຮົາ!</p>
              
              <p style="margin-top: 30px;">
                <strong>ຂໍບໍລິມາດດ້ວຍການຮຽນຮູ້!</strong><br>
                ທີມງານ Course Platform
              </p>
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
}

// ฟังก์ชันส่งอีเมลแจ้งเตือนการเปลี่ยนรหัสผ่านสำเร็จ
export async function sendPasswordChangedEmail(email: string, name: string): Promise<boolean> {
  return await sendEmail({
    to: email,
    subject: '🔒 ລະຫັດຜ່ານຂອງທ່ານໄດ້ຖືກປ່ຽນແລ້ວ - Course Platform',
    html: `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>ແຈ້ງເຕືອນການປ່ຽນລະຫັດຜ່ານ</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; background-color: #f4f4f4; margin: 0; padding: 0; }
            .container { max-width: 600px; margin: 0 auto; background-color: #ffffff; padding: 0; border-radius: 8px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); overflow: hidden; }
            .header { background: linear-gradient(135deg, #10b981 0%, #059669 100%); color: white; padding: 30px; text-align: center; }
            .header h1 { margin: 0; font-size: 28px; font-weight: 300; }
            .content { padding: 30px; }
            .success-icon { font-size: 48px; text-align: center; margin: 20px 0; }
            .warning { background-color: #fff3cd; border: 1px solid #ffeaa7; color: #856404; padding: 15px; border-radius: 6px; margin: 20px 0; }
            .footer { background-color: #f8f9fa; padding: 20px; text-align: center; font-size: 14px; color: #6c757d; border-top: 1px solid #e9ecef; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>🔒 ລະຫັດຜ່ານໄດ້ຖືກປ່ຽນ</h1>
              <p style="margin: 10px 0 0 0; opacity: 0.9;">Course Platform</p>
            </div>
            
            <div class="content">
              <div class="success-icon">✅</div>
              
              <h2 style="color: #333; margin-top: 0; text-align: center;">ສະບາຍດີ ${name}!</h2>
              
              <p style="text-align: center; font-size: 18px; color: #10b981; font-weight: 600;">
                ລະຫັດຜ່ານຂອງທ່ານໄດ້ຖືກປ່ຽນສຳເລັດແລ້ວ!
              </p>
              
              <p>ເນື່ອງຈາກມີການປ່ຽນແປງລະຫັດຜ່ານໃນບັນຊີຂອງທ່ານ ພວກເຮົາຈຶ່ງສົ່ງອີເມລນີ້ມາເພື່ອແຈ້ງໃຫ້ທ່ານຮູ້:</p>
              
              <ul style="margin: 20px 0; padding-left: 20px;">
                <li><strong>ອີເມລ:</strong> ${email}</li>
                <li><strong>ເວລາ:</strong> ${new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' })}</li>
                <li><strong>ການປ່ຽນແປງ:</strong> ລະຫັດຜ່ານໃໝ່</li>
              </ul>
              
              <div class="warning">
                <strong>⚠️ ຂໍ້ມູນສຳຄັນ:</strong>
                <ul style="margin: 10px 0 0 0; padding-left: 20px;">
                  <li>ຫາກທ່ານບໍ່ໄດ້ເປັນຜູ້ປ່ຽນລະຫັດຜ່ານ ກະລຸນາຕິດຕໍ່ພວກເຮົາທັນທີ</li>
                  <li>ທ່ານສາມາດເຂົ້າສູ່ລະບົບດ້ວຍລະຫັດຜ່ານໃໝ່ທັນທີ</li>
                  <li>ຂໍແນະນຳໃຫ້ໃຊ້ລະຫັດຜ່ານທີ່ເຂັ້ມແຂງ ແລະ ບໍ່ແບ່ງປັນກັບຜູ້ອື່ນ</li>
                </ul>
              </div>
              
              <p style="text-align: center; margin-top: 30px;">
                ຂອບໃຈທີ່ໃຊ້ບໍລິການຂອງພວກເຮົາ!
              </p>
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
}
