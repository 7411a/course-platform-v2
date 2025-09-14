'use client'

import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Download, Search, AlertCircle, CheckCircle, Star, ShoppingCart } from "lucide-react";
import Image from 'next/image';

interface TaobaoProductData {
  id: string;
  name: string;
  description: string;
  price: number;
  images: string[];
  category: string;
  brand: string;
  stock: number;
  specifications: Record<string, string>;
  originalPrice: string;
  rating: string;
  soldCount: string;
  source: string;
}

interface TaobaoImportProps {
  onProductImport?: (product: TaobaoProductData) => void;
}

export function TaobaoImport({ onProductImport }: TaobaoImportProps) {
  const [taobaoUrl, setTaobaoUrl] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [importedProduct, setImportedProduct] = useState<TaobaoProductData | null>(null);
  const [error, setError] = useState('');

  const handleImport = async () => {
    if (!taobaoUrl.trim()) {
      setError('ກະລຸນາໃສ່ URL ຂອງສິນຄ້າຈາກ Taobao');
      return;
    }

    if (!taobaoUrl.includes('taobao.com')) {
      setError('ກະລຸນາໃສ່ URL ທີ່ຖືກຕ້ອງຈາກ taobao.com');
      return;
    }

    setIsImporting(true);
    setError('');
    setImportedProduct(null);

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (!token) {
        throw new Error('ບໍ່ມີ authentication token');
      }

      const response = await fetch('/api/admin/import-taobao', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({ url: taobaoUrl }),
      });

      const result = await response.json();

      if (!response.ok) {
  throw new Error(result.error || 'ເກີດຂໍ້ຜິດພາດໃນການນຳເຂົ້າສິນຄ້າ');
      }

      setImportedProduct(result.product);
      
      if (onProductImport) {
        onProductImport(result.product);
      }

    } catch (error: any) {
      console.error('Import error:', error);
  setError(error.message || 'ບໍ່ສາມາດນຳເຂົ້າສິນຄ້າໄດ້');
    }

    setIsImporting(false);
  };

  const handleAddToProducts = async () => {
    if (!importedProduct) return;

    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (!token) {
        throw new Error('ບໍ່ມີ authentication token');
      }

      // Save to products.json
      const response = await fetch('/api/admin/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(importedProduct),
      });

      if (response.ok) {
        alert('ເພີ່ມສິນຄ້າສຳເລັດ!');
        setImportedProduct(null);
        setTaobaoUrl('');
      } else {
        throw new Error('ບໍ່ສາມາດເພີ່ມສິນຄ້າໄດ້');
      }
    } catch (error) {
      console.error('Add product error:', error);
      alert('ເກີດຂໍ້ຜິດພາດໃນການເພີ່ມສິນຄ້າ');
    }
  };

  return (
    <div className="space-y-6">
      {/* Import Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Download className="h-5 w-5" />
      ນຳເຂົ້າສິນຄ້າຈາກ Taobao
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
      <Label htmlFor="taobao-url">URL ສິນຄ້າຈາກ Taobao</Label>
            <div className="flex gap-2 mt-1">
              <Input
                id="taobao-url"
                type="url"
                placeholder="https://item.taobao.com/item.htm?id=..."
                value={taobaoUrl}
                onChange={(e) => setTaobaoUrl(e.target.value)}
                className="flex-1"
              />
              <Button 
                onClick={handleImport}
                disabled={isImporting}
                className="flex items-center gap-2"
              >
                {isImporting ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-300 border-t-blue-600"></div>
        ກຳລັງດຶງຂໍ້ມູນ...
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" />
        ດຶງຂໍ້ມູນ
                  </>
                )}
              </Button>
            </div>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-md text-red-700">
              <AlertCircle className="h-4 w-4" />
              <span>{error}</span>
            </div>
          )}

          <div className="text-sm text-gray-600">
            <p><strong>ວິທີໃຊ້:</strong></p>
            <ol className="list-decimal list-inside space-y-1 mt-1">
              <li>ຄັດລອກ URL ຂອງສິນຄ້າຈາກ Taobao</li>
              <li>ວາງ URL ໃນຊ່ອງດ້ານເທິງ</li>
              <li>ກົດປຸ່ມ "ດຶງຂໍ້ມູນ" ເພື່ອນຳເຂົ້າຂໍ້ມູນສິນຄ້າ</li>
              <li>ກວດສອບຂໍ້ມູນແລະແກ້ໄຂຕາມທີ່ຕ້ອງການ</li>
              <li>ກົດປຸ່ມ "ເພີ່ມສິນຄ້າ" ເພື່ອບັນທຶກ</li>
            </ol>
          </div>
        </CardContent>
      </Card>

      {/* Imported Product Preview */}
      {importedProduct && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-600" />
              ຕົວຢ່າງສິນຄ້າທີ່ນຳເຂົ້າ
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-2 gap-6">
              {/* Product Images */}
              <div>
                {importedProduct.images.length > 0 && (
                  <div className="space-y-4">
                    <div className="aspect-square relative bg-gray-100 rounded-lg overflow-hidden">
                      <Image
                        src={importedProduct.images[0]}
                        alt={importedProduct.name}
                        fill
                        className="object-cover"
                        sizes="(max-width: 768px) 100vw, 50vw"
                      />
                    </div>
                    {importedProduct.images.length > 1 && (
                      <div className="grid grid-cols-4 gap-2">
                        {importedProduct.images.slice(1, 5).map((image, index) => (
                          <div key={index} className="aspect-square relative bg-gray-100 rounded overflow-hidden">
                            <Image
                              src={image}
                              alt={`${importedProduct.name} ${index + 2}`}
                              fill
                              className="object-cover"
                              sizes="25vw"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Product Details */}
              <div className="space-y-4">
                <div>
                  <h3 className="text-xl font-semibold">{importedProduct.name}</h3>
                  <p className="text-gray-600 mt-2">{importedProduct.description}</p>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-2xl font-bold text-blue-600">
                    ₭{importedProduct.price.toLocaleString()}
                  </div>
                  <Badge variant="outline">
                    ລາຄາຕົ້ນທາງ: {importedProduct.originalPrice}
                  </Badge>
                </div>

                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 text-yellow-500" />
                    <span>{importedProduct.rating}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <ShoppingCart className="h-4 w-4" />
                    <span>ຂາຍແລ້ວ {importedProduct.soldCount}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Badge>{importedProduct.category}</Badge>
                  <div className="text-sm">
                    <strong>ຮ້ານຄ້າ:</strong> {importedProduct.brand}
                  </div>
                  <div className="text-sm">
                    <strong>ສະຕັອກ:</strong> {importedProduct.stock} ຊິ້ນ
                  </div>
                </div>

                {/* Specifications */}
                {Object.keys(importedProduct.specifications).length > 0 && (
                  <div>
                    <h4 className="font-medium mb-2">ຂໍ້ມູນຈຳເພາະ:</h4>
                    <div className="space-y-1 text-sm">
                      {Object.entries(importedProduct.specifications).map(([key, value]) => (
                        <div key={key} className="flex justify-between">
                          <span className="text-gray-600">{key}:</span>
                          <span>{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <Button onClick={handleAddToProducts} className="flex-1">
                    ເພີ່ມສິນຄ້ານີ້
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => setImportedProduct(null)}
                  >
                    ຍົກເລີກ
                  </Button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
