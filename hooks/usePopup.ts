'use client';

import { useNotification } from '../contexts/NotificationContext';

export const usePopup = () => {
  const { showNotification } = useNotification();

  return {
    // Success notifications
    success: (title: string, message: string, duration?: number) => {
      showNotification({
        title,
        message,
        type: 'success',
        duration
      });
    },

    // Error notifications
    error: (title: string, message: string, duration?: number) => {
      showNotification({
        title,
        message,
        type: 'error',
        duration: duration || 8000 // Error messages stay longer
      });
    },

    // Warning notifications
    warning: (title: string, message: string, duration?: number) => {
      showNotification({
        title,
        message,
        type: 'warning',
        duration
      });
    },

    // Info notifications
    info: (title: string, message: string, duration?: number) => {
      showNotification({
        title,
        message,
        type: 'info',
        duration
      });
    },

    // Custom notification with action button
    custom: (
      title: string, 
      message: string, 
      type: 'success' | 'error' | 'warning' | 'info',
      action?: {
        label: string;
        onClick: () => void;
      },
      duration?: number
    ) => {
      showNotification({
        title,
        message,
        type,
        action,
        duration
      });
    },

    // Quick shortcuts for common scenarios
    loginSuccess: (userName?: string) => {
      showNotification({
        title: 'ເຂົ້າສູ່ລະບົບສຳເລັດ',
        message: userName ? `ຍິນດີຕ້ອນຮັບ ${userName}!` : 'ຍິນດີຕ້ອນຮັບ!',
        type: 'success',
        duration: 4000
      });
    },

    loginError: (reason?: string) => {
      showNotification({
        title: 'ເຂົ້າສູ່ລະບົບບໍ່ສຳເລັດ',
        message: reason || 'ກະລຸນາກວດສອບອີເມລແລະລະຫັດຜ່ານ',
        type: 'error',
        duration: 6000
      });
    },

    logoutSuccess: () => {
      showNotification({
        title: 'ອອກຈາກລະບົບແລ້ວ',
        message: 'ຂອບໃຈທີ່ໃຊ້ບໍລິການ',
        type: 'info',
        duration: 3000
      });
    },

    saveSuccess: (item?: string) => {
      showNotification({
        title: 'ບັນທຶກສຳເລັດ',
        message: item ? `ບັນທຶກ${item}ສຳເລັດແລ້ວ` : 'ບັນທຶກຂໍ້ມູນສຳເລັດແລ້ວ',
        type: 'success',
        duration: 3000
      });
    },

    saveError: (error?: string) => {
      showNotification({
        title: 'ບັນທຶກບໍ່ສຳເລັດ',
        message: error || 'ເກີດຂໍ້ຜິດພາດໃນການບັນທຶກ',
        type: 'error',
        duration: 6000
      });
    },

    deleteSuccess: (item?: string) => {
      showNotification({
        title: 'ລຶບສຳເລັດ',
        message: item ? `ລຶບ${item}ສຳເລັດແລ້ວ` : 'ລຶບຂໍ້ມູນສຳເລັດແລ້ວ',
        type: 'success',
        duration: 3000
      });
    },

    deleteError: (error?: string) => {
      showNotification({
        title: 'ລຶບບໍ່ສຳເລັດ',
        message: error || 'ເກີດຂໍ້ຜິດພາດໃນການລຶບ',
        type: 'error',
        duration: 6000
      });
    },

    connectionError: () => {
      showNotification({
        title: 'ບໍ່ສາມາດເຊື່ອມຕໍ່ໄດ້',
        message: 'ກະລຸນາກວດສອບການເຊື່ອມຕໍ່ອິນເຕີເນັດ',
        type: 'error',
        duration: 8000
      });
    },

    databaseError: () => {
      showNotification({
        title: 'ບໍ່ສາມາດເຊື່ອມຕໍ່ຖານຂໍ້ມູນ',
        message: 'ກະລຸນາກວດສອບການຕັ້ງຄ່າຖານຂໍ້ມູນ ຫຼື ເປີດ XAMPP',
        type: 'error',
        duration: 10000,
        action: {
          label: 'ລອງໃໝ່',
          onClick: () => window.location.reload()
        }
      });
    },

    paymentSuccess: (amount?: string) => {
      showNotification({
        title: 'ຊຳລະເງິນສຳເລັດ',
        message: amount ? `ຊຳລະເງິນ ${amount} ສຳເລັດແລ້ວ` : 'ການຊຳລະເງິນສຳເລັດ',
        type: 'success',
        duration: 5000
      });
    },

    paymentError: (reason?: string) => {
      showNotification({
        title: 'ຊຳລະເງິນບໍ່ສຳເລັດ',
        message: reason || 'ເກີດຂໍ້ຜິດພາດໃນການຊຳລະເງິນ',
        type: 'error',
        duration: 8000
      });
    },

    // Persistent notification (no auto-close)
    persistent: (
      title: string, 
      message: string, 
      type: 'success' | 'error' | 'warning' | 'info',
      action?: {
        label: string;
        onClick: () => void;
      }
    ) => {
      showNotification({
        title,
        message,
        type,
        action,
        duration: 0 // Won't auto-close
      });
    }
  };
};
