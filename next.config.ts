import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone',
  // The e2e server builds into its own folder, since `next dev` locks its distDir and would refuse
  // to start next to the developer's own dev server
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  reactCompiler: true,
  // fontkit's dependencies read their data files through `new URL(..., import.meta.url)`, which
  // breaks once bundled (#172)
  serverExternalPackages: ['fontkit'],
  experimental: {
    serverActions: {
      // Phone photos are often larger than the 1 MB default; leaves room above PHOTO_MAX_MEGABYTES
      // for the other form fields
      bodySizeLimit: '11mb'
    }
  },
  // The history was `/geracoes` before #113, and saved links and bookmarks may still point there
  redirects: () => [
    {
      source: '/geracoes/:path*',
      destination: '/historico/:path*',
      permanent: false
    }
  ],
  outputFileTracingIncludes: {
    // playwright-core reads the browser revision from this file at runtime, so tracing misses it
    '/*': ['./node_modules/playwright-core/browsers.json']
  }
}

export default nextConfig
