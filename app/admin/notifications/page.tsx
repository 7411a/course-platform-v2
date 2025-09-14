'use client';

import { useState, useEffect } from 'react';

interface NotificationTemplate {
  type: string;
  title: string;
  description: string;
  enabled: boolean;
}

interface SystemNotification {
  title: string;
  message: string;
  urgentLevel: 'LOW' | 'MEDIUM' | 'HIGH';
}

export default function NotificationManagementPage() {
  const [templates, setTemplates] = useState<NotificationTemplate[]>([
    { type: 'order.created', title: 'ສັ່ງຊື້ໃຫມ່', description: 'ແຈ້ງເຕືອນເມື່ອມີການສັ່ງຊື້ໃຫມ່', enabled: true },
    { type: 'payment.success', title: 'ຊໍາລະເງິນສຳເລັດ', description: 'ແຈ້ງເຕືອນເມື່ອຊໍາລະເງິນສຳເລັດ', enabled: true },
    { type: 'payment.failed', title: 'ຊໍາລະເງິນລົ້ມເຫຼວ', description: 'ແຈ້ງເຕືອນເມື່ອຊໍາລະເງິນລົ້ມເຫຼວ', enabled: true },
    { type: 'course.enrolled', title: 'ລົງທະບຽນຄອສ', description: 'ແຈ້ງເຕືອນເມື່ອລົງທະບຽນຄອສສຳເລັດ', enabled: true },
    { type: 'lesson.completed', title: 'ຮຽນຈົບບົດຮຽນ', description: 'ແຈ້ງເຕືອນເມື່ອຮຽນຈົບບົດຮຽນ', enabled: true },
    { type: 'lesson.new', title: 'ບົດຮຽນໃຫມ່', description: 'ແຈ້ງເຕືອນເມື່ອມີບົດຮຽນໃຫມ່', enabled: true }
  ]);

  const [systemNotification, setSystemNotification] = useState<SystemNotification>({
    title: '',
    message: '',
    urgentLevel: 'MEDIUM'
  });

  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [stats, setStats] = useState({
    totalNotifications: 0,
    deliveredToday: 0,
    activeSubscriptions: 0
  });

  const showMessage = (msg: string) => {
    setMessage(msg);
    setTimeout(() => setMessage(''), 3000);
  };

  const toggleTemplate = async (type: string) => {
    setTemplates(prev => 
      prev.map(t => 
        t.type === type ? { ...t, enabled: !t.enabled } : t
      )
    );
    
    showMessage('ອັບເດດການຕັ້ງຄ່າແລ້ວ');
  };

  const sendSystemNotification = async () => {
    if (!systemNotification.title || !systemNotification.message) {
      showMessage('ກະລຸນາໃສ່ຫົວຂໍ້ ແລະ ຂໍ້ຄວາມ');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/notifications/automation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          type: 'system.update',
          apiKey: 'dev-notification-key', // ໃນການ production ຄວນໃຊ້ env variable
          data: systemNotification
        })
      });

      if (response.ok) {
        showMessage('ສົ່ງການແຈ້ງເຕືອນລະບົບສຳເລັດ');
        setSystemNotification({ title: '', message: '', urgentLevel: 'MEDIUM' });
      } else {
        throw new Error('Failed to send notification');
      }
    } catch (error) {
      console.error('Error sending system notification:', error);
      showMessage('ເກີດຂໍ້ຜິດພາດໃນການສົ່ງການແຈ້ງເຕືອນ');
    } finally {
      setIsLoading(false);
    }
  };

  const testNotification = async (type: string) => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/notifications/automation', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          type,
          apiKey: 'dev-notification-key',
          data: {}
        })
      });

      if (response.ok) {
        showMessage(`ທົດສອບ notification "${type}" ສຳເລັດ`);
      } else {
        throw new Error('Failed to send test notification');
      }
    } catch (error) {
      console.error('Error sending test notification:', error);
      showMessage('ເກີດຂໍ້ຜິດພາດໃນການທົດສອບ');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="container mx-auto p-6 space-y-8">
      {/* Message Display */}
      {message && (
        <div className="fixed top-4 right-4 bg-green-500 text-white px-4 py-2 rounded-lg shadow-lg z-50">
          {message}
        </div>
      )}
      
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">ຈັດການ Notification ອັດຕະໂນມັດ</h1>
        <div className="flex items-center space-x-4">
          <div className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-sm">
            🟢 ລະບົບເຮັດວຽກປົກກະຕິ
          </div>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-blue-100 rounded-lg">
              <span className="text-2xl">📬</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">Notifications ທັງໝົດ</p>
              <p className="text-2xl font-bold text-gray-900">{stats.totalNotifications}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-green-100 rounded-lg">
              <span className="text-2xl">📤</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">ສົ່ງມື້ນີ້</p>
              <p className="text-2xl font-bold text-gray-900">{stats.deliveredToday}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="p-2 bg-purple-100 rounded-lg">
              <span className="text-2xl">👥</span>
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-gray-600">ຜູ້ໃຊ້ລົງທະບຽນ</p>
              <p className="text-2xl font-bold text-gray-900">{stats.activeSubscriptions}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Notification Templates */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold">ແມ່ແບບການແຈ້ງເຕືອນ</h2>
          <p className="text-sm text-gray-600 mt-1">ຈັດການການເປີດ/ປິດການແຈ້ງເຕືອນສຳລັບເຫດການຕ່າງໆ</p>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {templates.map((template) => (
              <div key={template.type} className="flex items-center justify-between p-4 border border-gray-200 rounded-lg">
                <div className="flex-1">
                  <h3 className="font-medium text-gray-900">{template.title}</h3>
                  <p className="text-sm text-gray-600">{template.description}</p>
                  <p className="text-xs text-gray-400 mt-1">Event: {template.type}</p>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => testNotification(template.type)}
                    disabled={isLoading}
                    className="px-3 py-1 text-sm bg-blue-100 text-blue-700 rounded hover:bg-blue-200 disabled:opacity-50"
                  >
                    ທົດສອບ
                  </button>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={template.enabled}
                      onChange={() => toggleTemplate(template.type)}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* System Notification */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-semibold">ສົ່ງການແຈ້ງເຕືອນລະບົບ</h2>
          <p className="text-sm text-gray-600 mt-1">ສົ່ງການແຈ້ງເຕືອນໃຫ້ຜູ້ໃຊ້ທຸກຄົນ</p>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                ຫົວຂໍ້
              </label>
              <input
                type="text"
                value={systemNotification.title}
                onChange={(e) => setSystemNotification(prev => ({ ...prev, title: e.target.value }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="ເຊັ່ນ: ແຈ້ງເຕືອນການບຳລຸງຮັກສາລະບົບ"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                ຂໍ້ຄວາມ
              </label>
              <textarea
                value={systemNotification.message}
                onChange={(e) => setSystemNotification(prev => ({ ...prev, message: e.target.value }))}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="ລາຍລະອຽດການແຈ້ງເຕືອນ..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                ລະດັບຄວາມສຳຄັນ
              </label>
              <select
                value={systemNotification.urgentLevel}
                onChange={(e) => setSystemNotification(prev => ({ ...prev, urgentLevel: e.target.value as 'LOW' | 'MEDIUM' | 'HIGH' }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="LOW">ຕໍ່າ</option>
                <option value="MEDIUM">ປານກາງ</option>
                <option value="HIGH">ສູງ</option>
              </select>
            </div>

            <div className="flex justify-end">
              <button
                onClick={sendSystemNotification}
                disabled={isLoading}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? 'ກຳລັງສົ່ງ...' : 'ສົ່ງການແຈ້ງເຕືອນ'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* API Information */}
      <div className="bg-gray-50 rounded-lg p-6">
        <h3 className="text-lg font-semibold mb-4">ຂໍ້ມູນ API ສຳລັບ Developer</h3>
        <div className="bg-white rounded border p-4">
          <h4 className="font-medium mb-2">Notification Automation Endpoint:</h4>
          <code className="text-sm bg-gray-100 p-2 rounded block">
            POST /api/notifications/automation
          </code>
          <div className="mt-2 text-sm text-gray-600">
            <p>Event types: order.created, payment.success, payment.failed, course.enrolled, lesson.completed, lesson.new</p>
            <p>ຕ້ອງມີ apiKey ໃນ request body ເພື່ອຄວາມປອດໄພ</p>
          </div>
        </div>
      </div>
    </div>
  );
}
