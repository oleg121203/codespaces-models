#!/bin/bash
echo "Повертаємо повільні тайм-аути..."
sed -i 's/"models-mcp.initializationTimeout": 30000/"models-mcp.initializationTimeout": 120000/' /workspaces/codespaces-models/.vscode/settings.json
sed -i 's/"models-mcp.requestTimeout": 15000/"models-mcp.requestTimeout": 60000/' /workspaces/codespaces-models/.vscode/settings.json
echo "✅ Тайм-аути повернено до 120s/60s"
