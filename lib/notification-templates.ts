export interface NotificationTemplate {
  type: string;
  title: string;
  body: string;
  icon?: string;
  image?: string;
  url?: string;
  requireInteraction?: boolean;
  actions?: Array<{
    action: string;
    title: string;
    icon?: string;
  }>;
}

export const notificationTemplates: Record<string, NotificationTemplate> = {
  // ຄອສແລະເນື້ອຫາ
  course_published: {
    type: 'course_update',
    title: '🎉 ຄອສໃໝ່ຖືກເຜີຍແຜ່!',
    body: 'ມີຄອສໃໝ່ທີ່ທ່ານອາດສົນໃຈ',
    icon: '/icons/course.png',
    url: '/courses',
    actions: [
      { action: 'view', title: 'ເບິ່ງຄອສ', icon: '/icons/eye.png' },
      { action: 'dismiss', title: 'ປິດ', icon: '/icons/close.png' }
    ]
  },

  course_update: {
    type: 'course_update',
  title: '📚 ຄອສໄດ້ຮັບການອັບເດດ',
  body: 'ມີເນື້ອຫາໃໝ່ໃນຄອສທີ່ທ່ານລົງທະບຽນ',
    icon: '/icons/course.png',
    url: '/my-courses',
    actions: [
      { action: 'view', title: 'ເບິ່ງການອັບເດດ', icon: '/icons/eye.png' },
      { action: 'dismiss', title: 'ປິດ', icon: '/icons/close.png' }
    ]
  },

  new_lesson: {
    type: 'course_update',
  title: '🎬 ບົດຮຽນໃໝ່ພ້ອມແລ້ວ!',
  body: 'ມີບົດຮຽນໃໝ່ໃນຄອສທີ່ທ່ານກຳລັງຮຽນ',
    icon: '/icons/play.png',
    url: '/my-courses',
    actions: [
      { action: 'watch', title: 'ເບິ່ງເລີຍ', icon: '/icons/play.png' },
      { action: 'later', title: 'ເບິ່ງພາຍຫຼັງ', icon: '/icons/clock.png' }
    ]
  },

  // ວຽກທີ່ມອບໝາຍແລະກຳນົດສົ່ງ
  assignment_due: {
    type: 'assignment_due',
  title: '⏰ ວຽກໃກ້ກຳນົດສົ່ງ!',
  body: 'ທ່ານມີກິດຈະກຳທີ່ຕ້ອງສົ່ງໃນອີກ 24 ຊົ່ວໂມງ',
    icon: '/icons/assignment.png',
    url: '/assignments',
    requireInteraction: true,
    actions: [
      { action: 'submit', title: 'ສົ່ງວຽກ', icon: '/icons/upload.png' },
      { action: 'remind_later', title: 'ແຈ້ງເຕືອນພາຍຫຼັງ', icon: '/icons/clock.png' }
    ]
  },

  assignment_overdue: {
    type: 'assignment_due',
  title: '🚨 ວຽກເລຍກຳນົດສົ່ງແລ້ວ!',
  body: 'ທ່ານມີວຽກທີ່ເລຍກຳນົດສົ່ງ ກະລຸນາຕິດຕໍ່ອາຈານ',
    icon: '/icons/warning.png',
    url: '/assignments',
    requireInteraction: true,
    actions: [
      { action: 'contact', title: 'ຕິດຕໍ່ອາຈານ', icon: '/icons/mail.png' },
      { action: 'dismiss', title: 'ຮັບຮູ້', icon: '/icons/check.png' }
    ]
  },

  // ຂໍ້ຄວາມແລະການສື່ສານ
  new_message: {
    type: 'message',
  title: '💬 ຂໍ້ຄວາມໃໝ່',
  body: 'ທ່ານມີຂໍ້ຄວາມໃໝ່ຈາກອາຈານ',
    icon: '/icons/message.png',
    url: '/messages',
    actions: [
      { action: 'reply', title: 'ຕອບກັບ', icon: '/icons/reply.png' },
      { action: 'read', title: 'ອ່ານ', icon: '/icons/eye.png' }
    ]
  },

  forum_reply: {
    type: 'message',
  title: '💭 ມີຄົນຕອບໃນກະທູ້',
  body: 'ມີການຕອບກັບໃນກະທູ້ທີ່ທ່ານຕິດຕາມ',
    icon: '/icons/forum.png',
    url: '/forum',
    actions: [
      { action: 'view', title: 'ເບິ່ງຄຳຕອບ', icon: '/icons/eye.png' },
      { action: 'dismiss', title: 'ປິດ', icon: '/icons/close.png' }
    ]
  },

  // ຄວາມສຳເລັດແລະລາງວັນ
  achievement_unlocked: {
    type: 'achievement',
  title: '🏆 ປົດລັອກຄວາມສຳເລັດ!',
  body: 'ທ່ານໄດ້ຮັບລາງວັນໃໝ່ຈາກການຮຽນ',
    icon: '/icons/trophy.png',
    url: '/achievements',
    actions: [
      { action: 'view', title: 'ເບິ່ງລາງວັນ', icon: '/icons/gift.png' },
      { action: 'share', title: 'ແບ່ງປັນ', icon: '/icons/share.png' }
    ]
  },

  course_completed: {
    type: 'achievement',
  title: '🎓 ຮຽນຈົບຄອສແລ້ວ!',
  body: 'ຍິນດີດ້ວຍ! ທ່ານຮຽນຈົບຄອສແລ້ວ',
    icon: '/icons/graduation.png',
    url: '/certificates',
    actions: [
      { action: 'download_cert', title: 'ດາວໂຫລດໃບຮັບຮອງ', icon: '/icons/download.png' },
      { action: 'share', title: 'ແບ່ງປັນຄວາມສຳເລັດ', icon: '/icons/share.png' }
    ]
  },

  // ການຈ່າຍເງິນແລະການສະໝັກ
  payment_success: {
    type: 'payment',
  title: '✅ ຈ່າຍເງິນສຳເລັດ',
  body: 'ການຈ່າຍເງິນຂອງທ່ານສຳເລັດແລ້ວ',
    icon: '/icons/payment.png',
    url: '/receipts',
    actions: [
      { action: 'view_receipt', title: 'ເບິ່ງໃບເສັດ', icon: '/icons/receipt.png' },
      { action: 'start_course', title: 'ເລີ່ມຮຽນ', icon: '/icons/play.png' }
    ]
  },

  payment_failed: {
    type: 'payment',
  title: '❌ ການຈ່າຍເງິນບໍ່ສຳເລັດ',
  body: 'ເກີດບັນຫາໃນການຈ່າຍເງິນ ກະລຸນາລອງໃໝ່',
    icon: '/icons/error.png',
    url: '/payment',
    requireInteraction: true,
    actions: [
      { action: 'retry', title: 'ລອງໃໝ່', icon: '/icons/refresh.png' },
      { action: 'contact', title: 'ຕິດຕໍ່ຝ່າຍສະໜັບສະໜູນ', icon: '/icons/support.png' }
    ]
  },

  // ການແຈ້ງເຕືອນທົ່ວໄປ
  reminder: {
    type: 'reminder',
  title: '⏰ ແຈ້ງເຕືອນ',
  body: 'ທ່ານມີກິດຈະກຳທີ່ຕ້ອງເຮັດ',
    icon: '/icons/reminder.png',
    actions: [
      { action: 'view', title: 'ເບິ່ງລາຍລະອຽດ', icon: '/icons/eye.png' },
      { action: 'snooze', title: 'ເລື່ອນການແຈ້ງເຕືອນ', icon: '/icons/snooze.png' }
    ]
  },

  system_maintenance: {
    type: 'system',
  title: '🔧 ປັບປຸງລະບົບ',
  body: 'ລະບົບຈະປິດປັບປຸງໃນວັນທີກຳນົດ',
    icon: '/icons/maintenance.png',
    url: '/announcements',
    requireInteraction: true,
    actions: [
      { action: 'view', title: 'ເບິ່ງລາຍລະອຽດ', icon: '/icons/info.png' },
      { action: 'dismiss', title: 'ຮັບຮູ້', icon: '/icons/check.png' }
    ]
  }
};

