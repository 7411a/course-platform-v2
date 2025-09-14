'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { 
  ArrowLeft,
  Edit,
  Trash2,
  Star,
  Package,
  TrendingUp,
  Calendar,
  User,
  ShoppingCart,
  Eye,
  Heart,
  Share2,
  MoreVertical,
  AlertCircle,
  CheckCircle2,
  Clock
} from 'lucide-react';
import { PriceDisplay } from "@/components/PriceDisplay";

interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  category: string;
  description: string;
  stock: number;
  status: 'active' | 'inactive' | 'out_of_stock';
  rating: number;
  sales: number;
  createdAt: string;
}

interface ProductStats {
  views: number;
  likes: number;
  shares: number;
  cartAdds: number;
  purchases: number;
  conversionRate: number;
}

interface Review {
  id: string;
  user: string;
  rating: number;
  comment: string;
  date: string;
  verified: boolean;
}

// Fetch product data from API
const fetchProductData = async (productId: string): Promise<Product | null> => {
  try {
    const token = localStorage.getItem('token');
    const response = await fetch(`/api/admin/products/${productId}`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch product');
    }

    const product = await response.json();
    return product;
  } catch (error) {
    console.error('Error fetching product:', error);
    return null;
  }
};

const generateStats = (): ProductStats => ({
  views: 5430,
  likes: 234,
  shares: 45,
  cartAdds: 156,
  purchases: 89,
  conversionRate: 4.2
});

const generateReviews = (): Review[] => [
  {
    id: '1',
    user: 'ທ່ານ ສົມພອນ',
    rating: 5,
    comment: 'สินค้าดีมาก คุณภาพเยี่ยม จัดส่งรวดเร็ว ประทับใจ',
    date: '2024-01-15',
    verified: true
  },
  {
    id: '2',
    user: 'ນາງ ມານີ',
    rating: 4,
    comment: 'โอเค ใช้งานได้ดี แต่ราคาอาจจะแพงไปนิด',
    date: '2024-01-10',
    verified: true
  },
  {
    id: '3',
    user: 'ທ່ານ ວິໄລ',
    rating: 5,
    comment: 'สินค้าตรงตามคำอธิบาย แนะนำเลย!',
    date: '2024-01-08',
    verified: false
  }
];

