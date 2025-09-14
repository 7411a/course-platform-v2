'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  ArrowLeft,
  Upload,
  X,
  Plus,
  Save,
  Eye,
  AlertCircle,
  CheckCircle2,
  Image as ImageIcon
} from 'lucide-react';
import { ImageUploadComponent } from "@/components/admin/ImageUpload";

interface ProductFormData {
  name: string;
  description: string;
  category: string;
  price: number;
  stock: number;
  images: string[];
  tags: string[];
  status: 'active' | 'inactive';
  featured: boolean;
  specifications: { [key: string]: string };
  seo: {
    title: string;
    description: string;
    keywords: string[];
  };
}

const DEFAULT_CATEGORIES = [
  'ເທັກໂນໂລຊີ',
  'ໜັງສື',
  'ເຄື່ອງໃຊ້ໄຟຟ້າ',
  'ແຟຊັນ',
  'ກິລາ',
  'ບ້ານແລະສວນ',
  'ອາຫານແລະເຄື່ອງດື່ມ',
  'ສຸຂະພາບແລະຄວາມງາມ',
  'ເຄື່ອງຂຽນ',
  'ຂອງຫຼິ້ນ'
];

export default function CreateProductPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  // Local category options so admins can add new ones inline
  const [categoryOptions, setCategoryOptions] = useState<string[]>(DEFAULT_CATEGORIES);
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [formData, setFormData] = useState<ProductFormData>({
    name: '',
    description: '',
    category: '',
    price: 0,
    stock: 0,
    images: [],
    tags: [],
    status: 'active',
    featured: false,
    specifications: {},
    seo: {
      title: '',
      description: '',
      keywords: []
    }
  });

  const [newTag, setNewTag] = useState('');
  const [newSpecKey, setNewSpecKey] = useState('');
  const [newSpecValue, setNewSpecValue] = useState('');

  const handleAddCategory = () => {
    const value = newCategory.trim();
    if (!value) return;
    // Prevent duplicates (case-insensitive)
    const exists = categoryOptions.some(c => c.toLowerCase() === value.toLowerCase());
    if (!exists) {
      setCategoryOptions(prev => [...prev, value]);
    }
    // Select the new (or existing) category and close the add UI
    handleInputChange('category', value);
    setNewCategory('');
    setShowAddCategory(false);
  };

  const handleCancelAddCategory = () => {
    setNewCategory('');
    setShowAddCategory(false);
  };

  const handleInputChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handleSeoChange = (field: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      seo: {
        ...prev.seo,
        [field]: value
      }
    }));
  };

  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData(prev => ({
        ...prev,
        tags: [...prev.tags, newTag.trim()]
      }));
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData(prev => ({
      ...prev,
      tags: prev.tags.filter(tag => tag !== tagToRemove)
    }));
  };

  const addSpecification = () => {
    if (newSpecKey.trim() && newSpecValue.trim()) {
      setFormData(prev => ({
        ...prev,
        specifications: {
          ...prev.specifications,
          [newSpecKey.trim()]: newSpecValue.trim()
        }
      }));
      setNewSpecKey('');
      setNewSpecValue('');
    }
  };

  const removeSpecification = (keyToRemove: string) => {
    setFormData(prev => {
      const newSpecs = { ...prev.specifications };
      delete newSpecs[keyToRemove];
      return {
        ...prev,
        specifications: newSpecs
      };
    });
  };

  const handleImageUpload = (files: FileList | null) => {
    // This function is now replaced by ImageUploadComponent
    // Keeping for backwards compatibility but not used
  };

  const removeImage = (indexToRemove: number) => {
    // This function is now replaced by ImageUploadComponent
    // Keeping for backwards compatibility but not used
  };

  const handleDrop = (e: React.DragEvent) => {
    // This function is now replaced by ImageUploadComponent
    // Keeping for backwards compatibility but not used
  };

  const handleDrag = (e: React.DragEvent) => {
    // This function is now replaced by ImageUploadComponent
    // Keeping for backwards compatibility but not used
  };

  const validateForm = () => {
    const isValid = formData.name.trim() &&
           formData.description.trim() &&
           formData.category &&
           formData.price > 0 &&
           formData.stock >= 0;
           // Removed image requirement - images are optional
    
    return isValid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      alert('ກະລຸນາຕື່ມຂໍ້ມູນໃຫ້ຄົບຖ້ວນ');
      return;
    }

    setLoading(true);

    try {
      // Get token from localStorage or use default admin token
      const token = localStorage.getItem('token') || 'admin-jwt-token-default';
      
      const response = await fetch('/api/admin/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (response.ok) {
        const result = await response.json();
        alert('ເພີ່ມສິນຄ້າຮຽບຮ້ອຍແລ້ວ!');
        router.push('/admin/products');
      } else {
        const errorData = await response.text();
        alert('ເກີດຂໍ້ຜິດພາດໃນການເພີ່ມສິນຄ້າ');
      }
    } catch (error) {
      console.error('Error creating product:', error);
      alert('ເກີດຂໍ້ຜິດພາດໃນການເພີ່ມສິນຄ້າ');
    } finally {
      setLoading(false);
    }
  };

  const previewProduct = () => {
    // Open preview in new tab
    const previewData = encodeURIComponent(JSON.stringify(formData));
    window.open(`/admin/products/preview?data=${previewData}`, '_blank');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/products">
            <Button variant="ghost" size="sm">
              <ArrowLeft className="h-4 w-4 mr-2" />
              ກັບຄືນ
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">➕ ເພີ່ມສິນຄ້າໃໝ່</h1>
            <p className="text-gray-600 mt-1">ເພີ່ມສິນຄ້າເຂົ້າສູ່ລະບົບ</p>
          </div>
        </div>
        
        <div className="flex gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={previewProduct}
            disabled={!validateForm()}
          >
            <Eye className="h-4 w-4 mr-2" />
            ເບິ່ງຕົວຢ່າງ
          </Button>
          <Button
            type="submit"
            form="product-form"
            disabled={loading || !validateForm()}
          >
            <Save className="h-4 w-4 mr-2" />
            {loading ? 'ກຳລັງບັນທືກ...' : 'ບັນທືກສິນຄ້າ'}
          </Button>
        </div>
      </div>

      <form id="product-form" onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle>ຂໍ້ມູນພື້ນຖານ</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="name">ຊື່ສິນຄ້າ *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  placeholder="ກອກຊື່ສິນຄ້າ"
                  required
                />
              </div>

              <div>
                <Label htmlFor="description">ຄຳອະທິບາຍສິນຄ້າ *</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                  placeholder="ອະທິບາຍລາຍລະອຽດສິນຄ້າ ຄຸນສົມບັດ ແລະຂໍ້ດີ"
                  rows={5}
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="category">ໝວດໝູ່ *</Label>
                  <select
                    id="category"
                    value={formData.category}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === '__add_new__') {
                        setShowAddCategory(true);
                      } else {
                        handleInputChange('category', val);
                      }
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">ເລືອກໝວດໝູ່</option>
                    {categoryOptions.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                    <option value="__add_new__">➕ ເພີ່ມໝວດໝູ່ໃໝ່…</option>
                  </select>

                  {showAddCategory && (
                    <div className="mt-2 flex items-center gap-2">
                      <Input
                        placeholder="ພິມຊື່ໝວດໝູ່ໃໝ່"
                        value={newCategory}
                        onChange={(e) => setNewCategory(e.target.value)}
                        className="flex-1"
                      />
                      <Button type="button" onClick={handleAddCategory} variant="default" size="sm">
                        ເພີ່ມ
                      </Button>
                      <Button type="button" onClick={handleCancelAddCategory} variant="ghost" size="sm">
                        ຍົກເລີກ
                      </Button>
                    </div>
                  )}
                </div>

                <div>
                  <Label htmlFor="status">ສະຖານະ</Label>
                  <select
                    id="status"
                    value={formData.status}
                    onChange={(e) => handleInputChange('status', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="active">ພ້ອມຂາຍ</option>
                    <option value="inactive">ປິດຂາຍ</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="price">ລາຄາ (ກີບ) *</Label>
                  <Input
                    id="price"
                    type="number"
                    value={formData.price}
                    onChange={(e) => handleInputChange('price', parseInt(e.target.value) || 0)}
                    placeholder="0"
                    min="0"
                    required
                  />
                </div>

                <div>
                  <Label htmlFor="stock">ຈຳນວນສະຕ໋ອກ *</Label>
                  <Input
                    id="stock"
                    type="number"
                    value={formData.stock}
                    onChange={(e) => handleInputChange('stock', parseInt(e.target.value) || 0)}
                    placeholder="0"
                    min="0"
                    required
                  />
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  id="featured"
                  checked={formData.featured}
                  onCheckedChange={(checked) => handleInputChange('featured', checked)}
                />
                <Label htmlFor="featured">ສິນຄ້າແນະນຳ (ຈະສະແດງໃນໜ້າແຮກ)</Label>
              </div>
            </CardContent>
          </Card>

          {/* Images */}
          <Card>
            <CardHeader>
              <CardTitle>ຮູບພາບສິນຄ້າ</CardTitle>
            </CardHeader>
            <CardContent>
              <ImageUploadComponent 
                images={formData.images}
                onImagesChange={(newImages) => handleInputChange('images', newImages)}
                maxImages={10}
              />
            </CardContent>
          </Card>

          {/* Tags */}
          <Card>
            <CardHeader>
              <CardTitle>ແທັກສິນຄ້າ</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2 mb-3">
                <Input
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  placeholder="ເພີ່ມແທັກ ເຊັ່ນ ໃໝ່, ຫຼຸດລາຄາ, ຂາຍດີ"
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                />
                <Button type="button" onClick={addTag}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              {formData.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {formData.tags.map((tag, index) => (
                    <Badge key={index} variant="secondary" className="flex items-center gap-1">
                      {tag}
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-4 w-4 p-0 hover:bg-transparent"
                        onClick={() => removeTag(tag)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </Badge>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Specifications */}
          <Card>
            <CardHeader>
              <CardTitle>ຄຸນສົມບັດເທັກນິກ</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-2 mb-3">
                <Input
                  value={newSpecKey}
                  onChange={(e) => setNewSpecKey(e.target.value)}
                  placeholder="ຊື່ຄຸນສົມບັດ ເຊັ່ນ ນ້ຳໜັກ"
                  className="flex-1"
                />
                <Input
                  value={newSpecValue}
                  onChange={(e) => setNewSpecValue(e.target.value)}
                  placeholder="ຄ່າ ເຊັ່ນ 1.5 ກິໂລກຣາມ"
                  className="flex-1"
                />
                <Button type="button" onClick={addSpecification}>
                  <Plus className="h-4 w-4" />
                </Button>
              </div>

              {Object.keys(formData.specifications).length > 0 && (
                <div className="space-y-2">
                  {Object.entries(formData.specifications).map(([key, value]) => (
                    <div key={key} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <span className="font-medium">{key}:</span> {value}
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => removeSpecification(key)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* SEO Settings */}
          <Card>
            <CardHeader>
              <CardTitle>ການຕັ້ງຄ່າ SEO</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="seo-title">ຫົວຂໍ້ Meta</Label>
                <Input
                  id="seo-title"
                  value={formData.seo.title}
                  onChange={(e) => handleSeoChange('title', e.target.value)}
                  placeholder="ຊື່ທີ່ຈະສະແດງໃນ Google"
                />
              </div>

              <div>
                <Label htmlFor="seo-description">ຄຳອະທິບາຍ Meta</Label>
                <Textarea
                  id="seo-description"
                  value={formData.seo.description}
                  onChange={(e) => handleSeoChange('description', e.target.value)}
                  placeholder="ຄຳອະທິບາຍທີ່ຈະສະແດງໃນ Google"
                  rows={3}
                />
              </div>
            </CardContent>
          </Card>

          {/* Status Panel */}
          <Card>
            <CardHeader>
              <CardTitle>ສະຖານະການກໍາຂໍ້ມູນ</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  {formData.name ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-gray-400" />
                  )}
                  <span className={formData.name ? 'text-green-600' : 'text-gray-600'}>
                    ຊື່ສິນຄ້າ
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {formData.description ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-gray-400" />
                  )}
                  <span className={formData.description ? 'text-green-600' : 'text-gray-600'}>
                    ຄຳອະທິບາຍ
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {formData.category ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-gray-400" />
                  )}
                  <span className={formData.category ? 'text-green-600' : 'text-gray-600'}>
                    ໝວດໝູ່
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {formData.price > 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-gray-400" />
                  )}
                  <span className={formData.price > 0 ? 'text-green-600' : 'text-gray-600'}>
                    ລາຄາ
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {formData.images.length > 0 ? (
                    <CheckCircle2 className="h-4 w-4 text-green-600" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 text-blue-500" />
                  )}
                  <span className={formData.images.length > 0 ? 'text-green-600' : 'text-blue-500'}>
                    ຮູບພາບ ({formData.images.length}) - ທາງເລືອກ
                  </span>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t">
                <div className="flex items-center gap-2">
                  {validateForm() ? (
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                  ) : (
                    <AlertCircle className="h-5 w-5 text-orange-600" />
                  )}
                  <span className={`font-medium ${validateForm() ? 'text-green-600' : 'text-orange-600'}`}>
                    {validateForm() ? 'ພ້ອມບັນທືກ' : 'ຍັງບໍ່ສົມບູນ'}
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  );
}
