import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: [
    'localhost:3000',
    'http://192.168.1.10:3000',
    'fair-waves-find.loca.lt',
    '*.loca.lt',
    '*.trycloudflare.com',
  ]
};

export default nextConfig;