export default function AdminProductDetailPage() {
  const params = useParams();
  const router = useRouter();
  const productId = params.id as string;
  
  const [product, setProduct] = useState<Product | null>(null);
  const [stats, setStats] = useState<ProductStats>(generateStats());
  const [reviews, setReviews] = useState<Review[]>(generateReviews());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadProduct = async () => {
      if (productId) {
        setLoading(true);
        const productData = await fetchProductData(productId);
        setProduct(productData);
        setLoading(false);
      }
    };
    
    loadProduct();
  }, [productId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p>กำลังโหลด...</p>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Package className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold mb-2">ไม่พบสินค้า</h1>
          <p className="text-gray-600 mb-4">ไม่พบสินค้าที่คุณต้องการ</p>
          <Link href="/admin/products">
            <Button>กลับไปหน้ารายการสินค้า</Button>
          </Link>
        </div>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800';
      case 'inactive': return 'bg-gray-100 text-gray-800';
      case 'out_of_stock': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active': return <CheckCircle2 className="h-4 w-4" />;
      case 'inactive': return <Clock className="h-4 w-4" />;
      case 'out_of_stock': return <AlertCircle className="h-4 w-4" />;
      default: return <Clock className="h-4 w-4" />;
    }
  };

  const handleDeleteProduct = () => {
    if (confirm('คุณแน่ใจหรือไม่ที่จะลบสินค้านี้? การกระทำนี้ไม่สามารถกู้คืนได้')) {
      // Delete product
      alert('ลบสินค้าเรียบร้อยแล้ว');
      router.push('/admin/products');
    }
  };

  const toggleProductStatus = () => {
    const newStatus = product.status === 'active' ? 'inactive' : 'active';
    setProduct({ ...product, status: newStatus });
    alert(`เปลี่ยนสถานะเป็น ${newStatus === 'active' ? 'พร้อมขาย' : 'ปิดขาย'} แล้ว`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/products">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              กลับ
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">📋 รายละเอียดสินค้า</h1>
            <p className="text-gray-600 mt-1">ID: {product.id}</p>
          </div>
        </div>
        
        <div className="flex gap-3">
          <Link href={`/admin/products/${product.id}/edit`}>
            <Button variant="outline">
              <Edit className="h-4 w-4 mr-2" />
              แก้ไข
            </Button>
          </Link>
          <Button
            variant="outline"
            onClick={toggleProductStatus}
          >
            {product.status === 'active' ? (
              <>
                <Clock className="h-4 w-4 mr-2" />
                ปิดขาย
              </>
            ) : (
              <>
                <CheckCircle2 className="h-4 w-4 mr-2" />
                เปิดขาย
              </>
            )}
          </Button>
          <Button
            variant="destructive"
            onClick={handleDeleteProduct}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            ลบ
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Product Info */}
          <Card>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Image */}
                <div>
                  <div className="relative w-full h-80 mb-4">
                    <Image
                      src={product.image}
                      alt={product.name}
                      fill
                      className="object-cover rounded-lg"
                      sizes="(max-width: 768px) 100vw, 50vw"
                    />
                  </div>
                </div>

                {/* Details */}
                <div className="space-y-4">
                  <div>
                    <h2 className="text-2xl font-bold mb-2">{product.name}</h2>
                    <Badge className={`${getStatusColor(product.status)} flex items-center gap-1 w-fit`}>
                      {getStatusIcon(product.status)}
                      {product.status === 'active' ? 'พร้อมขาย' : 
                       product.status === 'inactive' ? 'ปิดขาย' : 'สินค้าหมด'}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600">หมวดหมู่</p>
                      <Badge variant="secondary">{product.category}</Badge>
                    </div>
                    <div>
                      <p className="text-gray-600">ราคา</p>
                      <div className="text-xl font-bold">
                        <PriceDisplay priceTHB={product.price} />
                      </div>
                    </div>
                    <div>
                      <p className="text-gray-600">สต็อก</p>
                      <p className={`font-medium ${product.stock < 20 ? 'text-red-600' : 'text-green-600'}`}>
                        {product.stock} ชิ้น
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-600">ยอดขาย</p>
                      <p className="font-medium">{product.sales} ครั้ง</p>
                    </div>
                    <div>
                      <p className="text-gray-600">คะแนน</p>
                      <div className="flex items-center gap-1">
                        <Star className="h-4 w-4 text-yellow-400 fill-current" />
                        <span className="font-medium">{product.rating.toFixed(1)}</span>
                      </div>
                    </div>
                    <div>
                      <p className="text-gray-600">วันที่เพิ่ม</p>
                      <p className="font-medium">
                        {new Date(product.createdAt).toLocaleDateString('th-TH')}
                      </p>
                    </div>
                  </div>

                  <Separator />

                  <div>
                    <h3 className="font-medium mb-2">คำอธิบายสินค้า</h3>
                    <p className="text-gray-600 leading-relaxed">{product.description}</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Performance Stats */}
          <Card>
            <CardHeader>
              <CardTitle>สถิติการขาย</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <Eye className="h-8 w-8 text-blue-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold">{stats.views.toLocaleString()}</p>
                  <p className="text-sm text-gray-600">ครั้งที่ดู</p>
                </div>
                
                <div className="text-center p-4 bg-red-50 rounded-lg">
                  <Heart className="h-8 w-8 text-red-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold">{stats.likes}</p>
                  <p className="text-sm text-gray-600">ถูกใจ</p>
                </div>
                
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <Share2 className="h-8 w-8 text-green-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold">{stats.shares}</p>
                  <p className="text-sm text-gray-600">แชร์</p>
                </div>
                
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <ShoppingCart className="h-8 w-8 text-orange-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold">{stats.cartAdds}</p>
                  <p className="text-sm text-gray-600">ใส่ตะกร้า</p>
                </div>
                
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <TrendingUp className="h-8 w-8 text-purple-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold">{stats.purchases}</p>
                  <p className="text-sm text-gray-600">ซื้อแล้ว</p>
                </div>
                
                <div className="text-center p-4 bg-indigo-50 rounded-lg">
                  <Package className="h-8 w-8 text-indigo-600 mx-auto mb-2" />
                  <p className="text-2xl font-bold">{stats.conversionRate.toFixed(1)}%</p>
                  <p className="text-sm text-gray-600">อัตราแปลง</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Reviews */}
          <Card>
            <CardHeader>
              <CardTitle>รีวิวล่าสุด ({reviews.length})</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {reviews.map((review) => (
                  <div key={review.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                          <User className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="font-medium">{review.user}</p>
                          {review.verified && (
                            <Badge variant="secondary" className="text-xs">
                              ซื้อแล้ว
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        {[...Array(5)].map((_, i) => (
                          <Star 
                            key={i} 
                            className={`h-4 w-4 ${i < review.rating ? 'text-yellow-400 fill-current' : 'text-gray-300'}`} 
                          />
                        ))}
                      </div>
                    </div>
                    <p className="text-gray-600 mb-2">{review.comment}</p>
                    <p className="text-xs text-gray-500">
                      {new Date(review.date).toLocaleDateString('th-TH')}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>การจัดการด่วน</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Link href={`/shop/products/${product.id}`} target="_blank">
                <Button variant="outline" className="w-full justify-start">
                  <Eye className="h-4 w-4 mr-2" />
                  ดูในหน้าเว็บ
                </Button>
              </Link>
              
              <Link href={`/admin/products/${product.id}/edit`}>
                <Button variant="outline" className="w-full justify-start">
                  <Edit className="h-4 w-4 mr-2" />
                  แก้ไขสินค้า
                </Button>
              </Link>
              
              <Button 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => alert('ฟีเจอร์นี้อยู่ระหว่างพัฒนา')}
              >
                <Package className="h-4 w-4 mr-2" />
                จัดการสต็อก
              </Button>
              
              <Button 
                variant="outline" 
                className="w-full justify-start"
                onClick={() => alert('ฟีเจอร์นี้อยู่ระหว่างพัฒนา')}
              >
                <TrendingUp className="h-4 w-4 mr-2" />
                ดูรายงานขาย
              </Button>
            </CardContent>
          </Card>

          {/* Stock Alert */}
          {product.stock < 20 && (
            <Card className="border-orange-200 bg-orange-50">
              <CardContent className="p-4">
                <div className="flex items-center gap-2 text-orange-800">
                  <AlertCircle className="h-5 w-5" />
                  <div>
                    <p className="font-medium">สต็อกเหลือน้อย!</p>
                    <p className="text-sm">เหลือสินค้าเพียง {product.stock} ชิ้น</p>
                  </div>
                </div>
                <Button 
                  size="sm" 
                  className="w-full mt-3"
                  onClick={() => alert('ฟีเจอร์นี้อยู่ระหว่างพัฒนา')}
                >
                  เติมสต็อก
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Sales Summary */}
          <Card>
            <CardHeader>
              <CardTitle>สรุปยอดขาย</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">ยอดขายรวม</span>
                <span className="font-medium">{product.sales} ครั้ง</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">รายได้รวม</span>
                <div className="font-medium">
                  <PriceDisplay priceTHB={product.sales * product.price} />
                </div>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">คะแนนเฉลี่ย</span>
                <div className="flex items-center gap-1">
                  <Star className="h-4 w-4 text-yellow-400 fill-current" />
                  <span className="font-medium">{product.rating.toFixed(1)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
