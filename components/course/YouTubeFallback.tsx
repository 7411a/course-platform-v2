'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Play, ExternalLink } from 'lucide-react';

interface YouTubeFallbackProps {
  youtubeId: string;
  title: string;
  previewDuration: number;
}

export default function YouTubeFallback({ youtubeId, title, previewDuration }: YouTubeFallbackProps) {
  const [showFallbackModal, setShowFallbackModal] = useState(false);

  const getThumbnailUrl = (videoId: string) => {
    return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
  };

  const openYouTube = () => {
    window.open(`https://www.youtube.com/watch?v=${youtubeId}`, '_blank');
  };

  return (
    <>
      <div className="relative group cursor-pointer" onClick={() => setShowFallbackModal(true)}>
        <div className="w-full h-64 rounded-lg overflow-hidden bg-gray-900">
          <Image
            src={getThumbnailUrl(youtubeId)}
            alt={title}
            width={480}
            height={256}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center group-hover:bg-opacity-30 transition-all duration-300">
            <div className="bg-white bg-opacity-90 rounded-full p-4 group-hover:bg-opacity-100 transition-all duration-300 transform group-hover:scale-110">
              <Play className="w-8 h-8 text-blue-600" />
            </div>
          </div>
          <div className="absolute bottom-4 left-4 right-4">
            <div className="bg-blue-600 text-white px-4 py-2 rounded-full text-sm font-medium inline-flex items-center gap-2 shadow-lg">
              🎬 ເບິ່ງຕົວຢ່າງໃນ YouTube
              <ExternalLink className="w-3 h-3" />
            </div>
          </div>
        </div>
      </div>

      {/* Fallback Modal */}
      {showFallbackModal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-md w-full">
            <div className="p-6 text-center">
              <div className="text-blue-500 text-6xl mb-4">🎬</div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">ເບິ່ງຕົວຢ່າງຄອສ</h3>
              <p className="text-gray-600 mb-6">
                ເນື່ອງຈາກຂໍ້ຈຳກັດຂອງ YouTube ພວກເຮົາຈະພາທ່ານໄປເບິ່ງວິດີໂອຕົວຢ່າງໃນ YouTube ໂດຍກົງ
              </p>
              
              <div className="space-y-3">
                <Button 
                  onClick={openYouTube}
                  className="w-full bg-red-600 hover:bg-red-700 text-white"
                >
                  <ExternalLink className="w-4 h-4 mr-2" />
                  ເປີດໃນ YouTube
                </Button>
                
                <Button 
                  variant="outline" 
                  onClick={() => setShowFallbackModal(false)}
                  className="w-full"
                >
                  ປິດ
                </Button>
              </div>

              <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                <p className="text-xs text-blue-800">
                  💡 ເຄັດລັບ: ເບິ່ງຕົວຢ່າງ {Math.floor(previewDuration / 60)} ນາທີທໍາອິດ 
                  ເພື່ອປະເມີນເນື້ອຫາກ່ອນລົງທະບຽນຮຽນ
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
