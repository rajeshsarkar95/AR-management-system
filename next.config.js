/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode:true,
  async redirects() {
    return [
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'arpublicschool.in' }],
        destination: 'https://www.arpublicschool.in/:path*',
        permanent: true,
      },
    ]
  },
}
module.exports = nextConfig
