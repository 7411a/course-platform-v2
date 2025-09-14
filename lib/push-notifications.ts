import webpush from 'web-push';

// ຕັ້ງຄ່າ VAPID keys ສຳລັບ web push (guard for missing envs during build)
const VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY;
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY;
const EMAIL_FROM = process.env.EMAIL_FROM || 'admin@example.com';
const NOOP_ALLOWED = process.env.PUSH_NOOP_WHEN_UNCONFIGURED !== 'false';

let PUSH_CONFIGURED = false;

if (VAPID_PUBLIC && VAPID_PRIVATE) {
  webpush.setVapidDetails('mailto:' + EMAIL_FROM, VAPID_PUBLIC, VAPID_PRIVATE);
  PUSH_CONFIGURED = true;
} else {
  // Fallback: set temporary keys in non-production to prevent build errors
  if (process.env.NODE_ENV !== 'production') {
    const tempKeys = webpush.generateVAPIDKeys();
    webpush.setVapidDetails('mailto:' + EMAIL_FROM, tempKeys.publicKey, tempKeys.privateKey);
    PUSH_CONFIGURED = true;
  } else {
    PUSH_CONFIGURED = false;
  }
}

export interface PushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

export interface NotificationPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  image?: string;
  url?: string;
  tag?: string;
  requireInteraction?: boolean;
  actions?: Array<{
    action: string;
    title: string;
    icon?: string;
  }>;
}

// ສົ່ງ push notification
export async function sendPushNotification(
  subscription: PushSubscription, 
  payload: NotificationPayload
): Promise<{ success: boolean; result?: unknown; error?: unknown }> {
  try {
    if (!PUSH_CONFIGURED) {
      if (NOOP_ALLOWED) {
        return { success: true, result: { noop: true, reason: 'Push not configured' } };
      }
      return { success: false, error: new Error('Push not configured') };
    }

    const notificationPayload = JSON.stringify({
      title: payload.title,
      body: payload.body,
      icon: payload.icon || '/icons/icon-192x192.png',
      badge: payload.badge || '/icons/badge-72x72.png',
      image: payload.image,
      data: {
        url: payload.url || '/',
        tag: payload.tag
      },
      requireInteraction: payload.requireInteraction || false,
      actions: payload.actions || []
    });

    const result = await webpush.sendNotification(subscription, notificationPayload);
    console.log('Push notification sent successfully - status:', result.statusCode);
    return { success: true, result };
  } catch (error) {
    console.error('Error sending push notification:', error);
    return { success: false, error };
  }
}

// ສົ່ງ notification ໃຫ້ຜູ້ໃຊ້ຫຼາຍຄົນ
export async function sendBulkPushNotifications(
  subscriptions: PushSubscription[], 
  payload: NotificationPayload
): Promise<{ total: number; successful: number; failed: number; results: PromiseSettledResult<{ success: boolean; result?: unknown; error?: unknown }>[] }>{

  const results = await Promise.allSettled(
    subscriptions.map(subscription => sendPushNotification(subscription, payload))
  );

  const successful = results.filter((result): result is PromiseFulfilledResult<{ success: boolean } & Record<string, unknown>> => 
    result.status === 'fulfilled' && result.value.success
  ).length;

  const failed = results.length - successful;

  return {
    total: results.length,
    successful,
    failed,
    results
  };
}

// ກວດສອບ subscription ທີ່ໝົດອາຍຸ
export function isSubscriptionExpired(subscription: { expirationTime?: string | number | Date }): boolean {
  if (!subscription.expirationTime) return false;
  return new Date() > new Date(subscription.expirationTime);
}

// ປະເພດຂອງ notifications
export const NotificationTypes = {
  COURSE_ENROLLMENT: 'course_enrollment',
  LESSON_COMPLETE: 'lesson_complete',
  COURSE_COMPLETE: 'course_complete',
  NEW_LESSON: 'new_lesson',
  ASSIGNMENT_DUE: 'assignment_due',
  PAYMENT_SUCCESS: 'payment_success',
  CERTIFICATE_READY: 'certificate_ready',
  SYSTEM_UPDATE: 'system_update'
} as const;

