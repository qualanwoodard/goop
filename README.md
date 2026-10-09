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

Open http://localhost:5173. The frontend proxies `/api` to the Go gateway.
Its demo experience service owns resumable sessions and keeps response work running
when the page closes. Sending from home lets the backend route to an existing
experience or create a new one.

Experiences currently live in backend process memory: page closure preserves them,
but restarting the backend clears them. Responses are scripted local demos.
See [experiences and mediums](docs/experience-design.md) for the model and API.

Run Go checks from `backend/`:

```bash
go test ./...
go vet ./...
```
