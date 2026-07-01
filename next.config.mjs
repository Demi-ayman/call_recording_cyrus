/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverActions: {
      bodySizeLimit: '500mb', // Allow large audio file uploads (up to 9.5hr calls)
    },
  },
  allowedDevOrigins: ['192.168.110.134'], // Allow access from local network
};

export default nextConfig;
