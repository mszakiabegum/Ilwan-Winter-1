import React, { useEffect, useRef } from 'react';

// Exact video IDs from your links
const VIDEO_IDS = [
  'bAJCU4ZG0R4', // Link 1
  'bx-nqO4MZ9I', // Link 2
  'JdUIl1ej6dI'  // Link 3
];

declare global {
  interface Window {
    onYouTubeIframeAPIReady: () => void;
    YT: any;
  }
}

export const HeroSlider: React.FC = () => {
  const playerRef = useRef<any>(null);
  const currentVideoIndexRef = useRef(0);

  useEffect(() => {
    // 1. Initialize Player
    const initPlayer = () => {
      if (playerRef.current) return; // Prevent double init
      if (!window.YT || !window.YT.Player) return;

      const origin = typeof window !== 'undefined' ? window.location.origin : 'https://www.youtube.com';

      playerRef.current = new window.YT.Player('hero-player-frame', {
        videoId: VIDEO_IDS[0],
        // 2. Configuration for Autoplay, No Controls, and Looping
        playerVars: {
          autoplay: 1,
          controls: 0,       // No play/pause buttons
          disablekb: 1,      // Disable keyboard
          fs: 0,             // No fullscreen
          iv_load_policy: 3, // No annotations
          modestbranding: 1, // Minimal YouTube logo
          rel: 0,            // No related videos at end
          showinfo: 0,       // No title
          mute: 1,           // MANDATORY for autoplay
          playsinline: 1,    // MANDATORY for iOS
          loop: 0,           // We handle looping manually
          origin: origin,
          host: 'https://www.youtube.com',
          enablejsapi: 1,
        },
        events: {
          onReady: onPlayerReady,
          onStateChange: onPlayerStateChange,
          onError: onPlayerError,
        },
      });
    };

    // 3. Script Loading Logic (Robust)
    if (!window.YT) {
      window.onYouTubeIframeAPIReady = () => initPlayer();
      if (!document.querySelector('script[src="https://www.youtube.com/iframe_api"]')) {
        const tag = document.createElement('script');
        tag.src = "https://www.youtube.com/iframe_api";
        const firstScriptTag = document.getElementsByTagName('script')[0];
        firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);
      }
    } else {
      initPlayer();
    }

    return () => {
      // We keep the player instance alive for smooth transitions
    };
  }, []);

  const onPlayerReady = (event: any) => {
    // Ensure it plays and is muted
    if (event.target) {
      event.target.mute();
      event.target.playVideo();
    }
  };

  const onPlayerStateChange = (event: any) => {
    // 0 = Ended
    if (event.data === 0) {
      playNextVideo();
    }
  };

  const onPlayerError = (event: any) => {
    // If a video fails, skip to next immediately
    console.warn(`Skipping video ${VIDEO_IDS[currentVideoIndexRef.current]} due to error ${event.data}`);
    playNextVideo();
  };

  const playNextVideo = () => {
    currentVideoIndexRef.current = (currentVideoIndexRef.current + 1) % VIDEO_IDS.length;
    const nextId = VIDEO_IDS[currentVideoIndexRef.current];
    if (playerRef.current && playerRef.current.loadVideoById) {
      playerRef.current.loadVideoById(nextId);
    }
  };

  return (
    // Outer Container
    // Mobile: aspect-video (16/9) ensures perfectly matching height.
    // Desktop: h-[600px] (fixed height) for hero look.
    <div className="relative w-full aspect-video md:aspect-auto md:h-[600px] overflow-hidden bg-black group">
      
      {/* 
         Wrapper for "Cover" Effect 
         - On Mobile: w-full h-full (Exact fit, no crop)
         - On Desktop: We use absolute centering + large scale to force "cover" behavior 
           so there are no black bars even on ultrawide monitors.
      */}
      <div className="absolute inset-0 w-full h-full pointer-events-none overflow-hidden">
         <div className="
            relative w-full h-full 
            flex items-center justify-center 
            md:w-[300%] md:h-[300%] md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2
         ">
            <div id="hero-player-frame" className="w-full h-full" />
         </div>
      </div>

      {/* Transparent overlay to block interaction (pausing/clicking) */}
      <div className="absolute inset-0 z-10 bg-transparent" />
      
      {/* Subtle overlay for better text contrast if you add text later */}
      <div className="absolute inset-0 z-20 bg-black/10 pointer-events-none" />
    </div>
  );
};