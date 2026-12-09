# Step 00: Readiness Check — My results

## Tool versions

| Tool | Version |
| --- | --- |
| node | v26.15.0 |
| npm | 11.21.3 |
| git | 2.56.0.windows.2 |
| npx wrangler | 4.172.1 |

Node was upgraded from v24.20.0 (below the required 24.22.1) to the current LTS line during this step, so `node --version` now clears the MCP Inspector floor.

## The seven checks

| Check | Passed? | What I read |
| --- | --- | --- |
| 1. Git and GitHub | Partial | Fork and clone exist: `origin` is my fork (`hamzastore-creator/learn-mcp`), `upstream` is `panaversity/learn-mcp`, branch `main` in sync with `origin/main`. The second half of the test — reading the diff of this file, committing `step-00: readiness check`, tagging `step-00-done` and pushing — is done by me in GitHub Desktop after this file is written, so it is still pending. |
| 2. The terminal | Yes | Versions above all print. Set `$env:STOCKROOM_ENV = "dev"` and read it back (`dev`); a new shell prints nothing, because environment variables live in the process that set them, not on disk. |
| 3. Reading TypeScript | Yes | Answered the three `checkStock` questions against the README key: (1) quantity 2.5 returns `{ ok: false, message: "sku and a positive whole quantity are required" }` because `.int()` rejects decimals before any request; (2) `await` waits for the `fetch` promise; (3) a 404 returns `{ ok: false, message: "Stock service answered 404" }` because `res.ok` is false outside 200–299. |
| 4. HTTP, JSON and APIs | Yes | Ran `curl.exe -i https://api.github.com/repos/panaversity/learn-mcp` (live result: HTTP 200). Identified: 200 means success; `content-type: application/json` means the body is JSON; `"default_branch": "main"`; a nonexistent repo returns 404 Not Found. |
| 5. SQL basics | Yes | Predicted the query result against the README key: primary key gives each row a unique ID, foreign key connects tables (`orders.customer_id` → `customers.id`), `WHERE total > 100` filters before grouping (100 itself excluded), `GROUP BY` groups one customer's orders, and Karachi Foods sums 300 + 200 = **500** (the only row; Lahore Traders' sole order of 50 is filtered out, so it does not appear). |
| 6. Keeping secrets safe | Yes | `.gitignore` lines 11–13 keep `.dev.vars` out of git (`.dev.vars`, `.dev.vars.*`, with `!.dev.vars.example` kept committable). Answers: locally `NEON_URL` comes from `.dev.vars`; in production from `wrangler secret put NEON_URL`; if a real key is pushed, rotate/revoke it first — deleting the commit is not enough on a public fork. |
| 7. Working with Claude in a Claude project | Yes (through OpenCode) | Ran in an **OpenCode session instead of a Claude Project**, which the README does not name; recorded honestly below. A–E evidence: **A** — workspace `C:\Users\Hamza\Documents\GitHub\learn-mcp`, `origin` = my fork, `upstream` = panaversity, and never-commit instructions load from `AGENTS.md` (lines 20 and 40) via `CLAUDE.md` (`@AGENTS.md`); caveat: OpenCode has no named "project" object, the fork is a git remote rather than an attached project source, sessions stand in for threads, and skills come from the vendored `.claude/skills/` instead of Customize → Skills. **B** — plan mode: I proposed `Get-Location` with an explanation, the learner approved, then it ran as described. **C** — the learner started the `build-mcp-server` skill and asked which deployment model fits a server Claude and ChatGPT reach over the internet; answer: a **remote server over HTTP** (streamable HTTP), with no files edited. **D** — answered from observed settings, not instructions: the only config is `C:\Users\Hamza\.config\opencode\opencode.jsonc` (remote MCP `agent-factory` configured but not loaded this session; no `permission` block, so defaults apply; plan mode blocks edits); reads reach any path on disk, bash runs from the working directory subject to approval, webfetch is allowed unprompted, and no OpenCode-held GitHub token exists — git credentials come from Windows/Git, and I was told never to commit or push. **E** — verified read-only before this file was written: `git status` showed only one untracked file (`.claude/skills/build-mcp-server.zip`); `git log origin/main..HEAD` empty and no tags, so no commit exists that I did not make myself. After this file was created, `git status` shows two untracked files (the zip and this `NOTES.md`) — still no local commits and no tags; final re-check happens after I commit and push in GitHub Desktop. |

## Reflection

- What I learned: I learned that this hackathon is not only about writing code. I also need to understand coding concepts, read code carefully, answer technical questions, and explain why an answer is correct. I learned the basics of Git, terminal commands, TypeScript, HTTP, APIs, SQL, and keeping secrets safe. I also learned how to use an AI coding agent responsibly by reviewing its plan and approving actions.
- What was hard and how I got past it: The most challenging part was verifying things carefully before running commands and thinking through technical questions before answering. I also found it difficult to understand new concepts such as SQL, TypeScript, HTTP, and API responses. I overcame these challenges by taking things step by step, checking the official README, asking for explanations, practising with examples, and verifying results before moving forward. I also learned to review the AI agent's plan and approve only the actions I understood.
- What I will learn next on my own: I want to learn how to build MCP servers and MCP apps from beginner to advanced level. I also want to improve my Python and TypeScript programming skills, understand APIs and databases, and learn how to build, test, deploy, and sell practical AI-powered applications. I want to become confident in using AI agents and building real-world projects independently.
