/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
  },
  // v8 had a /work page; links to it that went out land on the projects instead
  async redirects() {
    return [{ source: "/work", destination: "/#work", permanent: false }];
  },
};

export default nextConfig;
