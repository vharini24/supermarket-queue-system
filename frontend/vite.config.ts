import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwind from "@tailwindcss/vite";
export default defineConfig({
  plugins: [react(), tailwind()],
  server: {
    host: "localhost",
    port: 5174,
    proxy: { "/api/v1": "http://127.0.0.1:8000" },
    strictPort: true,
    watch: { ignored: ["**/.pydeps/**"] },
  },
});
