import type { NextConfig } from 'next'

const api = process.env.SIKAD_DEV_API
const nextConfig: NextConfig = {
  agentRules: false,
  devIndicators: false,
  experimental: { agentUpgrade: false },
  images: { unoptimized: true },
  poweredByHeader: false,
  headers: async () => [
    { source: '/', headers: [{ key: 'Cache-Control', value: 'public, max-age=0, must-revalidate' }] },
  ],
  rewrites: async () => ({
    beforeFiles: api ? [{ source: '/api/:path*', destination: api + '/api/:path*' }] : [],
    afterFiles: [],
    fallback: [],
  }),
}
export default nextConfig
