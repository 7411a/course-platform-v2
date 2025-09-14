'use client';

import { useState, useEffect, useRef } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { Play, Pause, Volume2, VolumeX, ExternalLink } from 'lucide-react';
import YouTubeFallback from './YouTubeFallback';

interface CoursePreviewPlayerProps {
  youtubeId: string;
  title: string;
  previewDuration?: number; // ໄລຍະເວລາຕົວຢ່າງເປັນວິນາທີ (ຄ່າເລີ່ມຕົ້ນ 180 ວິນາທີ = 3 ນາທີ)
  className?: string;
}

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

export default function CoursePreviewPlayer({ 
  youtubeId, 
  title, 
  previewDuration = 180,
  className = ""
}: CoursePreviewPlayerProps) {
  const [isApiReady, setIsApiReady] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [previewEnded, setPreviewEnded] = useState(false);
  const [playerError, setPlayerError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [useFallback, setUseFallback] = useState(false);
  const playerRef = useRef<any>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  // ໂຫລດ YouTube IFrame API
  useEffect(() => {
    if (typeof window !== 'undefined' && !window.YT) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      
      const existingScript = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
      if (!existingScript) {
        document.head.appendChild(script);
      }

      window.onYouTubeIframeAPIReady = () => {
        setIsApiReady(true);
      };
    } else if (window.YT) {
      setIsApiReady(true);
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  // ສ້າງ YouTube Player ເມື່ອເປີດ Modal
  useEffect(() => {
    if (isApiReady && showPreviewModal && !playerRef.current) {
      setIsLoading(true);
      setPlayerError(null);
      
  // ລໍຖ້າ DOM ພ້ອມ
      const timer = setTimeout(() => {
        const playerElement = document.getElementById('preview-player');
        if (playerElement) {
          try {
            playerRef.current = new window.YT.Player('preview-player', {
              height: '360',
              width: '640',
              videoId: youtubeId,
              playerVars: {
                autoplay: 1,
                controls: 0,
                modestbranding: 1,
                rel: 0,
                showinfo: 0,
                fs: 0,
                cc_load_policy: 0,
                iv_load_policy: 3,
                start: 0,
                end: previewDuration,
                origin: window.location.origin,
                hd: 1,
                vq: 'hd1080'
              },
              events: {
                onReady: (event: any) => {
                  console.log('Preview player ready');
                  setIsLoading(false);
                  
                  // ຕັ້ງຄ່າຄວາມລະອຽດ 1080p
                  try {
                    const availableQualities = event.target.getAvailableQualityLevels();
                    console.log('Available qualities:', availableQualities);
                    
                    if (availableQualities.includes('hd1080')) {
                      event.target.setPlaybackQuality('hd1080');
                      console.log('Set quality to 1080p');
                    } else if (availableQualities.includes('hd720')) {
                      event.target.setPlaybackQuality('hd720');
                      console.log('Set quality to 720p (1080p not available)');
                    } else if (availableQualities.includes('large')) {
                      event.target.setPlaybackQuality('large');
                      console.log('Set quality to large (480p)');
                    }
                  } catch (error) {
                    console.warn('Could not set video quality:', error);
                  }
                  
                  // ເລີ່ມເລີ່ນອັດຕະໂນມັດ
                  event.target.playVideo();
                },
                onStateChange: (event: any) => {
                  if (event.data === window.YT.PlayerState.PLAYING) {
                    setIsPlaying(true);
                    setIsLoading(false);
                    
                    // ກວດສອບແລະຕັ້ງຄ່າຄວາມລະອຽດອີກຄັ້ງເມື່ອເລີ່ມເລີ່ນ
                    try {
                      const currentQuality = event.target.getPlaybackQuality();
                      console.log('Current quality:', currentQuality);
                      
                      if (currentQuality !== 'hd1080') {
                        const availableQualities = event.target.getAvailableQualityLevels();
                        if (availableQualities.includes('hd1080')) {
                          event.target.setPlaybackQuality('hd1080');
                          console.log('Updated quality to 1080p during playback');
                        }
                      }
                    } catch (error) {
                      console.warn('Could not update video quality during playback:', error);
                    }
                    
                    startTimeTracking();
                  } else if (event.data === window.YT.PlayerState.PAUSED) {
                    setIsPlaying(false);
                    stopTimeTracking();
                  } else if (event.data === window.YT.PlayerState.ENDED) {
                    setIsPlaying(false);
                    setPreviewEnded(true);
                    stopTimeTracking();
                  }
                },
                onError: (event: any) => {
                  console.error('YouTube Player Error:', event.data);
                  setIsLoading(false);
                  let errorMessage = 'ເກີດຂໍ້ຜິດພາດໃນການໂຫລດວິດີໂອ';
                  
                  switch (event.data) {
                    case 2:
                      errorMessage = 'ລະຫັດວິດີໂອບໍ່ຖືກຕ້ອງ';
                      break;
                    case 5:
                      errorMessage = 'ເຈົ້າຂອງວິດີໂອບໍ່ອະນຸຍາດໃຫ້ເລີ່ນໃນເວັບໄຊນີ້';
                      // ສຳລັບ Error 5 ເປີດ fallback ໂດຍອັດຕະໂນມັດ
                      setTimeout(() => {
                        closeModal();
                        setUseFallback(true);
                      }, 2000);
                      break;
                    case 100:
                      errorMessage = 'ບໍ່ພົບວິດີໂອທີ່ຮ້ອງຂໍ';
                      break;
                    case 101:
                    case 150:
                      errorMessage = 'ເຈົ້າຂອງວິດີໂອບໍ່ອະນຸຍາດໃຫ້ເລີ່ນໃນເວັບໄຊນີ້';
                      // ສຳລັບ Error 101/150 ເປີດ fallback ໂດຍອັດຕະໂນມັດ
                      setTimeout(() => {
                        closeModal();
                        setUseFallback(true);
                      }, 2000);
                      break;
                    default:
                      errorMessage = 'ເກີດຂໍ້ຜິດພາດໃນການໂຫລດວິດີໂອ ກະລຸນາລອງໃໝ່ອີກຄັ້ງ';
                  }
                  
                  setPlayerError(errorMessage);
                }
              }
            });
          } catch (error) {
            console.error('Error creating YouTube player:', error);
            setPlayerError('ບໍ່ສາມາດສ້າງ YouTube Player ໄດ້');
            setIsLoading(false);
          }
        } else {
          setPlayerError('ບໍ່ພົບ element ສຳລັບເລີ່ນວິດີໂອ');
          setIsLoading(false);
        }
      }, 100);

      return () => clearTimeout(timer);
    }
  }, [isApiReady, showPreviewModal, youtubeId, previewDuration]);

  const startTimeTracking = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    
    intervalRef.current = setInterval(() => {
      if (playerRef.current && typeof playerRef.current.getCurrentTime === 'function') {
        const time = playerRef.current.getCurrentTime();
        setCurrentTime(time);
        
  // ຫຸ້ນຫຍຸດເມື່ອຮອດເວລາທີ່ກຳນົດ
        if (time >= previewDuration) {
          playerRef.current.pauseVideo();
          setPreviewEnded(true);
          setIsPlaying(false);
          stopTimeTracking();
        }
      }
    }, 1000);
  };

  const stopTimeTracking = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  };

  const handlePlayPause = () => {
    if (!playerRef.current) return;

    if (previewEnded) {
      // ຣີສະຕາດຕົວຢ່າງ
      playerRef.current.seekTo(0);
      playerRef.current.playVideo();
      setPreviewEnded(false);
      setCurrentTime(0);
    } else if (isPlaying) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
  };

  const handleMuteToggle = () => {
    if (!playerRef.current) return;

    if (isMuted) {
      playerRef.current.unMute();
    } else {
      playerRef.current.mute();
    }
    setIsMuted(!isMuted);
  };

  const closeModal = () => {
    // Clean up player first
    if (playerRef.current) {
      try {
        if (typeof playerRef.current.pauseVideo === 'function') {
          playerRef.current.pauseVideo();
        }
        if (typeof playerRef.current.destroy === 'function') {
          playerRef.current.destroy();
        }
      } catch (error) {
        console.error('Error destroying player:', error);
      }
      playerRef.current = null;
    }
    
    // Clean up timers
    stopTimeTracking();
    
    // Reset states
    setShowPreviewModal(false);
    setIsPlaying(false);
    setCurrentTime(0);
    setPreviewEnded(false);
    setPlayerError(null);
    setIsLoading(false);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getThumbnailUrl = (videoId: string) => {
    // ລອງໃຊ້ thumbnail ຄຸນນະພາບສູງກ່ອນ ແລ້ວຈຶ່ງ fallback
    return `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`;
  };

  const getAlternateThumbnailUrl = (videoId: string) => {
    return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
  };

  const validateYouTubeId = (videoId: string) => {
    // ກວດສອບວ່າ YouTube ID ຖືກຕ້ອງຫຼືບໍ່ (11 ຕົວອັກສອນ)
    const youtubeIdRegex = /^[a-zA-Z0-9_-]{11}$/;
    return youtubeIdRegex.test(videoId);
  };

  return (
    <div className={className}>
      {!validateYouTubeId(youtubeId) || useFallback ? (
    // ແສດງ Fallback component ເມື່ອ YouTube ID ບໍ່ຖືກຕ້ອງ ຫຼື ເກີດຂໍ້ຜິດພາດ
        !validateYouTubeId(youtubeId) ? (
          <div className="w-full h-64 rounded-lg bg-gray-100 flex items-center justify-center">
            <div className="text-center p-8">
              <div className="text-gray-400 text-4xl mb-4">⚠️</div>
      <h3 className="text-lg font-semibold text-gray-700 mb-2">ບໍ່ສາມາດໂຫລດຕົວຢ່າງໄດ້</h3>
      <p className="text-gray-500 text-sm">ລະຫັດວິດີໂອບໍ່ຖືກຕ້ອງ</p>
            </div>
          </div>
        ) : (
          <YouTubeFallback 
            youtubeId={youtubeId} 
            title={title} 
            previewDuration={previewDuration} 
          />
        )
      ) : (
        <>
          {/* ປຸ່ມເບິ່ງຕົວຢ່າງ */}
          <div 
            className="relative group cursor-pointer" 
            onClick={() => setShowPreviewModal(true)}
            data-preview-trigger
          >
            <div className="w-full h-64 rounded-lg overflow-hidden bg-gray-900">
              <Image
                src={getThumbnailUrl(youtubeId)}
                alt={title}
                width={480}
                height={256}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                onError={(e) => {
                  // Fallback ໄປຫາ thumbnail ຄຸນນະພາບຕ່ໍາກວ່າ
                  const target = e.target as HTMLImageElement;
                  if (target.src.includes('maxresdefault')) {
                    target.src = getAlternateThumbnailUrl(youtubeId);
                  }
                }}
              />
              <div className="absolute inset-0 bg-black bg-opacity-40 flex items-center justify-center group-hover:bg-opacity-30 transition-all duration-300">
                <div className="bg-white bg-opacity-90 rounded-full p-4 group-hover:bg-opacity-100 transition-all duration-300 transform group-hover:scale-110">
                  <Play className="w-8 h-8 text-blue-600" />
                </div>
              </div>
              <div className="absolute bottom-4 left-4 right-4">
                <div className="bg-blue-600 text-white px-4 py-2 rounded-full text-sm font-medium inline-flex items-center gap-2 shadow-lg">
                  🎬 ເບິ່ງຕົວຢ່າງຟຣີ {Math.floor(previewDuration / 60)} ນາທີ
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
                </div>
              </div>
            </div>
            
            {/* Hover Effect Text */}
            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              <div className="bg-black bg-opacity-75 text-white px-3 py-1 rounded-full text-xs">
                ຄລິກເພື່ອເບິ່ງຕົວຢ່າງ
              </div>
            </div>
          </div>
        </>
      )}

  {/* Modal ສຳລັບເລີ່ນຕົວຢ່າງ */}
      {showPreviewModal && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="p-4 border-b bg-gray-50">
              <div className="flex items-center justify-between">
                <div>
      <h3 className="text-lg font-semibold text-gray-900">ຕົວຢ່າງຄອສ</h3>
                  <p className="text-sm text-gray-600">{title}</p>
                </div>
                <button
                  onClick={closeModal}
                  className="text-gray-500 hover:text-gray-700 text-xl font-bold"
                >
                  ×
                </button>
              </div>
            </div>

            {/* Video Player */}
            <div className="relative bg-black">
              {/* Loading State */}
              {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black">
                  <div className="text-center text-white">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-white mx-auto mb-4"></div>
                    <p>ກຳລັງໂຫລດວິດີໂອ...</p>
                  </div>
                </div>
              )}

              {/* Error State */}
              {playerError && (
                <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
                  <div className="text-center text-white p-8">
                    <div className="text-red-400 text-6xl mb-4">⚠️</div>
                    <h3 className="text-xl font-bold mb-2">ບໍ່ສາມາດເລີ່ນວິດີໂອໄດ້</h3>
                    <p className="text-gray-300 mb-6 max-w-md">{playerError}</p>
                    <div className="space-y-3">
                      <Button
                        onClick={() => {
                          setPlayerError(null);
                          setIsLoading(true);
                          // ພະຍາຍາມໂຫລດໃໝ່
                          if (playerRef.current) {
                            try {
                              playerRef.current.destroy();
                            } catch (e) {
                              console.error('Error destroying player:', e);
                            }
                            playerRef.current = null;
                          }
                          // ລໍຖ້າສັກຄູ່ແລ້ວພະຍາຍາມສ້າງໃໝ່
                          setTimeout(() => {
                            if (showPreviewModal) {
                              // Trigger re-creation
                              setShowPreviewModal(false);
                              setTimeout(() => setShowPreviewModal(true), 100);
                            }
                          }, 500);
                        }}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        ລອງໃໝ່ອີກຄັ້ງ
                      </Button>
                      <Button
                        onClick={() => {
                          closeModal();
                          setUseFallback(true);
                        }}
                        variant="outline"
                        className="bg-gray-600 hover:bg-gray-700 text-white"
                      >
                        <ExternalLink className="w-4 h-4 mr-2" />
                        ເປີດໃນ YouTube ແທນ
                      </Button>
                      <div className="text-sm text-gray-400">
                        ຫຼື <button 
                          onClick={() => window.open(`https://www.youtube.com/watch?v=${youtubeId}`, '_blank')}
                          className="text-blue-400 hover:text-blue-300 underline"
                        >
                          ເບິ່ງໃນ YouTube
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              <div id="preview-player" className="w-full" style={{ display: playerError ? 'none' : 'block' }} />
              
              {/* Custom Controls Overlay */}
              {!playerError && !isLoading && (
                <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black to-transparent p-4">
                  <div className="flex items-center justify-between text-white">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={handlePlayPause}
                        className="bg-white bg-opacity-20 hover:bg-opacity-30 rounded-full p-2 transition-all"
                      >
                        {previewEnded ? (
                          <Play className="w-5 h-5" />
                        ) : isPlaying ? (
                          <Pause className="w-5 h-5" />
                        ) : (
                          <Play className="w-5 h-5" />
                        )}
                      </button>
                      <button
                        onClick={handleMuteToggle}
                        className="bg-white bg-opacity-20 hover:bg-opacity-30 rounded-full p-2 transition-all"
                      >
                        {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
                      </button>
                      <span className="text-sm">
                        {formatTime(currentTime)} / {formatTime(previewDuration)}
                      </span>
                    </div>
                  </div>

                  {/* Progress Bar */}
                  <div className="mt-2 w-full bg-white bg-opacity-20 rounded-full h-1">
                    <div
                      className="bg-blue-500 h-1 rounded-full transition-all duration-1000"
                      style={{ width: `${(currentTime / previewDuration) * 100}%` }}
                    />
                  </div>
                </div>
              )}

              {/* ໜ້າຊອກຊື່ນເມື່ອຈົບຕົວຢ່າງ */}
              {previewEnded && (
                <div className="absolute inset-0 bg-black bg-opacity-75 flex items-center justify-center">
                  <div className="text-center text-white">
                    <h3 className="text-2xl font-bold mb-4">ຈົບການເບິ່ງຕົວຢ່າງແລ້ວ!</h3>
                    <p className="text-gray-300 mb-6">
                      ຕ້ອງການເບິ່ງເນື້ອຫາທັງໝົດບໍ? ລົງທະບຽນຮຽນຄອສເລີຍ
                    </p>
                    <div className="flex gap-3 justify-center">
                      <Button
                        onClick={handlePlayPause}
                        variant="outline"
                        className="bg-white text-black hover:bg-gray-100"
                      >
                        ເບິ່ງຕົວຢ່າງອີກຄັ້ງ
                      </Button>
                      <Button
                        onClick={closeModal}
                        className="bg-blue-600 hover:bg-blue-700"
                      >
                        ສະໝັກຮຽນເລີຍ
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Info */}
            <div className="p-4 bg-gray-50 border-t">
              <div className="text-center space-y-2">
                <p className="text-sm text-gray-600">
                  <span className="inline-block w-2 h-2 bg-green-500 rounded-full mr-2"></span>
                  ນີ້ແມ່ນພຽງແຕ່ຕົວຢ່າງ {Math.floor(previewDuration / 60)} ນາທີທໍາອິດເທົ່ານັ້ນ 
                  ຄອສເຕັມມີເນື້ອຫາແລະເຕັກນິກເພີ່ມເຕີມອີກຫຼາຍ
                </p>
                <div className="flex justify-center gap-2 text-xs text-gray-500">
                  <button 
                    onClick={() => window.open(`https://www.youtube.com/watch?v=${youtubeId}`, '_blank')}
                    className="text-blue-500 hover:text-blue-600 underline"
                  >
                    ເບິ່ງໃນ YouTube
                  </button>
                  <span>•</span>
                  <span>ວິດີໂອຕົ້ນສະບັບ</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
