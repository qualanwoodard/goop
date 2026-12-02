# Terraform helper

Install from `tools/` with `go install ./goop`. Run `goop terraform <directory>`
to run Terraform init and apply, with the normal approval prompt. Additional
arguments are forwarded to apply.

The helper finds the repository root (the enclosing directory with `.git`),
starting from the Terraform target directory, and loads only that root's `.env`.
Nested `.env` files are ignored. Using the AWS CLI, the helper always assumes
the role named `terraform` in the source credentials' AWS account before running
both `terraform init` and `terraform apply`. The target directory does not need
`deploy.yml`; project `iamRole` settings are only used by `goop run`.

Both Terraform processes receive the temporary role credentials alongside other
environment variables. Failed role assumption stops the command before Terraform
starts.

The role must already exist, trust the source IAM identity, and have the required
provisioning permissions. Actual AWS root-user credentials cannot assume roles.
The one-hour session is shared by init and apply and is not refreshed automatically.

For example, from `backend/terraform`, run `goop terraform .` to use
the fixed `terraform` role. Terraform does not run directly with the
source credentials from the root `.env`.

## Shared provider cache

`goop terraform` creates a shared provider cache under the user's cache directory
at `goop/terraform/providers` and sets `TF_PLUGIN_CACHE_DIR` for both init and
apply. On Linux this is normally `~/.cache/goop/terraform/providers`, or
`$XDG_CACHE_HOME/goop/terraform/providers` when configured.

To choose another location, set `TF_PLUGIN_CACHE_DIR` in your shell or the root
`.env` (the root `.env` takes precedence). The helper creates the directory if
needed. Relative paths are resolved from the Terraform target directory; use an
absolute path to share an override across projects.

Project-local `.terraform/providers/` directories still exist; Terraform can
link provider binaries from the shared cache instead of downloading separate
copies. Existing installations are left in place. Keep `.terraform/` ignored
and continue committing `.terraform.lock.hcl` files.
