#!/bin/bash
# Quick startup check script for devcontainer
set -e  # Exit on error

# Load environment variables  
source /workspaces/codespaces-models/.env 2>/dev/null || true

# Simple token check
echo "Container started. Checking GitHub token..."
if [ -z "$GITHUB_TOKEN" ]; then
    echo "⚠️  Please set GITHUB_TOKEN for full functionality"
    echo "💡 Run: gh auth login or export GITHUB_TOKEN=your_token"
else
    echo "✅ GitHub token is configured"
fi

# Exit successfully regardless
exit 0
