'use client';

import { useEffect } from 'react';

export default function ServiceWorkerRegistration() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      const isProd = process.env.NODE_ENV === 'production';
      if (isProd) {
        navigator.serviceWorker
          .register('/sw.js')
          .then((registration) => {
            console.log('Service Worker registered successfully:', registration);
          })
          .catch((error) => {
            console.error('Service Worker registration failed:', error);
          });
      } else {
        // In dev, always unregister to avoid stale caches interfering with static chunks
        navigator.serviceWorker.getRegistrations().then((regs) => {
          regs.forEach((r) => r.unregister());
        });
      }
    }
    // Proactively detect broken Next CSS links and self-heal by unregistering SW and reloading with a cache-buster
    const controller = new AbortController();
    const healIfBrokenCss = async () => {
      try {
        const links = Array.from(document.querySelectorAll('link[rel="stylesheet"][href*="/_next/static/css/"]')) as HTMLLinkElement[];
        if (!links.length) return;
        const checks = await Promise.all(
          links.map((l) =>
            fetch(l.href, { cache: 'reload', signal: controller.signal }).then(
              (res) => ({ href: l.href, ok: res.ok, status: res.status }),
              (err) => ({ href: l.href, ok: false, status: -1 })
            )
          )
        );
        const bad = checks.find((c) => !c.ok || c.status >= 400);
        if (bad) {
          console.warn('Detected failing Next CSS asset:', bad);
          try {
            if ('serviceWorker' in navigator) {
              const regs = await navigator.serviceWorker.getRegistrations();
              regs.forEach((r) => {
                try {
                  r.unregister();
                } catch {}
              });
            }
          } catch {}
          const u = new URL(window.location.href);
          u.searchParams.set('v', Date.now().toString());
          window.location.replace(u.toString());
        }
      } catch {}
    };
    // Run soon after mount and again shortly to catch dynamically injected links
    const t1 = setTimeout(healIfBrokenCss, 100);
    const t2 = setTimeout(healIfBrokenCss, 1200);
    return () => {
      controller.abort();
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  return null; // This component doesn't render anything
}
