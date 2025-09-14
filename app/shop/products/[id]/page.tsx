"use client";

import { useState, useEffect, useCallback } from "react";
import { useParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import LoginRequiredPopup from "@/components/ui/LoginRequiredPopup";
import { 
  ShoppingCart, 
  Heart, 
  Star, 
  ArrowLeft, 
  Truck, 
  Share,
  Plus,
  Minus,
  User
} from "lucide-react";
import { useCurrency } from "@/contexts/CurrencyContext";
import { formatFromTHB } from "@/lib/currency";

interface Product {
  id: string;
  name: string;
  description: string;
  images: string[];
  price: number;
  comparePrice?: number;
  stock: number;
  sku: string;
  category: string;
  tags: string[];
  weight?: number;
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
  status: string;
  featured: boolean;
  vendor?: {
    id: string;
    name: string;
    avatar?: string;
  };
  reviews: {
    id: string;
    rating: number;
    comment: string;
    createdAt: string;
    user: {
      name: string;
    };
  }[];
  averageRating: number;
  reviewCount: number;
}

export default function ProductDetailPage() {
  const { currency, exchangeRate } = useCurrency();
  const params = useParams();
  const productId = params.id as string;
  
  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [showLoginPopup, setShowLoginPopup] = useState(false);

  const fetchProduct = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/products/${productId}`);
      const data = await response.json();
      
      if (response.ok) {
        setProduct(data.product);
      } else {
        console.error("Error fetching product:", data.error);
      }
    } catch (error) {
      console.error("Error fetching product:", error);
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    if (productId) {
      fetchProduct();
    }
  }, [productId, fetchProduct]);

  // Force rerender on currency change events from header
  useEffect(() => {
    const handler = () => setQuantity(q => q); // touch state to rerender
    if (typeof window !== 'undefined') window.addEventListener('currencyChange', handler);
    return () => { if (typeof window !== 'undefined') window.removeEventListener('currencyChange', handler); };
  }, [currency]);

  const addToCart = async () => {
    try {
      setAddingToCart(true);
      
      const token = localStorage.getItem('token');
      
      if (!token) {
        console.log('No token found, showing login popup');
        setShowLoginPopup(true);
        setAddingToCart(false);
        return;
      }

      console.log('Adding to cart:', { 
        productId, 
        quantity, 
        token: token ? 'exists' : 'missing',
        tokenPreview: token?.substring(0, 20) + '...'
      });

      const response = await fetch("/api/cart", {
        method: "POST",
        headers: { 
          "Content-Type": "application/json",
          "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({ productId, quantity }),
      });

      console.log('Add to cart response:', {
        status: response.status,
        statusText: response.statusText,
        ok: response.ok
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Add to cart success:', result);
        alert("ເພີ່ມສິນຄ້າໃນຕະກຮ້າສຳເລັດແລ້ວ! \n\nກະລຸນາໄປກວດເບິ່ງທີ່ຫນ້າຕະກຮ້າ");
      } else {
        const errorData = await response.json();
        console.error('Add to cart error:', errorData);
        alert(errorData.error || "ເກີດຂໍ້ຜິດພາດ");
      }
    } catch (error) {
      console.error("Error adding to cart:", error);
      alert("ເກີດຂໍ້ຜິດພາດໃນການເພີ່ມສິນຄ້າ");
    } finally {
      setAddingToCart(false);
    }
  };

  const formatPrice = (priceTHB: number) => formatFromTHB(priceTHB, currency, { exchangeRate });

  const calculateDiscount = (price: number, comparePrice?: number) => {
    if (!comparePrice || comparePrice <= price) return 0;
    return Math.round(((comparePrice - price) / comparePrice) * 100);
  };

  const renderStars = (rating: number) => {
    return [...Array(5)].map((_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${
          i < Math.floor(rating) 
            ? "text-yellow-400 fill-current" 
            : "text-gray-300"
        }`}
      />
    ));
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-gray-200 rounded w-1/4 mb-8"></div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
              <div className="space-y-3">
                <div className="w-full max-w-sm sm:max-w-md lg:max-w-lg mx-auto aspect-square bg-gray-200 rounded-lg"></div>
                <div className="flex gap-1 sm:gap-2 justify-center px-2">
                  {[...Array(4)].map((_, i) => (
                    <div key={i} className="w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16 bg-gray-200 rounded"></div>
                  ))}
                </div>
              </div>
              <div className="space-y-6">
                <div className="h-8 bg-gray-200 rounded w-3/4"></div>
                <div className="h-6 bg-gray-200 rounded w-1/2"></div>
                <div className="h-12 bg-gray-200 rounded w-1/3"></div>
                <div className="h-10 bg-gray-200 rounded"></div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🔍</div>
          <h2 className="text-2xl font-semibold text-gray-900 mb-2">
            ບໍ່ພົບສິນຄ້າທີ່ຕ້ອງການ
          </h2>
          <p className="text-gray-600 mb-6">
            ສິນຄ້າທີ່ທ່ານຊອກຫາອາດຖືກລຶບຫຼືບໍ່ມີຢູ່
          </p>
          <Link href="/shop">
            <Button>ກັບໄປໜ້າຮ້ານຄ້າ</Button>
          </Link>
        </div>
      </div>
    );
  }

  const discount = calculateDiscount(product.price, product.comparePrice);

  const images = Array.isArray(product.images) ? product.images : [];
  const tags = Array.isArray(product.tags) ? product.tags : [];

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-gray-600 mb-6">
          <Link href="/shop" className="hover:text-blue-600">
            ຮ້ານຄ້າ
          </Link>
          <span>/</span>
          <span className="capitalize">{product.category}</span>
          <span>/</span>
          <span className="text-gray-900">{product.name}</span>
        </div>

        {/* Back Button */}
        <Link href="/shop">
          <Button variant="outline" className="mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" />
            ກັບໄປໜ້າຮ້ານຄ້າ
          </Button>
        </Link>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8 mb-12">
          {/* Product Images - ปรับขนาดให้เหมาะกับมือถือ */}
          <div className="space-y-3">
            {/* Main Image - ขนาดเล็กลงสำหรับมือถือ */}
            <div className="relative w-full max-w-sm sm:max-w-md lg:max-w-lg mx-auto aspect-square rounded-lg overflow-hidden bg-white shadow-sm">
              <Image
                src={images[selectedImageIndex] || "/placeholder-product.jpg"}
                alt={product.name}
                fill
                className="object-cover"
                sizes="(max-width: 480px) 320px, (max-width: 768px) 384px, (max-width: 1024px) 448px, 512px"
                priority
              />
              {product.featured && (
                <Badge className="absolute top-2 left-2 text-xs bg-yellow-500">
                  ແນະນຳ
                </Badge>
              )}
              {discount > 0 && (
                <Badge className="absolute top-2 right-2 text-xs bg-red-500">
                  -{discount}%
                </Badge>
              )}
            </div>

            {/* Thumbnail Images - ขนาดเล็กลงและเรียงให้เหมาะกับมือถือ */}
            {images.length > 1 && (
              <div className="flex gap-1 sm:gap-2 overflow-x-auto justify-center px-2 pb-2">
                {images.map((image, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImageIndex(index)}
                    className={`flex-shrink-0 w-10 h-10 sm:w-12 sm:h-12 md:w-16 md:h-16 rounded-md overflow-hidden border-2 transition-colors ${
                      selectedImageIndex === index 
                        ? "border-blue-500" 
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <Image
                      src={image}
                      alt={`${product.name} ${index + 1}`}
                      width={64}
                      height={64}
                      className="object-cover w-full h-full"
                      sizes="(max-width: 640px) 40px, (max-width: 768px) 48px, 64px"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="space-y-4 lg:space-y-6">
            {/* Title and Rating */}
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">
                {product.name}
              </h1>
              
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                <div className="flex items-center gap-1">
                  {renderStars(product.averageRating)}
                  <span className="text-sm text-gray-600 ml-1">
                    ({product.reviewCount} ຄຳຮິວ)
                  </span>
                </div>
                
                <span className="text-sm text-gray-500">
                  SKU: {product.sku}
                </span>
              </div>
            </div>

            {/* Price */}
            <div className="space-y-2">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                <span className="text-2xl sm:text-3xl font-bold text-blue-600">
                  {formatPrice(product.price)}
                </span>
                
                {product.comparePrice && product.comparePrice > product.price && (
                  <span className="text-lg text-gray-500 line-through">
                    {formatPrice(product.comparePrice)}
                  </span>
                )}
              </div>
              
              {discount > 0 && (
                <div className="text-green-600 font-medium text-sm sm:text-base">
                  ປະຫຍັດ {formatPrice(product.comparePrice! - product.price)} ({discount}%)
                </div>
              )}
            </div>

            {/* Stock Status */}
            <div className="flex items-center gap-2">
              {product.stock > 0 ? (
                <>
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                  <span className="text-green-600 font-medium">
                    ມີສິນຄ້າ {product.stock > 10 ? "ຫຼາຍກວ່າ 10" : product.stock} ຊິ້ນ
                  </span>
                </>
              ) : (
                <>
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                  <span className="text-red-600 font-medium">ສິນຄ້າໝົດ</span>
                </>
              )}
            </div>

            {/* Tags */}
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <Badge key={tag} variant="secondary">
                  {tag}
                </Badge>
              ))}
            </div>

            {/* Quantity Selector */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4">
                <label className="text-sm font-medium text-gray-700">
                  ຈຳນວນ:
                </label>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setQuantity(Math.max(1, quantity - 1))}
                    disabled={quantity <= 1}
                    className="w-12 h-12 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50 disabled:opacity-50 touch-manipulation"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  
                  <span className="text-lg font-medium min-w-[3rem] text-center">
                    {quantity}
                  </span>
                  
                  <button
                    onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                    disabled={quantity >= product.stock}
                    className="w-12 h-12 rounded-full border border-gray-300 flex items-center justify-center hover:bg-gray-50 disabled:opacity-50 touch-manipulation"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="text-sm text-gray-600">
                ລວມ: {formatPrice(product.price * quantity)}
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-3">
              <div className="flex flex-col sm:flex-row gap-3">
                <Button
                  onClick={addToCart}
                  disabled={product.stock === 0 || addingToCart}
                  className="flex-1 min-h-[48px] touch-manipulation"
                  size="lg"
                >
                  <ShoppingCart className="w-5 h-5 mr-2" />
                  {addingToCart ? "ກຳລັງເພີ່ມ..." : "ເພີ່ມລົງກະຕ່າ"}
                </Button>
                
                <div className="flex gap-3 sm:gap-2">
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={() => setIsFavorite(!isFavorite)}
                    className={`min-h-[48px] touch-manipulation ${isFavorite ? "text-red-500 border-red-200" : ""}`}
                  >
                    <Heart className={`w-5 h-5 ${isFavorite ? "fill-current" : ""}`} />
                  </Button>
                  
                  <Button variant="outline" size="lg" className="min-h-[48px] touch-manipulation">
                    <Share className="w-5 h-5" />
                  </Button>
                </div>
              </div>

              <Button variant="outline" className="w-full min-h-[48px] touch-manipulation" disabled={product.stock === 0}>
                ຊື້ທັນທີ
              </Button>
            </div>

            {/* Features */}
            <div className="grid grid-cols-1 gap-4 pt-6 border-t">
              <div className="flex items-center gap-3">
                <Truck className="w-5 h-5 text-blue-600 flex-shrink-0" />
                <div className="text-sm">
                  <div className="font-medium">ຈັດສົ່ງຟຣີ</div>
                  <div className="text-gray-600">ສັ່ງຊື້ຄົບ 1,000 ບາດ</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Product Details Tabs */}
        <Tabs defaultValue="description" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 sm:grid-cols-4 h-auto">
            <TabsTrigger value="description" className="text-xs sm:text-sm px-2 py-3">ລາຍລະອຽດ</TabsTrigger>
            <TabsTrigger value="specifications" className="text-xs sm:text-sm px-2 py-3">ສະເປັກ</TabsTrigger>
            <TabsTrigger value="reviews" className="text-xs sm:text-sm px-2 py-3">ຣີວິວ ({product.reviewCount})</TabsTrigger>
            <TabsTrigger value="shipping" className="text-xs sm:text-sm px-2 py-3">ການຈັດສົ່ງ</TabsTrigger>
          </TabsList>

          <TabsContent value="description" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>ລາຍລະອຽດສິນຄ້າ</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-700 leading-relaxed whitespace-pre-line">
                  {product.description}
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="specifications" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>ຂໍ້ມູນຈຳເພາະ</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <div className="flex justify-between py-2 border-b">
                      <span className="font-medium">ໝວດໝູ່:</span>
                      <span className="capitalize">{product.category}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="font-medium">ລະຫັດສິນຄ້າ:</span>
                      <span>{product.sku}</span>
                    </div>
                    {product.weight && (
                      <div className="flex justify-between py-2 border-b">
                        <span className="font-medium">ນ້ຳໜັກ:</span>
                        <span>{product.weight} ກກ.</span>
                      </div>
                    )}
                  </div>
                  
                  {product.dimensions && (
                    <div className="space-y-3">
                      <div className="flex justify-between py-2 border-b">
                        <span className="font-medium">ຂະໜາດ (ຍາວ):</span>
                        <span>{product.dimensions.length} ຊມ.</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="font-medium">ຂະໜາດ (ກວ້າງ):</span>
                        <span>{product.dimensions.width} ຊມ.</span>
                      </div>
                      <div className="flex justify-between py-2 border-b">
                        <span className="font-medium">ຂະໜາດ (ສູງ):</span>
                        <span>{product.dimensions.height} ຊມ.</span>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="reviews" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>ຣີວິວຈາກລູກຄ້າ</CardTitle>
                <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                  <div className="flex items-center gap-2">
                    <div className="flex">
                      {renderStars(product.averageRating)}
                    </div>
                    <span className="text-lg font-semibold">
                      {product.averageRating.toFixed(1)}
                    </span>
                    <span className="text-gray-600">
                      ({product.reviewCount} ຣີວິວ)
                    </span>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {Array.isArray(product.reviews) && product.reviews.length > 0 ? (
                    product.reviews.map((review) => (
                      <div key={review.id} className="border-t pt-4">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3 mb-2">
                          <div className="flex items-center gap-2">
                            <User className="w-5 h-5 text-gray-400" />
                            <span className="font-medium">{review.user?.name || 'ຜູ້ໃຊ້'}</span>
                          </div>
                          <span className="text-sm text-gray-500">{new Date(review.createdAt).toLocaleDateString('lo-LA')}</span>
                        </div>
                        <div className="flex items-center gap-2 mb-2">
                          {renderStars(review.rating)}
                        </div>
                        <p className="text-gray-700 text-sm sm:text-base leading-relaxed">{review.comment}</p>
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500">ຍັງບໍ່ມີຣີວິວສຳລັບສິນຄ້າ</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="shipping" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>ຂໍ້ມູນການຈັດສົ່ງ</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div>
                    <h4 className="font-medium mb-3">ການຈັດສົ່ງຟຣີ</h4>
                    <ul className="text-gray-700 space-y-1">
                      <li>• ສັ່ງຊື້ຕັ້ງແຕ່ 1,000 ບາດຂຶ້ນໄປ</li>
                      <li>• ໃຊ້ເວລາຈັດສົ່ງ 2-3 ວັນທຳການ</li>
                      <li>• ຈັດສົ່ງທົ່ວປະເທດໄທ</li>
                    </ul>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-3">ການຈັດສົ່ງດ່ວນ</h4>
                    <ul className="text-gray-700 space-y-1">
                      <li>• ຄ່າຈັດສົ່ງ 50 ບາດ</li>
                      <li>• ຈັດສົ່ງພາຍໃນ 1 ວັນທຳການ</li>
                      <li>• ເຉພາະໃນ ກຣຸງເທບ ແລະ ປະລິມົນທນ</li>
                    </ul>
                  </div>
                  
                  <div>
                    <h4 className="font-medium mb-3">ນະໂຍບາຍການຄືນສິນຄ້າ</h4>
                    <ul className="text-gray-700 space-y-1">
                      <li>• ສິນຄ້າຕ້ອງຢູ່ໃນສະພາບເດີມ</li>
                      <li>• ມີໃບເສັດການຊື້</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Login Required Popup */}
      <LoginRequiredPopup
        isOpen={showLoginPopup}
        onClose={() => setShowLoginPopup(false)}
        action="ເພີ່ມສິນຄ້າລົງກະຕ່າ"
      />
    </div>
  );
}
