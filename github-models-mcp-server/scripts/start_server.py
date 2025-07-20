#!/usr/bin/env python3
"""
Entry point для GitHub Models MCP Server
"""

from github_models_mcp.core.server import main
import sys
import asyncio
from pathlib import Path

# Додаємо шлях до github_models_mcp пакету
sys.path.insert(0, str(Path(__file__).parent.parent))


if __name__ == "__main__":
    asyncio.run(main())
