'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Mail, ArrowLeft, Send, CheckCircle, BookOpen } from 'lucide-react';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    // Simulate sending reset email
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    setIsSubmitted(true);
    setIsLoading(false);
  };

  if (isSubmitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
        <div className="max-w-md w-full space-y-8">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 text-center">
            <div className="w-16 h-16 bg-green-100 dark:bg-green-900 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
            </div>
            
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
              ສົ່ງອີເມວສຳເລັດ!
            </h2>
            
            <p className="text-gray-600 dark:text-gray-400 mb-6">
              ພວກເຮົາໄດ້ສົ່ງລິ້ງສຳລັບຣີເຊັດລະຫັດຜ່ານໄປທີ່ <strong>{email}</strong> ແລ້ວ
            </p>
            
            <div className="space-y-4">
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4">
                <p className="text-sm text-blue-800 dark:text-blue-300">
                  💡 <strong>ຄຳແນະນຳ:</strong> ກະລຸນາກວດເບິ່ງໂຟນເດີ Spam ຫຼື Junk ຂອງທ່ານດ້ວຍ
                </p>
              </div>
              
              <button
                onClick={() => window.open('https://gmail.com', '_blank')}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all duration-200"
              >
                ເປີດອີເມວ
              </button>
              
              <button
                onClick={() => {
                  setIsSubmitted(false);
                  setEmail('');
                }}
                className="w-full text-gray-600 dark:text-gray-400 py-2 hover:text-gray-800 dark:hover:text-gray-200 transition-colors"
              >
                ສົ່ງອີກເທື່ອໜຶ່ງ
              </button>
            </div>
            
            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
              <Link 
                href="/login"
                className="inline-flex items-center gap-2 text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300 font-medium"
              >
                <ArrowLeft className="w-4 h-4" />
                ກັບໄປໜ້າເຂົ້າສູ່ລະບົບ
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center p-4">
      <div className="max-w-md w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-gradient-to-r from-blue-600 to-purple-600 rounded-2xl flex items-center justify-center">
              <BookOpen className="w-8 h-8 text-white" />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">
            ລືມລະຫັດຜ່ານ
          </h2>
          <p className="mt-2 text-gray-600 dark:text-gray-400">
            ບໍ່ເປັນຫຍັງ! ໃສ່ອີເມວຂອງທ່ານ ແລະ ພວກເຮົາຈະສົ່ງລິ້ງຣີເຊັດໃຫ້
          </p>
        </div>

        {/* Reset Form */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8">
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                ທີ່ຢູ່ອີເມວ
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white"
                  placeholder="ໃສ່ອີເມວທີ່ສະໝັກໄວ້"
                />
              </div>
              <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                ພວກເຮົາຈະສົ່ງລິ້ງສຳລັບຣີເຊັດລະຫັດຜ່ານໃໝ່ໄປທີ່ອີເມວນີ້
              </p>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || !email}
              className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 px-4 rounded-lg font-semibold hover:from-blue-700 hover:to-purple-700 transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ກຳລັງສົ່ງ...
                </>
              ) : (
                <>
                  <Send className="w-5 h-5" />
                  ສົ່ງລິ້ງຣີເຊັດ
                </>
              )}
            </button>
          </form>

          {/* Back to Login */}
          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700 text-center">
            <Link 
              href="/login"
              className="inline-flex items-center gap-2 text-gray-600 hover:text-gray-800 dark:text-gray-400 dark:hover:text-gray-200 font-medium"
            >
              <ArrowLeft className="w-4 h-4" />
              ກັບໄປໜ້າເຂົ້າສູ່ລະບົບ
            </Link>
          </div>
        </div>

        {/* Help Section */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-4">
          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
            ຕ້ອງການຄວາມຊ່ວຍເຫຼືອ?
          </h4>
          <div className="space-y-2 text-xs text-gray-600 dark:text-gray-400">
            <div>• ກວດເບິ່ງວ່າອີເມວຖືກຕ້ອງ</div>
            <div>• ກວດເບິ່ງໂຟນເດີ Spam/Junk</div>
            <div>• ລິ້ງຈະໝົດອາຍຸພາຍໃນ 24 ຊົ່ວໂມງ</div>
            <div>• ຕິດຕໍ່ພວກເຮົາທີ່: <a href="mailto:support@coursehubpro.com" className="text-blue-600 dark:text-blue-400 hover:underline">support@coursehubpro.com</a></div>
          </div>
        </div>
      </div>
    </div>
  );
}
