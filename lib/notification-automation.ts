import { productionDb } from '@/lib/productionDb';
import { 
  sendPushNotification, 
  sendBulkPushNotifications, 
  createNotificationTemplate,
  NotificationTypes,
  NotificationPayload 
} from '@/lib/push-notifications';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface Order {
  id: string;
  userId: string;
  courseId?: string;
  items?: any[];
  orderType?: 'COURSE' | 'CART';
  amount: number;
  currency: 'THB' | 'LAK';
  status: 'PENDING' | 'COMPLETED' | 'CANCELLED';
  paymentMethod: string;
  createdAt: string;
  updatedAt?: string;
}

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
  userId?: string;
  title: string;
  message: string;
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR';
  isRead: boolean;
  createdAt: string;
}

// ສ້າງ unique ID ສຳລັບ notification
function generateNotificationId(): string {
  return `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// ສ້າງ notification record ໃນ database
async function createNotificationRecord(
  userId: string,
  title: string,
  message: string,
  type: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR' = 'INFO'
): Promise<void> {
  try {
    const notifications = await productionDb.readData<NotificationRecord[]>('notifications', []);
    const newNotification: NotificationRecord = {
      id: generateNotificationId(),
      userId,
      title,
      message,
      type,
      isRead: false,
      createdAt: new Date().toISOString()
    };
    
    notifications.push(newNotification);
    await productionDb.writeData('notifications', notifications);
  } catch (error) {
    console.error('Error creating notification record:', error);
  }
}

// ດຶງ push subscriptions ຂອງຜູ້ໃຊ້
async function getUserPushSubscriptions(userId: string): Promise<any[]> {
  try {
    const subs = await productionDb.readData<PushSubscriptionRecord[]>('pushSubscriptions', []);
    const userSubs = subs.filter(s => s.userId === userId);
    
    return userSubs.map(sub => ({
      endpoint: sub.endpoint,
      keys: { p256dh: sub.p256dh, auth: sub.auth }
    }));
  } catch (error) {
    console.error('Error getting user push subscriptions:', error);
    return [];
  }
}

// ສົ່ງ notification ໃຫ້ຜູ້ໃຊ້
async function sendNotificationToUser(
  userId: string,
  payload: NotificationPayload,
  dbTitle: string,
  dbMessage: string,
  dbType: 'INFO' | 'SUCCESS' | 'WARNING' | 'ERROR' = 'INFO'
): Promise<void> {
  try {
    // ສ້າງ notification record ໃນ database
    await createNotificationRecord(userId, dbTitle, dbMessage, dbType);
    
    // ສົ່ງ push notification
    const subscriptions = await getUserPushSubscriptions(userId);
    if (subscriptions.length > 0) {
      await sendBulkPushNotifications(subscriptions, payload);
    }
  } catch (error) {
    console.error('Error sending notification to user:', error);
  }
}

// =========================
// ORDER NOTIFICATION EVENTS
// =========================

// ເມື່ອມີ order ໃຫມ່
export async function notifyNewOrder(order: Order): Promise<void> {
  try {
    console.log(`🔔 Processing new order notification: ${order.id}`);
    
    // ດຶງຂໍ້ມູນຜູ້ໃຊ້
    const users = await productionDb.readData<User[]>('users', []);
    const user = users.find(u => u.id === order.userId);
    
    if (!user) {
      console.error('User not found for order:', order.id);
      return;
    }

    // ດຶງຂໍ້ມູນຄອສ (ຖ້າມີ)
    let courseName = 'ສິນຄ້າຫຼາຍລາຍການ';
    if (order.courseId) {
      const courses = await productionDb.readData<any[]>('courses', []);
      const course = courses.find(c => c.id === order.courseId);
      courseName = course?.title || `ຄອສ #${order.courseId}`;
    }

    const payload: NotificationPayload = {
      title: '🛒 ສັ່ງຊື້ສຳເລັດ',
      body: `ທ່ານໄດ້ສັ່ງຊື້ "${courseName}" ຈຳນວນ ${order.amount.toLocaleString()} ${order.currency}`,
      icon: '/icons/order.png',
      url: `/orders/${order.id}`,
      tag: 'new_order',
      actions: [
        { action: 'view', title: 'ເບິ່ງ Order', icon: '/icons/view.png' },
        { action: 'pay', title: 'ຊໍາລະເງິນ', icon: '/icons/payment.png' }
      ]
    };

    await sendNotificationToUser(
      order.userId,
      payload,
      '🛒 ສັ່ງຊື້ສຳເລັດ',
      `ທ່ານໄດ້ສັ່ງຊື້ "${courseName}" ຈຳນວນ ${order.amount.toLocaleString()} ${order.currency}`,
      'INFO'
    );

    // ແຈ້ງ admin ດ້ວຍ
    await notifyAdminNewOrder(order, user, courseName);
    
  } catch (error) {
    console.error('Error in notifyNewOrder:', error);
  }
}

