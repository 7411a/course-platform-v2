'use client';

import { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { Button } from '@/components/ui/button';

// TypeScript declarations for YouTube API
declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady: () => void;
  }
}

interface YouTubePlayerProps {
  youtubeId: string;
  title: string;
  autoplay?: boolean;
  onProgress?: (progress: number) => void;
  onComplete?: () => void;
  className?: string;
}

export default function YouTubePlayer({ 
  youtubeId, 
  title, 
  autoplay = false,
  onProgress,
  onComplete,
  className = "" 
}: YouTubePlayerProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [player, setPlayer] = useState<any>(null);

  // ສ້າງລິ້ງ YouTube embed พร้อมการตั้งค่าความชัด 1080P
  const embedUrl = `https://www.youtube.com/embed/${youtubeId}?enablejsapi=1&origin=${window.location.origin}&hd=1&vq=hd1080${autoplay ? '&autoplay=1' : ''}`;

  useEffect(() => {
  // ໂຫລດ YouTube IFrame API
    if (!window.YT) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      document.body.appendChild(script);

      window.onYouTubeIframeAPIReady = () => {
        initializePlayer();
      };
    } else {
      initializePlayer();
    }

    return () => {
      if (player) {
        player.destroy();
      }
    };
  }, [youtubeId, player]);

  const initializePlayer = () => {
    const newPlayer = new window.YT.Player(`youtube-player-${youtubeId}`, {
      height: '315',
      width: '560',
      videoId: youtubeId,
      playerVars: {
        autoplay: autoplay ? 1 : 0,
        controls: 1,
        rel: 0,
        showinfo: 0,
        modestbranding: 1,
        fs: 1,
        cc_load_policy: 0,
        iv_load_policy: 3,
        autohide: 0,
        hd: 1,
        vq: 'hd1080'
      },
      events: {
        onReady: (event: any) => {
          setIsLoaded(true);
          setDuration(event.target.getDuration());
          setPlayer(event.target);
          
          // ຕັ້ງຄ່າຄວາມຊັດ 1080P ເມື່ອພ້ອມ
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
        },
        onStateChange: (event: any) => {
          if (event.data === window.YT.PlayerState.PLAYING) {
            setIsPlaying(true);
            
            // ຕວດສອບແລະຕັ້ງຄ່າຄວາມຊັດອີກຄັ້ງເມື່ອເລີ່ມຫຼິ້ນ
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
            
            startProgressTracking();
          } else if (event.data === window.YT.PlayerState.PAUSED) {
            setIsPlaying(false);
          } else if (event.data === window.YT.PlayerState.ENDED) {
            setIsPlaying(false);
            if (onComplete) {
              onComplete();
            }
          }
        }
      }
    });
  };

  const startProgressTracking = () => {
    const interval = setInterval(() => {
      if (player && isPlaying) {
        const current = player.getCurrentTime();
        setCurrentTime(current);
        
        if (onProgress && duration > 0) {
          const progressPercent = (current / duration) * 100;
          onProgress(progressPercent);
        }
      } else {
        clearInterval(interval);
      }
    }, 1000);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const handlePlayPause = () => {
    if (player) {
      if (isPlaying) {
        player.pauseVideo();
      } else {
        player.playVideo();
      }
    }
  };

  const handleRestart = () => {
    if (player) {
      player.seekTo(0);
      player.playVideo();
    }
  };

  return (
    <div className={`bg-black rounded-lg overflow-hidden ${className}`}>
      {/* Video Player */}
      <div className="relative aspect-video bg-gray-900">
        <div 
          id={`youtube-player-${youtubeId}`}
          className="w-full h-full"
        />
        
        {/* Loading Overlay */}
        {!isLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
            <div className="text-center text-white">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-white mx-auto mb-2"></div>
              <p>ກຳລັງໂຫລດວິດີໂອ...</p>
            </div>
          </div>
        )}
      </div>

      {/* Video Info & Controls */}
      <div className="p-4 bg-gray-800 text-white">
        <h3 className="font-medium mb-2">{title}</h3>
        
        {/* Progress Bar */}
        {duration > 0 && (
          <div className="flex items-center space-x-2 mb-3">
            <span className="text-sm text-gray-300">{formatTime(currentTime)}</span>
            <div className="flex-1 bg-gray-600 rounded-full h-1">
              <div 
                className="bg-red-500 h-1 rounded-full transition-all"
                style={{ width: `${(currentTime / duration) * 100}%` }}
              />
            </div>
            <span className="text-sm text-gray-300">{formatTime(duration)}</span>
          </div>
        )}

        {/* Control Buttons */}
        <div className="flex items-center space-x-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={handlePlayPause}
            disabled={!isLoaded}
          >
            {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          </Button>
          
          <Button
            variant="secondary"
            size="sm"
            onClick={handleRestart}
            disabled={!isLoaded}
          >
            <RotateCcw className="h-4 w-4" />
          </Button>

          <div className="flex-1" />
          
          <a
            href={`https://www.youtube.com/watch?v=${youtubeId}`}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-blue-400 hover:text-blue-300"
          >
            ເບິ່ງໃນ YouTube
          </a>
        </div>
      </div>
    </div>
  );
}

// ຟັງຊັນແຍກ YouTube ID ຈາກ URL
export function extractYouTubeId(url: string): string | null {
  if (!url) return null;
  const u = url.trim();

  // Direct ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(u)) return u;

  // Try URL parsing for multiple YouTube host variations
  try {
    const parsed = new URL(u);
    const host = parsed.hostname.toLowerCase();

    // youtu.be short links
    if (/(^|\.)youtu\.be$/.test(host)) {
      const id = parsed.pathname.split('/').filter(Boolean)[0];
      return id && /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    // youtube.com variants (www, m, music)
    if (/(^|\.)youtube\.com$/.test(host) || /(^|\.)m\.youtube\.com$/.test(host) || /(^|\.)music\.youtube\.com$/.test(host)) {
      const parts = parsed.pathname.split('/').filter(Boolean);
      // Paths like /embed/ID, /v/ID, /shorts/ID, /live/ID
      if (parts.length >= 2 && ['embed', 'v', 'shorts', 'live'].includes(parts[0].toLowerCase())) {
        const id = parts[1];
        if (id && /^[a-zA-Z0-9_-]{11}$/.test(id)) return id;
      }
      // Standard watch path with v param
      const v = parsed.searchParams.get('v') || parsed.searchParams.get('vi');
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;
    }
  } catch {}

  // Regex fallback (case-insensitive)
  const regex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?|shorts|live)\/|.*[?&](?:v|vi)=)|youtu\.be\/)([^"&?\/\s]{11})/i;
  const match = u.match(regex);
  return match ? match[1] : null;
}

// ຟັງຊັນສ້າງ thumbnail URL
export function getYouTubeThumbnail(youtubeId: string, quality: 'default' | 'medium' | 'high' | 'standard' | 'maxres' = 'high'): string {
  return `https://img.youtube.com/vi/${youtubeId}/${quality}default.jpg`;
}
