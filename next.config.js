/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: { ignoreBuildErrors: true },
  eslint:     { ignoreDuringBuilds: true },
  images: {
    domains: [
      "res.cloudinary.com",
      "lh3.googleusercontent.com",  // Google profile images
    ],
  },
};
module.exports = nextConfig;
