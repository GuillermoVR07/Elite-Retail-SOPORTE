import type { NextConfig } from 'next';

const destinoApi = process.env.URL_API_INTERNA ?? 'http://127.0.0.1:4000';

const nextConfig: NextConfig = {
  transpilePackages: ['@elite-retail/compartido'],
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${destinoApi}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
