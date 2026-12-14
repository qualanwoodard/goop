# Goop

- `web/`: Standalone React + TypeScript UI prototype. See [the frontend guide](web/README.md).
- `backend/`: Empty Go service structure for future implementation. See [backend layout](backend/README.md).
- `api/`: Reserved for contracts once the API is designed.
- `ml/`: Python work.
- `deploy/`: Infrastructure configuration.
- `docs/`: Design notes.

The devcontainer has Go only. Start the frontend (Node.js 24) from your machine:

```bash
cd web
npm run dev
```

Open http://localhost:5173. All interactions use browser-local placeholders;
no backend process or API is required. Returning home or reloading discards the
preview. Attachments display metadata without uploading files.

Backend services and API contracts are intentionally unimplemented. The UI's
experiences and mediums describe presentation concepts, not a required API model.
