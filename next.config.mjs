/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    domains: ['images.unsplash.com']
  },
  // The owner's own pages are for visitors, not for search engines.
  async headers() {
    const headers = [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }];
    return [{ source: '/founder', headers }, { source: '/draft/:name', headers }];
  },
  async rewrites() {
    return [
      {
        source: '/settings',
        destination: '/settings-new',
      },
      {
        source: '/marriage-ledger',
        destination: '/blessed-matches',
      },
    ]
  },
};

export default nextConfig;