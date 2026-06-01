import { defineConfig, ViteUserConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue() as any],
  test: {
    environment: 'happy-dom',
    pool: 'forks',
    poolOptions: {
      forks: {
        singleFork: true
      }
    }
  } as ViteUserConfig['test'], // <-- Utilisation du bon type officiel
})