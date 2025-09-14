'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { 
  ArrowLeft,
  Save,
  Package,
  Upload,
  X,
  Plus
} from 'lucide-react';
import { PriceDisplay } from "@/components/PriceDisplay";
import { ImageUploadComponent } from "@/components/admin/ImageUpload";

interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  images: string[];
  category: string;
  description: string;
  detailedDescription?: string;
  stock: number;
  status: 'active' | 'inactive' | 'out_of_stock';
  createdAt: string;
  tags?: string[];
  specifications?: { [key: string]: string };
}

export default function EditProductPage() {
  const params = useParams();
  const router = useRouter();
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [newTag, setNewTag] = useState('');
  const [newSpecKey, setNewSpecKey] = useState('');
  const [newSpecValue, setNewSpecValue] = useState('');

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

  useEffect(() => {
    const loadProduct = async () => {
      if (params?.id) {
        setLoading(true);
        const productData = await fetchProductData(params.id as string);
        setProduct(productData);
        setLoading(false);
      }
    };
    
    loadProduct();
  }, [params?.id]);

  const handleSave = async () => {
    if (!product) return;
    
    setSaving(true);
    
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`/api/admin/products/${product.id}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: product.name,
          description: product.description,
          category: product.category,
          price: product.price,
          stock: product.stock,
          images: product.images
        })
      });

      if (response.ok) {
        const updatedProduct = await response.json();
        setProduct(updatedProduct);
        alert('อัปเดตสินค้าเรียบร้อยแล้ว!');
        router.push('/admin/products');
      } else {
        const errorData = await response.json();
        alert('เกิดข้อผิดพาดในการอัปเดตสินค้า: ' + (errorData.error || 'Unknown error'));
      }
    } catch (error) {
      console.error('Error updating product:', error);
      alert('เกิดข้อผิดพาดในการอัปเดตสินค้า');
    } finally {
      setSaving(false);
    }
  };

  const handleInputChange = (field: keyof Product, value: any) => {
    if (!product) return;
    setProduct(prev => prev ? { ...prev, [field]: value } : null);
  };

  const addTag = () => {
    if (!product || !newTag.trim()) return;
    const updatedTags = [...(product.tags || []), newTag.trim()];
    handleInputChange('tags', updatedTags);
    setNewTag('');
  };

  const removeTag = (index: number) => {
    if (!product) return;
    const updatedTags = (product.tags || []).filter((_, i) => i !== index);
    handleInputChange('tags', updatedTags);
  };

  const addSpecification = () => {
    if (!product || !newSpecKey.trim() || !newSpecValue.trim()) return;
    const updatedSpecs = {
      ...(product.specifications || {}),
      [newSpecKey.trim()]: newSpecValue.trim()
    };
    handleInputChange('specifications', updatedSpecs);
    setNewSpecKey('');
    setNewSpecValue('');
  };

  const removeSpecification = (key: string) => {
    if (!product) return;
    const updatedSpecs = { ...(product.specifications || {}) };
    delete updatedSpecs[key];
    handleInputChange('specifications', updatedSpecs);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">ກຳລັງໂຫລດ...</p>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="text-center">
          <Package className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">ບໍ່ພົບສິນຄ້າ</h3>
          <p className="mt-1 text-sm text-gray-500">ສິນຄ້າທີ່ທ່ານຊອກຫາບໍ່ມີໃນລະບົບ</p>
          <div className="mt-6">
            <Link href="/admin/products">
              <Button variant="outline">
                <ArrowLeft className="mr-2 h-4 w-4" />
                ກັບໄປຫນ້າສິນຄ້າ
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <Link href={`/admin/products/${product.id}`}>
                <Button variant="outline" size="sm">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  ກັບຄືນ
                </Button>
              </Link>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">ແກ້ໄຂສິນຄ້າ</h1>
                <p className="text-sm text-gray-500">ແກ້ໄຂຂໍ້ມູນສິນຄ້າ: {product.name}</p>
              </div>
            </div>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  ກຳລັງບັນທຶກ...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  ບັນທຶກການປ່ຽນແປງ
                </>
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle>ຂໍ້ມູນພື້ນຖານ</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="name">ຊື່ສິນຄ້າ</Label>
                  <Input
                    id="name"
                    value={product.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                  />
                </div>
                
                <div>
                  <Label htmlFor="description">ຄຳອະທິບາຍສັ້ນ</Label>
                  <Textarea
                    id="description"
                    value={product.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    rows={3}
                  />
                </div>

                <div>
                  <Label htmlFor="detailedDescription">ຄຳອະທິບາຍລະອຽດ</Label>
                  <Textarea
                    id="detailedDescription"
                    value={product.detailedDescription || ''}
                    onChange={(e) => handleInputChange('detailedDescription', e.target.value)}
                    rows={5}
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="price">ລາຄາ (ກີບ)</Label>
                    <Input
                      id="price"
                      type="number"
                      value={product.price}
                      onChange={(e) => handleInputChange('price', parseInt(e.target.value) || 0)}
                    />
                  </div>
                  
                  <div>
                    <Label htmlFor="stock">ຈຳນວນສິນຄ້າ</Label>
                    <Input
                      id="stock"
                      type="number"
                      value={product.stock}
                      onChange={(e) => handleInputChange('stock', parseInt(e.target.value) || 0)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="category">ປະເພດສິນຄ້າ</Label>
                    <select
                      id="category"
                      value={product.category}
                      onChange={(e) => handleInputChange('category', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="books">ປຶ້ມ</option>
                      <option value="electronics">ເຄື່ອງອີເລັກໂທຣນິກ</option>
                      <option value="office">ເຄື່ອງໃຊ້ຫ້ອງການ</option>
                      <option value="accessories">ອຸປະກອນເສີມ</option>
                    </select>
                  </div>

                  <div>
                    <Label htmlFor="status">ສະຖານະ</Label>
                    <select
                      id="status"
                      value={product.status}
                      onChange={(e) => handleInputChange('status', e.target.value as 'active' | 'inactive' | 'out_of_stock')}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="active">ຂາຍໄດ້</option>
                      <option value="inactive">ບໍ່ເປີດຂາຍ</option>
                      <option value="out_of_stock">ໝົດສິນຄ້າ</option>
                    </select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Tags */}
            <Card>
              <CardHeader>
                <CardTitle>ແທັກ</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex flex-wrap gap-2">
                    {(product.tags || []).map((tag, index) => (
                      <Badge key={index} variant="secondary" className="flex items-center gap-1">
                        {tag}
                        <button
                          onClick={() => removeTag(index)}
                          className="ml-1 hover:text-red-600"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))}
                  </div>
                  
                  <div className="flex gap-2">
                    <Input
                      placeholder="ເພີ່ມແທັກໃໝ່..."
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && addTag()}
                    />
                    <Button onClick={addTag} size="sm">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Specifications */}
            <Card>
              <CardHeader>
                <CardTitle>ຄຸນສົມບັດ</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {product.specifications && Object.entries(product.specifications).map(([key, value]) => (
                    <div key={key} className="flex items-center gap-2 p-2 bg-gray-50 rounded">
                      <span className="font-medium min-w-0 flex-1">{key}:</span>
                      <span className="text-gray-600 min-w-0 flex-1">{value}</span>
                      <button
                        onClick={() => removeSpecification(key)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                  
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <Input
                      placeholder="ຄຸນສົມບັດ..."
                      value={newSpecKey}
                      onChange={(e) => setNewSpecKey(e.target.value)}
                    />
                    <Input
                      placeholder="ຄ່າ..."
                      value={newSpecValue}
                      onChange={(e) => setNewSpecValue(e.target.value)}
                    />
                    <Button onClick={addSpecification} size="sm">
                      <Plus className="h-4 w-4 mr-1" />
                      ເພີ່ມ
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            
            {/* Product Image */}
            <Card>
              <CardHeader>
                <CardTitle>ຮູບພາບສິນຄ້າ</CardTitle>
              </CardHeader>
              <CardContent>
                <ImageUploadComponent 
                  images={product.images || []}
                  onImagesChange={(newImages) => handleInputChange('images', newImages)}
                  maxImages={10}
                />
                
                {/* Main Image Display */}
                <div className="mt-4">
                  <Label className="text-sm font-medium">ຮູບຫຼັກ</Label>
                  <div className="aspect-square bg-gray-100 rounded-lg overflow-hidden mt-2">
                    {product.image && product.image.trim() !== '' ? (
                      <Image
                        src={product.image}
                        alt={product.name}
                        width={300}
                        height={300}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        <Package className="h-16 w-16 text-gray-400" />
                      </div>
                    )}
                  </div>
                  
                  <Input
                    className="mt-2"
                    placeholder="URL ຮູບຫຼັກ"
                    value={product.image || ''}
                    onChange={(e) => handleInputChange('image', e.target.value)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Product Stats */}
            <Card>
              <CardHeader>
                <CardTitle>ສະຖິຕິສິນຄ້າ</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">ສ້າງເມື່ອ:</span>
                    <span className="font-medium">
                      {new Date(product.createdAt).toLocaleDateString('lo-LA')}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
