import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

// This file is a teaching artifact. It is never imported by src/index.ts,
// so nothing here is registered on the server or reachable by a client.
// Every decision below is deliberately bad; read it next to the real
// get_note in src/index.ts and the notes in tool-design-comparison.md.

export function registerBadTool(server: McpServer) {
	server.registerTool(
		// Vague name: users ask "what did Priya say last week?", and claude.ai
		// loads tools on demand by matching those words against tool names.
		// "handle" matches nothing, so the tool never gets loaded or called.
		"handle",
		{
			// No description: the model sees only a name and a schema, so it
			// must guess what the tool does, what to pass, and what comes back.
			inputSchema: {
				// Loose schema: any value, nothing required, no limits. Bad
				// input is accepted here and fails deep inside the handler,
				// far from the model that could have corrected it.
				// (z.any() is intentionally untyped — that is the lesson.)
				data: z.any(),
			},
			// No title, no outputSchema, no annotations: the host gets no
			// human-readable label, no structured result to render, and no
			// readOnly/destructive hints to drive permission prompts.
		},
		async ({ data }) => {
			// Throws instead of returning a recoverable error: a missing or
			// malformed input crashes the call and the model learns nothing
			// about what to do next.
			const note = JSON.parse(data as string) as { id: string; text: string };
			if (!note.id) throw new Error("bad input");
			// Dumps raw JSON as prose: no structuredContent, so hosts cannot
			// render or verify the result, and the model must re-parse text.
			return { content: [{ type: "text", text: JSON.stringify(note) }] };
		},
	);
}
