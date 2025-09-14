'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Play, ExternalLink } from 'lucide-react';

interface MobilePreviewPlayerProps {
  youtubeId: string;
  title: string;
  previewDuration: number;
}

export default function MobilePreviewPlayer({ youtubeId, title, previewDuration }: MobilePreviewPlayerProps) {
  const [showMobileModal, setShowMobileModal] = useState(false);

  const getThumbnailUrl = (videoId: string) => {
    return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
  };

  const openYouTube = () => {
    window.open(`https://www.youtube.com/watch?v=${youtubeId}`, '_blank');
  };

  return (
    <>
      {/* Mobile Preview Card */}
      <div className="block md:hidden w-full mb-4">
        <div 
          className="relative group cursor-pointer"
          onClick={() => setShowMobileModal(true)}
        >
          <div className="w-full h-48 rounded-lg overflow-hidden bg-gray-900">
            <Image
              src={getThumbnailUrl(youtubeId)}
              alt={title}
              width={320}
              height={192}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center">
              <div className="bg-white bg-opacity-90 rounded-full p-3">
                <Play className="w-6 h-6 text-blue-600" />
              </div>
            </div>
            <div className="absolute bottom-3 left-3 right-3">
              <div className="bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1">
                🎬 ຕົວຢ່າງວິດີໂອ {Math.floor(previewDuration / 60)} ນາທີ
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Modal */}
      {showMobileModal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-sm w-full">
            <div className="p-4 text-center">
              <div className="text-blue-500 text-4xl mb-3">🎬</div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">ຕົວຢ່າງຄອຣ໌ສ</h3>
              <p className="text-gray-600 text-sm mb-4">
                ເບິ່ງວິດີໂອຕົວຢ່າງ {Math.floor(previewDuration / 60)} ນາທີ ໃນ YouTube
              </p>
              
              <div className="space-y-2">
                <Button 
                  onClick={openYouTube}
                  className="w-full bg-red-600 hover:bg-red-700 text-white"
                  size="sm"
                >
                  <ExternalLink className="w-3 h-3 mr-2" />
                  ເປີດໃນ YouTube
                </Button>
                
                <Button 
                  variant="outline" 
                  onClick={() => setShowMobileModal(false)}
                  className="w-full"
                  size="sm"
                >
                  ປິດ
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
