/** @type {import('next').NextConfig} */
const nextConfig = {
  // Permite uploads grandes via API Route (500 MB)
  experimental: {
    serverActions: {
      bodySizeLimit: '500mb',
    },
  },

  // Headers de segurança
  async headers() {
    return [
      {
        source: '/funil/:slug*',
        headers: [
          { key: 'X-Frame-Options',        value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
      {
        // Protege rotas de API
        source: '/api/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
        ],
      },
    ]
  },

  // Imagens externas (Supabase Storage)
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '*.supabase.co',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
}

module.exports = nextConfig
