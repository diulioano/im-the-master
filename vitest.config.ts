import { defineConfig } from "vitest/config";

export default defineConfig({ test: { include: ["{shared,worker,src}/**/*.test.ts"] } });
