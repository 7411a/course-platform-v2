'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { 
  Plus,
  Search,
  Filter,
  Edit,
  Trash2,
  Eye,
  Package,
  DollarSign,
  AlertCircle,
  CheckCircle2,
  Clock,
  MoreVertical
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
  createdAt: string;
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [sortBy, setSortBy] = useState<string>('name');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('list');
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<{message: string, type: 'success' | 'error'} | null>(null);

  // Show notification
  const showNotification = (message: string, type: 'success' | 'error' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  // Load products from API
  useEffect(() => {
    const loadProducts = async () => {
      try {
        // Get admin token for authentication
        const token = localStorage.getItem('token') || 'admin-jwt-token-default';
        
        const response = await fetch('/api/admin/products', {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (response.ok) {
          const data = await response.json();
          console.log('Admin products loaded:', data); // Debug log
          
          const productsWithStatus = (data.products || []).map((product: any) => ({
            ...product,
            status: product.status === 'ACTIVE' ? 'active' : 'inactive',
            image: product.images && product.images.length > 0 ? product.images[0] : '/placeholder-product.jpg'
          }));
          setProducts(productsWithStatus);
          setFilteredProducts(productsWithStatus);
        } else {
          console.error('Failed to fetch products:', response.status, response.statusText);
        }
      } catch (error) {
        console.error('Failed to load products:', error);
      } finally {
        setLoading(false);
      }
    };

    loadProducts();
  }, []);

  // Get unique categories
  const categories = Array.from(new Set(products.map(p => p.category)));

  // Stats
  const stats = {
    total: products.length,
    active: products.filter(p => p.status === 'active').length,
    inactive: products.filter(p => p.status === 'inactive').length,
    outOfStock: products.filter(p => p.stock === 0).length,
    totalValue: products.reduce((sum, p) => sum + (p.price * p.stock), 0)
  };

  // Filter and search products
  useEffect(() => {
    let filtered = products;

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        product.category.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Category filter
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(product => product.category === selectedCategory);
    }

    // Status filter
    if (selectedStatus !== 'all') {
      filtered = filtered.filter(product => product.status === selectedStatus);
    }

    // Sort
    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'price':
          return b.price - a.price;
        case 'stock':
          return b.stock - a.stock;
        case 'created':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        default:
          return 0;
      }
    });

    setFilteredProducts(filtered);
  }, [products, searchTerm, selectedCategory, selectedStatus, sortBy]);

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

  const handleDeleteProduct = async (productId: string) => {
    if (confirm('ທ່ານແນ່ໃຈບໍ່ວ່າຈະລົບສິນຄ້ານີ້? ການກະທຳນີ້ບໍ່ສາມາດຍົກເລີກໄດ້.')) {
      try {
        const token = localStorage.getItem('token') || 'admin-jwt-token-default';
        
        const response = await fetch(`/api/admin/products/${productId}`, {
          method: 'DELETE',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        
        if (response.ok) {
          const result = await response.json();
          console.log('Product deleted:', result);
          
          // Remove product from local state
          setProducts(products.filter(p => p.id !== productId));
          
          // Show success message
          showNotification(result.message || 'ລົບສິນຄ້າເຮັດສຳເລັດແລ້ວ', 'success');
        } else {
          const error = await response.json();
          console.error('Failed to delete product:', error);
          showNotification(error.error || 'ບໍ່ສາມາດລົບສິນຄ້າໄດ້', 'error');
        }
      } catch (error) {
        console.error('Error deleting product:', error);
        showNotification('ເກີດຂໍ້ຜິດພາດໃນການລົບສິນຄ້າ', 'error');
      }
    }
  };

  const toggleProductStatus = async (productId: string) => {
    try {
      const token = localStorage.getItem('token') || 'admin-jwt-token-default';
      const product = products.find(p => p.id === productId);
      const newStatus = product?.status === 'active' ? 'inactive' : 'active';
      
      const response = await fetch(`/api/admin/products/${productId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          is_active: newStatus === 'active'
        })
      });
      
      if (response.ok) {
        // Update local state
        setProducts(products.map(p => 
          p.id === productId 
            ? { ...p, status: newStatus }
            : p
        ));
        console.log('Product status updated successfully');
        showNotification('ອັບເດດສະຖານະສິນຄ້າເຮັດສຳເລັດແລ້ວ', 'success');
      } else {
        const error = await response.json();
        console.error('Failed to update product status:', error);
        showNotification('ບໍ່ສາມາດອັບເດດສະຖານະສິນຄ້າໄດ້', 'error');
      }
    } catch (error) {
      console.error('Error updating product status:', error);
      showNotification('ເກີດຂໍ້ຜິດພາດໃນການອັບເດດສະຖານະ', 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Notification */}
      {notification && (
        <div className={`fixed top-4 right-4 z-50 p-4 rounded-lg shadow-lg ${
          notification.type === 'success' 
            ? 'bg-green-100 text-green-800 border border-green-200' 
            : 'bg-red-100 text-red-800 border border-red-200'
        }`}>
          <div className="flex items-center gap-2">
            {notification.type === 'success' ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : (
              <AlertCircle className="h-5 w-5" />
            )}
            {notification.message}
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">📦 ຈັດການສິນຄ້າ</h1>
          <p className="text-gray-600 mt-1">ຈັດການສິນຄ້າທັງໝົດໃນລະບົບ</p>
        </div>
        <Link href="/admin/products/create">
          <Button className="flex items-center gap-2">
            <Plus className="h-4 w-4" />
            ເພີ່ມສິນຄ້າໃໝ່
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">ສິນຄ້າທັງໝົດ</p>
                <p className="text-2xl font-bold" suppressHydrationWarning>{stats.total}</p>
              </div>
              <Package className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">ສິນຄ້າພ້ອມຂາຍ</p>
                <p className="text-2xl font-bold text-green-600" suppressHydrationWarning>{stats.active}</p>
              </div>
              <CheckCircle2 className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">ສິນຄ້າໝົດ</p>
                <p className="text-2xl font-bold text-red-600" suppressHydrationWarning>{stats.outOfStock}</p>
              </div>
              <AlertCircle className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">ສິນຄ້າປິດຂາຍ</p>
                <p className="text-2xl font-bold text-gray-600" suppressHydrationWarning>{stats.inactive}</p>
              </div>
              <Clock className="h-8 w-8 text-gray-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">ມູນຄ່າລວມ</p>
                <div className="text-lg font-bold">
                  <PriceDisplay priceTHB={stats.totalValue} />
                </div>
              </div>
              <DollarSign className="h-8 w-8 text-green-600" />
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
                placeholder="ຄົ້ນຫາສິນຄ້າ..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Category Filter */}
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">ທຸກໝວດໝູ່</option>
              {categories.map(category => (
                <option key={category} value={category}>{category}</option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">ທຸກສະຖານະ</option>
              <option value="active">ພ້ອມຂາຍ</option>
              <option value="inactive">ປິດຂາຍ</option>
              <option value="out_of_stock">ສິນຄ້າໝົດ</option>
            </select>

            {/* Sort */}
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="name">ຈັດຮຽງຕາມຊື່</option>
              <option value="price">ຈັດຮຽງຕາມລາຄາ</option>
              <option value="stock">ຈັດຮຽງຕາມສະຕ໋ອກ</option>
              <option value="created">ຈັດຮຽງຕາມວັນທີ່ເພີ່ມ</option>
            </select>

            {/* View Mode */}
            <div className="flex gap-2">
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('list')}
                className="flex-1"
              >
                ລາຍການ
              </Button>
              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('grid')}
                className="flex-1"
              >
                ຕາຕະລາງ
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Products Table/Grid */}
      <Card>
        <CardHeader>
          <CardTitle>ສິນຄ້າທັງໝົດ ({filteredProducts.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {viewMode === 'list' ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left p-3">ສິນຄ້າ</th>
                    <th className="text-left p-3">ໝວດໝູ່</th>
                    <th className="text-left p-3">ລາຄາ</th>
                    <th className="text-left p-3">ສະຕ໋ອກ</th>
                    <th className="text-left p-3">ສະຖານະ</th>
                    <th className="text-left p-3">ການຈັດການ</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => (
                    <tr key={product.id} className="border-b hover:bg-gray-50">
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          <div className="relative w-12 h-12 flex-shrink-0">
                            {product.image && product.image.trim() !== '' ? (
                              <Image
                                src={product.image}
                                alt={product.name}
                                fill
                                className="object-cover rounded-lg"
                                sizes="48px"
                              />
                            ) : (
                              <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center">
                                <Package className="w-6 h-6 text-gray-400" />
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-medium line-clamp-1">{product.name}</p>
                            <p className="text-sm text-gray-600">ID: {product.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3">
                        <Badge variant="secondary">{product.category}</Badge>
                      </td>
                      <td className="p-3">
                        <PriceDisplay priceTHB={product.price} className="font-medium" />
                      </td>
                      <td className="p-3">
                        <span className={`font-medium ${product.stock < 20 ? 'text-red-600' : 'text-green-600'}`}>
                          {product.stock}
                        </span>
                      </td>
                      <td className="p-3">
                        <Badge className={`${getStatusColor(product.status)} flex items-center gap-1`}>
                          {getStatusIcon(product.status)}
                          {product.status === 'active' ? 'ພ້ອມຂາຍ' : 
                           product.status === 'inactive' ? 'ປິດຂາຍ' : 'ສິນຄ້າໝົດ'}
                        </Badge>
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <Link href={`/admin/products/${product.id}`}>
                            <Button size="sm" variant="ghost">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Link href={`/admin/products/${product.id}/edit`}>
                            <Button size="sm" variant="ghost">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Button 
                            size="sm" 
                            variant="ghost"
                            onClick={() => toggleProductStatus(product.id)}
                          >
                            {product.status === 'active' ? (
                              <Clock className="h-4 w-4 text-orange-600" />
                            ) : (
                              <CheckCircle2 className="h-4 w-4 text-green-600" />
                            )}
                          </Button>
                          <Button 
                            size="sm" 
                            variant="ghost"
                            onClick={() => handleDeleteProduct(product.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredProducts.map((product) => (
                <Card key={product.id} className="hover:shadow-lg transition-shadow">
                  <CardContent className="p-4">
                    <div className="relative w-full h-48 mb-3">
                      {product.image && product.image.trim() !== '' ? (
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          className="object-cover rounded-lg"
                          sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        />
                      ) : (
                        <div className="w-full h-48 bg-gray-200 rounded-lg flex items-center justify-center">
                          <Package className="w-12 h-12 text-gray-400" />
                        </div>
                      )}
                      <Badge className={`absolute top-2 right-2 ${getStatusColor(product.status)}`}>
                        {getStatusIcon(product.status)}
                      </Badge>
                    </div>
                    
                    <h3 className="font-medium mb-2 line-clamp-2">{product.name}</h3>
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-600">ລາຄາ:</span>
                        <PriceDisplay priceTHB={product.price} className="font-medium" />
                      </div>
                      
                      <div className="flex justify-between">
                        <span className="text-gray-600">ສະຕ໋ອກ:</span>
                        <span className={product.stock < 20 ? 'text-red-600 font-medium' : 'text-green-600'}>
                          {product.stock}
                        </span>
                      </div>
                      
                    </div>
                    
                    <div className="flex gap-2 mt-4">
                      <Link href={`/admin/products/${product.id}`} className="flex-1">
                        <Button size="sm" variant="outline" className="w-full">
                          <Eye className="h-4 w-4 mr-1" />
                          ເບິ່ງ
                        </Button>
                      </Link>
                      <Link href={`/admin/products/${product.id}/edit`} className="flex-1">
                        <Button size="sm" className="w-full">
                          <Edit className="h-4 w-4 mr-1" />
                          ແກ້ໄຂ
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {filteredProducts.length === 0 && (
            <div className="text-center py-12">
              <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">ບໍ່ພົບສິນຄ້າ</h3>
              <p className="text-gray-600 mb-4">ບໍ່ມີສິນຄ້າທີ່ຕົງກັບເງື່ອນໄຂການຄົ້ນຫາ</p>
              <Button onClick={() => {
                setSearchTerm('');
                setSelectedCategory('all');
                setSelectedStatus('all');
              }}>
                ຣີເຊັດຕົວກອງ
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
