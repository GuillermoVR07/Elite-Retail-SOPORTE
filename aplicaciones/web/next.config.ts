import type { NextConfig } from 'next';

const enVercel = Boolean(process.env.VERCEL);
const destinoApiLocal = process.env.URL_API_INTERNA ?? 'http://127.0.0.1:4000';

const nextConfig: NextConfig = {
  transpilePackages: ['@elite-retail/compartido'],
  reactStrictMode: true,
  async rewrites() {
    // En Vercel Services (y vercel dev), vercel.json enruta /api/v1/(.*) directo al servicio "api"
    if (enVercel) {
      return [];
    }
    return [
      {
        source: '/api/v1/:path*',
        destination: `${destinoApiLocal}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
