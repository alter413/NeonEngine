import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir:'tests',testMatch:'*.spec.ts',workers:1,timeout:65000,expect:{timeout:12000},
  use:{baseURL:'http://127.0.0.1:4180',channel:'chrome',viewport:{width:980,height:700},
    launchOptions:{args:['--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader']}},
  webServer:{command:'npm run dev',url:'http://127.0.0.1:4180/',reuseExistingServer:true},
  reporter:'list',
});