// ແຈ້ງ admin ເມື່ອມີ order ໃຫມ່
async function notifyAdminNewOrder(order: Order, user: User, courseName: string): Promise<void> {
  try {
    const users = await productionDb.readData<User[]>('users', []);
    const admins = users.filter(u => u.role === 'ADMIN');

    const payload: NotificationPayload = {
      title: '📋 Order ໃຫມ່',
      body: `${user.name} ສັ່ງຊື້ "${courseName}" ຈຳນວນ ${order.amount.toLocaleString()} ${order.currency}`,
      icon: '/icons/admin-alert.png',
      url: `/admin/orders/${order.id}`,
      tag: 'admin_new_order',
      requireInteraction: true,
      actions: [
        { action: 'approve', title: 'ອະນຸມັດ', icon: '/icons/approve.png' },
        { action: 'view', title: 'ເບິ່ງລາຍລະອຽດ', icon: '/icons/view.png' }
      ]
    };

    for (const admin of admins) {
      await sendNotificationToUser(
        admin.id,
        payload,
        '📋 Order ໃຫມ່',
        `${user.name} ສັ່ງຊື້ "${courseName}" ຈຳນວນ ${order.amount.toLocaleString()} ${order.currency}`,
        'INFO'
      );
    }
  } catch (error) {
    console.error('Error notifying admin of new order:', error);
  }
}

// ເມື່ອຊໍາລະເງິນສຳເລັດ
export async function notifyPaymentSuccess(order: Order): Promise<void> {
  try {
    console.log(`💳 Processing payment success notification: ${order.id}`);
    
    const users = await productionDb.readData<User[]>('users', []);
    const user = users.find(u => u.id === order.userId);
    
    if (!user) {
      console.error('User not found for payment:', order.id);
      return;
    }

    // ດຶງຂໍ້ມູນຄອສ (ຖ້າມີ)
    let courseName = 'ສິນຄ້າຫຼາຍລາຍການ';
    if (order.courseId) {
      const courses = await productionDb.readData<any[]>('courses', []);
      const course = courses.find(c => c.id === order.courseId);
      courseName = course?.title || `ຄອສ #${order.courseId}`;
    }

    const payload: NotificationPayload = {
      title: '✅ ຊໍາລະເງິນສຳເລັດ',
      body: `ການຊໍາລະເງິນສຳລັບ "${courseName}" ສຳເລັດແລ້ວ`,
      icon: '/icons/payment-success.png',
      url: order.courseId ? `/courses/${order.courseId}` : `/orders/${order.id}`,
      tag: 'payment_success',
      requireInteraction: true,
      actions: [
        { action: 'start', title: 'ເລີ່ມຮຽນ', icon: '/icons/play.png' },
        { action: 'receipt', title: 'ໃບຮັບເງິນ', icon: '/icons/receipt.png' }
      ]
    };

    await sendNotificationToUser(
      order.userId,
      payload,
      '✅ ຊໍາລະເງິນສຳເລັດ',
      `ການຊໍາລະເງິນສຳລັບ "${courseName}" ສຳເລັດແລ້ວ`,
      'SUCCESS'
    );

    // ແຈ້ງ admin ດ້ວຍ
    await notifyAdminPaymentReceived(order, user, courseName);
    
  } catch (error) {
    console.error('Error in notifyPaymentSuccess:', error);
  }
}

