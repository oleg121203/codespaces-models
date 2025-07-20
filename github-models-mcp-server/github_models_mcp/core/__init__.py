"""Core module for MCP server functionality."""

try:
    from .server import MCPServer
    __all__ = ["MCPServer"]
except ImportError:
    __all__ = []
