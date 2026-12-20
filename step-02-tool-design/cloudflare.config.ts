import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig({
	worker: {
		name: "learn-mcp-step-02",
		// Today's date in UTC: a local date ahead of UTC is rejected.
		compatibilityDate: "2026-12-20",
		entrypoint,
		env: {
			// Shared notes store: every copy of the Worker reads this namespace.
			NOTES: bindings.kv({ id: "2eea730ebe3b4d169606e1668f5aba52" }),
		},
	},
});
