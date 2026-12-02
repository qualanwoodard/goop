#!/usr/bin/env bash
set -euo pipefail

# Paper runs on the Docker Desktop host; its macOS CLI cannot run in Linux.
# `mcp add` replaces the Paper entry, so rerunning this setup is safe.
codex mcp add paper --url http://host.docker.internal:29979/mcp

# Paper validates the Host header against its local listener address.
cat >> "${CODEX_HOME:-$HOME/.codex}/config.toml" <<'TOML'

[mcp_servers.paper.http_headers]
Host = "127.0.0.1:29979"
TOML
