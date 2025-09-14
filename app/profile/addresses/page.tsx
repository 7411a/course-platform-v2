'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '../../../components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import ProtectedRoute from '@/components/ProtectedRoute';
import { ArrowLeft, MapPin, Plus, Edit, Trash2, Check } from 'lucide-react';
import Link from 'next/link';

interface Address {
  id: string;
  name: string;
  phone: string;
  address: string;
  district: string;
  city: string;
  province: string;
  postalCode: string;
  isDefault: boolean;
}

export default function AddressesPage() {
  const router = useRouter();
  const { toast } = useToast();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingAddress, setEditingAddress] = useState<Address | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    district: '',
    city: '',
    province: '',
    postalCode: '',
    isDefault: false
  });

  useEffect(() => {
    fetchAddresses();
  }, []);

  const fetchAddresses = async () => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const response = await fetch('/api/user/addresses', {
        credentials: 'include',
        cache: 'no-store',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });
      if (response.ok) {
        const data = await response.json();
        setAddresses(data.addresses);
      }
    } catch (error) {
      console.error('Error fetching addresses:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? (e.target as HTMLInputElement).checked : value
    }));
  };

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      address: '',
      district: '',
      city: '',
      province: '',
      postalCode: '',
      isDefault: false
    });
    setEditingAddress(null);
    setShowAddForm(false);
  };

  const handleAddAddress = () => {
    resetForm();
    setShowAddForm(true);
  };

  const handleEditAddress = (address: Address) => {
    setFormData({
      name: address.name,
      phone: address.phone,
      address: address.address,
      district: address.district,
      city: address.city,
      province: address.province,
      postalCode: address.postalCode,
      isDefault: address.isDefault
    });
    setEditingAddress(address);
    setShowAddForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const url = editingAddress 
        ? `/api/user/addresses/${editingAddress.id}`
        : '/api/user/addresses';
      
      const method = editingAddress ? 'PUT' : 'POST';
      
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        credentials: 'include',
        cache: 'no-store',
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        toast({
          title: editingAddress ? "ແກ້ໄຂທີ່ຢູ່ສຳເລັດ" : "ເພີ່ມທີ່ຢູ່ສຳເລັດ",
          description: "ທີ່ຢູ່ຂອງທ່ານໄດ້ຮັບການບັນທຶກແລ້ວ"
        });
        resetForm();
        fetchAddresses();
      } else {
        const error = await response.json();
        toast({
          title: "ເກີດຂໍ້ຜິດພາດ",
          description: error.message || "ບໍ່ສາມາດບັນທຶກທີ່ຢູ່ໄດ້",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error saving address:', error);
      toast({
        title: "ເກີດຂໍ້ຜິດພາດ",
        description: "ບໍ່ສາມາດບັນທຶກທີ່ຢູ່ໄດ້",
        variant: "destructive"
      });
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    if (!confirm('ທ່ານຕ້ອງການລົບທີ່ຢູ່ນີ້ຫຼືບໍ່?')) {
      return;
    }

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const response = await fetch(`/api/user/addresses/${addressId}`, {
        method: 'DELETE',
        credentials: 'include',
        cache: 'no-store',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });

      if (response.ok) {
        toast({
          title: "ລົບທີ່ຢູ່ສໍາເລັດ",
          description: "ທີ່ຢູ່ໄດ້ຖືກລົບອອກຈາກລະບົບແລ້ວ"
        });
        fetchAddresses();
  } else {
        const error = await response.json();
        toast({
          title: "ເກີດຂໍ້ຜິດພາດ",
          description: error.message || "ບໍ່ສາມາດລົບທີ່ຢູ່ໄດ້",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error deleting address:', error);
      toast({
        title: "ເກີດຂໍ້ຜິດພາດ",
        description: "ບໍ່ສາມາດລົບທີ່ຢູ່ໄດ້",
        variant: "destructive"
      });
    }
  };

  const handleSetDefault = async (addressId: string) => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const response = await fetch(`/api/user/addresses/${addressId}/default`, {
        method: 'PUT',
        credentials: 'include',
        cache: 'no-store',
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      });

      if (response.ok) {
        toast({
          title: "ຕັ້ງເປັນທີ່ຢູ່ຫຼັກສໍາເລັດ",
          description: "ທີ່ຢູ່ນີ້ຈະຖືກໃຊ້ເປັນຄ່າເລີ່ມຕົ້ນໃນການສັ່ງຊື້"
        });
        fetchAddresses();
      } else {
        const error = await response.json();
        toast({
          title: "ເກີດຂໍ້ຜິດພາດ",
          description: error.message || "ບໍ່ສາມາດຕັ້ງເປັນທີ່ຢູ່ຫຼັກໄດ້",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error setting default address:', error);
      toast({
        title: "ເກີດຂໍ້ຜິດພາດ",
        description: "ບໍ່ສາມາດຕັ້ງເປັນທີ່ຢູ່ຫຼັກໄດ້",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">ກໍາລັງໂຫລດຂໍ້ມູນ...</p>
        </div>
      </div>
    );
  }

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
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">ຈັດການທີ່ຢູ່ຈັດສົ່ງ</h1>
              <p className="text-gray-600">ເພີ່ມ ແກ້ໄຂ ຫຼືລົບທີ່ຢູ່ສຳລັບການຈັດສົ່ງສິນຄ້າ</p>
            </div>
            <Button onClick={handleAddAddress}>
              <Plus className="w-4 h-4 mr-2" />
              ເພີ່ມທີ່ຢູ່ໃໝ່
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Address List */}
          <div className="lg:col-span-2">
            <div className="space-y-4">
              {addresses.length === 0 ? (
                <Card>
                  <CardContent className="text-center py-8">
                    <MapPin className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-600 mb-4">ຍັງບໍ່ມີທີ່ຢູ່ຈັດສົ່ງ</p>
                    <Button onClick={handleAddAddress}>
                      <Plus className="w-4 h-4 mr-2" />
                      ເພີ່ມທີ່ຢູ່ແຮກ
                    </Button>
                  </CardContent>
                </Card>
              ) : (
                addresses.map((address) => (
                  <Card key={address.id} className={address.isDefault ? "ring-2 ring-blue-500" : ""}>
                    <CardContent className="p-6">
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-lg">{address.name}</h3>
                          {address.isDefault && (
                            <div className="flex items-center gap-1 bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs">
                              <Check className="w-3 h-3" />
                              ທີ່ຢູ່ຫຼັກ
                            </div>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleEditAddress(address)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleDeleteAddress(address.id)}
                            disabled={address.isDefault}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                      
                      <div className="space-y-2 text-gray-600">
                        <p>{address.phone}</p>
                        <p>{address.address}</p>
                        <p>
                          {address.district} {address.city} {address.province} {address.postalCode}
                        </p>
                      </div>

                      {!address.isDefault && (
                        <div className="mt-4">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleSetDefault(address.id)}
                          >
                            ຕັ້ງເປັນທີ່ຢູ່ຫຼັກ
                          </Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>

          {/* Add/Edit Form */}
          {showAddForm && (
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <MapPin className="w-5 h-5" />
                    {editingAddress ? 'ແກ້ໄຂທີ່ຢູ່' : 'ເພີ່ມທີ່ຢູ່ໃໝ່'}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="name">ຊື່ຜູ້ຮັບ *</Label>
                      <Input
                        id="name"
                        name="name"
                        value={formData.name}
                        onChange={handleInputChange}
                        required
                        placeholder="ຊື່-ນາມສະກຸນ"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="phone">ເບີໂທລະສັບ *</Label>
                      <Input
                        id="phone"
                        name="phone"
                        type="tel"
                        value={formData.phone}
                        onChange={handleInputChange}
                        required
                        placeholder="ເບີໂທລະສັບ"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="address">ທີ່ຢູ່ *</Label>
                      <Textarea
                        id="address"
                        name="address"
                        value={formData.address}
                        onChange={handleInputChange}
                        required
                        placeholder="ເຮືອນເລກທີ, ບ້ານ, ຊອຍ, ຖະໜົນ"
                        rows={3}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="district">ແຂວງ/ຕໍາບົວ *</Label>
                        <Input
                          id="district"
                          name="district"
                          value={formData.district}
                          onChange={handleInputChange}
                          required
                          placeholder="ແຂວງ/ຕໍາບົວ"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="city">ເມືອງ/ອໍາເພີ *</Label>
                        <Input
                          id="city"
                          name="city"
                          value={formData.city}
                          onChange={handleInputChange}
                          required
                          placeholder="ເມືອງ/ອໍາເພີ"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="province">ແຂວງ *</Label>
                        <Input
                          id="province"
                          name="province"
                          value={formData.province}
                          onChange={handleInputChange}
                          required
                          placeholder="ແຂວງ"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="postalCode">ລະຫັດໄປສະນີ *</Label>
                        <Input
                          id="postalCode"
                          name="postalCode"
                          value={formData.postalCode}
                          onChange={handleInputChange}
                          required
                          placeholder="ລະຫັດໄປສະນີ"
                          maxLength={5}
                        />
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="isDefault"
                        name="isDefault"
                        checked={formData.isDefault}
                        onChange={handleInputChange}
                        className="rounded"
                      />
                      <Label htmlFor="isDefault" className="text-sm">
                        ຕັ້ງເປັນທີ່ຢູ່ຫຼັກ
                      </Label>
                    </div>

                    <div className="flex gap-2 pt-4">
                      <Button type="submit" className="flex-1">
                        {editingAddress ? 'ບັນທຶກການແກ້ໄຂ' : 'ເພີ່ມທີ່ຢູ່'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={resetForm}
                      >
                        ຍົກເລີກ
                      </Button>
                    </div>
                  </form>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
    </ProtectedRoute>
  );
}
