import { exports } from "cloudflare:workers";
import { expect, it } from "vite-plus/test";

const MCP_URL = "https://example.com/mcp";

// One tools/call against the stateless handler. The reply arrives either as
// plain JSON or as a Server-Sent Event, so we unwrap both shapes.
async function callGreet(name: string): Promise<string> {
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
			params: { name: "greet", arguments: { name } },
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
			structuredContent?: { greeting?: string };
			content?: Array<{ type: string; text?: string }>;
			isError?: boolean;
		};
	};

	expect(message.result?.isError).toBeFalsy();
	return message.result?.structuredContent?.greeting ?? message.result?.content?.[0]?.text ?? "";
}

it("keeps 20 concurrent greet calls from mixing up their names", async () => {
	const names = Array.from({ length: 20 }, (_, index) => `user-${index}`);

	// All 20 requests are in flight at the same time, so any state shared
	// between requests would show up as one name leaking into another reply.
	const greetings = await Promise.all(names.map((name) => callGreet(name)));

	for (const [index, name] of names.entries()) {
		expect(greetings[index]).toBe(`Hello, ${name}!`);
	}
});
