/** @type {import('next').NextConfig} */
import dotenv from 'dotenv';

dotenv.config({ path: new URL('../../.env', import.meta.url) });

const nextConfig = {
  reactStrictMode: true,
  swcMinify: true,
  // PWA support for offline capabilities
  images: {
    domains: ['localhost', '127.0.0.1'],
  },
  async headers() {
    return [
      {
        source: '/api/:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-store, max-age=0' },
          { key: 'Pragma', value: 'no-cache' },
          { key: 'Expires', value: '0' },
        ],
      },
    ];
  },
};

export default nextConfig;