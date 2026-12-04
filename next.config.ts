import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
  images: {
    // Disable image optimization for standalone mode to avoid 400 errors
    // Images will be served directly from the public directory
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  // Images were converted to WebP; send old links (search engines, other sites) to the new files.
  async redirects() {
    return [
      { source: '/Product/:name.png', destination: '/Product/:name.webp', permanent: true },
      { source: '/Feature_Product/:name.png', destination: '/Feature_Product/:name.webp', permanent: true },
      { source: '/Banner/:name.:ext(jpg|jpeg)', destination: '/Banner/:name.webp', permanent: true },
      { source: '/About_Ataba/:name.jpg', destination: '/About_Ataba/:name.webp', permanent: true },
    ];
  },
};

export default nextConfig;
