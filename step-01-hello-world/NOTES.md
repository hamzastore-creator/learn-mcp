https://learn-mcp-step-01.ha4679397.workers.dev/mcp

# NOTES.md — Step 01: Hello World

My notes for this step. This file is mine; the step's `README.md` belongs to the bootcamp.

## Run

```bash
npm install
npm run dev
```

`cf dev` runs the Worker through the Cloudflare Vite plugin, so the endpoint is Vite's
port, not `8787`. On this machine it came up at:

```
http://localhost:5173/mcp
```

Use `localhost`, not `127.0.0.1` — Vite binds `::1` only, so `127.0.0.1` gets connection
refused. If 5173 is already taken, Vite prints the port it chose; take the URL from its
output.

## Test

| Command | What it checks |
| --- | --- |
| `npm run typecheck` | `cf workers types` then `tsc --noEmit` |
| `npm test` | Vitest in the Workers runtime: 20 concurrent `greet` calls must not mix up names |
| `npm run check` | types + lint + format (`vp check`) |

Manual check with the MCP Inspector against the local Worker:

```bash
npx @modelcontextprotocol/inspector http://localhost:5173/mcp
```

Or plain JSON-RPC:

```bash
curl -s -X POST http://localhost:5173/mcp \
  -H 'content-type: application/json' \
  -H 'accept: application/json, text/event-stream' \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

Expected: the `greet` and `get_time` tools. Two responses look wrong but are correct —
`GET /mcp` returns `405 Method not allowed` (stateless handler, POST only) and `GET /`
returns `404` (only `/mcp` is routed).

## Deploy

```bash
npm run deploy        # cf deploy
```

**Deployed.** The Worker is live at the top of this file, and the worker name lives in
`cloudflare.config.ts`.

Authentication used a **restricted Cloudflare API token**, scoped to the selected
account with the `Workers Scripts: Edit` permission — stored outside this repo, and never
written into any file here. I did not use `npx cf auth login`, which would have asked
Cloudflare for the CLI's whole default scope set (479 scopes plus `offline_access` = 480)
and been far more than this step requires. No token, secret or account id appears in this
step folder.

## Tested against the live server

Both tools were exercised through Claude's custom connector pointed at the live URL:

- `greet` returned `Hello, Hamza!` with matching `structuredContent`.
- `get_time` returned the correct ISO timestamp, IANA zone and human-readable line for
  `Asia/Karachi`.

## Files

- `src/index.ts` — `createServer()` builds a fresh `McpServer` with `greet` and `get_time`;
  one module-level `createMcpHandler(createServer)` holds only the factory, never request data.
- `cloudflare.config.ts` — worker name, compatibility date, entrypoint.
- `test/index.test.ts` — the concurrency test.
- `vite.config.ts`, `vitest.config.ts`, `tsconfig.json` — build, test and type tooling.

## Open

- `npm run check` still flags formatting in `README.md`. Bootcamp-owned, so left alone.
- No test yet for `get_time` or its invalid-time-zone error path.

## Reflection

**(1) What I learned:**

I learned how to build a stateless MCP server using TypeScript, register tools such as `greet` and `get_time`, test them locally, and deploy the server to Cloudflare Workers. I also learned how to connect the deployed MCP server to Claude.

**(2) What was hard, and how I got past it:**

The most challenging part was Cloudflare authentication and permissions. The default CLI login requested more permissions than I was comfortable granting, so I created a restricted API token with only the required Workers Scripts: Edit permission. I then deployed successfully and tested both tools through Claude.

**(3) What I will learn next on my own:**

I will learn how to create more advanced MCP tools, understand how MCP clients communicate with servers, improve error handling and automated tests, and explore how to connect MCP servers with other AI applications.
