import path from "path";
import { defineConfig, loadEnv } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { componentTagger } from "lovable-tagger";
import { collectPrerenderPaths } from "./scripts/seo-public-paths.ts";

export default defineConfig(async ({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const envDefine: Record<string, string> = {};

  for (const [key, value] of Object.entries(env)) {
    envDefine[`import.meta.env.${key}`] = JSON.stringify(value);
  }

  const prerenderPaths = command === "build" ? await collectPrerenderPaths(process.env.VITE_API_URL || env.VITE_API_URL) : [];

  const mockApiPort = process.env.MOCK_API_PORT?.trim() || "3001";

  return {
    server: {
      host: "::",
      port: 8080,
      proxy: {
        "/api": {
          target: `http://127.0.0.1:${mockApiPort}`,
          changeOrigin: true,
        },
      },
    },

    define: envDefine,

    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
      dedupe: [
        "react",
        "react-dom",
        "react/jsx-runtime",
        "react/jsx-dev-runtime",
        "@tanstack/react-query",
        "@tanstack/query-core",
      ],
    },

    plugins: [
      tailwindcss(),
      tsConfigPaths({
        projects: ["./tsconfig.json"],
      }),
      tanstackStart({
        // Pages that are not prerendered start from an empty shell, so they never show home page content or its canonical link.
        // maskPath must not be one of the prerendered pages, or the shell is skipped as a duplicate.
        spa: { enabled: true, maskPath: "/login", prerender: { outputPath: "/_shell" } },
        pages: prerenderPaths.map((p) => ({ path: p })),
        prerender: {
          enabled: true,
          crawlLinks: false,
          concurrency: 6,
          failOnError: false,
          autoStaticPathsDiscovery: false,
        },
      }),
      viteReact(),
      mode === "development" && componentTagger(),
    ].filter(Boolean),
  };
});
