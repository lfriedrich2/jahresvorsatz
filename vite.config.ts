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
			includeAssets: ['seal-icon.svg', 'seal-icon-180.png', 'seal-icon-192.png', 'seal-icon-512.png'],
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
					{ src: 'seal-icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
					{ src: 'seal-icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
					{ src: 'seal-icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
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
