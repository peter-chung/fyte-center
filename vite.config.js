import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import eslint from "vite-plugin-eslint";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), eslint()],
  resolve: {
    // "@/..." imports resolve from src/ (shadcn/ui components use it).
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
});
