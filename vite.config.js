import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * Build dibuat sebagai SATU file HTML mandiri (semua JS & gambar di-inline).
 *
 * Alasan: kalau memakai <script type="module"> + file .js terpisah, membuka
 * index.html lewat file:// akan diblokir CORS oleh browser. Dengan satu file
 * inline, game bisa dibuka langsung dengan klik dua kali — sesuai spec §9
 * "Build statis berjalan dengan membuka index.html dari folder hasil build".
 */
export default defineConfig({
  base: './',
  plugins: [viteSingleFile()],
  server: {
    host: '127.0.0.1',
    // 5175 (bukan default 5173) supaya `npm run dev` biasa langsung cocok
    // dengan URL yang dipakai verify.mjs dan botplay.mjs.
    port: 5175,
    strictPort: true,
    open: false,
  },
  build: {
    outDir: 'dist',
    // Inline semua aset (gambar jadi data URI) supaya benar-benar satu file.
    assetsInlineLimit: 100 * 1024 * 1024,
    chunkSizeWarningLimit: 4000,
    target: 'es2019',
    cssCodeSplit: false,
    rollupOptions: {
      output: {
        inlineDynamicImports: true,
      },
    },
  },
});
