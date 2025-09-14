'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import ProtectedRoute from '@/components/ProtectedRoute';
import { ArrowLeft, Lock, Eye, EyeOff } from 'lucide-react';
import Link from 'next/link';

export default function ChangePasswordPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });
  const [loading, setLoading] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const togglePasswordVisibility = (field: 'current' | 'new' | 'confirm') => {
    setShowPasswords(prev => ({
      ...prev,
      [field]: !prev[field]
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
  // Validation
    if (formData.newPassword !== formData.confirmPassword) {
      toast({
    title: "ລະຫັດຜ່ານບໍ່ກົງກັນ",
    description: "ກະລຸນາກວດສອບລະຫັດຜ່ານໃໝ່ແລະຢືນຢັນ",
        variant: "destructive"
      });
      return;
    }

    if (formData.newPassword.length < 6) {
      toast({
    title: "ລະຫັດຜ່ານສັ້ນເກີນໄປ",
    description: "ລະຫັດຜ່ານຕ້ອງມີຢ່າງນ້ອຍ 6 ຕົວອັກສອນ",
        variant: "destructive"
      });
      return;
    }

    setLoading(true);

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      const response = await fetch('/api/user/change-password', {
        method: 'PUT',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          currentPassword: formData.currentPassword,
          newPassword: formData.newPassword
        })
      });

      if (response.ok) {
        // Show success popup instead of immediate redirect
        setShowSuccessModal(true);
        // Optionally reset form
        setFormData({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        let message = '';
        try {
          const txt = await response.text();
          const parsed = txt ? JSON.parse(txt) : {};
          message = parsed.error || parsed.message || '';
        } catch {}
        if (!message) {
          if (response.status === 401) message = 'ກະລຸນາເຂົ້າລະບົບໃໝ່';
          else if (response.status === 400) message = 'ຄຳຮ້ອງຂໍບໍ່ຖືກຕ້ອງ';
          else if (response.status === 404) message = 'ບໍ່ພົບບັນຊີຜູ້ໃຊ້';
          else message = 'ບໍ່ສາມາດປ່ຽນລະຫັດຜ່ານໄດ້';
        }
        toast({ title: "ເກີດຂໍ້ຜິດພາດ", description: message, variant: "destructive" });
      }
    } catch (error) {
      console.error('Error changing password:', error);
      toast({
        title: "ເກີດຂໍ້ຜິດພາດ",
        description: "ບໍ່ສາມາດປ່ຽນລະຫັດຜ່ານໄດ້",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <ProtectedRoute>
      <div className="min-h-screen bg-gray-50">
        <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <Button variant="outline" size="sm" asChild>
              <Link href="/profile">
        <ArrowLeft className="w-4 h-4 mr-2" />
        ກັບ
              </Link>
            </Button>
          </div>
      <h1 className="text-3xl font-bold text-gray-900">ປ່ຽນລະຫັດຜ່ານ</h1>
      <p className="text-gray-600">ອັບເດດລະຫັດຜ່ານຂອງທ່ານເພື່ອຄວາມປອດໄພ</p>
        </div>

        {/* Form */}
        <div className="max-w-md">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="w-5 h-5" />
                ປ່ຽນລະຫັດຜ່ານ
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="currentPassword">ລະຫັດຜ່ານປັດຈຸບັນ *</Label>
                  <div className="relative">
                    <Input
                      id="currentPassword"
                      name="currentPassword"
                      type={showPasswords.current ? "text" : "password"}
                      value={formData.currentPassword}
                      onChange={handleInputChange}
                      required
                      placeholder="ປ້ອນລະຫັດຜ່ານປັດຈຸບັນ"
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('current')}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showPasswords.current ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
          <Label htmlFor="newPassword">ລະຫັດຜ່ານໃໝ່ *</Label>
                  <div className="relative">
                    <Input
                      id="newPassword"
                      name="newPassword"
                      type={showPasswords.new ? "text" : "password"}
                      value={formData.newPassword}
                      onChange={handleInputChange}
                      required
            placeholder="ປ້ອນລະຫັດຜ່ານໃໝ່"
                      className="pr-10"
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('new')}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showPasswords.new ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  <p className="text-sm text-gray-500">
                    ລະຫັດຜ່ານຕ້ອງມີຢ່າງນ້ອຍ 6 ຕົວອັກສອນ
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">ຢືນຢັນລະຫັດຜ່ານໃໝ່ *</Label>
                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showPasswords.confirm ? "text" : "password"}
                      value={formData.confirmPassword}
                      onChange={handleInputChange}
                      required
                      placeholder="ຢືນຢັນລະຫັດຜ່ານໃໝ່"
                      className="pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('confirm')}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showPasswords.confirm ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="space-y-4 pt-4">
                  <Button 
                    type="submit" 
                    disabled={loading}
                    className="w-full"
                  >
                    {loading ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        ກຳລັງປ່ຽນລະຫັດຜ່ານ...
                      </>
                    ) : (
                      <>
                        <Lock className="w-4 h-4 mr-2" />
                        ປ່ຽນລະຫັດຜ່ານ
                      </>
                    )}
                  </Button>
                  
                  <Button 
                    type="button" 
                    variant="outline"
                    onClick={() => router.push('/profile')}
                    disabled={loading}
                    className="w-full"
                  >
                    ຍົກເລີກ
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
      {showSuccessModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-sm w-full">
            <div className="p-6 text-center">
              <div className="mx-auto mb-3 h-12 w-12 rounded-full bg-green-100 flex items-center justify-center">
                <Lock className="w-6 h-6 text-green-600" />
              </div>
              <h2 className="text-xl font-semibold mb-2">ປ່ຽນລະຫັດຜ່ານສຳເລັດ</h2>
              <p className="text-gray-600 mb-6">ລະຫັດຜ່ານຂອງທ່ານຖືກອັບເດດແລ້ວ</p>
              <Button className="w-full" onClick={() => router.push('/profile')}>
                ໄປໜ້າໂປຣໄຟລ໌
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
    </ProtectedRoute>
  );
}
