/** @type {import('next').NextConfig} */
const nextConfig = {
  // The video goes through Omni's server on its way to Profaily; allow a demo-sized file.
  experimental: { serverActions: { bodySizeLimit: "200mb" } },
};
export default nextConfig;
