'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { 
  CreditCard,
  Building2,
  Smartphone,
  QrCode,
  DollarSign,
  Wallet,
  Plus,
  Edit3,
  Trash2,
  Save,
  X
} from 'lucide-react';

interface PaymentMethod {
  id: string;
  name: string;
  type: 'bank_transfer' | 'mobile_banking' | 'digital_wallet' | 'qr_code' | 'card';
  accountName: string;
  accountNumber: string;
  bankName?: string;
  qrCodeImage?: string;
  instructions: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export default function PaymentSettingsPage() {
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null);
  const [uploading, setUploading] = useState(false);
  const [qrPreview, setQrPreview] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    type: 'bank_transfer' as PaymentMethod['type'],
    accountName: '',
    accountNumber: '',
    bankName: '',
    qrCodeImage: '',
    instructions: '',
    isActive: true
  });

  useEffect(() => {
    fetchPaymentMethods();
  }, []);

  const fetchPaymentMethods = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('token');
      const response = await fetch('/api/admin/payment-config', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        setPaymentMethods(data.methods || []);
      }
    } catch (error) {
      console.error('Error fetching payment methods:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const token = localStorage.getItem('token');
      const url = editingMethod ? `/api/admin/payment-config/${editingMethod.id}` : '/api/admin/payment-config';
      const method = editingMethod ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        await fetchPaymentMethods();
        resetForm();
      }
    } catch (error) {
      console.error('Error saving payment method:', error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('ທ່ານແນ່ໃຈບໍ່ວ່າຕ້ອງການລົບວິທີການຊຳລະນີ້?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/admin/payment-config/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        await fetchPaymentMethods();
      }
    } catch (error) {
      console.error('Error deleting payment method:', error);
    }
  };

  const handleToggleActive = async (id: string, isActive: boolean) => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/admin/payment-config/${id}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ isActive })
      });

      if (response.ok) {
        await fetchPaymentMethods();
      }
    } catch (error) {
      console.error('Error toggling payment method:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      type: 'bank_transfer',
      accountName: '',
      accountNumber: '',
      bankName: '',
      qrCodeImage: '',
      instructions: '',
      isActive: true
    });
    setQrPreview(null);
    setShowAddForm(false);
    setEditingMethod(null);
  };

  const startEdit = (method: PaymentMethod) => {
    setFormData({
      name: method.name,
      type: method.type,
      accountName: method.accountName,
      accountNumber: method.accountNumber,
      bankName: method.bankName || '',
      qrCodeImage: method.qrCodeImage || '',
      instructions: method.instructions,
      isActive: method.isActive
    });
    setQrPreview(method.qrCodeImage || null);
    setEditingMethod(method);
    setShowAddForm(true);
  };

  const handleQrUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      alert('กรุณาเลือกไฟล์รูปภาพ (JPEG, PNG, WebP) เท่านั้น');
      return;
    }

    // Validate file size (max 5MB)
    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      alert('ไฟล์ใหญ่เกินไป กรุณาเลือกไฟล์ที่มีขนาดไม่เกิน 5MB');
      return;
    }

    setUploading(true);
    try {
      const token = localStorage.getItem('token');
      const formData = new FormData();
      formData.append('qrImage', file);

      const response = await fetch('/api/admin/upload-qr', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`
        },
        body: formData
      });

      if (response.ok) {
        const result = await response.json();
        setFormData(prev => ({ ...prev, qrCodeImage: result.path }));
        setQrPreview(result.path);
      } else {
        const error = await response.json();
        alert(error.error || 'เกิดข้อผิดพลาดในการอัพโหลด');
      }
    } catch (error) {
      console.error('Error uploading QR code:', error);
      alert('เกิดข้อผิดพลาดในการอัพโหลด');
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveQr = async () => {
    if (!formData.qrCodeImage) return;

    try {
      const token = localStorage.getItem('token');
      const filename = formData.qrCodeImage.split('/').pop();
      
      await fetch(`/api/admin/upload-qr?filename=${filename}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      setFormData(prev => ({ ...prev, qrCodeImage: '' }));
      setQrPreview(null);
    } catch (error) {
      console.error('Error removing QR code:', error);
    }
  };

  const getTypeIcon = (type: PaymentMethod['type']) => {
    switch (type) {
      case 'bank_transfer':
        return <Building2 className="w-5 h-5" />;
      case 'mobile_banking':
        return <Smartphone className="w-5 h-5" />;
      case 'digital_wallet':
        return <Wallet className="w-5 h-5" />;
      case 'qr_code':
        return <QrCode className="w-5 h-5" />;
      case 'card':
        return <CreditCard className="w-5 h-5" />;
      default:
        return <DollarSign className="w-5 h-5" />;
    }
  };

  const getTypeName = (type: PaymentMethod['type']) => {
    switch (type) {
      case 'bank_transfer':
        return 'ຍ້າຍເງິນຜ່ານທະນາຄານ';
      case 'mobile_banking':
        return 'ທະນາຄານມືຖື';
      case 'digital_wallet':
        return 'ກະເປົ໋າອິເລັກໂທນິກ';
      case 'qr_code':
        return 'ສະແກນ QR Code';
      case 'card':
        return 'ບັດເຄຣດິດ/ເດບິດ';
      default:
        return type;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">ກຳລັງໂຫຼດຂໍ້ມູນ...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="container mx-auto px-4 py-8">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
              ຕັ້ງຄ່າວິທີການຊຳລະເງິນ
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              ຈັດການວິທີການຊຳລະເງິນທີ່ລູກຄ້າສາມາດໃຊ້ໄດ້
            </p>
          </div>
          <Button
            onClick={() => setShowAddForm(true)}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            ເພີ່ມວິທີການຊຳລະ
          </Button>
        </div>

        {/* Add/Edit Form */}
        {showAddForm && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle>
                {editingMethod ? 'ແກ້ໄຂວິທີການຊຳລະ' : 'ເພີ່ມວິທີການຊຳລະໃໝ່'}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">ຊື່ວິທີການຊຳລະ</label>
                    <Input
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="ເຊັ່ນ: BCEL Bank Transfer"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">ປະເພດ</label>
                    <select
                      value={formData.type}
                      onChange={(e) => setFormData({ ...formData, type: e.target.value as PaymentMethod['type'] })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="bank_transfer">ຍ້າຍເງິນຜ່ານທະນາຄານ</option>
                      <option value="mobile_banking">ທະນາຄານມືຖື</option>
                      <option value="digital_wallet">ກະເປົ໋າອິເລັກໂທນິກ</option>
                      <option value="qr_code">ສະແກນ QR Code</option>
                      <option value="card">ບັດເຄຣດິດ/ເດບິດ</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">ຊື່ບັນຊີ</label>
                    <Input
                      value={formData.accountName}
                      onChange={(e) => setFormData({ ...formData, accountName: e.target.value })}
                      placeholder="ຊື່ເຈົ້າຂອງບັນຊີ"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">ເລກທີ່ບັນຊີ</label>
                    <Input
                      value={formData.accountNumber}
                      onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                      placeholder="1234567890"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">ຊື່ທະນາຄານ/ຜູ້ໃຫ້ບໍລິການ</label>
                  <Input
                    value={formData.bankName}
                    onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
                    placeholder="ເຊັ່ນ: BCEL, LDB, ມີວັງ"
                  />
                </div>

                {/* QR Code Upload Section */}
                <div>
                  <label className="block text-sm font-medium mb-2">QR Code ສຳລັບການຊຳລະ</label>
                  <div className="space-y-3">
                    {qrPreview ? (
                      <div className="flex items-start space-x-4">
                        <div className="flex-shrink-0">
                          <img
                            src={qrPreview}
                            alt="QR Code Preview"
                            className="w-32 h-32 object-cover border border-gray-300 rounded-lg"
                          />
                        </div>
                        <div className="flex-1">
                          <p className="text-sm text-gray-600 mb-2">QR Code ໄດ້ອັບໂຫລດແລ້ວ</p>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={handleRemoveQr}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            ລຶບ QR Code
                          </Button>
                        </div>
                      </div>
                    ) : (
                      <div>
                        <input
                          type="file"
                          accept="image/jpeg,image/jpg,image/png,image/webp"
                          onChange={handleQrUpload}
                          disabled={uploading}
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        {uploading && (
                          <p className="text-sm text-blue-600 mt-1">ກຳລັງອັບໂຫລດ...</p>
                        )}
                        <p className="text-xs text-gray-500 mt-1">
                          ສະໜັບສະໜູນ JPEG, PNG, WebP ໂດຍມີຂະໜາດບໍ່ເກີນ 5MB
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-2">ຄຳແນະນຳການຊຳລະ</label>
                  <textarea
                    value={formData.instructions}
                    onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
                    placeholder="ໃສ່ຄຳແນະນຳເພື່ອຊ່ວຍລູກຄ້າໃນການຊຳລະເງິນ..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    rows={3}
                  />
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    checked={formData.isActive}
                    onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
                  />
                  <label className="text-sm font-medium">ເປີດໃຊ້ງານ</label>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button type="submit" className="bg-blue-600 hover:bg-blue-700">
                    <Save className="w-4 h-4 mr-2" />
                    {editingMethod ? 'ອັບເດດ' : 'ເພີ່ມ'}
                  </Button>
                  <Button type="button" variant="outline" onClick={resetForm}>
                    <X className="w-4 h-4 mr-2" />
                    ຍົກເລີກ
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Payment Methods List */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paymentMethods.length === 0 ? (
            <div className="col-span-full">
              <Card>
                <CardContent className="text-center py-12">
                  <DollarSign className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    ຍັງບໍ່ມີວິທີການຊຳລະ
                  </h3>
                  <p className="text-gray-600 dark:text-gray-400 mb-4">
                    ເພີ່ມວິທີການຊຳລະເງິນເພື່ອໃຫ້ລູກຄ້າສາມາດຊຳລະໄດ້
                  </p>
                  <Button onClick={() => setShowAddForm(true)} className="bg-blue-600 hover:bg-blue-700">
                    <Plus className="w-4 h-4 mr-2" />
                    ເພີ່ມວິທີການຊຳລະ
                  </Button>
                </CardContent>
              </Card>
            </div>
          ) : (
            paymentMethods.map((method) => (
              <Card key={method.id} className={`${!method.isActive ? 'opacity-60' : ''}`}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      {getTypeIcon(method.type)}
                      <CardTitle className="text-lg">{method.name}</CardTitle>
                    </div>
                    <Badge variant={method.isActive ? "default" : "secondary"}>
                      {method.isActive ? 'ເປີດໃຊ້' : 'ປິດໃຊ້'}
                    </Badge>
                  </div>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    {getTypeName(method.type)}
                  </p>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
                    <div className="lg:col-span-2 space-y-2">
                      <div>
                        <span className="text-sm font-medium">ຊື່ບັນຊີ:</span>
                        <p className="text-sm text-gray-600 dark:text-gray-400">{method.accountName}</p>
                      </div>
                      <div>
                        <span className="text-sm font-medium">ເລກທີ່ບັນຊີ:</span>
                        <p className="text-sm text-gray-600 dark:text-gray-400 font-mono">{method.accountNumber}</p>
                      </div>
                      {method.bankName && (
                        <div>
                          <span className="text-sm font-medium">ທະນາຄານ:</span>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{method.bankName}</p>
                        </div>
                      )}
                      {method.instructions && (
                        <div>
                          <span className="text-sm font-medium">ຄຳແນະນຳ:</span>
                          <p className="text-sm text-gray-600 dark:text-gray-400">{method.instructions}</p>
                        </div>
                      )}
                    </div>
                    
                    {/* QR Code Preview */}
                    {method.qrCodeImage && (
                      <div className="lg:col-span-1">
                        <span className="text-sm font-medium block mb-2">QR Code:</span>
                        <img
                          src={method.qrCodeImage}
                          alt={`QR Code for ${method.name}`}
                          className="w-24 h-24 object-cover border border-gray-300 rounded-lg"
                        />
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t">
                    <Switch
                      checked={method.isActive}
                      onCheckedChange={(checked) => handleToggleActive(method.id, checked)}
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => startEdit(method)}
                      >
                        <Edit3 className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDelete(method.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
