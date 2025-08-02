#!/bin/bash

# Force unbuffered I/O and line flushing
exec stdbuf -i0 -o0 -e0 /workspaces/codespaces-models/models-mcp-server/models-mcp-server "$@"
