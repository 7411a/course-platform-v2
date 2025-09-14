'use client';

import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";

export default function PreviewButton() {
  const handlePreviewClick = () => {
    // Scroll to preview section
    const element = document.querySelector('.course-preview-trigger');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
      // Trigger preview modal after scroll
      setTimeout(() => {
        const previewTrigger = element.querySelector('[data-preview-trigger]') as HTMLElement;
        if (previewTrigger) {
          previewTrigger.click();
        }
      }, 500);
    }
  };

  return (
    <Button 
      variant="outline" 
      className="w-full border-blue-200 text-blue-600 hover:bg-blue-50"
      onClick={handlePreviewClick}
    >
  <Play className="w-4 h-4 mr-2" />
  ຕົວຢ່າງ 3 ນາທີ
    </Button>
  );
}
