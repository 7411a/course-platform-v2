'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { 
  ShoppingBag, 
  Search, 
  Filter, 
  MoreVertical,
  Edit,
  Eye,
  Download,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  User,
  Calendar,
  DollarSign,
  CreditCard,
  Smartphone,
  Package,
  BookOpen,
  TrendingUp,
  RefreshCw,
  FileText,
  Truck,
  Check,
  X,
  Plus
} from 'lucide-react';
import { PriceDisplay } from "@/components/PriceDisplay";
import AutoPrintMonitor from "@/components/admin/AutoPrintMonitor";

interface OrderItem {
  id: string;
  name: string;
  type: 'course' | 'product';
  image: string;
  price: number;
  quantity: number;
}

interface Order {
  id: number;
  orderNumber: string;
  customer: {
    name: string;
    email: string;
    phone?: string;
    avatar: string;
  };
  items: OrderItem[];
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  currency: string;
  paymentMethod: 'qr' | 'bank_transfer' | 'credit_card' | 'cash';
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'completed' | 'cancelled' | 'refunded';
  orderDate: string;
  paymentDate?: string;
  shippingAddress?: {
    fullName: string;
    address: string;
    district: string;
    province: string;
    zipCode: string;
  };
  notes?: string;
  trackingNumber?: string;
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPaymentMethod, setFilterPaymentMethod] = useState<string>('all');
  const [filterType, setFilterType] = useState<string>('all');
  const [selectedOrders, setSelectedOrders] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      setIsLoading(true);
      try {
        const response = await fetch('/api/admin/orders', {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          setOrders(data.orders || []);
        } else {
          console.error('Failed to fetch orders');
          setOrders([]);
        }
      } catch (error) {
        console.error('Error fetching orders:', error);
        setOrders([]);
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrders();
  }, []);

  // Filter orders
  const filteredOrders = orders.filter(order => {
    const matchesSearch = 
      order.orderNumber.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customer.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customer.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.items.some(item => item.name.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = filterStatus === 'all' || order.status === filterStatus;
    const matchesPaymentMethod = filterPaymentMethod === 'all' || order.paymentMethod === filterPaymentMethod;
    
    const matchesType = filterType === 'all' || 
      (filterType === 'product' && order.items.some(item => item.type === 'product')) ||
      (filterType === 'course' && order.items.some(item => item.type === 'course'));

    return matchesSearch && matchesStatus && matchesPaymentMethod && matchesType;
  });

  // Calculate stats
  const stats = {
    total: orders.length,
    pending: orders.filter(order => order.status === 'pending').length,
    processing: orders.filter(order => order.status === 'processing').length,
    completed: orders.filter(order => order.status === 'completed').length,
    revenue: orders
      .filter(order => ['completed', 'shipped', 'delivered'].includes(order.status))
      .reduce((sum, order) => sum + order.total, 0)
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'processing': return 'bg-blue-100 text-blue-800';
      case 'shipped': return 'bg-purple-100 text-purple-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'completed': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-red-100 text-red-800';
      case 'refunded': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending': return <Clock className="h-4 w-4" />;
      case 'processing': return <RefreshCw className="h-4 w-4" />;
      case 'shipped': return <Truck className="h-4 w-4" />;
      case 'delivered': return <Package className="h-4 w-4" />;
      case 'completed': return <CheckCircle className="h-4 w-4" />;
      case 'cancelled': return <XCircle className="h-4 w-4" />;
      case 'refunded': return <AlertCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case 'qr': return <Smartphone className="h-4 w-4" />;
      case 'bank_transfer': return <DollarSign className="h-4 w-4" />;
      case 'credit_card': return <CreditCard className="h-4 w-4" />;
      case 'cash': return <DollarSign className="h-4 w-4" />;
      default: return <DollarSign className="h-4 w-4" />;
    }
  };

  const getPaymentMethodName = (method: string) => {
    switch (method) {
      case 'qr': return 'QR Code';
      case 'bank_transfer': return 'ໂອນທະນາຄານ';
      case 'credit_card': return 'ບັດເຄຣດິດ';
      case 'cash': return 'ເງິນສົດ';
      default: return method;
    }
  };

  const handleStatusUpdate = (orderId: number, newStatus: string) => {
    setOrders(orders.map(order => 
      order.id === orderId 
        ? { ...order, status: newStatus as any }
        : order
    ));
  };

  const handleBulkStatusUpdate = (status: string) => {
    if (selectedOrders.length === 0) {
      alert('ກະລຸນາເລືອກຄຳສັ່ງຊື້ກ່ອນ');
      return;
    }
    
    setOrders(orders.map(order => 
      selectedOrders.includes(order.id)
        ? { ...order, status: status as any }
        : order
    ));
    setSelectedOrders([]);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p>ກຳລັງໂຫຼດຄຳສັ່ງຊື້...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">🛒 ຈັດການຄຳສັ່ງຊື້</h1>
          <p className="text-gray-600 mt-1">ຕິດຕາມ ແລະ ຈັດການຄຳສັ່ງຊື້ທັງໝົດ</p>
        </div>
        
        <div className="flex gap-3">
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            ສົ່ງອອກ
          </Button>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            ສ້າງຄຳສັ່ງຊື້
          </Button>
        </div>
      </div>

      {/* Auto Print Monitor */}
      <AutoPrintMonitor />

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">ຄຳສັ່ງຊື້ທັງໝົດ</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
              <ShoppingBag className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">ລໍຖ້າດຳເນີນການ</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.pending}</p>
              </div>
              <Clock className="h-8 w-8 text-yellow-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">ກຳລັງດຳເນີນການ</p>
                <p className="text-2xl font-bold text-blue-600">{stats.processing}</p>
              </div>
              <RefreshCw className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">ສຳເລັດແລ້ວ</p>
                <p className="text-2xl font-bold text-green-600">{stats.completed}</p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">ລາຍໄດ້ລວມ</p>
                <div className="text-lg font-bold">
                  <PriceDisplay price={stats.revenue} />
                </div>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="ຄົ້ນຫາຄຳສັ່ງຊື້..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Status Filter */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">ທຸກສະຖານະ</option>
              <option value="pending">ລໍຖ້າດຳເນີນການ</option>
              <option value="processing">ກຳລັງດຳເນີນການ</option>
              <option value="shipped">ຈັດສົ່ງແລ້ວ</option>
              <option value="delivered">ໄດ້ຮັບແລ້ວ</option>
              <option value="completed">ສຳເລັດ</option>
              <option value="cancelled">ຍົກເລີກ</option>
              <option value="refunded">ຄືນເງິນ</option>
            </select>

            {/* Payment Method Filter */}
            <select
              value={filterPaymentMethod}
              onChange={(e) => setFilterPaymentMethod(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">ທຸກການຊຳລະເງິນ</option>
              <option value="qr">QR Code</option>
              <option value="bank_transfer">ໂອນທະນາຄານ</option>
              <option value="credit_card">ບັດເຄຣດິດ</option>
              <option value="cash">ເງິນສົດ</option>
            </select>

            {/* Type Filter */}
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">ทุกประเภท</option>
              <option value="product">สินค้า</option>
              <option value="course">คอร์ส</option>
            </select>

            {/* Bulk Actions */}
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleBulkStatusUpdate('processing')}
                disabled={selectedOrders.length === 0}
              >
                อนุมัติ
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleBulkStatusUpdate('cancelled')}
                disabled={selectedOrders.length === 0}
              >
                ຍົກເລີກ
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Orders Table */}
      <Card>
        <CardHeader>
          <CardTitle>ຄຳສັ່ງຊື້ທັງໝົດ ({filteredOrders.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left p-3">
                    <input
                      type="checkbox"
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedOrders(filteredOrders.map(order => order.id));
                        } else {
                          setSelectedOrders([]);
                        }
                      }}
                      checked={selectedOrders.length === filteredOrders.length && filteredOrders.length > 0}
                    />
                  </th>
                  <th className="text-left p-3">ຄຳສັ່ງຊື້</th>
                  <th className="text-left p-3">ลูกค้า</th>
                  <th className="text-left p-3">สินค้า</th>
                  <th className="text-left p-3">ยอดรวม</th>
                  <th className="text-left p-3">การชำระเงิน</th>
                  <th className="text-left p-3">สถานะ</th>
                  <th className="text-left p-3">ວັນທີ</th>
                  <th className="text-left p-3">การจัดการ</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => (
                  <tr key={order.id} className="border-b hover:bg-gray-50">
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={selectedOrders.includes(order.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedOrders([...selectedOrders, order.id]);
                          } else {
                            setSelectedOrders(selectedOrders.filter(id => id !== order.id));
                          }
                        }}
                      />
                    </td>
                    <td className="p-3">
                      <div>
                        <p className="font-medium">{order.orderNumber}</p>
                        {order.trackingNumber && (
                          <p className="text-xs text-gray-600">Tracking: {order.trackingNumber}</p>
                        )}
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                          <User className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-medium">{order.customer.name}</p>
                          <p className="text-sm text-gray-600">{order.customer.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="space-y-1">
                        {order.items.map((item, index) => (
                          <div key={index} className="flex items-center gap-2">
                            <div className="w-6 h-6 relative">
                              {item.type === 'course' ? (
                                <BookOpen className="h-4 w-4 text-blue-600" />
                              ) : (
                                <Package className="h-4 w-4 text-green-600" />
                              )}
                            </div>
                            <span className="text-sm">{item.name}</span>
                            {item.quantity > 1 && (
                              <Badge variant="secondary" className="text-xs">
                                x{item.quantity}
                              </Badge>
                            )}
                          </div>
                        ))}
                      </div>
                    </td>
                    <td className="p-3">
                      <PriceDisplay price={order.total} className="font-medium" />
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-1">
                        {getPaymentMethodIcon(order.paymentMethod)}
                        <span className="text-sm">{getPaymentMethodName(order.paymentMethod)}</span>
                      </div>
                    </td>
                    <td className="p-3">
                      <Badge className={`${getStatusColor(order.status)} flex items-center gap-1 w-fit`}>
                        {getStatusIcon(order.status)}
                        {order.status === 'pending' ? 'รอดำเนินการ' :
                         order.status === 'processing' ? 'กำลังดำเนินการ' :
                         order.status === 'shipped' ? 'จัดส่งแล้ว' :
                         order.status === 'delivered' ? 'ได้รับแล้ว' :
                         order.status === 'completed' ? 'สำเร็จ' :
                         order.status === 'cancelled' ? 'ຍົກເລີກ' :
                         order.status === 'refunded' ? 'คืนเงิน' : order.status}
                      </Badge>
                    </td>
                    <td className="p-3">
                      <div className="text-sm">
                        <p>{new Date(order.orderDate).toLocaleDateString('th-TH')}</p>
                        <p className="text-gray-600">{new Date(order.orderDate).toLocaleTimeString('th-TH')}</p>
                      </div>
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <Link href={`/admin/orders/${order.id}`}>
                          <Button size="sm" variant="ghost">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
                        
                        {order.status === 'pending' && (
                          <Button 
                            size="sm" 
                            variant="ghost"
                            onClick={() => handleStatusUpdate(order.id, 'processing')}
                          >
                            <Check className="h-4 w-4 text-green-600" />
                          </Button>
                        )}
                        
                        {order.status === 'processing' && (
                          <Button 
                            size="sm" 
                            variant="ghost"
                            onClick={() => handleStatusUpdate(order.id, 'shipped')}
                          >
                            <Truck className="h-4 w-4 text-blue-600" />
                          </Button>
                        )}
                        
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => {
                            if (confirm('ທ່ານແນ່ໃຈຫຼືບໍ່ທີ່ຈະຍົກເລີກຄຳສັ່ງຊື້ນີ້?')) {
                              handleStatusUpdate(order.id, 'cancelled');
                            }
                          }}
                        >
                          <X className="h-4 w-4 text-red-600" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {filteredOrders.length === 0 && (
            <div className="text-center py-12">
              <ShoppingBag className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">ບໍ່ພົບຄຳສັ່ງຊື້</h3>
              <p className="text-gray-600 mb-4">ບໍ່ມີຄຳສັ່ງຊື້ທີ່ຕົງກັບເງື່ອນໄຂການຄົ້ນຫາ</p>
              <Button onClick={() => {
                setSearchTerm('');
                setFilterStatus('all');
                setFilterPaymentMethod('all');
                setFilterType('all');
              }}>
                รีเซ็ตตัวกรอง
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
