import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
	plugins: [
		react(),
		tailwindcss(),
		VitePWA({
			registerType: 'autoUpdate',
			includeAssets: ['pwa-icon.svg', 'pwa-icon-192.png', 'pwa-icon-512.png', 'apple-touch-icon.png'],
			manifest: {
				name: 'Momentum — Mein Jahr 2027',
				short_name: 'Momentum',
				description: 'Dein persönliches Jahresvorsatz-Dashboard 2027.',
				lang: 'de',
				start_url: './',
				scope: './',
				display: 'standalone',
				background_color: '#101210',
				theme_color: '#101210',
				icons: [
					{ src: 'pwa-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
					{ src: 'pwa-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
					{ src: 'pwa-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
				],
			},
			workbox: {
				navigateFallback: 'index.html',
				globPatterns: ['**/*.{html,js,css,svg,ico,png,woff2}'],
			},
		}),
	],
	build: {
		rollupOptions: {
			output: {
				manualChunks(id) {
					if (id.includes('/node_modules/recharts/') || id.includes('/node_modules/victory-vendor/')) return 'charts';
					if (id.includes('/node_modules/')) return 'vendor';
				},
			},
		},
	},
});