// Template ສຳລັບ notifications ແຕ່ລະປະເພດ
export function createNotificationTemplate(
  type: keyof typeof NotificationTypes, 
  data: Record<string, unknown>
): NotificationPayload {
  const get = (key: string) => (data as Record<string, unknown>)[key];
  switch (type) {
    case 'COURSE_ENROLLMENT':
      return {
  title: '🎉 ລົງທະບຽນຄອສສຳເລັດ!',
  body: `ທ່ານໄດ້ລົງທະບຽນຄອສ "${String(get('courseTitle'))}" ຮຽບຮ້ອຍແລ້ວ`,
        icon: '/icons/success.png',
        url: `/course/${String(get('courseId'))}`,
        tag: 'enrollment',
        actions: [
          { action: 'view', title: 'ເລີ່ມຮຽນ', icon: '/icons/play.png' },
          { action: 'dismiss', title: 'ປິດ' }
        ]
      };

    case 'LESSON_COMPLETE':
      return {
  title: '✅ ຮຽນຈົບບົດຮຽນແລ້ວ!',
  body: `ທ່ານໄດ້ຮຽນຈົບ "${String(get('lessonTitle'))}" ຮຽບຮ້ອຍແລ້ວ`,
        icon: '/icons/complete.png',
        url: `/course/${String(get('courseId'))}/lesson/${String(get('nextLessonId'))}`,
        tag: 'lesson_complete',
        actions: [
          { action: 'next', title: 'ບົດຕໍ່ໄປ', icon: '/icons/next.png' },
          { action: 'dashboard', title: 'Dashboard' }
        ]
      };

    case 'COURSE_COMPLETE':
      return {
  title: '🏆 ຍິນດີດ້ວຍ! ຈົບຄອສແລ້ວ',
  body: `ທ່ານໄດ້ຮຽນຈົບຄອສ "${String(get('courseTitle'))}" ຮຽບຮ້ອຍແລ້ວ`,
        icon: '/icons/graduation.png',
        url: `/certificate/${String(get('certificateId'))}`,
        tag: 'course_complete',
        requireInteraction: true,
        actions: [
          { action: 'certificate', title: 'ເບິ່ງໃບປະກາດນີຍະບັດ', icon: '/icons/certificate.png' },
          { action: 'share', title: 'ແບ່ງປັນ' }
        ]
      };

    case 'NEW_LESSON':
      return {
  title: '📚 ບົດຮຽນໃຫມ່ພ້ອມແລ້ວ!',
  body: `ມີບົດຮຽນໃຫມ່ "${String(get('lessonTitle'))}" ໃນຄອສ "${String(get('courseTitle'))}"`,
        icon: '/icons/new-lesson.png',
        url: `/course/${String(get('courseId'))}/lesson/${String(get('lessonId'))}`,
        tag: 'new_lesson',
        actions: [
          { action: 'view', title: 'ເບິ່ງບົດຮຽນ', icon: '/icons/play.png' },
          { action: 'later', title: 'ເບິ່ງພາຍຫຼັງ' }
        ]
      };

    case 'ASSIGNMENT_DUE':
      return {
  title: '⏰ ວຽກທີ່ມອບໝາຍໃກ້ຮອດກໍານົດ',
  body: `ວຽກ "${String(get('assignmentTitle'))}" ກໍານົດໃນ ${String(get('daysLeft'))} ມື້`,
        icon: '/icons/assignment.png',
        url: `/course/${String(get('courseId'))}/assignment/${String(get('assignmentId'))}`,
        tag: 'assignment_due',
        requireInteraction: true,
        actions: [
          { action: 'submit', title: 'ສົ່ງວຽກ', icon: '/icons/submit.png' },
          { action: 'remind', title: 'ເຕືອນພາຍຫຼັງ' }
        ]
      };

    case 'PAYMENT_SUCCESS':
      return {
  title: '💳 ຊໍາລະເງິນສໍາເລັດ',
  body: `ການຊໍາລະເງິນສຳລັບຄອສ "${String(get('courseTitle'))}" ສຳເລັດ`,
        icon: '/icons/payment.png',
        url: `/course/${String(get('courseId'))}`,
        tag: 'payment_success',
        actions: [
          { action: 'start', title: 'ເລີ່ມຮຽນ', icon: '/icons/play.png' },
          { action: 'receipt', title: 'ໃບຮັບເງິນ' }
        ]
      };

    case 'CERTIFICATE_READY':
      return {
  title: '🎓 ໃບປະກາດນີຍະບັດພ້ອມແລ້ວ!',
  body: `ໃບປະກາດນີຍະບັດຂອງຄອສ "${String(get('courseTitle'))}" ພ້ອມໃຫ້ດາວໂຫຼດ`,
        icon: '/icons/certificate.png',
        url: `/certificate/${String(get('certificateId'))}`,
        tag: 'certificate_ready',
        requireInteraction: true,
        actions: [
          { action: 'download', title: 'ດາວໂຫຼດ', icon: '/icons/download.png' },
          { action: 'share', title: 'ແບ່ງປັນ' }
        ]
      };

    case 'SYSTEM_UPDATE':
      return {
  title: '🔄 ອັບເດດລະບົບ',
  body: String(get('message') ?? 'ມີການອັບເດດລະບົບໃໝ່'),
        icon: '/icons/system.png',
        url: String(get('url') ?? '/dashboard'),
        tag: 'system_update'
      };

    default:
      return {
  title: 'ແຈ້ງເຕືອນ',
  body: String(get('message') ?? 'ທ່ານມີການແຈ້ງເຕືອນໃໝ່'),
        icon: '/icons/notification.png',
        url: '/notifications'
      };
  }
}
