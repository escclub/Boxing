import createNextIntlPlugin from 'next-intl/plugin'

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    unoptimized: true,
  },
  allowedDevOrigins: ['192.168.100.9'],
}

export default createNextIntlPlugin('./i18n/request.ts')(nextConfig)
