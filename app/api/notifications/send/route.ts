import { NextRequest, NextResponse } from 'next/server';
import { productionDb } from '@/lib/productionDb';
import { 
  sendPushNotification, 
  sendBulkPushNotifications, 
  createNotificationTemplate,
  NotificationTypes
} from '@/lib/push-notifications';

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

// ສົ່ງ notification ໃຫ້ຜູ້ໃຊ້ຄົນດຽວ
export async function POST(request: NextRequest) {
  try {
    const userRole = request.headers.get('x-user-role');
    
    // ກວດສອບສິດ (ສະເພາະ admin ແລະ instructor)
    if (userRole !== 'ADMIN' && userRole !== 'INSTRUCTOR') {
      return NextResponse.json(
        { error: 'ບໍ່ມີສິດສົ່ງການແຈ້ງເຕືອນ' },
        { status: 403 }
      );
    }

    const { 
      userId, 
      userIds, 
      type, 
      data, 
      customPayload 
    } = await request.json();

    // ກວດສອບ input
    if (!userId && !userIds && !type && !customPayload) {
      return NextResponse.json(
        { error: 'ຂໍ້ມູນບໍ່ຄົບຖ້ວນ' },
        { status: 400 }
      );
    }

    let targetUserIds: string[] = [];
    
    if (userId) {
      targetUserIds = [userId];
    } else if (userIds && Array.isArray(userIds)) {
      targetUserIds = userIds;
    } else {
      return NextResponse.json(
        { error: 'ກະລຸນາລະບຸ userId ຫຼື userIds' },
        { status: 400 }
      );
    }

    // ສ້າງ notification payload
    let notificationPayload;
    if (customPayload) {
      notificationPayload = customPayload;
    } else if (type && Object.values(NotificationTypes).includes(type)) {
      notificationPayload = createNotificationTemplate(type as keyof typeof NotificationTypes, data);
    } else {
      return NextResponse.json(
        { error: 'ປະເພດການແຈ້ງເຕືອນບໍ່ຖືກຕ້ອງ' },
        { status: 400 }
      );
    }

    // ດຶງ push subscriptions ຂອງຜູ້ໃຊ້ທີ່ເປົ້າໝາຍ
    const subs = await productionDb.readData<PushSubscriptionRecord[]>('pushSubscriptions', []);
    const userSubs = subs.filter(s => targetUserIds.includes(s.userId));

    if (userSubs.length === 0) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບການສະໝັກຮັບການແຈ້ງເຕືອນຂອງຜູ້ໃຊ້' },
        { status: 404 }
      );
    }

    // ແປງ subscriptions ເປັນຮູບແບບທີ່ web-push ຕ້ອງການ
    const pushSubscriptions = userSubs.map(sub => ({ 
      endpoint: sub.endpoint, 
      keys: { p256dh: sub.p256dh, auth: sub.auth } 
    }));

    // ສົ່ງ push notifications
    const results = await sendBulkPushNotifications(pushSubscriptions, notificationPayload);

    const notifications = await productionDb.readData<NotificationRecord[]>('notifications', []);
    const now = new Date().toISOString();
    const newRecords: NotificationRecord[] = targetUserIds.map(uid => ({
      id: productionDb.generateId(),
      userId: uid,
      title: notificationPayload.title,
      body: notificationPayload.body,
      type: type || 'custom',
      data: data || undefined,
      read: false,
      createdAt: now,
    }));
    await productionDb.writeData('notifications', [...notifications, ...newRecords]);

    return NextResponse.json({
      message: 'ສົ່ງການແຈ້ງເຕືອນສຳເລັດ',
      results: { 
        total: results.total, 
        successful: results.successful, 
        failed: results.failed 
      },
      notificationIds: newRecords.map(r => r.id)
    });

  } catch (error) {
    console.error('Send notification error:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການສົ່ງການແຈ້ງເຕືອນ' },
      { status: 500 }
    );
  }
}

// ດຶງລາຍການ notifications ຂອງຜູ້ໃຊ້
export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id');
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const unreadOnly = searchParams.get('unreadOnly') === 'true';
    
    if (!userId) {
      return NextResponse.json(
        { error: 'ບໍ່ພົບຂໍ້ມູນຜູ້ໃຊ້' },
        { status: 401 }
      );
    }

    const all = await productionDb.readData<NotificationRecord[]>('notifications', []);
    let list = all.filter(n => n.userId === userId);
    if (unreadOnly) list = list.filter(n => !n.read);
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    const totalCount = list.length;
    const offset = (page - 1) * limit;
    const notifications = list.slice(offset, offset + limit);
    const unreadCount = all.filter(n => n.userId === userId && !n.read).length;

    return NextResponse.json({
      notifications,
      pagination: {
        page,
        limit,
        total: totalCount,
        totalPages: Math.ceil(totalCount / limit),
        hasNextPage: page < Math.ceil(totalCount / limit),
        hasPrevPage: page > 1
      },
      unreadCount
    });

  } catch (error) {
    console.error('Get notifications error:', error);
    return NextResponse.json(
      { error: 'ເກີດຂໍ້ຜິດພາດໃນການດຶງຂໍ້ມູນການແຈ້ງເຕືອນ' },
      { status: 500 }
    );
  }
}
