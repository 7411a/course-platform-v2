'use client';

import React from 'react';

interface CourseThumbnailProps {
  src?: string | null;
  alt: string;
  className?: string;
  placeholderText?: string;
}

export default function CourseThumbnail({ 
  src, 
  alt, 
  className = "w-full h-48 object-cover",
  placeholderText = "ບໍ່ມີຮູບພາບ"
}: CourseThumbnailProps) {
  // Check if src is valid (not null, undefined, or empty string)
  const isValidSrc = src && src.trim() !== '';

  if (isValidSrc) {
    return (
      <img 
        src={src} 
        alt={alt}
        className={className}
        onError={(e) => {
          // Hide image if loading fails
          (e.target as HTMLImageElement).style.display = 'none';
          // Show placeholder
          const placeholder = document.createElement('div');
          placeholder.className = 'w-full h-48 bg-gray-200 dark:bg-gray-700 flex items-center justify-center';
          placeholder.innerHTML = `<span class="text-gray-500 dark:text-gray-400">${placeholderText}</span>`;
          (e.target as HTMLImageElement).parentNode?.appendChild(placeholder);
        }}
      />
    );
  }

  // Show placeholder when no valid src
  return (
    <div className="w-full h-48 bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
      <span className="text-gray-500 dark:text-gray-400">{placeholderText}</span>
    </div>
  );
}
