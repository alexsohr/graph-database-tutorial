import { defineConfig } from 'vite';
import { SITE } from './src/course/seo.js';
// absolute, because lessons live one folder below the home page
export default defineConfig({ base: new URL(SITE).pathname, build: { chunkSizeWarningLimit: 1500 } });
