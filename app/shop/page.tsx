"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ShoppingCart, Heart, Star, Search, Plus } from "lucide-react";
import { PriceDisplay } from "@/components/PriceDisplay";

interface Product {
  id: string;
  name: string;
  title: string;
  description: string;
  shortDescription?: string;
  price: number;
  originalPrice?: number;
  currency: string;
  category: string;
  level: string;
  duration?: number;
  instructorId?: string;
  thumbnail?: string;
  images?: string[];
  isActive: boolean;
  isFeatured: boolean;
  status: string;
  enrollmentCount?: number;
  ratingAverage?: number;
  ratingCount?: number;
  language?: string;
  requirements?: string;
  whatYouLearn?: string;
  createdAt: string;
  updatedAt: string;
}

const getProductImage = (product: Product): string => {
  return product.thumbnail || product.images?.[0] || '/images/placeholder.jpg';
};

// Cart context (Mock implementation)
interface CartItem {
  productId: string;
  product: Product;
  quantity: number;
}

const useCart = () => {
  const [items, setItems] = useState<CartItem[]>([]);

  const addItem = (product: Product, quantity = 1) => {
    setItems(prev => {
      const existingItem = prev.find(item => item.productId === product.id);
      if (existingItem) {
        return prev.map(item =>
          item.productId === product.id
            ? { ...item, quantity: item.quantity + quantity }
            : item
        );
      }
      return [...prev, { productId: product.id, product, quantity }];
    });
  };

  const getTotalItems = () => items.reduce((total, item) => total + item.quantity, 0);

  return { items, addItem, getTotalItems };
};

export default function ShopPage() {
  const cart = useCart();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");

  // Fetch products from API
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/products');
        const data = await response.json();
        
        if (data.success) {
          setProducts(data.products || []);
        } else {
          console.error('Failed to fetch products:', data.error);
        }
      } catch (error) {
        console.error('Error fetching products:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProducts();
  }, []);

  // Filter products (search only)
  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSearch && product.isActive;
  });

  // Use filtered products as display products
  const sortedProducts = filteredProducts;

  const handleAddToCart = (product: Product) => {
    cart.addItem(product);
    // Show success notification
    alert(`ເພີ່ມ "${product.name}" ລົງໃນຕະກ້າແລ້ວ!`);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold text-gray-900">🛒 ຮ້ານຄ້າອອນລາຍ</h1>
            <Link href="/shop/cart">
              <Button variant="outline" size="sm" className="relative">
                <ShoppingCart className="h-5 w-5 mr-2" />
                ຕະກ້າ ({cart.getTotalItems()})
              </Button>
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Loading State */}
        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="text-center">
              <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
              <p className="mt-4 text-gray-600">ກຳລັງໂຫຼດສິນຄ້າ...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Search Only */}
            <div className="mb-8">
              <div className="max-w-md mx-auto">
                {/* Search */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    type="text"
                    placeholder="ຄົ້ນຫາສິນຄ້າ..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>
            </div>

            {/* Results Count */}
            <div className="mb-6">
              <p className="text-gray-600">
                ພົບສິນຄ້າ {sortedProducts.length} ລາຍການ
                {searchTerm && ` ສຳລັບ "${searchTerm}"`}
              </p>
            </div>

            {/* Products Grid */}
            {sortedProducts.length === 0 ? (
              <div className="text-center py-12">
                <div className="text-gray-400 text-6xl mb-4">📦</div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">ບໍ່ພົບສິນຄ້າ</h3>
                <p className="text-gray-600">ລອງປ່ຽນເງື່ອນໄຂການຄົ້ນຫາ</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {sortedProducts.map((product) => (
                  <Card key={product.id} className="group hover:shadow-lg transition-shadow duration-200">
                    <CardHeader className="p-0">
                      <div className="relative aspect-square overflow-hidden rounded-t-lg">
                        <Image
                          src={getProductImage(product)}
                          alt={product.name}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                        <div className="absolute top-2 left-2 flex flex-col gap-1">
                          {product.isFeatured && (
                            <Badge variant="destructive" className="text-xs">
                              ຍອດນິຍົມ
                            </Badge>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="absolute top-2 right-2 bg-white/80 hover:bg-white"
                        >
                          <Heart className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardHeader>

                    <CardContent className="p-4">
                      <CardTitle className="text-lg mb-2 line-clamp-2 group-hover:text-blue-600">
                        <Link href={`/shop/products/${product.id}`}>
                          {product.name}
                        </Link>
                      </CardTitle>
                      <p className="text-gray-600 text-sm mb-3 line-clamp-2">
                        {product.description}
                      </p>

                      {/* Rating */}
                      <div className="flex items-center gap-1 mb-3">
                        <div className="flex items-center">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`h-4 w-4 ${
                                i < Math.floor(product.ratingAverage || 0)
                                  ? 'text-yellow-400 fill-current'
                                  : 'text-gray-300'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="text-sm text-gray-600">
                          {product.ratingAverage || 0} ({product.ratingCount || 0})
                        </span>
                      </div>

                      {/* Price */}
                      <div className="mb-3">
                        <PriceDisplay
                          priceTHB={product.price}
                          className=""
                        />
                      </div>

                      <div className="text-sm text-gray-500 mb-3">
                        ຫຼັກສູດ {product.level} • {product.duration || 0} ຊົ່ວໂມງ
                      </div>
                    </CardContent>

                    <CardFooter className="p-4 pt-0">
                      <Button
                        onClick={() => handleAddToCart(product)}
                        className="w-full"
                        size="sm"
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        ເພີ່ມລົງຕະກ້າ
                      </Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
