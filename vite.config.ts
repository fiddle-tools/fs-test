import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Proxy /api to the Node HTTP server (npm start) so the browser hits the same
// origin and we avoid CORS during development.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://localhost:3000",
    },
  },
});