// ຟັງຊັນສໍາລັບສ້າງ notification ຈາກ template
export function createNotificationFromTemplate(
  templateKey: string,
  customData?: Partial<NotificationTemplate>
): NotificationTemplate {
  const template = notificationTemplates[templateKey];
  
  if (!template) {
    throw new Error(`Notification template '${templateKey}' not found`);
  }

  return {
    ...template,
    ...customData
  };
}

// ຟັງຊັນສໍາລັບ interpolate ຕົວແປໃນ template
export function interpolateTemplate(
  template: NotificationTemplate,
  variables: Record<string, string>
): NotificationTemplate {
  const interpolatedTemplate = { ...template };

  // ແທນຄ່າຕົວແປໃນ title ແລະ body
  interpolatedTemplate.title = interpolateString(template.title, variables);
  interpolatedTemplate.body = interpolateString(template.body, variables);

  // ແທນຄ່າຕົວແປໃນ URL
  if (template.url) {
    interpolatedTemplate.url = interpolateString(template.url, variables);
  }

  return interpolatedTemplate;
}

function interpolateString(str: string, variables: Record<string, string>): string {
  return str.replace(/\{\{(\w+)\}\}/g, (match, key) => {
    return variables[key] || match;
  });
}

// ຕົວຢ່າງການນໍາໃຊ້:
// const template = createNotificationFromTemplate('course_published', {
//   title: 'ຄອສ {{courseName}} ເຜີຍແຜ່ແລ້ວ!',
//   body: 'ຄອສໃໝ່ {{courseName}} ຂອງ {{instructorName}} ພ້ອມໃຫ້ຮຽນແລ້ວ'
// });
// 
// const notification = interpolateTemplate(template, {
//   courseName: 'React Advanced',
//   instructorName: 'ອາຈານ ສົມໄຊ'
// });
