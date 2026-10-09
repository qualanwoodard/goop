# Goop

- `backend/`: Go module and gateway server.
- `web/`: React + TypeScript frontend. See [the frontend guide](web/README.md).
- `deploy/`: Infrastructure configuration.
- `docs/`: Architecture notes.

Open this repository in the devcontainer to get the development tools and frontend
dependencies installed automatically.

Run the backend in one terminal:

```bash
cd backend
go run ./cmd/goop-gateway
```

Run the frontend in another terminal:

```bash
cd web
npm run dev
```

Open http://localhost:5173. The frontend currently runs as a local UI prototype
without an API proxy.
The backend currently exposes `/health`; chat integration is still to come.

Run Go checks from `backend/`:

```bash
go test ./...
go vet ./...
```
