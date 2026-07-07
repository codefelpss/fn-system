import path from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

// O Electron carrega o app via file://, protocolo que não suporta o modo CORS
// que o atributo crossorigin força nas tags <script>/<link> geradas pelo Vite —
// sem isso os assets falham silenciosamente e a janela fica em branco.
function stripCrossorigin(): Plugin {
  return {
    name: "strip-crossorigin-for-electron",
    transformIndexHtml(html) {
      return html.replace(/ crossorigin/g, "");
    },
  };
}

export default defineConfig({
  base: "./",
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [react(), stripCrossorigin()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
