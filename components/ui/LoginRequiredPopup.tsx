'use client';

import { Button } from './button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './dialog';
import { Badge } from './badge';
import { User, ShoppingCart, LogIn, UserPlus, X } from 'lucide-react';
import Link from 'next/link';

interface LoginRequiredPopupProps {
  isOpen: boolean;
  onClose: () => void;
  action?: string; // ເຊັ່ນ "ເພີ່ມສິນຄ້າລົງກະຕ່າ"
}

export default function LoginRequiredPopup({ isOpen, onClose, action = "ເພີ່ມສິນຄ້າລົງກະຕ່າ" }: LoginRequiredPopupProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2 text-xl">
              <User className="w-6 h-6 text-blue-600" />
              ກະລຸນາເຂົ້າສູ່ລະບົບ
            </DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={onClose}
              className="h-8 w-8 p-0"
            >
              <X className="h-4 w-4" />
              <span className="sr-only">ປິດ</span>
            </Button>
          </div>
          <DialogDescription className="text-base">
            ທ່ານຕ້ອງເຂົ້າສູ່ລະບົບກ່ອນທີ່ຈະສາມາດ{action}ໄດ້
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          {/* Icon แสดงสถานะ */}
          <div className="flex justify-center">
            <div className="relative">
              <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center">
                <ShoppingCart className="w-10 h-10 text-blue-600" />
              </div>
              <div className="absolute -top-2 -right-2 w-8 h-8 bg-red-500 rounded-full flex items-center justify-center">
                <X className="w-4 h-4 text-white" />
              </div>
            </div>
          </div>

          {/* ข้อความอธิบาย */}
          <div className="text-center space-y-2">
            <p className="text-gray-600">
              ເພື່ອຄວາມປອດໄພແລະການຈັດການຄຳສັ່ງຊື້ທີ່ດີ
            </p>
            <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
              <LogIn className="w-3 h-3 mr-1" />
              ຈຳເປັນຕ້ອງເຂົ້າສູ່ລະບົບ
            </Badge>
          </div>

          {/* Action buttons */}
          <div className="grid grid-cols-2 gap-3">
            <Link href="/login" className="w-full">
              <Button className="w-full" size="lg">
                <LogIn className="w-4 h-4 mr-2" />
                ເຂົ້າສູ່ລະບົບ
              </Button>
            </Link>
            
            <Link href="/register" className="w-full">
              <Button variant="outline" className="w-full" size="lg">
                <UserPlus className="w-4 h-4 mr-2" />
                ສະໝັກສະມາຊິກ
              </Button>
            </Link>
          </div>

          {/* ข้อมูลเพิ่มเติม */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-medium text-sm mb-2">ປະໂຫຍດຂອງການເປັນສະມາຊິກ:</h4>
            <ul className="text-sm text-gray-600 space-y-1">
              <li>• ຈັດການຄຳສັ່ງຊື້ແລະປະຫວັດການສັ່ງຊື້</li>
              <li>• ບັນທຶກສິນຄ້າທີ່ມັກ</li>
              <li>• ໄດ້ຮັບຂ່າວສານແລະໂປຣໂມຊັ່ນພິເສດ</li>
              <li>• ຊື້ຄອສຮຽນແລະເບິ່ງຄວາມຄືບໜ້າ</li>
            </ul>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
