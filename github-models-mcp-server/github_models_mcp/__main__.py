#!/usr/bin/env python3
"""
Entry point for GitHub Models MCP Server module
"""

import asyncio
import sys
from .core.server import main

if __name__ == "__main__":
    asyncio.run(main())
