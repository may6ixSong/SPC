import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

/**
 * SIREN HPC web.
 * - `npm run dev`      : 로컬 개발(.env.development) — 기본은 목업 API(VITE_USE_MOCK=true)로 뜬다.
 * - `npm run dev:hpc`  : vwp/HPC 서버(.env.hpc) — 44301 포트, 0.0.0.0 바인딩.
 */
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
  server: { port: 5174 },
  // OA web과 같은 규칙 — VITE_ 접두어 없는 API 주소도 노출한다.
  envPrefix: ['VITE_', 'SIREN_HPC_API', 'SIREN_OA_API', 'SIREN_OA_WEB', 'ENVIRONMENT'],
});
