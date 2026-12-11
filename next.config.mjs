/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Statisk export till out/ så att appen kan hostas på GitHub Pages.
  output: "export",
};

export default nextConfig;
