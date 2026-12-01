import { defineConfig } from "astro/config";

// BASE: 배포 위치에 따라 바뀜. 실제 도메인은 "/", GitHub Pages 미리보기는 "/money-robo_renewal/new/"
export default defineConfig({
  site: "https://money-robo.com",
  base: process.env.BASE || "/",
  trailingSlash: "always",
  build: { format: "directory" }
});
