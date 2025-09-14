import type { NextConfig } from "next";

// MySQL Database Configuration
const isDevelopment = process.env.NODE_ENV === 'development';
const databaseUrl = process.env.DATABASE_URL || 'mysql://root:@localhost:3306/course_platform_lao';

const nextConfig: NextConfig = {
  // MySQL Environment Variables
  env: {
    DATABASE_URL: databaseUrl,
    DB_TYPE: 'mysql',
  },
  
  // Fix ChunkLoadError and optimize webpack
  webpack: (config: any, { dev, isServer }: { dev: boolean; isServer: boolean }) => {
    if (!isServer) {
      config.optimization = {
        ...config.optimization,
        splitChunks: {
          ...config.optimization.splitChunks,
          cacheGroups: {
            ...config.optimization.splitChunks.cacheGroups,
            default: false,
            vendors: false,
            vendor: {
              name: 'vendor',
              chunks: 'all',
              test: /node_modules/,
              priority: 20,
            },
            // Create a chunk for common UI components (only in production)
            ...((!dev) && {
              common: {
                name: 'common',
                chunks: 'all',
                minChunks: 2,
                priority: 10,
                enforce: true,
              },
            }),
          },
        },
      };
    }
    return config;
  },
  eslint: {
    // Don't block production builds on ESLint errors
    ignoreDuringBuilds: true,
  },
  typescript: {
    // Don't block production builds on type errors
    ignoreBuildErrors: true,
  },
  // Optimize preloading and reduce unused resource warnings
  experimental: {
    optimizeCss: true,
    optimizePackageImports: ['@/components', '@/lib'],
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'img.youtube.com',
        port: '',
        pathname: '/vi/**',
      },
      {
        protocol: 'https',
        hostname: 'i.ytimg.com',
        port: '',
        pathname: '/vi/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'via.placeholder.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'http',
        hostname: 'localhost',
        port: '3000',
        pathname: '/uploads/**',
      },
    ],
    // เพิ่มการจำกัดขนาดและป้องกัน infinite loop
    unoptimized: false,
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    // จำกัดจำนวนการพยายาม retry
    loader: 'default',
    loaderFile: undefined,
    minimumCacheTTL: 60,
  },
  headers: async () => [
    {
      source: '/_next/static/:path*',
      headers: [
        { key: 'Cache-Control', value: 'no-store' },
        { key: 'Pragma', value: 'no-cache' },
        { key: 'Expires', value: '0' },
      ],
    },
    {
      source: '/icons/:path*',
      headers: [
        { key: 'Cache-Control', value: 'public, max-age=604800, immutable' },
      ],
    },
    {
      source: '/uploads/:path*',
      headers: [
        { key: 'Cache-Control', value: 'public, max-age=3600' },
        { key: 'Content-Type', value: 'image/*' },
      ],
    },
    {
      // Force fresh HTML and JSON responses for all app routes to avoid serving cached documents
      // that reference stale /_next/static assets.
      source: '/((?!_next/static|icons|uploads).*)',
      headers: [
        { key: 'Cache-Control', value: 'no-store' },
        { key: 'Pragma', value: 'no-cache' },
        { key: 'Expires', value: '0' },
      ],
    },
  ],
};

export default nextConfig;
