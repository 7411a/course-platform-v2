'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const verify = async () => {
      try {
        let headers: Record<string, string> | undefined = undefined;
        if (typeof window !== 'undefined') {
          const token = localStorage.getItem('token');
          if (token) headers = { Authorization: `Bearer ${token}` };
        }
        // Ask the server if we are authenticated. This works with HTTP-only cookies.
        const res = await fetch('/api/user/profile', {
          method: 'GET',
          headers,
          credentials: 'include',
          cache: 'no-store'
        });
        if (!cancelled) {
          if (res.ok) {
            setIsAuthenticated(true);
          } else {
            setIsAuthenticated(false);
            // Redirect to login with current path as redirect param
            const redirect = encodeURIComponent(window.location.pathname + window.location.search);
            router.push(`/login?redirect=${redirect}`);
          }
        }
      } catch (e) {
        if (!cancelled) {
          setIsAuthenticated(false);
          const redirect = encodeURIComponent(window.location.pathname + window.location.search);
          router.push(`/login?redirect=${redirect}`);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    verify();
    return () => { cancelled = true; };
  }, [router]);

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">ກຳລັງກວດສອບສິດ...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">ກຳລັງກວດສອບສິດ...</p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
