import { NextRequest, NextResponse } from 'next/server';
import { sendEmail } from '@/lib/email';

export async function POST(request: NextRequest) {
  try {
    const { email, message } = await request.json();
    
    if (!email || !message) {
      return NextResponse.json(
        { error: 'Email and message are required' },
        { status: 400 }
      );
    }

    console.log('📧 [SIMPLE EMAIL] Sending simple text email...');
    console.log('📧 [SIMPLE EMAIL] To:', email);
    console.log('📧 [SIMPLE EMAIL] Message:', message);

    // ส่งอีเมลข้อความธรรมดา
    const result = await sendEmail({
      to: email,
      subject: 'ทดสอบอีเมลจาก Course Platform',
      html: `
        <html>
          <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
            <h2>📧 ข้อความทดสอบ</h2>
            <p>${message}</p>
            <hr>
            <p><small>ส่งจาก Course Platform ในเวลา ${new Date().toLocaleString()}</small></p>
          </body>
        </html>
      `
    });

    if (result) {
      console.log('✅ [SIMPLE EMAIL] Simple email sent successfully!');
      return NextResponse.json({
        success: true,
        message: 'Simple email sent successfully!',
        details: {
          to: email,
          timestamp: new Date().toISOString()
        }
      });
    } else {
      console.log('❌ [SIMPLE EMAIL] Simple email failed to send');
      return NextResponse.json(
        { 
          error: 'Failed to send simple email',
          message: 'Check server console for details'
        },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('❌ [SIMPLE EMAIL] Error:', error);
    return NextResponse.json(
      { 
        error: 'Simple email test failed',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
