import { NextRequest, NextResponse } from 'next/server';
import { createNotificationFromTemplate, interpolateTemplate } from '@/lib/notification-templates';
import { productionDb } from '@/lib/productionDb';

interface PushSubscriptionRecord {
  id: string;
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  createdAt: string;
}

interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  body: string;
  type: string;
  data?: any;
  read?: boolean;
  createdAt: string;
}

// API ສຳລັບທົດສອບສົ່ງ notification
export async function POST(request: NextRequest) {
  try {
    const push = await import('@/lib/push-notifications');

    const body = await request.json();
    const { 
      userId, 
      templateKey, 
      variables = {},
      customTitle,
      customBody 
    } = body;

    // ກວດສອບ required fields
    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      );
    }

    let notificationData: any;

    if (templateKey) {
      // ໃຊ້ template
      const template = createNotificationFromTemplate(templateKey);
      notificationData = interpolateTemplate(template, variables);
    } else if (customTitle && customBody) {
      // ໃຊ້ຂໍ້ມູນກຳນົດເອງ
      notificationData = {
        type: 'custom',
        title: customTitle,
        body: customBody,
        icon: '/icons/icon-192x192.png'
      };
    } else {
      return NextResponse.json(
        { error: 'Either templateKey or custom title/body is required' },
        { status: 400 }
      );
    }

    // ບັນທຶກລົງຖານຂໍ້ມູນ (file store)
    const notifications = await productionDb.readData<NotificationRecord[]>('notifications', []);
    const newNotification: NotificationRecord = {
      id: productionDb.generateId(),
      userId: userId,
      title: notificationData.title,
      body: notificationData.body,
      type: notificationData.type || 'custom',
      data: {
        url: notificationData.url,
        icon: notificationData.icon,
        image: notificationData.image,
        actions: notificationData.actions,
        requireInteraction: notificationData.requireInteraction
      },
      read: false,
      createdAt: new Date().toISOString()
    };

    await productionDb.writeData('notifications', [...notifications, newNotification]);

    // ດຶງ push subscriptions ຂອງຜູ້ໃຊ້
    const allSubs = await productionDb.readData<PushSubscriptionRecord[]>('pushSubscriptions', []);
    const subscriptions = allSubs.filter((s) => s.userId === userId);

    let pushResult = { success: false, message: 'No push subscriptions found' };

    if (subscriptions.length > 0) {
      // ແປງ subscriptions ເປັນຮູບແບບທີ່ web-push ຕ້ອງການ
      const pushSubscriptions = subscriptions.map((sub: any) => ({
        endpoint: sub.endpoint,
        keys: {
          p256dh: sub.p256dh,
          auth: sub.auth
        }
      }));

      // ສົ່ງ push notification
      const results = await Promise.allSettled(
        pushSubscriptions.map((subscription: any) => 
          push.sendPushNotification(subscription, {
            title: notificationData.title,
            body: notificationData.body,
            icon: notificationData.icon,
            image: notificationData.image,
            url: notificationData.url,
            tag: notificationData.type,
            requireInteraction: notificationData.requireInteraction,
            actions: notificationData.actions
          })
        )
      );

      const successful = results.filter((result: any) => 
        result.status === 'fulfilled' && (result as any).value?.success
      ).length;

      pushResult = {
        success: successful > 0,
        message: `Sent to ${successful}/${results.length} subscriptions`
      };
    }

    return NextResponse.json({
      success: true,
      message: 'Notification sent successfully',
      notification: {
        id: newNotification.id,
        title: newNotification.title,
        body: newNotification.body,
        type: newNotification.type
      },
      pushResult
    });

  } catch (error) {
    console.error('Demo notification error:', error);
    return NextResponse.json(
      { error: 'Failed to send notification: ' + (error as Error).message },
      { status: 500 }
    );
  }
}

// API ສຳລັບເບິ່ງ templates ທີ່ມີ
export async function GET() {
  const templates = [
    { key: 'course_published', name: 'ຄອສໃໝ່ຖືກເຜີຍແຜ່' },
    { key: 'course_update', name: 'ຄອສໄດ້ຮັບການອັບເດດ' },
    { key: 'new_lesson', name: 'ບົດຮຽນໃໝ່' },
    { key: 'assignment_due', name: 'ວຽກໃກ້ກຳນົດສົ່ງ' },
    { key: 'assignment_overdue', name: 'ວຽກເລີຍກຳນົດສົ່ງ' },
    { key: 'new_message', name: 'ຂໍ້ຄວາມໃໝ່' },
    { key: 'forum_reply', name: 'ມີຄົນຕອບໃນກະທູ້' },
    { key: 'achievement_unlocked', name: 'ປົດລັອກຄວາມສຳເລັດ' },
    { key: 'course_completed', name: 'ຮຽນຈົບຄອສ' },
    { key: 'payment_success', name: 'ຊຳລະເງິນສຳເລັດ' },
    { key: 'payment_failed', name: 'ການຊຳລະເງິນບໍ່ສຳເລັດ' },
    { key: 'reminder', name: 'ການເຕືອນ' },
    { key: 'system_maintenance', name: 'ປັບປຸງລະບົບ' }
  ];

  return NextResponse.json({
    success: true,
    templates: templates,
    usage: {
      endpoint: '/api/demo/notifications',
      method: 'POST',
      body: {
        userId: 'string (required)',
        templateKey: 'string (optional - use template)',
        variables: 'object (optional - for template interpolation)',
        customTitle: 'string (optional - for custom notification)',
        customBody: 'string (optional - for custom notification)'
      },
      examples: [
        {
          description: 'ສົ່ງດ້ວຍ template',
          body: {
            userId: '',
            templateKey: 'course_published',
            variables: {
              courseName: 'React Advanced',
              instructorName: 'ອາຈານສົມຊາຍ'
            }
          }
        },
        {
          description: 'ສົ່ງແບບກຳນົດເອງ',
          body: {
            userId: '',
            customTitle: 'ຍິນດີຕ້ອນຮັບ!',
            customBody: 'ຂອບໃຈທີ່ເຂົ້າຮ່ວມແພລດຟອມຂອງເຮົາ'
          }
        }
      ]
    }
  });
}