// ແຈ້ງ admin ເມື່ອໄດ້ຮັບການຊໍາລະເງິນ
async function notifyAdminPaymentReceived(order: Order, user: User, courseName: string): Promise<void> {
  try {
    const users = await productionDb.readData<User[]>('users', []);
    const admins = users.filter(u => u.role === 'ADMIN');

    const payload: NotificationPayload = {
      title: '💰 ໄດ້ຮັບການຊໍາລະເງິນ',
      body: `${user.name} ຊໍາລະເງິນສຳລັບ "${courseName}" ແລ້ວ`,
      icon: '/icons/money.png',
      url: `/admin/orders/${order.id}`,
      tag: 'admin_payment_received',
      actions: [
        { action: 'activate', title: 'ເປີດໃຊ້ງານ', icon: '/icons/activate.png' },
        { action: 'view', title: 'ເບິ່ງລາຍລະອຽດ', icon: '/icons/view.png' }
      ]
    };

    for (const admin of admins) {
      await sendNotificationToUser(
        admin.id,
        payload,
        '💰 ໄດ້ຮັບການຊໍາລະເງິນ',
        `${user.name} ຊໍາລະເງິນສຳລັບ "${courseName}" ແລ້ວ`,
        'SUCCESS'
      );
    }
  } catch (error) {
    console.error('Error notifying admin of payment received:', error);
  }
}

// ເມື່ອການຊໍາລະເງິນລົ້ມເຫຼວ
export async function notifyPaymentFailed(order: Order, reason?: string): Promise<void> {
  try {
    console.log(`❌ Processing payment failed notification: ${order.id}`);
    
    const users = await productionDb.readData<User[]>('users', []);
    const user = users.find(u => u.id === order.userId);
    
    if (!user) {
      console.error('User not found for failed payment:', order.id);
      return;
    }

    let courseName = 'ສິນຄ້າຫຼາຍລາຍການ';
    if (order.courseId) {
      const courses = await productionDb.readData<any[]>('courses', []);
      const course = courses.find(c => c.id === order.courseId);
      courseName = course?.title || `ຄອສ #${order.courseId}`;
    }

    const payload: NotificationPayload = {
      title: '❌ ການຊໍາລະເງິນລົ້ມເຫຼວ',
      body: `ການຊໍາລະເງິນສຳລັບ "${courseName}" ລົ້ມເຫຼວ${reason ? ': ' + reason : ''}`,
      icon: '/icons/payment-failed.png',
      url: `/orders/${order.id}`,
      tag: 'payment_failed',
      requireInteraction: true,
      actions: [
        { action: 'retry', title: 'ລອງໃຫມ່', icon: '/icons/retry.png' },
        { action: 'contact', title: 'ຕິດຕໍ່ສະຫນັບສະໜູນ', icon: '/icons/support.png' }
      ]
    };

    await sendNotificationToUser(
      order.userId,
      payload,
      '❌ ການຊໍາລະເງິນລົ້ມເຫຼວ',
      `ການຊໍາລະເງິນສຳລັບ "${courseName}" ລົ້ມເຫຼວ${reason ? ': ' + reason : ''}`,
      'ERROR'
    );
    
  } catch (error) {
    console.error('Error in notifyPaymentFailed:', error);
  }
}

