import { env } from "cloudflare:workers";
import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

// Notes live in the NOTES KV binding, never in this module's memory: Cloudflare
// runs many copies of the Worker, a copy's memory is invisible to the others,
// and memory is wiped on every restart or deploy. Every copy reads the same
// KV namespace instead.
const NOTE_PREFIX = "note:";
const EXCERPT_LENGTH = 80;
const MAX_NOTE_LENGTH = 2000;

interface Note {
	id: string;
	text: string;
	createdAt: string;
}

function noteKey(id: string): string {
	return `${NOTE_PREFIX}${id}`;
}

async function readNote(id: string): Promise<Note | null> {
	const raw = await env.NOTES.get(noteKey(id));
	if (raw === null) return null;
	return JSON.parse(raw) as Note;
}

function createServer(): McpServer {
	const server = new McpServer({ name: "learn-mcp-step-02", version: "0.1.0" });

	server.registerTool(
		"list_notes",
		{
			title: "List notes",
			description:
				"List saved notes as short summaries (id, first characters, creation time), newest first by default. Use when the user asks what notes exist or needs a note's id; to read one note in full, use get_note.",
			inputSchema: z.object({
				sort: z.enum(["newest", "oldest"]).default("newest").describe("Order by creation time."),
				limit: z
					.number()
					.int()
					.min(1)
					.max(50)
					.default(20)
					.describe("Maximum notes to return, 1 to 50."),
			}),
			outputSchema: z.object({
				notes: z.array(
					z.object({
						id: z.string(),
						excerpt: z.string(),
						createdAt: z.string(),
					}),
				),
				count: z.number(),
			}),
			annotations: { readOnlyHint: true, destructiveHint: false },
		},
		async ({ sort, limit }) => {
			// One page of keys, then their values: notes scale is small enough
			// to read every value so the list can sort by creation time.
			const listed = await env.NOTES.list({ prefix: NOTE_PREFIX });
			const notes = (
				await Promise.all(
					listed.keys.map(async (key) => {
						const raw = await env.NOTES.get(key.name);
						return raw === null ? null : (JSON.parse(raw) as Note);
					}),
				)
			).filter((note): note is Note => note !== null);

			notes.sort((a, b) =>
				sort === "newest"
					? b.createdAt.localeCompare(a.createdAt)
					: a.createdAt.localeCompare(b.createdAt),
			);
			const page = notes.slice(0, limit).map((note) => ({
				id: note.id,
				excerpt:
					note.text.slice(0, EXCERPT_LENGTH) + (note.text.length > EXCERPT_LENGTH ? "…" : ""),
				createdAt: note.createdAt,
			}));

			return {
				content: [
					{
						type: "text",
						text: page.length
							? `${page.length} note${page.length === 1 ? "" : "s"}:\n${page
									.map((note) => `- ${note.id}: ${note.excerpt}`)
									.join("\n")}`
							: "No notes yet.",
					},
				],
				structuredContent: { notes: page, count: page.length },
			};
		},
	);

	server.registerTool(
		"get_note",
		{
			title: "Get note",
			description:
				"Return one note's full text and creation time by id. Use list_notes first when you do not know the id.",
			inputSchema: z.object({
				id: z
					.string()
					.min(1)
					.max(100)
					.describe("The note's id, as returned by list_notes or create_note."),
			}),
			outputSchema: z.object({
				id: z.string(),
				text: z.string(),
				createdAt: z.string(),
			}),
			annotations: { readOnlyHint: true, destructiveHint: false },
		},
		async ({ id }) => {
			const note = await readNote(id);
			if (note === null) {
				return {
					isError: true,
					content: [
						{
							type: "text",
							text: `No note with id "${id}". Call list_notes to see the ids that exist.`,
						},
					],
				};
			}
			return {
				content: [{ type: "text", text: note.text }],
				structuredContent: {
					id: note.id,
					text: note.text,
					createdAt: note.createdAt,
				},
			};
		},
	);

	server.registerTool(
		"create_note",
		{
			title: "Create note",
			description:
				"Save a new note and return its id and creation time. Use when the user wants to record or keep something; find it later with list_notes or get_note.",
			inputSchema: z.object({
				text: z
					.string()
					.min(1)
					.max(MAX_NOTE_LENGTH)
					.describe("The note's full text, 1 to 2000 characters."),
			}),
			outputSchema: z.object({
				id: z.string(),
				createdAt: z.string(),
			}),
			annotations: { readOnlyHint: false, destructiveHint: false },
		},
		async ({ text }) => {
			const note: Note = {
				id: crypto.randomUUID(),
				text,
				createdAt: new Date().toISOString(),
			};
			await env.NOTES.put(noteKey(note.id), JSON.stringify(note));
			return {
				content: [{ type: "text", text: `Created note ${note.id}.` }],
				structuredContent: { id: note.id, createdAt: note.createdAt },
			};
		},
	);

	server.registerTool(
		"delete_note",
		{
			title: "Delete note",
			description:
				"Permanently delete one note by id and confirm it is gone; it cannot be undone. Use when the user asks to remove or discard a note. Use list_notes first when you do not know the id.",
			inputSchema: z.object({
				id: z.string().min(1).max(100).describe("The note's id, as returned by list_notes."),
			}),
			outputSchema: z.object({
				deleted: z.boolean(),
				id: z.string(),
			}),
			annotations: { readOnlyHint: false, destructiveHint: true },
		},
		async ({ id }) => {
			const note = await readNote(id);
			if (note === null) {
				return {
					isError: true,
					content: [
						{
							type: "text",
							text: `No note with id "${id}". Call list_notes to see the ids that exist.`,
						},
					],
				};
			}
			await env.NOTES.delete(noteKey(id));
			return {
				content: [{ type: "text", text: `Deleted note ${id}.` }],
				structuredContent: { deleted: true, id },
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
