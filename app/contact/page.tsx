'use client';

import { useState } from 'react';
import { Phone, Mail, MapPin, Clock, Send } from 'lucide-react';

export default function ContactPage() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    // Simulate form submission
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setSubmitted(true);
    setIsSubmitting(false);
    setFormData({ name: '', email: '', subject: '', message: '' });
    
    setTimeout(() => setSubmitted(false), 3000);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 text-center">
          <div className="w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto mb-4">
            <Send className="w-8 h-8 text-green-600 dark:text-green-400" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
            ຂໍ້ຄວາມສົ່ງສຳເລັດ!
          </h1>
          <p className="text-gray-600 dark:text-gray-300">
            ຂອບໃຈທີ່ຕິດຕໍ່ມາຫາພວກເຮົາ ພວກເຮົາຈະຕອບກັບທ່ານໃນໄວໆນີ້
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-4">
            ຕິດຕໍ່ພວກເຮົາ
          </h1>
          <p className="text-xl text-gray-600 dark:text-gray-300 max-w-2xl mx-auto">
            ມີຄຳຖາມ ຫຼື ຕ້ອງການຄວາມຊ່ວຍເຫຼືອ? ພວກເຮົາພ້ອມຊ່ວຍເຫຼືອທ່ານ
          </p>
        </div>

        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Contact Information */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
              ຂໍ້ມູນຕິດຕໍ່
            </h2>
            
            <div className="space-y-6">
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900 rounded-full flex items-center justify-center">
                  <Phone className="w-6 h-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">ເບີໂທ</h3>
                  <p className="text-gray-600 dark:text-gray-300">+856 20 12345678</p>
                  <p className="text-gray-600 dark:text-gray-300">+856 21 987654</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center">
                  <Mail className="w-6 h-6 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">ອີເມວ</h3>
                  <p className="text-gray-600 dark:text-gray-300">info@coursehubpro.com</p>
                  <p className="text-gray-600 dark:text-gray-300">support@coursehubpro.com</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900 rounded-full flex items-center justify-center">
                  <MapPin className="w-6 h-6 text-purple-600 dark:text-purple-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">ທີ່ຢູ່</h3>
                  <p className="text-gray-600 dark:text-gray-300">
                    ບ້ານ ດອນໂພສີ, ເມືອງ ສີສັດຕະນາກ<br />
                    ນະຄອນຫຼວງວຽງຈັນ, ສປປ ລາວ
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900 rounded-full flex items-center justify-center">
                  <Clock className="w-6 h-6 text-orange-600 dark:text-orange-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900 dark:text-white">ເວລາທຳການ</h3>
                  <p className="text-gray-600 dark:text-gray-300">ຈັນ - ສຸກ: 8:00 - 17:00</p>
                  <p className="text-gray-600 dark:text-gray-300">ເສົາ: 8:00 - 12:00</p>
                </div>
              </div>
            </div>

            {/* Social Media */}
            <div className="mt-8 pt-8 border-t border-gray-200 dark:border-gray-700">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4">ຕິດຕາມພວກເຮົາ</h3>
              <div className="flex gap-4">
                <a href="#" className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white hover:bg-blue-700 transition-colors">
                  <span className="text-sm font-bold">f</span>
                </a>
                <a href="#" className="w-10 h-10 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white hover:from-purple-600 hover:to-pink-600 transition-all">
                  <span className="text-sm font-bold">📷</span>
                </a>
                <a href="#" className="w-10 h-10 bg-red-600 rounded-full flex items-center justify-center text-white hover:bg-red-700 transition-colors">
                  <span className="text-sm font-bold">▶</span>
                </a>
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">
              ສົ່ງຂໍ້ຄວາມຫາພວກເຮົາ
            </h2>

            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  ຊື່ *
                </label>
                <input
                  type="text"
                  id="name"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="ໃສ່ຊື່ຂອງທ່ານ"
                />
              </div>

              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  ອີເມວ *
                </label>
                <input
                  type="email"
                  id="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="ໃສ່ອີເມວຂອງທ່ານ"
                />
              </div>

              <div>
                <label htmlFor="subject" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  ຫົວຂໍ້ *
                </label>
                <select
                  id="subject"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                >
                  <option value="">ເລືອກຫົວຂໍ້</option>
                  <option value="course-inquiry">ສອບຖາມກ່ຽວກັບຄອດສ໌</option>
                  <option value="technical-support">ຊ່ວຍເຫຼືອດ້ານເຕັກນິກ</option>
                  <option value="payment">ການຊຳລະເງິນ</option>
                  <option value="partnership">ການເປັນພາຄີ</option>
                  <option value="other">ອື່ນໆ</option>
                </select>
              </div>

              <div>
                <label htmlFor="message" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  ຂໍ້ຄວາມ *
                </label>
                <textarea
                  id="message"
                  name="message"
                  value={formData.message}
                  onChange={handleChange}
                  required
                  rows={6}
                  className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white resize-none"
                  placeholder="ໃສ່ຂໍ້ຄວາມຂອງທ່ານ..."
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-6 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ກຳລັງສົ່ງ...
                  </>
                ) : (
                  <>
                    <Send className="w-5 h-5" />
                    ສົ່ງຂໍ້ຄວາມ
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="max-w-4xl mx-auto mt-16">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-6 text-center">
              ຄຳຖາມທີ່ພົບເລື້ອຍ
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                  ຈະສະໝັກຮຽນແນວໃດ?
                </h3>
                <p className="text-gray-600 dark:text-gray-300 text-sm">
                  ທ່ານສາມາດສະໝັກຮຽນໄດ້ໂດຍການກົດປຸ່ມ "ລົງທະບຽນ" ແລະ ຕື່ມຂໍ້ມູນໃຫ້ຄົບຖ້ວນ
                </p>
              </div>
              
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                  ການຊຳລະເງິນແນວໃດ?
                </h3>
                <p className="text-gray-600 dark:text-gray-300 text-sm">
                  ພວກເຮົາຮັບຊຳລະຜ່ານ QR ໂຄດ, ໂອນເງິນ ແລະ ບັດເຄຣດິດ
                </p>
              </div>
              
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                  ມີໃບຢັ້ງຢືນຫຼືບໍ່?
                </h3>
                <p className="text-gray-600 dark:text-gray-300 text-sm">
                  ມີໃບຢັ້ງຢືນສຳລັບທຸກຄອດສ໌ທີ່ຮຽນຈົບຄົບຖ້ວນ
                </p>
              </div>
              
              <div>
                <h3 className="font-semibold text-gray-900 dark:text-white mb-2">
                  ສາມາດຮຽນໄດ້ທຸກເວລາຫຼືບໍ່?
                </h3>
                <p className="text-gray-600 dark:text-gray-300 text-sm">
                  ທ່ານສາມາດຮຽນໄດ້ທຸກເວລາ 24/7 ຜ່ານແພລະຕຟອມຂອງພວກເຮົາ
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
