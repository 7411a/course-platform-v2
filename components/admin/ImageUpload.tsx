'use client'

import React, { useState, useRef } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Trash2, Upload, Plus, Eye } from "lucide-react";
import Image from 'next/image';

interface ImageUploadProps {
  images: string[];
  onImagesChange: (images: string[]) => void;
  maxImages?: number;
}

export function ImageUploadComponent({ images, onImagesChange, maxImages = 5 }: ImageUploadProps) {
  const [uploading, setUploading] = useState(false);
  const [previewImages, setPreviewImages] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const uploadImage = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);

    // Check for token safely on client side
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) {
      throw new Error('No authentication token');
    }

    const response = await fetch('/api/admin/upload-image', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Upload failed');
    }

    const result = await response.json();
    return result.imageUrl;
  };

  const handleFileSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    if (images.length + files.length > maxImages) {
      alert(`ສາມາດອັພໂຫລດໄດ້ສູງສຸດ ${maxImages} ຮູບເທົ່ານັ້ນ`);
      return;
    }

    setUploading(true);
    const newImages: string[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        
        // Validate file
        if (!file.type.startsWith('image/')) {
          alert(`ໄຟລ์ ${file.name} ບໍ່ແມ່ນໄຟລ์ຮູບພາບ`);
          continue;
        }

        if (file.size > 5 * 1024 * 1024) {
          alert(`ໄຟລ์ ${file.name} ໃຫຍ່ເກີນໄປ (ສູງສຸດ 5MB)`);
          continue;
        }

        const imageUrl = await uploadImage(file);
        newImages.push(imageUrl);
      }

      onImagesChange([...images, ...newImages]);
    } catch (error) {
      console.error('Upload error:', error);
      alert('ອັພໂຫລດຮູບພາບລົ້ມເຫລວ');
    }

    setUploading(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const removeImage = (index: number) => {
    const newImages = images.filter((_, i) => i !== index);
    onImagesChange(newImages);
  };

  const addManualUrl = () => {
    const url = prompt('ໃສ່ URL ຂອງຮູບພາບ:');
    if (url && url.trim()) {
      if (images.length >= maxImages) {
        alert(`ສາມາດເພີ່ມໄດ້ສູງສຸດ ${maxImages} ຮູບເທົ່ານັ້ນ`);
        return;
      }
      onImagesChange([...images, url.trim()]);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading || images.length >= maxImages}
          className="flex items-center gap-2"
        >
          <Upload className="h-4 w-4" />
          {uploading ? 'ກຳລັງອັບໂຫລດ...' : 'ອັບໂຫລດຮູບ'}
        </Button>

        <Button
          type="button"
          variant="outline"
          onClick={addManualUrl}
          disabled={images.length >= maxImages}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          ເພີ່ມ URL
        </Button>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          onChange={handleFileSelect}
          className="hidden"
        />
      </div>

      <div className="text-sm text-gray-600">
        ຮອງຮັບໄຟລ์: JPEG, PNG, WebP (ສູງສຸດ 5MB ຕໍ່ໄຟລ์)
      </div>

      {images.length > 0 && (
        <div className="space-y-3">
          <h4 className="font-medium">ຮູບພາບທີ່ເລືອກ ({images.length}/{maxImages}):</h4>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {images.map((imageUrl, index) => (
              <div key={index} className="relative group border rounded-lg overflow-hidden bg-gray-50">
                <div className="aspect-square relative">
                  <Image
                    src={imageUrl}
                    alt={`Product image ${index + 1}`}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 50vw, (max-width: 1024px) 33vw, 25vw"
                  />
                  <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 transition-all duration-200 flex items-center justify-center">
                    <div className="opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => window.open(imageUrl, '_blank')}
                        className="h-8 w-8 p-0"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        onClick={() => removeImage(index)}
                        className="h-8 w-8 p-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
                <div className="p-2">
                  <div className="text-xs text-gray-600 truncate">
                    {index === 0 && (
                      <span className="bg-blue-100 text-blue-800 px-1 rounded text-xs mr-1">
                        ຮູບຫຼັກ
                      </span>
                    )}
                    {imageUrl.includes('/uploads/') ? 'ອັບໂຫລດແລ້ວ' : 'URL ພາຍນອກ'}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
