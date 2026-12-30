import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

/** A demonstração é publicada como página avulsa e precisa se descrever para a busca. */
const demoMeta: Plugin = {
  name: "demo-meta",
  transformIndexHtml: (html) =>
    html.replace(
      "</title>",
      `</title>\n    <meta name="claude:search" content="Demonstração do I'm the Master, mesa de D&amp;D 5e no navegador: mapa desenhado à mão em 2D e isométrico, névoa, fichas SRD, dados, ataques animados, portas, bilhetes e diário, como mestre ou jogador." />`,
    ),
};

/** `--mode demo` gera um HTML só, com a mesa de demonstração rodando no navegador. */
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), ...(mode === "demo" ? [demoMeta, viteSingleFile()] : [])],
  build: mode === "demo" ? { outDir: "dist-demo" } : {},
  server: { proxy: { "/api": { target: "http://127.0.0.1:8787", ws: true } } },
}));
