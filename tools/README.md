# Goop developer tools

Install or update from this directory:

```bash
go install ./goop
```

After installing this version once, rebuild with local changes from anywhere
inside the checkout:

```bash
goop update
```

This runs `go install ./goop` from the checkout's `tools/` directory, including
uncommitted changes. It installs to Go's normal destination (`GOBIN`, or
`GOPATH/bin`) and does not require or load `.env`.

From anywhere inside the repository, run a backend Go project by name:

```bash
goop run s3files
```

This runs `go run .` in `backend/s3files`, using the shared `backend/go.mod`.
Projects do not need individual modules. You can also use a directory:

```bash
cd backend/s3files
goop run .
```

Arguments after the project are passed to the application, including flags:

```bash
goop run s3files --example value
```

Both `goop run` and `goop terraform` load only the repository-root `.env` and
ignore nested `.env` files. A missing root `.env` is an error.

## Project roles

Each project used by `goop run` must have a `deploy.yml` file:

```yaml
iamRole: s3files-dev
```

The role can be a name (or path) in the source credentials' AWS account, or a full
role ARN. Bare names are used directly: `iamRole: s3files` resolves to
`role/s3files`. Explicit paths and full ARNs are used as written.
`goop terraform` always assumes the role named `terraform` in the source account.
It does not require `deploy.yml` and ignores project runtime role settings.

Other metadata fields can be added later.

Both commands require the AWS CLI on `PATH`. They use `AWS_ACCESS_KEY_ID` and
`AWS_SECRET_ACCESS_KEY` explicitly from the root `.env`, plus `AWS_SESSION_TOKEN`
if those source credentials are temporary. Inherited AWS profiles and session
tokens are ignored. They call STS GetCallerIdentity and AssumeRole, then run the
project command with the returned access key, secret key, and session token. Source
credentials are replaced before the project starts. Other root `.env` values
are still passed through and override matching shell variables.

The role must already exist, trust the source identity, and have the required runtime or provisioning
permissions. The source identity must be allowed to assume it. Actual AWS account
root-user credentials cannot assume roles: put suitable IAM credentials in the
repository-root `.env` instead. Neither command creates roles or falls back to
source credentials when assuming the role fails.

Sessions last one hour and are not automatically refreshed; restart the command
after credentials expire. Standard input, output, and errors are attached to your
terminal.

To initialize and apply Terraform, run `goop terraform <directory>`.

Terraform uses the fixed `terraform` role for both init and apply. This role must
exist before running the command; a project cannot bootstrap the role it needs
to assume.

## Project sync

Regenerate a backend project's dependency injector with the pinned Wire tool:

```bash
goop sync s3files
```

You can also specify a project directory (`goop sync backend/s3files`), or run
`goop sync` / `goop sync .` from the project directory. The command runs
`go tool wire .` inside the project's `wire/` directory. It requires `wire/wire.go`
and a module that declares Wire as a Go tool. It works before `wire_gen.go` exists.
Generation does not load `.env`, assume an AWS role, or run the application.
