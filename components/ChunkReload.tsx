"use client";

import { useEffect } from 'react';

export default function ChunkReload() {
  useEffect(() => {
    const onUnhandled = (event: PromiseRejectionEvent) => {
      const msg = String((event as any)?.reason?.message || (event as any)?.reason || '');
      if (/ChunkLoadError|Loading chunk .* failed/i.test(msg)) {
        window.location.reload();
      }
    };
    const onError = (event: ErrorEvent) => {
      const msg = String(event?.message || '');
      if (/ChunkLoadError|Loading chunk .* failed/i.test(msg)) {
        window.location.reload();
      }
    };
    window.addEventListener('unhandledrejection', onUnhandled);
    window.addEventListener('error', onError);
    return () => {
      window.removeEventListener('unhandledrejection', onUnhandled);
      window.removeEventListener('error', onError);
    };
  }, []);
  return null;
}
