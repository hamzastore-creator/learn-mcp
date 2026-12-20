# Bad design vs good design: `handle` vs `get_note`

`src/bad-tool.ts` holds a deliberately broken version of the same job the real
`get_note` does. Nothing imports it — it never runs. Read them side by side.

| | `handle` (bad) | `get_note` (good) |
| --- | --- | --- |
| **Name** | `handle` — matches no words a user would type | `get_note` — contains "get" and "note", the words in "get me the note about Karachi Foods" |
| **Description** | none — the model must guess the tool's purpose | one sentence saying what it does and when to use it |
| **Input schema** | `data: z.any()` — anything accepted, nothing required, no limits | `id: z.string().min(1).max(100)` — one required field, bounded |
| **Title / output schema / annotations** | all missing | `title`, `outputSchema`, `readOnlyHint: true` |
| **Result** | raw JSON dumped into a text blob | short text summary plus validated `structuredContent` |
| **Failure** | `throw new Error("bad input")` — opaque crash | `isError: true` with "No note with id … Call list_notes to see the ids that exist." |

## Why `get_note` gets called correctly more often

**Names are search keys.** claude.ai loads tools on demand: when you ask a
question, it searches tool names for your words. `get_note` contains the words
in "get the note from Ali". `handle` matches none of them, so discovery is far
less reliable — the tool may be skipped while the model works around it or
fails, though a vague name does not guarantee it will never be loaded.

**Descriptions are prompts.** The description is the only place the model
learns what a tool is for and when to reach for it. With no description,
`handle` competes with every other tool on name alone, and a guess is as
likely as a hit.

**Schemas are guardrails.** `z.any()` accepts `{"data": 42}` and only fails
deep inside `JSON.parse`, where the model cannot see what went wrong. The real
schema rejects a bad id before the handler runs, and the error names the field
and the limit, so the model retries with the fix in one step.

**Annotations are permission UX.** `readOnlyHint: true` is guidance to the
host: it signals that `get_note` is a safe read, and a host that trusts the
hint may choose to skip a confirmation prompt. It is not a guarantee —
confirmation behavior depends on the host's own policies, and a host that
ignores annotations will still prompt. Without annotations the host has no
signal at all and must assume the worst, so `handle` would more often nag the
user even for a plain lookup — and nagged users approve less, or the model
avoids the tool.

**Errors are instructions.** A thrown `"bad input"` tells the model nothing.
The recoverable `isError` message names the missing id and points at
`list_notes`, so the very next call is the correct one.

The pattern generalises: a tool that is easy to *find*, easy to *understand*,
hard to *misuse* and honest when it *fails* gets called correctly far more
often than one that depends on the model guessing.
