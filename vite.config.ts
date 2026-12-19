import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
export default defineConfig({ base: '/shopping-list-calculator/', plugins: [svelte()] });
