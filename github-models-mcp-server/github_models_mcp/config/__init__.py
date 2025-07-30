"""Configuration module."""

try:
    from .settings import config
    __all__ = ["config"]
except ImportError:
    __all__ = []