// ເມື່ອ order ຖືກຍົກເລີກ
export async function notifyOrderCancelled(order: Order, reason?: string): Promise<void> {
  try {
    console.log(`🚫 Processing order cancelled notification: ${order.id}`);
    
    const users = await productionDb.readData<User[]>('users', []);
    const user = users.find(u => u.id === order.userId);
    
    if (!user) {
      console.error('User not found for cancelled order:', order.id);
      return;
    }

    let courseName = 'ສິນຄ້າຫຼາຍລາຍການ';
    if (order.courseId) {
      const courses = await productionDb.readData<any[]>('courses', []);
      const course = courses.find(c => c.id === order.courseId);
      courseName = course?.title || `ຄອສ #${order.courseId}`;
    }

    const payload: NotificationPayload = {
      title: '🚫 Order ຖືກຍົກເລີກ',
      body: `Order "${courseName}" ຖືກຍົກເລີກ${reason ? ': ' + reason : ''}`,
      icon: '/icons/cancelled.png',
      url: `/orders`,
      tag: 'order_cancelled',
      actions: [
        { action: 'reorder', title: 'ສັ່ງໃຫມ່', icon: '/icons/reorder.png' },
        { action: 'browse', title: 'ເບິ່ງຄອສອື່ນ', icon: '/icons/browse.png' }
      ]
    };

    await sendNotificationToUser(
      order.userId,
      payload,
      '🚫 Order ຖືກຍົກເລີກ',
      `Order "${courseName}" ຖືກຍົກເລີກ${reason ? ': ' + reason : ''}`,
      'WARNING'
    );
    
  } catch (error) {
    console.error('Error in notifyOrderCancelled:', error);
  }
}

// =========================
// COURSE ACTIVITY NOTIFICATIONS
// =========================

// ເມື່ອລົງທະບຽນຄອສສຳເລັດ
export async function notifyCourseEnrollment(userId: string, courseId: string): Promise<void> {
  try {
    console.log(`📚 Processing course enrollment notification: ${courseId} for user ${userId}`);
    
    const courses = await productionDb.readData<any[]>('courses', []);
    const course = courses.find(c => c.id === courseId);
    
    if (!course) {
      console.error('Course not found:', courseId);
      return;
    }

    const payload = createNotificationTemplate('COURSE_ENROLLMENT', {
      courseTitle: course.title,
      courseId: courseId
    });

    await sendNotificationToUser(
      userId,
      payload,
      '🎉 ລົງທະບຽນຄອສສຳເລັດ!',
      `ທ່ານໄດ້ລົງທະບຽນຄອສ "${course.title}" ຮຽບຮ້ອຍແລ້ວ`,
      'SUCCESS'
    );
    
  } catch (error) {
    console.error('Error in notifyCourseEnrollment:', error);
  }
}

// ເມື່ອຮຽນຈົບບົດຮຽນ
export async function notifyLessonComplete(userId: string, courseId: string, lessonId: string, nextLessonId?: string): Promise<void> {
  try {
    console.log(`✅ Processing lesson complete notification: ${lessonId}`);
    
    const lessons = await productionDb.readData<any[]>('lessons', []);
    const lesson = lessons.find(l => l.id === lessonId);
    
    if (!lesson) {
      console.error('Lesson not found:', lessonId);
      return;
    }

    const payload = createNotificationTemplate('LESSON_COMPLETE', {
      lessonTitle: lesson.title,
      courseId: courseId,
      nextLessonId: nextLessonId
    });

    await sendNotificationToUser(
      userId,
      payload,
      '✅ ຮຽນຈົບບົດຮຽນແລ້ວ!',
      `ທ່ານໄດ້ຮຽນຈົບ "${lesson.title}" ຮຽບຮ້ອຍແລ້ວ`,
      'SUCCESS'
    );
    
  } catch (error) {
    console.error('Error in notifyLessonComplete:', error);
  }
}

