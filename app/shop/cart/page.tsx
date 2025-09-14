'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { 
  ShoppingCart, 
  Plus, 
  Minus, 
  Trash2, 
  ArrowLeft,
  CreditCard,
  Truck
} from 'lucide-react';
import { PriceDisplay } from "@/components/PriceDisplay";

interface Product {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  image_url: string;
  stock_quantity: number;
  is_active: boolean;
}

interface CartItem {
  productId: string;
  product: Product;
  quantity: number;
}

export default function CartPage() {
  const router = useRouter();
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [promoCode, setPromoCode] = useState('');
  const [discount, setDiscount] = useState(0);

  // Load cart from API
  useEffect(() => {
    const loadCartItems = async () => {
      try {
        const token = localStorage.getItem('token');
        
        if (!token) {
          setCartItems([]);
          setLoading(false);
          return;
        }

        // First try to load from API
        const response = await fetch('/api/cart', {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });

        if (response.ok) {
          const data = await response.json();
          console.log('Cart data from API:', data);
          
          if (data.items && data.items.length > 0) {
            // Convert API format to component format
            const convertedItems: CartItem[] = data.items.map((item: any) => ({
              productId: item.productId,
              product: {
                id: item.product.id,
                name: item.product.name,
                description: item.product.description || '',
                price: item.product.price,
                category: item.product.category || '',
                image_url: item.product.images?.[0] || '/images/placeholder.jpg',
                stock_quantity: item.product.stock || 100,
                is_active: item.product.status === 'ACTIVE'
              },
              quantity: item.quantity
            }));
            
            setCartItems(convertedItems);
            setLoading(false);
            return;
          }
        }

        // Fallback to localStorage if API fails
        const cartData = localStorage.getItem('cart');
        if (!cartData) {
          setCartItems([]);
          setLoading(false);
          return;
        }

        const cart = JSON.parse(cartData);
        const items: CartItem[] = [];

        // Fetch product details for each cart item
        for (const item of cart) {
          try {
            const response = await fetch(`/api/products/${item.productId}`);
            if (response.ok) {
              const product = await response.json();
              items.push({
                productId: item.productId,
                product,
                quantity: item.quantity
              });
            }
          } catch (error) {
            console.error(`Error fetching product ${item.productId}:`, error);
          }
        }

        setCartItems(items);
      } catch (error) {
        console.error('Error loading cart:', error);
        setCartItems([]);
      } finally {
        setLoading(false);
      }
    };

    loadCartItems();
  }, []);

  // Calculate totals
  const subtotal = cartItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  const shippingCost = subtotal > 1000000 ? 0 : 50000; // Free shipping over 1M LAK
  const tax = subtotal * 0.1; // 10% tax
  const discountAmount = (subtotal * discount) / 100;
  const total = subtotal + shippingCost + tax - discountAmount;

  // Update quantity function
  const updateQuantity = async (productId: string, newQuantity: number) => {
    if (newQuantity <= 0) return;
    
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      // Update UI immediately
      setCartItems(prev => 
        prev.map(item =>
          item.productId === productId 
            ? { ...item, quantity: Math.min(newQuantity, item.product.stock_quantity) }
            : item
        )
      );

      // Update via API
      const response = await fetch('/api/cart', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ productId, quantity: newQuantity })
      });

      if (!response.ok) {
        console.error('Failed to update cart quantity');
        // Reload cart items on error
        window.location.reload();
      }
    } catch (error) {
      console.error('Error updating quantity:', error);
    }
  };

  const removeItem = async (productId: string) => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      // Update UI immediately
      setCartItems(prev => prev.filter(item => item.productId !== productId));

      // Remove via API
      const response = await fetch(`/api/cart?productId=${productId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        console.error('Failed to remove cart item');
        // Reload cart items on error
        window.location.reload();
      }
    } catch (error) {
      console.error('Error removing item:', error);
    }
  };

  const handleCheckout = () => {
    // Convert cart items to checkout format
    const checkoutData = cartItems.map(item => ({
      productId: item.productId,
      name: item.product.name,
      price: item.product.price,
      quantity: item.quantity,
      image: item.product.image_url
    }));
    
    // Store in localStorage for checkout page
    localStorage.setItem('checkoutItems', JSON.stringify(checkoutData));
    
    // Navigate to checkout
    router.push('/checkout');
  };

  const handleApplyPromo = () => {
    // Apply promo code logic
    const promoCodes: { [key: string]: number } = {
      'SAVE10': 10,
      'WELCOME': 15,
      'STUDENT': 20
    };
    
    if (promoCodes[promoCode.toUpperCase()]) {
      setDiscount(promoCodes[promoCode.toUpperCase()]);
      alert(`ລະຫັດສ່ວນຫຼຸດ ${promoCode.toUpperCase()} ໃຊ້ໄດ້! ຫຼຸດ ${promoCodes[promoCode.toUpperCase()]}%`);
    } else {
      alert('ລະຫັດສ່ວນຫຼຸດບໍ່ຖືກຕ້ອງ');
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="flex justify-center items-center min-h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
            <p>ກຳລັງໂຫຼດຕະກ້າ...</p>
          </div>
        </div>
      </div>
    );
  }

  if (cartItems.length === 0) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="text-center py-16">
          <ShoppingCart className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">ຕະກ້າວ່າງເປົ່າ</h2>
          <p className="text-gray-600 mb-6">ຍັງບໍ່ມີສິນຄ້າໃນຕະກ້າຂອງທ່ານ</p>
          <Link href="/shop">
            <Button>
              <ArrowLeft className="h-4 w-4 mr-2" />
              ກັບໄປຊອບປິ້ງ
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center gap-4 mb-8">
        <Link href="/shop">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4 mr-2" />
            ກັບໄປຊອບປິ້ງ
          </Button>
        </Link>
        <h1 className="text-3xl font-bold text-gray-900">ຕະກ້າສິນຄ້າ</h1>
        <Badge variant="secondary">{cartItems.length} ລາຍການ</Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Cart Items */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>ລາຍການສິນຄ້າ</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {cartItems.map((item, index) => (
                <div key={item.productId}>
                  <div className="flex gap-4">
                    {/* Product Image */}
                    <div className="relative w-24 h-24 flex-shrink-0">
                      <Image
                        src={item.product.image_url || '/placeholder-product.jpg'}
                        alt={item.product.name}
                        fill
                        className="object-cover rounded-lg"
                        sizes="96px"
                      />
                    </div>

                    {/* Product Info */}
                    <div className="flex-1">
                      <h3 className="font-semibold text-lg">{item.product.name}</h3>
                      <p className="text-gray-600 text-sm line-clamp-2">
                        {item.product.description}
                      </p>
                      <Badge variant="outline" className="mt-2">
                        {item.product.category}
                      </Badge>
                    </div>

                    {/* Remove Button */}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeItem(item.productId)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>

                  {/* Quantity and Price */}
                  <div className="flex justify-between items-center mt-4">
                    <div className="space-y-2">
                      {/* Quantity Controls */}
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-gray-600">ຈຳນວນ:</span>
                        <div className="flex items-center border rounded-lg">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                            disabled={item.quantity <= 1}
                          >
                            <Minus className="h-4 w-4" />
                          </Button>
                          <span className="px-4 py-2 min-w-16 text-center">
                            {item.quantity}
                          </span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                            disabled={item.quantity >= item.product.stock_quantity}
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      <span className="text-xs text-gray-500">
                        (ມີສິນຄ້າ {item.product.stock_quantity} ຊິ້ນ)
                      </span>
                    </div>

                    {/* Price */}
                    <div className="text-right">
                      <PriceDisplay 
                        priceTHB={item.product.price * item.quantity}
                        className="font-bold text-lg text-blue-600"
                      />
                      <div className="text-sm text-gray-500">
                        <PriceDisplay priceTHB={item.product.price} /> x {item.quantity}
                      </div>
                    </div>
                  </div>

                  {index < cartItems.length - 1 && <Separator className="mt-6" />}
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-1">
          <Card className="sticky top-4">
            <CardHeader>
              <CardTitle>ສຸປຄຳສັ່ງຊື້</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Promo Code */}
              <div className="space-y-2">
                <label className="text-sm font-medium">ລະຫັດສ່ວນຫຼຸດ</label>
                <div className="flex gap-2">
                  <Input
                    placeholder="ໃສ່ລະຫັດສ່ວນຫຼຸດ"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value)}
                  />
                  <Button 
                    variant="outline" 
                    onClick={handleApplyPromo}
                    disabled={!promoCode}
                  >
                    ໃຊ້
                  </Button>
                </div>
              </div>

              <Separator />

              {/* Price Breakdown */}
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span>ລາຄາລວມ:</span>
                  <PriceDisplay priceTHB={subtotal} />
                </div>
                
                <div className="flex justify-between items-center">
                  <span className="flex items-center gap-2">
                    <Truck className="h-4 w-4" />
                    ຄ່າຈັດສົ່ງ:
                  </span>
                  <div className="text-right">
                    {shippingCost === 0 ? (
                      <span className="text-green-600 font-medium">ຟຣີ!</span>
                    ) : (
                      <PriceDisplay priceTHB={shippingCost} />
                    )}
                  </div>
                </div>
                
                <div className="flex justify-between">
                  <span>ພາສີ (10%):</span>
                  <PriceDisplay priceTHB={tax} />
                </div>
                
                {discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>ສ່ວນຫຼຸດ ({discount}%):</span>
                    <span>-<PriceDisplay priceTHB={discountAmount} /></span>
                  </div>
                )}
              </div>

              <Separator />

              <div className="flex justify-between text-lg font-bold">
                <span>ລວມທັງສິ້ນ:</span>
                <PriceDisplay priceTHB={total} className="text-blue-600" />
              </div>

              {/* Checkout Button */}
              <Button 
                className="w-full mt-6" 
                size="lg"
                onClick={handleCheckout}
              >
                <CreditCard className="h-5 w-5 mr-2" />
                ດຳເນີນການສັ່ງຊື້
              </Button>

              {/* Security Note */}
              <p className="text-xs text-gray-500 text-center mt-4">
                🔒 ຂໍ້ມູນການຊຳລະເງິນຂອງທ່ານປອດໄພ
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
