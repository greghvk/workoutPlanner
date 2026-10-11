import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config'

// Regenerate icons from public/icon.svg with `npm run icons`.
const background = { resizeOptions: { background: '#1f2a24' } }

export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, padding: 0.1, ...background },
    apple: { ...minimal2023Preset.apple, padding: 0.1, ...background },
  },
  images: ['public/icon.svg'],
})
