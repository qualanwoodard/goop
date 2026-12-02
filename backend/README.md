# Backend

All backend Go projects share the module `github.com/qualanwoodard/goop/backend`
in this directory. Add dependencies from here with `go get`, and run all backend
tests with:

```bash
cd backend
go test ./...
```

Each application remains a separate executable:

```bash
go run ./s3files
```

To run with its configured IAM role and the repository-root `.env`, use
`goop run s3files` from anywhere inside the repository.

To add an application, create `backend/<name>/main.go` with `package main` and
its own `deploy.yml`. Do not create another `go.mod`. Keep project-specific
Terraform files and embedded state beside that application's source.

Shared packages such as `tfconfig` are imported directly:

```go
import "github.com/qualanwoodard/goop/backend/tfconfig"
```

Project-only packages can live under `<name>/internal/`. For example, s3files
imports `github.com/qualanwoodard/goop/backend/s3files/internal/config`.
