import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@cybercade/shared": path.resolve(__dirname, "../shared/src"),
    },
  },
  server: {
    proxy: {
      "/colyseus": {
        target: "http://localhost:2567",
        ws: true,
      },
      "/api": {
        target: "http://localhost:2567",
      },
    },
  },
});
