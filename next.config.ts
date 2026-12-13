import type { NextConfig } from "next";

const slug = process.env.NEXT_PUBLIC_DEFAULT_STORE_SLUG || "jumla";
const base = `/s/${slug}/ar`;

const nextConfig: NextConfig = {
  output: "standalone",
  images: { unoptimized: true },
  allowedDevOrigins: ["**.run.app", "**.googleusercontent.com", "localhost", "127.0.0.1"],
  // Legacy single-tenant URLs keep working and point at the default store.
  async redirects() {
    return [
      { source: "/products", destination: `${base}/products`, permanent: false },
      { source: "/products/:slug", destination: `${base}/products/:slug`, permanent: false },
      { source: "/collections/:slug", destination: `${base}/collections/:slug`, permanent: false },
      { source: "/checkout", destination: `${base}/checkout`, permanent: false },
      { source: "/orders", destination: `${base}/orders`, permanent: false },
      { source: "/wishlist", destination: `${base}/wishlist`, permanent: false },
    ];
  },
};

export default nextConfig;
