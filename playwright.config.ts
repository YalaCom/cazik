import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.e2e.ts',
  workers: 1,
  timeout: 60000,
  expect: {timeout: 12000},
  use: {
    baseURL: 'http://localhost:4173',
    launchOptions: { executablePath: process.env.CHROMIUM_BIN, args:['--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'] },
    viewport: {width:1440,height:1000},
    trace: 'off',
  },
  webServer: {command:'npm run dev -- --host 127.0.0.1 --port 4173 --strictPort',url:'http://localhost:4173',reuseExistingServer:!process.env.CI},
})
