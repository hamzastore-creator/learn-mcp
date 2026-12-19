import { defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "learn-mcp-step-01",
		// Today's date in UTC: a local date ahead of UTC is rejected.
		compatibilityDate: "2026-12-10",
		entrypoint,
	},
});
