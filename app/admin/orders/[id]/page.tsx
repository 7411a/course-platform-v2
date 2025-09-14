'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { printerService, OrderPrintData } from '@/lib/printerService';
import { 
  ArrowLeft,
  Edit,
  Download,
  RefreshCw,
  CheckCircle,
  XCircle,
  Clock,
  AlertCircle,
  User,
  MapPin,
  Phone,
  Mail,
  CreditCard,
  Smartphone,
  DollarSign,
  Package,
  BookOpen,
  Truck,
  Calendar,
  FileText,
  Eye,
  Printer
} from 'lucide-react';
import { PriceDisplay } from "@/components/PriceDisplay";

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
  timeline: {
    date: string;
    status: string;
    description: string;
    completed: boolean;
  }[];
}

export default function AdminOrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params.id as string;
  
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      if (!orderId) return;
      
      try {
        setLoading(true);
        const response = await fetch(`/api/admin/orders/${orderId}`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('token')}`
          }
        });
        
        if (response.ok) {
          const orderData = await response.json();
          setOrder(orderData);
        } else if (response.status === 404) {
          setOrder(null);
        } else {
          console.error('Failed to fetch order');
          setOrder(null);
        }
      } catch (error) {
        console.error('Error fetching order:', error);
        setOrder(null);
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p>กำลังโหลดรายละเอียดคำสั่งซื้อ...</p>
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">ไม่พบคำสั่งซื้อ</h1>
          <p className="text-gray-600 mb-4">ไม่พบคำสั่งซื้อที่คุณต้องการ</p>
          <Link href="/admin/orders">
            <Button>กลับไปหน้ารายการคำสั่งซื้อ</Button>
          </Link>
        </div>
      </div>
    );
  }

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
      case 'qr': return 'QR Code Payment';
      case 'bank_transfer': return 'โอนธนาคาร';
      case 'credit_card': return 'บัตรเครดิต';
      case 'cash': return 'เงินสด (COD)';
      default: return method;
    }
  };

  const handleStatusUpdate = (newStatus: string) => {
    if (confirm(`คุณแน่ใจหรือไม่ที่จะเปลี่ยนสถานะเป็น "${newStatus}"?`)) {
      setOrder({ ...order, status: newStatus as any });
      alert('เปลี่ยนสถานะเรียบร้อยแล้ว');
    }
  };

  // ฟังก์ชันพิมพ์ใบเสร็จ
  const handlePrintReceipt = async () => {
    try {
      // เตรียมข้อมูลสำหรับพิมพ์
      const orderPrintData: OrderPrintData = {
        orderId: order.orderNumber,
        customerName: order.customer.name,
        customerPhone: order.customer.phone,
        customerEmail: order.customer.email,
        items: order.items.map(item => ({
          name: item.name,
          quantity: item.quantity,
          price: item.price,
          total: item.price * item.quantity
        })),
        subtotal: order.subtotal,
        tax: order.tax,
        shipping: order.shipping,
        total: order.total,
        paymentMethod: getPaymentMethodName(order.paymentMethod),
        orderDate: order.orderDate,
        notes: order.notes
      };

      // พิมพ์ใบเสร็จ
      const success = await printerService.printOrder(orderPrintData);
      
      if (success) {
        alert('พิมพ์ใบเสร็จเรียบร้อยแล้ว');
      } else {
        // หากพิมพ์ไม่สำเร็จ ให้ใช้การพิมพ์ผ่าน browser
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(`
            <!DOCTYPE html>
            <html>
              <head>
                <title>ใบเสร็จ - ${order.orderNumber}</title>
                <style>
                  body { font-family: Arial, sans-serif; margin: 20px; }
                  .header { text-align: center; margin-bottom: 20px; }
                  .order-info { margin-bottom: 20px; }
                  .items-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
                  .items-table th, .items-table td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                  .items-table th { background-color: #f5f5f5; }
                  .total-section { text-align: right; }
                  .total-line { margin-bottom: 5px; }
                  .final-total { font-weight: bold; font-size: 1.2em; border-top: 2px solid #000; padding-top: 10px; }
                </style>
              </head>
              <body>
                <div class="header">
                  <h1>ใบเสร็จรับเงิน</h1>
                  <h2>Invoice #${order.orderNumber}</h2>
                </div>
                
                <div class="order-info">
                  <p><strong>วันที่:</strong> ${new Date(order.orderDate).toLocaleDateString('th-TH')}</p>
                  <p><strong>ลูกค้า:</strong> ${order.customer.name}</p>
                  ${order.customer.phone ? `<p><strong>โทรศัพท์:</strong> ${order.customer.phone}</p>` : ''}
                  ${order.customer.email ? `<p><strong>อีเมล:</strong> ${order.customer.email}</p>` : ''}
                </div>
                
                <table class="items-table">
                  <thead>
                    <tr>
                      <th>รายการ</th>
                      <th>จำนวน</th>
                      <th>ราคาต่อหน่วย</th>
                      <th>รวม</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${order.items.map(item => `
                      <tr>
                        <td>${item.name}</td>
                        <td>${item.quantity}</td>
                        <td>${item.price.toLocaleString()} บาท</td>
                        <td>${(item.price * item.quantity).toLocaleString()} บาท</td>
                      </tr>
                    `).join('')}
                  </tbody>
                </table>
                
                <div class="total-section">
                  <div class="total-line">ยอดรวม: ${order.subtotal.toLocaleString()} บาท</div>
                  ${order.tax ? `<div class="total-line">ภาษี: ${order.tax.toLocaleString()} บาท</div>` : ''}
                  ${order.shipping ? `<div class="total-line">ค่าจัดส่ง: ${order.shipping.toLocaleString()} บาท</div>` : ''}
                  <div class="final-total">รวมทั้งหมด: ${order.total.toLocaleString()} บาท</div>
                </div>
                
                <div style="margin-top: 20px;">
                  <p><strong>วิธีการชำระเงิน:</strong> ${getPaymentMethodName(order.paymentMethod)}</p>
                  ${order.notes ? `<p><strong>หมายเหตุ:</strong> ${order.notes}</p>` : ''}
                </div>
                
                <div style="text-align: center; margin-top: 30px; color: #666;">
                  ขอบคุณที่ใช้บริการ
                </div>
              </body>
            </html>
          `);
          printWindow.document.close();
          printWindow.print();
        }
      }
    } catch (error) {
      console.error('Error printing receipt:', error);
      alert('เกิดข้อผิดพลาดในการพิมพ์ใบเสร็จ');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/orders">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              กลับ
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">📄 รายละเอียดคำสั่งซื้อ</h1>
            <p className="text-gray-600 mt-1">{order.orderNumber}</p>
          </div>
        </div>
        
        <div className="flex gap-3">
          <Button variant="outline" onClick={handlePrintReceipt}>
            <Printer className="h-4 w-4 mr-2" />
            พิมพ์
          </Button>
          <Button variant="outline">
            <Download className="h-4 w-4 mr-2" />
            ส่งออก PDF
          </Button>
          <Button>
            <Edit className="h-4 w-4 mr-2" />
            แก้ไข
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Order Info */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>ข้อมูลคำสั่งซื้อ</CardTitle>
                <Badge className={`${getStatusColor(order.status)} flex items-center gap-1`}>
                  {getStatusIcon(order.status)}
                  {order.status === 'pending' ? 'รอดำเนินการ' :
                   order.status === 'processing' ? 'กำลังดำเนินการ' :
                   order.status === 'shipped' ? 'จัดส่งแล้ว' :
                   order.status === 'delivered' ? 'ได้รับแล้ว' :
                   order.status === 'completed' ? 'สำเร็จ' :
                   order.status === 'cancelled' ? 'ยกเลิก' :
                   order.status === 'refunded' ? 'คืนเงิน' : order.status}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">หมายเลขคำสั่งซื้อ</p>
                    <p className="font-medium">{order.orderNumber}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">วันที่สั่งซื้อ</p>
                    <p className="font-medium">
                      {new Date(order.orderDate).toLocaleDateString('th-TH', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  </div>
                  {order.paymentDate && (
                    <div>
                      <p className="text-sm text-gray-600">วันที่ชำระเงิน</p>
                      <p className="font-medium">
                        {new Date(order.paymentDate).toLocaleDateString('th-TH', {
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  )}
                </div>
                
                <div className="space-y-3">
                  <div>
                    <p className="text-sm text-gray-600">วิธีการชำระเงิน</p>
                    <div className="flex items-center gap-2">
                      {getPaymentMethodIcon(order.paymentMethod)}
                      <span className="font-medium">{getPaymentMethodName(order.paymentMethod)}</span>
                    </div>
                  </div>
                  {order.trackingNumber && (
                    <div>
                      <p className="text-sm text-gray-600">หมายเลขติดตาม</p>
                      <p className="font-medium font-mono">{order.trackingNumber}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-gray-600">ยอดรวมทั้งสิ้น</p>
                    <div className="text-xl font-bold text-blue-600">
                      <PriceDisplay priceTHB={order.total} />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Order Items */}
          <Card>
            <CardHeader>
              <CardTitle>รายการสินค้า ({order.items.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {order.items.map((item, index) => (
                  <div key={index} className="flex gap-4 p-4 border rounded-lg">
                    <div className="relative w-20 h-20 flex-shrink-0">
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover rounded-lg"
                        sizes="80px"
                      />
                    </div>
                    <div className="flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2">
                            {item.type === 'course' ? (
                              <BookOpen className="h-4 w-4 text-blue-600" />
                            ) : (
                              <Package className="h-4 w-4 text-green-600" />
                            )}
                            <Badge variant="secondary" className="text-xs">
                              {item.type === 'course' ? 'คอร์ส' : 'สินค้า'}
                            </Badge>
                          </div>
                          <h3 className="font-medium mt-1">{item.name}</h3>
                          <p className="text-sm text-gray-600">จำนวน: {item.quantity}</p>
                        </div>
                        <div className="text-right">
                          <PriceDisplay priceTHB={item.price} className="text-sm text-gray-600" />
                          <PriceDisplay 
                            priceTHB={item.price * item.quantity} 
                            className="font-medium"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <Separator className="my-4" />

              {/* Price Summary */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">ราคาสินค้า</span>
                  <PriceDisplay priceTHB={order.subtotal} />
                </div>
                {order.shipping > 0 && (
                  <div className="flex justify-between">
                    <span className="text-gray-600">ค่าจัดส่ง</span>
                    <PriceDisplay priceTHB={order.shipping} />
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-gray-600">ภาษี (VAT 10%)</span>
                  <PriceDisplay priceTHB={order.tax} />
                </div>
                <Separator />
                <div className="flex justify-between items-center font-bold text-lg">
                  <span>ยอดรวมทั้งสิ้น</span>
                  <PriceDisplay priceTHB={order.total} className="text-blue-600" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Timeline */}
          <Card>
            <CardHeader>
              <CardTitle>ประวัติการดำเนินการ</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {order.timeline.map((event, index) => (
                  <div key={index} className="flex gap-4">
                    <div className="flex flex-col items-center">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                        event.completed ? 'bg-green-600 text-white' : 'bg-gray-200 text-gray-600'
                      }`}>
                        {event.completed ? (
                          <CheckCircle className="h-4 w-4" />
                        ) : (
                          <Clock className="h-4 w-4" />
                        )}
                      </div>
                      {index < order.timeline.length - 1 && (
                        <div className={`w-px h-8 ${event.completed ? 'bg-green-600' : 'bg-gray-200'}`}></div>
                      )}
                    </div>
                    <div className="flex-1 pb-4">
                      <p className="font-medium">{event.description}</p>
                      <p className="text-sm text-gray-600">
                        {new Date(event.date).toLocaleDateString('th-TH', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Customer Info */}
          <Card>
            <CardHeader>
              <CardTitle>ข้อมูลลูกค้า</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center">
                  <User className="h-6 w-6" />
                </div>
                <div>
                  <p className="font-medium">{order.customer.name}</p>
                  <p className="text-sm text-gray-600">ลูกค้า</p>
                </div>
              </div>
              
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-gray-400" />
                  <span className="text-sm">{order.customer.email}</span>
                </div>
                {order.customer.phone && (
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-gray-400" />
                    <span className="text-sm">{order.customer.phone}</span>
                  </div>
                )}
              </div>
              
              <Button variant="outline" className="w-full">
                <Eye className="h-4 w-4 mr-2" />
                ดูข้อมูลลูกค้า
              </Button>
            </CardContent>
          </Card>

          {/* Shipping Address */}
          {order.shippingAddress && (
            <Card>
              <CardHeader>
                <CardTitle>ที่อยู่จัดส่ง</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-gray-400 mt-1" />
                  <div className="text-sm">
                    <p className="font-medium">{order.shippingAddress.fullName}</p>
                    <p>{order.shippingAddress.address}</p>
                    <p>{order.shippingAddress.district}, {order.shippingAddress.province}</p>
                    <p>{order.shippingAddress.zipCode}</p>
                  </div>
                </div>
                
                {order.notes && (
                  <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs text-gray-600 mb-1">หมายเหตุ:</p>
                    <p className="text-sm">{order.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Actions */}
          <Card>
            <CardHeader>
              <CardTitle>การจัดการ</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {order.status === 'pending' && (
                <>
                  <Button 
                    className="w-full"
                    onClick={() => handleStatusUpdate('processing')}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    อนุมัติคำสั่งซื้อ
                  </Button>
                  <Button 
                    variant="outline"
                    className="w-full"
                    onClick={() => handleStatusUpdate('cancelled')}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    ยกเลิกคำสั่งซื้อ
                  </Button>
                </>
              )}
              
              {order.status === 'processing' && (
                <Button 
                  className="w-full"
                  onClick={() => handleStatusUpdate('shipped')}
                >
                  <Truck className="h-4 w-4 mr-2" />
                  จัดส่งสินค้า
                </Button>
              )}
              
              {order.status === 'shipped' && (
                <Button 
                  className="w-full"
                  onClick={() => handleStatusUpdate('delivered')}
                >
                  <Package className="h-4 w-4 mr-2" />
                  ยืนยันการส่งมอบ
                </Button>
              )}
              
              <Button variant="outline" className="w-full">
                <FileText className="h-4 w-4 mr-2" />
                เพิ่มหมายเหตุ
              </Button>
              
              <Button variant="outline" className="w-full">
                <RefreshCw className="h-4 w-4 mr-2" />
                คืนเงิน
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
