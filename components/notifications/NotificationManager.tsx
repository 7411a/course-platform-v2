'use client';

import { useState, useEffect } from 'react';
import { Bell, BellOff, X } from 'lucide-react';

interface NotificationPermissionComponentProps {
  onSubscriptionChange?: (subscribed: boolean) => void;
}

export default function NotificationManager({ onSubscriptionChange }: NotificationPermissionComponentProps) {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    // ຕວດສອບ permission ແລະ subscription ເມື່ອ component ໂຫລດ
    checkNotificationPermission();
    checkSubscription();
    fetchNotifications();
  }, []);

  const checkNotificationPermission = () => {
    if ('Notification' in window) {
      setPermission(Notification.permission);
    }
  };

  const checkSubscription = async () => {
    try {
      if ('serviceWorker' in navigator && 'PushManager' in window) {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        setIsSubscribed(!!subscription);
        onSubscriptionChange?.(!!subscription);
      }
    } catch (error) {
      console.error('Error checking subscription:', error);
    }
  };

  const requestPermission = async () => {
    if (!('Notification' in window)) {
      alert('ເບຼາວ໌ເຊີນີ້ບໍ່ຮອງຮັບ push notifications');
      return false;
    }

    const permission = await Notification.requestPermission();
    setPermission(permission);
    return permission === 'granted';
  };

  const subscribeToNotifications = async () => {
    setIsLoading(true);
    
    try {
      // ຂໍ permission ກ່ອນ
      const hasPermission = await requestPermission();
      if (!hasPermission) {
        alert('ກະລຸນາອະນຸຍາດການແຈ້ງເຕືອນໃນເບຣາວເຊີ');
        setIsLoading(false);
        return;
      }

      // ລົງທະບຽນ service worker
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.register('/sw.js');
        await navigator.serviceWorker.ready;

        // ສ້າງ push subscription
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!)
        });

        // ສົ່ງ subscription ໄປຫາ server
        const response = await fetch('/api/notifications/subscribe', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            endpoint: subscription.endpoint,
            keys: {
              p256dh: arrayBufferToBase64(subscription.getKey('p256dh')!),
              auth: arrayBufferToBase64(subscription.getKey('auth')!)
            }
          })
        });

        if (response.ok) {
          setIsSubscribed(true);
          onSubscriptionChange?.(true);
          
      // ແສດງ notification ທົດສອບ
      new Notification('🔔 ການແຈ້ງເຕືອນພ້ອມໃຊ້ງານ!', {
        body: 'ທ່ານຈະໄດ້ຮັບການແຈ້ງເຕືອນເມື່ອມີກິດຈະກໍາ ແລະ ການປັບປຸງໃໝ່ໆ',
            icon: '/icons/icon-192x192.png'
          });
        } else {
          const error = await response.json();
      alert('ເກີດຂໍ້ຜິດພາດ: ' + error.error);
        }
      }
    } catch (error) {
    console.error('Subscription error:', error);
    alert('ເກີດຂໍ້ຜິດພາດໃນການເປີດໃຊ້ການແຈ້ງເຕືອນ');
    } finally {
      setIsLoading(false);
    }
  };

  const unsubscribeFromNotifications = async () => {
    setIsLoading(true);
    
    try {
      if ('serviceWorker' in navigator) {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        
        if (subscription) {
      // ຍົກເລີກ subscription
          await subscription.unsubscribe();
          
      // ແຈ້ງ server
          await fetch(`/api/notifications/subscribe?endpoint=${encodeURIComponent(subscription.endpoint)}`, {
            method: 'DELETE'
          });
          
          setIsSubscribed(false);
          onSubscriptionChange?.(false);
        }
      }
    } catch (error) {
      console.error('Unsubscribe error:', error);
    alert('ເກີດຂໍ້ຜິດພາດໃນການປິດການແຈ້ງເຕືອນ');
    } finally {
      setIsLoading(false);
    }
  };

  const fetchNotifications = async () => {
    try {
      const response = await fetch('/api/notifications/send');
      const data = await response.json();
      
      if (response.ok) {
    setNotifications(data.notifications);
        setUnreadCount(data.unreadCount);
      }
    } catch (error) {
      console.error('Fetch notifications error:', error);
    }
  };

  const markAsRead = async (notificationId: string) => {
    try {
      const response = await fetch(`/api/notifications/${notificationId}/read`, {
        method: 'PATCH'
      });
      
      if (response.ok) {
        setNotifications(prev => 
          prev.map(notif => 
            notif.id === notificationId ? { ...notif, read: true } : notif
          )
        );
        setUnreadCount(prev => Math.max(0, prev - 1));
      }
    } catch (error) {
      console.error('Mark as read error:', error);
    }
  };

  const markAllAsRead = async () => {
    try {
      const response = await fetch('/api/notifications/mark-all-read', {
        method: 'PATCH'
      });
      
      if (response.ok) {
        setNotifications(prev => 
          prev.map(notif => ({ ...notif, read: true }))
        );
        setUnreadCount(0);
      }
    } catch (error) {
      console.error('Mark all as read error:', error);
    }
  };

  // Helper functions
  function urlBase64ToUint8Array(base64String: string) {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/');

    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);

    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  }

  function arrayBufferToBase64(buffer: ArrayBuffer) {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return window.btoa(binary);
  }

  return (
    <div className="relative">
      {/* Notification Bell */}
      <button
        onClick={() => setShowNotifications(!showNotifications)}
        className="relative p-2 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
      >
        {isSubscribed ? (
          <Bell className="h-6 w-6" />
        ) : (
          <BellOff className="h-6 w-6" />
        )}
        
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Notifications Dropdown */}
      {showNotifications && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border z-50">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b">
    <h3 className="font-semibold text-gray-900">ການແຈ້ງເຕືອນ</h3>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  onClick={markAllAsRead}
                  className="text-xs text-blue-600 hover:text-blue-800"
                >
      ອ່ານທັງໝົດ
                </button>
              )}
              <button
                onClick={() => setShowNotifications(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Notification Permission */}
          {!isSubscribed && (
            <div className="p-4 bg-blue-50 border-b">
              <p className="text-sm text-blue-800 mb-2">
                ເປີດໃຊ້ການແຈ້ງເຕືອນເພື່ອຮັບຂໍ້ມູນອັບເດດໃໝ່ໆ
              </p>
              <button
                onClick={subscribeToNotifications}
                disabled={isLoading}
                className="w-full px-3 py-2 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {isLoading ? 'ກຳລັງເປີດໃຊ້ງານ...' : 'ເປີດໃຊ້ການແຈ້ງເຕືອນ'}
              </button>
            </div>
          )}

          {/* Notifications List */}
          <div className="max-h-96 overflow-y-auto">
            {notifications.length > 0 ? (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`p-4 border-b hover:bg-gray-50 cursor-pointer ${
                    !notification.read ? 'bg-blue-50' : ''
                  }`}
                  onClick={() => !notification.read && markAsRead(notification.id)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900 text-sm">
                        {notification.title}
                      </h4>
                      <p className="text-gray-600 text-sm mt-1">
                        {notification.body}
                      </p>
                      <p className="text-xs text-gray-400 mt-2">
                        {new Date(notification.createdAt).toLocaleDateString('lo-LA')}
                      </p>
                    </div>
                    {!notification.read && (
                      <div className="w-2 h-2 bg-blue-500 rounded-full mt-1 ml-2"></div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-gray-500">
                <Bell className="h-8 w-8 mx-auto mb-2 text-gray-300" />
                <p>ບໍ່ມີການແຈ້ງເຕືອນ</p>
              </div>
            )}
          </div>

          {/* Settings */}
          {isSubscribed && (
            <div className="p-4 border-t bg-gray-50">
              <button
                onClick={unsubscribeFromNotifications}
                disabled={isLoading}
                className="w-full px-3 py-2 bg-gray-600 text-white text-sm rounded-lg hover:bg-gray-700 disabled:opacity-50"
              >
                {isLoading ? 'ກຳລັງປິດ...' : 'ປິດການແຈ້ງເຕືອນ'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
