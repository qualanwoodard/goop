# Goop

- `web/`: Standalone React + TypeScript UI prototype. See [the frontend guide](web/README.md).
- `backend/`: Empty Go service structure for future implementation. See [backend layout](backend/README.md).
- `api/`: Reserved for contracts once the API is designed.
- `ml/`: Python work.
- `deploy/`: Infrastructure configuration.
- `docs/`: Design notes.

Open this repository in the devcontainer to install the development tools and
frontend dependencies automatically. Start the frontend:

```bash
cd web
npm run dev
```

The devcontainer also registers Paper MCP with Codex. Keep Paper Desktop running
on your Mac with a file open, then start a new Codex session inside the container.
It connects through Docker Desktop's `host.docker.internal:29979` using Paper's
[supported HTTP endpoint](https://paper.design/docs/mcp); the Mac's `paper` CLI
cannot run inside the Linux container. A localhost `Host` header satisfies Paper's
host validation, using Codex's [MCP HTTP header configuration](https://developers.openai.com/codex/mcp).

For an existing container, run `bash .devcontainer/setup-paper-mcp.sh` once and
restart Codex (or rebuild the container). Check registration with
`codex mcp get paper`. Rerunning setup replaces only the `paper` MCP entry.

Open http://localhost:5173. All interactions use browser-local placeholders;
no backend process or API is required. Returning home or reloading discards the
preview. Attachments display metadata without uploading files.

Backend services and API contracts are intentionally unimplemented. The UI's
experiences and mediums describe presentation concepts, not a required API model.
