import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

function isValidTimeZone(timeZone: string): boolean {
	try {
		new Intl.DateTimeFormat("en-US", { timeZone });
		return true;
	} catch {
		return false;
	}
}

function createServer(): McpServer {
	const server = new McpServer({ name: "learn-mcp-step-02", version: "0.1.0" });

	server.registerTool(
		"greet",
		{
			title: "Greet",
			description:
				"Return a friendly greeting for a person or company by name. Use for hellos, introductions and welcome messages; for date or time questions, use get_time instead.",
			inputSchema: z.object({
				name: z
					.string()
					.min(1)
					.max(100)
					.describe("Who to greet, for example 'Amir' or 'Stockroom'."),
			}),
			outputSchema: z.object({
				greeting: z.string().describe("The greeting to show the user."),
			}),
			annotations: { readOnlyHint: true },
		},
		async ({ name }) => {
			const greeting = `Hello, ${name}!`;
			return {
				content: [{ type: "text", text: greeting }],
				structuredContent: { greeting },
			};
		},
	);

	server.registerTool(
		"get_time",
		{
			title: "Get time",
			description:
				"Return the current date and time in an IANA time zone, for example 'Asia/Karachi'. Use for 'what time is it', today's date and deadline questions; for greetings, use greet instead.",
			inputSchema: z.object({
				timezone: z
					.string()
					.optional()
					.describe(
						"IANA time zone name such as 'Asia/Karachi' or 'America/New_York'. Defaults to 'UTC'.",
					),
			}),
			outputSchema: z.object({
				iso: z.string().describe("Current time as an ISO 8601 string in UTC."),
				timezone: z.string().describe("The time zone the time was requested in."),
				formatted: z.string().describe("Human-readable date and time in that time zone."),
			}),
			annotations: { readOnlyHint: true },
		},
		async ({ timezone }) => {
			const timeZone = timezone ?? "UTC";
			if (!isValidTimeZone(timeZone)) {
				return {
					isError: true,
					content: [
						{
							type: "text",
							text: `Unknown IANA time zone "${timeZone}". Use a name like "Asia/Karachi" or "America/New_York", or omit timezone for UTC.`,
						},
					],
				};
			}
			const now = new Date();
			const formatted = new Intl.DateTimeFormat("en-GB", {
				timeZone,
				dateStyle: "full",
				timeStyle: "long",
			}).format(now);
			return {
				content: [{ type: "text", text: formatted }],
				structuredContent: {
					iso: now.toISOString(),
					timezone: timeZone,
					formatted,
				},
			};
		},
	);

	return server;
}

// Created once at module level: it holds only the factory, never request data.
// Every request builds a fresh McpServer inside createServer().
const handler = createMcpHandler(createServer);

export default {
	fetch(request, env, ctx) {
		return handler(request, env, ctx);
	},
} satisfies ExportedHandler;
