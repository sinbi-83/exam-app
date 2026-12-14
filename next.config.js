/** @type {import('next').NextConfig} */
// 5단계 메뉴 개편: 옛 주소 → 새 주소 (목록은 config/legacyRoutes.json 한 곳)
const legacyRoutes = require('./config/legacyRoutes.json');
const isolatedPreview=process.env.VERCEL_ENV==='preview'||process.env.BOSTONS_PREVIEW_ONLY==='1';
if(isolatedPreview){process.env.NEXT_PUBLIC_SUPABASE_URL='https://preview-disabled.invalid';process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY='preview-only';process.env.ANTHROPIC_API_KEY='';}

const nextConfig = {
  distDir:process.env.BOSTONS_DIST_DIR||'.next',
  env:{NEXT_PUBLIC_BOSTONS_PREVIEW_ONLY:isolatedPreview?'1':'0',...(isolatedPreview?{NEXT_PUBLIC_SUPABASE_URL:'https://preview-disabled.invalid',NEXT_PUBLIC_SUPABASE_ANON_KEY:'preview-only'}:{})},
  experimental: {
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
  async redirects() {
    // permanent: false (307) — 나중에 주소를 다시 바꿀 수 있게 브라우저가 영구 기억하지 않도록
    return legacyRoutes.redirects.map((r) => ({ source: r.source, destination: r.destination, permanent: false }));
  },
};

// Node.js HTTP 헤더 크기 제한 확장 (431 에러 방지)
if (typeof process !== 'undefined') {
  process.env.UV_THREADPOOL_SIZE = '128';
}

module.exports = nextConfig;
