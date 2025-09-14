import { NextRequest, NextResponse } from 'next/server';
import notificationAutomation from '@/lib/notification-automation';

// API ສຳລັບເອີ້ນໃຊ້ notification ອັດຕະໂນມັດ
export async function POST(request: NextRequest) {
  try {
    const { 
      type, 
      data,
      // ສຳລັບ authentication
      apiKey
    } = await request.json();

    // ກວດສອບ API key (ສຳລັບຄວາມປອດໄພ)
    const expectedApiKey = process.env.NOTIFICATION_API_KEY || 'dev-notification-key';
    if (apiKey !== expectedApiKey) {
      return NextResponse.json(
        { error: 'ບໍ່ມີສິດໃນການເຂົ້າໃຊ້' },
        { status: 401 }
      );
    }

    console.log(`🔔 Automation trigger: ${type}`, data);

    switch (type) {
      // ORDER EVENTS
      case 'order.created':
        await notificationAutomation.notifyNewOrder(data.order);
        break;

      case 'payment.success':
        await notificationAutomation.notifyPaymentSuccess(data.order);
        break;

      case 'payment.failed':
        await notificationAutomation.notifyPaymentFailed(data.order, data.reason);
        break;

      case 'order.cancelled':
        await notificationAutomation.notifyOrderCancelled(data.order, data.reason);
        break;

      // COURSE EVENTS
      case 'course.enrolled':
        await notificationAutomation.notifyCourseEnrollment(data.userId, data.courseId);
        break;

      case 'lesson.completed':
        await notificationAutomation.notifyLessonComplete(
          data.userId, 
          data.courseId, 
          data.lessonId, 
          data.nextLessonId
        );
        break;

      case 'lesson.new':
        await notificationAutomation.notifyNewLesson(data.courseId, data.lessonId);
        break;

      // SYSTEM EVENTS
      case 'system.update':
        await notificationAutomation.notifySystemUpdate(
          data.title, 
          data.message, 
          data.urgentLevel
        );
        break;

      case 'system.maintenance':
        await notificationAutomation.notifyMaintenance(
          data.startTime, 
          data.endTime, 
          data.affectedServices
        );
        break;

      default:
        return NextResponse.json(
          { error: `ປະເພດ notification ບໍ່ຮອງຮັບ: ${type}` },
          { status: 400 }
        );
    }

    return NextResponse.json({ 
      success: true, 
      message: `Notification "${type}" ສົ່ງສຳເລັດ`,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Error in notification automation:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການສົ່ງ notification' },
      { status: 500 }
    );
  }
}

// GET method ສຳລັບເບິ່ງ status ແລະ documentation
export async function GET() {
  return NextResponse.json({
    service: 'Notification Automation API',
    version: '1.0.0',
    status: 'active',
    events: {
      order: [
        'order.created',
        'payment.success', 
        'payment.failed',
        'order.cancelled'
      ],
      course: [
        'course.enrolled',
        'lesson.completed',
        'lesson.new'
      ],
      system: [
        'system.update',
        'system.maintenance'
      ]
    },
    usage: {
      endpoint: '/api/notifications/automation',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: {
        type: 'order.created',
        apiKey: 'your-api-key',
        data: {
          order: '{ order object }',
          userId: 'user-id',
          courseId: 'course-id'
        }
      }
    }
  });
}
