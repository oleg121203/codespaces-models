#!/usr/bin/env python3
"""
Entry point для GitHub Models MCP Server
"""

import asyncio
import sys
from pathlib import Path

from github_models_mcp.core.server import main

# Додаємо шлях до github_models_mcp пакету
sys.path.insert(0, str(Path(__file__).parent.parent))


if __name__ == "__main__":
    asyncio.run(main())
