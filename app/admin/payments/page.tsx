'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  CreditCard,
  Search, 
  Filter, 
  Eye,
  Check,
  X,
  Clock,
  AlertTriangle,
  Download,
  Upload,
  FileImage,
  DollarSign,
  Building,
  Calendar,
  User,
  Package,
  BookOpen,
  RefreshCw,
  CheckCircle,
  XCircle,
  MessageSquare,
  Phone,
  Mail,
  MapPin
} from 'lucide-react';
import { PriceDisplay } from "@/components/PriceDisplay";

interface PaymentSlip {
  id: string;
  orderNumber: string;
  orderType: 'course' | 'product' | 'mixed';
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  amount: number;
  currency: 'THB' | 'LAK';
  bankName: string;
  bankAccount: string;
  transferDate: string;
  transferTime: string;
  referenceNumber?: string;
  slipImage: string;
  status: 'pending' | 'approved' | 'rejected' | 'investigating';
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  adminNotes?: string;
  items: Array<{
    id: string;
    name: string;
    type: 'course' | 'product';
    price: number;
    quantity: number;
    image: string;
  }>;
}

export default function AdminPaymentsPage() {
  const [paymentSlips, setPaymentSlips] = useState<PaymentSlip[]>([]);
  const [filteredSlips, setFilteredSlips] = useState<PaymentSlip[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'approved' | 'rejected' | 'investigating'>('all');
  const [selectedSlip, setSelectedSlip] = useState<PaymentSlip | null>(null);
  const [showSlipModal, setShowSlipModal] = useState(false);
  const [adminNotes, setAdminNotes] = useState('');
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchPaymentSlips();
  }, []);

  const fetchPaymentSlips = async () => {
    try {
      setLoading(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      
      const response = await fetch('/api/admin/payment-verification', {
        headers,
        credentials: 'include',
        cache: 'no-store'
      });
      
      if (response.ok) {
        const data = await response.json();
        setPaymentSlips(data.payments || data.slips || []);
        setFilteredSlips(data.payments || data.slips || []);
      } else {
        const errorText = await response.text();
        console.error('Failed to fetch payment slips:', response.status, errorText);
        
        // If unauthorized, clear token and redirect to login
        if (response.status === 401) {
          console.log('Token expired or invalid, clearing localStorage');
          localStorage.removeItem('token');
          localStorage.removeItem('userName');
          localStorage.removeItem('userRole');
          window.location.href = '/login';
          return;
        }
        
        setPaymentSlips([]);
        setFilteredSlips([]);
      }
    } catch (error) {
      console.error('Error fetching payment slips:', error);
      setPaymentSlips([]);
      setFilteredSlips([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let filtered = paymentSlips;

    if (searchQuery) {
      filtered = filtered.filter(slip =>
        slip.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
        slip.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        slip.customerEmail.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(slip => slip.status === statusFilter);
    }

    setFilteredSlips(filtered);
  }, [paymentSlips, searchQuery, statusFilter]);

  const handleApproveSlip = async (slipId: string) => {
    try {
      setProcessing(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      
      const response = await fetch(`/api/admin/payment-verification`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          slipId,
          action: 'approve',
          notes: adminNotes
        })
      });
      
      if (response.ok) {
        await fetchPaymentSlips();
        setShowSlipModal(false);
        setSelectedSlip(null);
        setAdminNotes('');
      }
    } catch (error) {
      console.error('Error approving payment slip:', error);
    } finally {
      setProcessing(false);
    }
  };

  const handleRejectSlip = async (slipId: string) => {
    try {
      setProcessing(true);
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      if (token) headers['Authorization'] = `Bearer ${token}`;
      
      const response = await fetch(`/api/admin/payment-verification`, {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          slipId,
          action: 'reject',
          notes: adminNotes
        })
      });
      
      if (response.ok) {
        await fetchPaymentSlips();
        setShowSlipModal(false);
        setSelectedSlip(null);
        setAdminNotes('');
      }
    } catch (error) {
      console.error('Error rejecting payment slip:', error);
    } finally {
      setProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending':
        return <Badge className="bg-yellow-100 text-yellow-800"><Clock className="w-3 h-3 mr-1" />ລໍຖ້າການອະນຸມັດ</Badge>;
      case 'approved':
        return <Badge className="bg-green-100 text-green-800"><CheckCircle className="w-3 h-3 mr-1" />ອະນຸມັດແລ້ວ</Badge>;
      case 'rejected':
        return <Badge className="bg-red-100 text-red-800"><XCircle className="w-3 h-3 mr-1" />ປະຕິເສດ</Badge>;
      case 'investigating':
        return <Badge className="bg-orange-100 text-orange-800"><AlertTriangle className="w-3 h-3 mr-1" />ກຳລັງກວດສອບ</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">ກຳລັງໂຫຼດຂໍ້ມູນການຊຳລະເງິນ...</p>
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
              ການຈັດການການຊຳລະເງິນ
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              ອະນຸມັດ ແລະ ຕິດຕາມການຊຳລະເງິນຂອງລູກຄ້າ
            </p>
          </div>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
                  <Input
                    placeholder="ຄົ້ນຫາເລກສັ່ງຊື້, ຊື່ລູກຄ້າ, ອີເມວ..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
              <div className="w-full md:w-48">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as any)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">ທັງໝົດ</option>
                  <option value="pending">ລໍຖ້າການອະນຸມັດ</option>
                  <option value="approved">ອະນຸມັດແລ້ວ</option>
                  <option value="rejected">ປະຕິເສດ</option>
                  <option value="investigating">ກຳລັງກວດສອບ</option>
                </select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Payment Slips List */}
        <div className="space-y-4">
          {filteredSlips.length === 0 ? (
            <Card>
              <CardContent className="text-center py-12">
                <CreditCard className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">ບໍ່ມີສະລິບການຊຳລະເງິນ</h3>
                <p className="text-gray-600">ຍັງບໍ່ມີສະລິບການຊຳລະເງິນທີ່ຕ້ອງກວດສອບ</p>
              </CardContent>
            </Card>
          ) : (
            filteredSlips.map((slip) => (
              <Card key={slip.id} className="hover:shadow-lg transition-shadow">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-3">
                        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                          {slip.orderNumber}
                        </h3>
                        {getStatusBadge(slip.status)}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                        <div>
                          <p className="text-sm text-gray-500 dark:text-gray-400">ລູກຄ້າ</p>
                          <p className="font-medium">{slip.customerName}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500 dark:text-gray-400">ຈຳນວນເງິນ</p>
                          <p className="font-medium text-lg">
                            {slip.amount.toLocaleString()} {slip.currency}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500 dark:text-gray-400">ທະນາຄານ</p>
                          <p className="font-medium">{slip.bankName}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500 dark:text-gray-400">ວັນທີສົ່ງ</p>
                          <p className="font-medium">{formatDateTime(slip.submittedAt)}</p>
                        </div>
                      </div>

                      {slip.adminNotes && (
                        <div className="bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg mb-4">
                          <p className="text-sm text-blue-800 dark:text-blue-200">
                            <MessageSquare className="w-4 h-4 inline mr-1" />
                            {slip.adminNotes}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="ml-4">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedSlip(slip);
                          setShowSlipModal(true);
                        }}
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        ເບິ່ງລາຍລະອຽດ
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Payment Slip Detail Modal */}
        {showSlipModal && selectedSlip && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-white dark:bg-gray-800 rounded-lg max-w-4xl w-full max-h-screen overflow-y-auto">
              <div className="p-6">
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                    ລາຍລະອຽດການຊຳລະເງິນ - {selectedSlip.orderNumber}
                  </h2>
                  <Button variant="outline" onClick={() => setShowSlipModal(false)}>
                    <X className="w-4 h-4" />
                  </Button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Payment Slip Image */}
                  <div>
                    <h3 className="text-lg font-semibold mb-3">ສະລິບການຊຳລະເງິນ</h3>
                    <div className="border rounded-lg p-4">
                      <Image
                        src={selectedSlip.slipImage}
                        alt="Payment Slip"
                        width={400}
                        height={600}
                        className="w-full h-auto rounded-lg"
                      />
                    </div>
                  </div>

                  {/* Payment Details */}
                  <div>
                    <h3 className="text-lg font-semibold mb-3">ຂໍ້ມູນການຊຳລະ</h3>
                    <div className="space-y-4">
                      <div>
                        <p className="text-sm text-gray-500">ສະຖານະ</p>
                        <div className="mt-1">{getStatusBadge(selectedSlip.status)}</div>
                      </div>
                      
                      <div>
                        <p className="text-sm text-gray-500">ຈຳນວນເງິນ</p>
                        <p className="text-xl font-bold">
                          {selectedSlip.amount.toLocaleString()} {selectedSlip.currency}
                        </p>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <p className="text-sm text-gray-500">ວັນທີໂອນ</p>
                          <p className="font-medium">{selectedSlip.transferDate}</p>
                        </div>
                        <div>
                          <p className="text-sm text-gray-500">ເວລາ</p>
                          <p className="font-medium">{selectedSlip.transferTime}</p>
                        </div>
                      </div>

                      <div>
                        <p className="text-sm text-gray-500">ທະນາຄານ</p>
                        <p className="font-medium">{selectedSlip.bankName}</p>
                      </div>

                      {selectedSlip.referenceNumber && (
                        <div>
                          <p className="text-sm text-gray-500">ເລກອ້າງອິງ</p>
                          <p className="font-medium">{selectedSlip.referenceNumber}</p>
                        </div>
                      )}

                      {/* Customer Info */}
                      <div className="border-t pt-4">
                        <h4 className="font-semibold mb-2">ຂໍ້ມູນລູກຄ້າ</h4>
                        <div className="space-y-2">
                          <p><User className="w-4 h-4 inline mr-2" />{selectedSlip.customerName}</p>
                          <p><Mail className="w-4 h-4 inline mr-2" />{selectedSlip.customerEmail}</p>
                          <p><Phone className="w-4 h-4 inline mr-2" />{selectedSlip.customerPhone}</p>
                        </div>
                      </div>

                      {/* Order Items */}
                      <div className="border-t pt-4">
                        <h4 className="font-semibold mb-2">ລາຍການສິ່ງທີ່ສັ່ງ</h4>
                        <div className="space-y-2">
                          {selectedSlip.items.map((item) => (
                            <div key={item.id} className="flex justify-between items-center p-2 bg-gray-50 dark:bg-gray-700 rounded">
                              <div className="flex items-center">
                                <Image
                                  src={item.image}
                                  alt={item.name}
                                  width={40}
                                  height={40}
                                  className="rounded mr-3"
                                />
                                <div>
                                  <p className="font-medium">{item.name}</p>
                                  <p className="text-sm text-gray-500">
                                    {item.type === 'course' ? 'ຄອດສ໌' : 'ສິນຄ້າ'}
                                  </p>
                                </div>
                              </div>
                              <p className="font-medium">
                                {item.price.toLocaleString()} {selectedSlip.currency} x {item.quantity}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Admin Notes */}
                      <div className="border-t pt-4">
                        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                          ບົດບັນທຶກຂອງແອດມິນ
                        </label>
                        <textarea
                          value={adminNotes}
                          onChange={(e) => setAdminNotes(e.target.value)}
                          placeholder="ເພີ່ມບົດບັນທຶກສຳລັບການອະນຸມັດ ຫຼື ປະຕິເສດ..."
                          className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                          rows={3}
                        />
                      </div>

                      {/* Action Buttons */}
                      {selectedSlip.status === 'pending' && (
                        <div className="flex gap-3 pt-4">
                          <Button
                            onClick={() => handleApproveSlip(selectedSlip.id)}
                            disabled={processing}
                            className="flex-1 bg-green-600 hover:bg-green-700"
                          >
                            <Check className="w-4 h-4 mr-2" />
                            {processing ? 'ກຳລັງປະມວນຜົນ...' : 'ອະນຸມັດ'}
                          </Button>
                          <Button
                            onClick={() => handleRejectSlip(selectedSlip.id)}
                            disabled={processing}
                            variant="destructive"
                            className="flex-1"
                          >
                            <X className="w-4 h-4 mr-2" />
                            ປະຕິເສດ
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
