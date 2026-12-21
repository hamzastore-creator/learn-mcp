https://learn-mcp-step-02.ha4679397.workers.dev/mcp

# NOTES.md — Step 02: Designing Good Tools

My notes for this step. This file is mine; the step's `README.md` belongs to the bootcamp.

## Run

```bash
npm install
npm run dev
```

`cf dev` runs the Worker through the Cloudflare Vite plugin, so the endpoint is Vite's
port, not `8787`. Use `localhost`, not `127.0.0.1`. Take the port from Vite's output if
5173 is already taken.

## Test

| Command | What it checks |
| --- | --- |
| `npm run typecheck` | `cf workers types` then `tsc --noEmit` |
| `npm test` | Vitest in the Workers runtime |
| `npm run check` | types + lint + format (`vp check`) |

The live endpoint was tested directly over HTTP in both clients, with no MCP Inspector
step for this step.

## Deploy

```bash
npm run deploy        # cf deploy
```

**Deployed.** The Worker is live at the top of this file (`learn-mcp-step-02` in
`cloudflare.config.ts`). Authentication used the same restricted Cloudflare API token
approach as step 01 (`Workers Scripts: Edit`, stored outside this repo; no token, secret
or account id appears in this folder). No secrets are needed for this step: there is no
`.dev.vars`, because Better Auth starts at step 4.

The notes live in the KV namespace bound as `NOTES` in `cloudflare.config.ts`, created
for this step and not shared with any other step. Notes are stored there rather than in
the Worker's memory, because Cloudflare runs many copies of the Worker.

## Tested against the live server

All five tests passed in **Claude** and all five passed in **ChatGPT** against
`https://learn-mcp-step-02.ha4679397.workers.dev/mcp`:

- `list_notes` — lists saved notes as short summaries, newest first
- `create_note` — saves a note and returns its id and creation time
- `get_note` — returns one note's full text by id
- `delete_note` — deletes one note and confirms it is gone
- missing-note error handling — `get_note` / `delete_note` on an unknown id return a
  clear, recoverable error suggesting `list_notes`, not a thrown failure

## Screenshots

- `claude.png` — model choosing the right notes tool in Claude
- `chatgpt.png` — model choosing the right notes tool in ChatGPT

## Files

- `src/index.ts` — `createServer()` registers `list_notes`, `get_note`, `create_note`
  and `delete_note`; one module-level `createMcpHandler(createServer)` holds only the
  factory, never request data.
- `src/bad-tool.ts` — the deliberately badly designed tool for the comparison.
- `tool-design-comparison.md` — why the good version gets called correctly more often.
- `cloudflare.config.ts` — worker name `learn-mcp-step-02`, compatibility date, the
  `NOTES` KV binding, entrypoint.
- `test/index.test.ts` — tests run in the Workers runtime.

## Practice

Practice: [PLACEHOLDER — your one line of answers, e.g. `Practice: 1 B, 2 D, 3 A, …`,
written before opening the answers, then marked]

## Open

None — Step 02 completed.

## Reflection

**(1) What I learned:**

I learned how to design clear and useful MCP tools with proper names, descriptions, input schemas, structured outputs, and annotations. I also learned how to use Cloudflare KV to store notes persistently instead of relying on in-memory storage.

**(2) What was hard, and how I got past it:**

The most challenging part was configuring Cloudflare API token permissions and deploying the Worker. I solved this by creating a restricted API token, configuring the KV namespace, and testing the deployed server step by step.

**(3) What I will learn next on my own:**

I want to learn how to connect MCP tools with databases, improve error handling, and add authentication so that users can securely manage their own data.