// ເມື່ອມີບົດຮຽນໃຫມ່
export async function notifyNewLesson(courseId: string, lessonId: string): Promise<void> {
  try {
    console.log(`📚 Processing new lesson notification: ${lessonId}`);
    
    // ດຶງຂໍ້ມູນບົດຮຽນ
    const lessons = await productionDb.readData<any[]>('lessons', []);
    const lesson = lessons.find(l => l.id === lessonId);
    
    if (!lesson) {
      console.error('Lesson not found:', lessonId);
      return;
    }

    // ດຶງຂໍ້ມູນຄອສ
    const courses = await productionDb.readData<any[]>('courses', []);
    const course = courses.find(c => c.id === courseId);
    
    if (!course) {
      console.error('Course not found:', courseId);
      return;
    }

    // ດຶງລາຍຊື່ນັກຮຽນທີ່ລົງທະບຽນຄອສນີ້
    const enrollments = await productionDb.readData<any[]>('enrollments', []);
    const courseEnrollments = enrollments.filter(e => e.courseId === courseId);

    const payload = createNotificationTemplate('NEW_LESSON', {
      lessonTitle: lesson.title,
      courseTitle: course.title,
      courseId: courseId,
      lessonId: lessonId
    });

    // ສົ່ງ notification ໃຫ້ນັກຮຽນທຸກຄົນ
    for (const enrollment of courseEnrollments) {
      await sendNotificationToUser(
        enrollment.userId,
        payload,
        '📚 ບົດຮຽນໃຫມ່ພ້ອມແລ້ວ!',
        `ມີບົດຮຽນໃຫມ່ "${lesson.title}" ໃນຄອສ "${course.title}"`,
        'INFO'
      );
    }
    
  } catch (error) {
    console.error('Error in notifyNewLesson:', error);
  }
}

// =========================
// SYSTEM NOTIFICATIONS
// =========================

// ແຈ້ງເຕືອນລະບົບ
export async function notifySystemUpdate(title: string, message: string, urgentLevel: 'LOW' | 'MEDIUM' | 'HIGH' = 'MEDIUM'): Promise<void> {
  try {
    console.log(`🔧 Processing system notification: ${title}`);
    
    const users = await productionDb.readData<User[]>('users', []);
    
    const icon = urgentLevel === 'HIGH' ? '/icons/urgent.png' : '/icons/system.png';
    const requireInteraction = urgentLevel === 'HIGH';
    
    const payload: NotificationPayload = {
      title: `🔧 ${title}`,
      body: message,
      icon: icon,
      url: '/dashboard',
      tag: 'system_update',
      requireInteraction: requireInteraction,
      actions: [
        { action: 'ok', title: 'ຮັບທຣາບ', icon: '/icons/ok.png' },
        { action: 'more', title: 'ເບິ່ງເພີ່ມເຕີມ', icon: '/icons/info.png' }
      ]
    };

    // ສົ່ງໃຫ້ຜູ້ໃຊ້ທຸກຄົນ
    for (const user of users) {
      await sendNotificationToUser(
        user.id,
        payload,
        title,
        message,
        urgentLevel === 'HIGH' ? 'WARNING' : 'INFO'
      );
    }
    
  } catch (error) {
    console.error('Error in notifySystemUpdate:', error);
  }
}

// ແຈ້ງເຕືອນການບຳລຸງຮັກສາ
export async function notifyMaintenance(startTime: string, endTime: string, affectedServices: string[]): Promise<void> {
  try {
    const title = 'ການບຳລຸງຮັກສາລະບົບ';
    const message = `ລະບົບຈະປິດບຳລຸງຮັກສາ ${startTime} - ${endTime}. ບໍລິການທີ່ຜົນກະທົບ: ${affectedServices.join(', ')}`;
    
    await notifySystemUpdate(title, message, 'HIGH');
  } catch (error) {
    console.error('Error in notifyMaintenance:', error);
  }
}

export default {
  // Order notifications
  notifyNewOrder,
  notifyPaymentSuccess,
  notifyPaymentFailed,
  notifyOrderCancelled,
  
  // Course notifications
  notifyCourseEnrollment,
  notifyLessonComplete,
  notifyNewLesson,
  
  // System notifications
  notifySystemUpdate,
  notifyMaintenance
};
