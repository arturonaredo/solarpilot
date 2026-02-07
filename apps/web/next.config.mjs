/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'standalone',
  transpilePackages: ['@solarpilot/core', '@solarpilot/inverters', '@solarpilot/tariffs'],
}
export default nextConfig
