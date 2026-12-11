import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

export default defineConfig({
  // new on every start/build, so the browser never keeps an old translation file
  define: {
    __BUILD_ID__: JSON.stringify(Date.now().toString()),
  },
  server: {
    host: true,     
    port: 8080,
    strictPort: true,
  },
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
