import type { NextConfig } from 'next';

const isDevelopment = process.env.NODE_ENV !== 'production';

/**
 * Production: Nginx định tuyến /api/ và /socket.io/ tới NestJS trước khi request tới Next.js.
 * Development (không có Nginx): Next.js rewrite để giữ cùng origin như production.
 */
const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async rewrites() {
    if (!isDevelopment) return [];
    const apiInternalUrl = process.env.API_INTERNAL_URL ?? 'http://127.0.0.1:4000';
    return [
      { source: '/api/:path*', destination: `${apiInternalUrl}/api/:path*` },
      { source: '/socket.io/:path*', destination: `${apiInternalUrl}/socket.io/:path*` },
    ];
  },
};

export default nextConfig;
