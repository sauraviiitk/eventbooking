# AI chat history

**Tool:** Claude Code (Anthropic), running in VS Code on a Claude Pro plan.

The whole project was built in one Claude Code session.
[claude-code-session.jsonl](claude-code-session.jsonl) is that session's transcript,
exactly as Claude Code saves it: one JSON record per line, with every message, tool call
and tool result in order. It has not been summarised or edited.

Only these values were redacted, replaced with a `[REDACTED_…]` or `[USER]` marker:

- credentials: a database password and an API key
- personal details: an email address and an IP address
- local file paths: the Windows user folder name

The session ran past the moment this copy was taken, so its last few steps (committing
and pushing this folder) are not included.
