# Development Plan

This plan outlines three levels of using the GitHub MCP server with Chat Copilot.

## Level 1 – Basic Setup
1. Create a `.env` file from `.env-sample` and add your GitHub token.
2. Start the local MCP server with `./scripts/run_mcp_server.sh`.
3. Open Copilot Chat and ensure agent mode is enabled. The `.vscode/mcp.json` configuration connects Copilot to the server.

## Level 2 – Working with Samples
1. Browse the `samples` directory for examples of interacting with models.
2. Use Copilot Chat commands to run these samples while the MCP server is running.
3. Experiment with repository tools (issues, pull requests, searches) directly from chat.

## Level 3 – Advanced Integration
1. Combine server tools with your own scripts for automation.
2. Explore using CodeX or other models if tokens are available.
3. Document any workflows you build so they can be reproduced.
