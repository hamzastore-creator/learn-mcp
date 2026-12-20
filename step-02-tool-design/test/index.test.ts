import { exports } from "cloudflare:workers";
import { expect, it } from "vite-plus/test";

const MCP_URL = "https://example.com/mcp";

// One tools/call against the stateless handler. The reply arrives either as
// plain JSON or as a Server-Sent Event, so we unwrap both shapes.
async function callTool(
	name: string,
	args: Record<string, unknown>,
): Promise<{
	isError?: boolean;
	structuredContent?: Record<string, unknown>;
	text: string;
}> {
	const response = await exports.default.fetch(MCP_URL, {
		method: "POST",
		headers: {
			"content-type": "application/json",
			accept: "application/json, text/event-stream",
		},
		body: JSON.stringify({
			jsonrpc: "2.0",
			id: 1,
			method: "tools/call",
			params: { name, arguments: args },
		}),
	});
	expect(response.status).toBe(200);

	const body = await response.text();
	const payload =
		body
			.split("\n")
			.find((line) => line.startsWith("data: "))
			?.slice("data: ".length) ?? body;

	const message = JSON.parse(payload) as {
		result?: {
			isError?: boolean;
			structuredContent?: Record<string, unknown>;
			content?: Array<{ type: string; text?: string }>;
		};
	};

	return {
		isError: message.result?.isError,
		structuredContent: message.result?.structuredContent,
		text: message.result?.content?.[0]?.text ?? "",
	};
}

it("saves a note, reads it back, lists it, then deletes it", async () => {
	const created = await callTool("create_note", {
		text: "Called Ali at Karachi Foods, wants a price list on Friday.",
	});
	expect(created.isError).toBeFalsy();
	const id = created.structuredContent?.id as string;
	expect(id).toBeTruthy();

	const fetched = await callTool("get_note", { id });
	expect(fetched.isError).toBeFalsy();
	expect(fetched.text).toContain("Karachi Foods");

	const listed = await callTool("list_notes", {});
	expect(listed.isError).toBeFalsy();
	const notes = listed.structuredContent?.notes as Array<{ id: string }>;
	expect(notes.some((note) => note.id === id)).toBe(true);

	const deleted = await callTool("delete_note", { id });
	expect(deleted.isError).toBeFalsy();

	// Deleting twice must fail with a recoverable message, not a crash.
	const missing = await callTool("get_note", { id });
	expect(missing.isError).toBe(true);
	expect(missing.text).toContain("list_notes");
});

it("refuses invalid input with an actionable error instead of crashing", async () => {
	// A sort value outside the enum is rejected before the handler runs, and
	// the message names the tool and the field so the model can correct it.
	const badSort = await callTool("list_notes", { sort: "recent" });
	expect(badSort.isError).toBe(true);
	expect(badSort.text).toContain("list_notes");
	expect(badSort.text).toContain("sort");

	// text is required and capped at 2000 characters.
	const tooLong = await callTool("create_note", { text: "x".repeat(2001) });
	expect(tooLong.isError).toBe(true);
	expect(tooLong.text).toContain("create_note");
	expect(tooLong.text).toContain("text");

	// A missing required argument behaves the same way.
	const missingId = await callTool("get_note", {});
	expect(missingId.isError).toBe(true);
	expect(missingId.text).toContain("get_note");
	expect(missingId.text).toContain("id");
});

it("keeps 20 concurrent create_note calls from mixing up their text", async () => {
	const texts = Array.from({ length: 20 }, (_, index) => `note text ${index}`);
	const created = await Promise.all(texts.map((text) => callTool("create_note", { text })));
	const ids = created.map((result) => result.structuredContent?.id as string);

	// All 20 requests are in flight at the same time, so any state shared
	// between requests would show up as one note's text leaking into another.
	const fetched = await Promise.all(ids.map((id) => callTool("get_note", { id })));
	for (const [index, result] of fetched.entries()) {
		expect(result.isError).toBeFalsy();
		expect(result.text).toBe(texts[index]);
	}

	// Clean up so repeated local runs stay small.
	await Promise.all(ids.map((id) => callTool("delete_note", { id })));
});
