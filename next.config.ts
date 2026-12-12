import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Demo cases read their photos from disk at request time.
  outputFileTracingIncludes: { '/api/demo/**': ['./data/photos/**/*.jpg'] },
};

export default nextConfig;
