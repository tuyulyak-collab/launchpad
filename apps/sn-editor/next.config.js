/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: [
    "@launchpad/shared",
    "@launchpad/assets",
    "remotion",
    "@remotion/player",
    "@remotion/google-fonts",
  ],
  serverExternalPackages: ["@remotion/bundler", "@remotion/renderer"],
  turbopack: {},
};

module.exports = nextConfig;
