import os
import sys
import importlib

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

from github_models_mcp.config.settings import Settings


def test_env_overrides(monkeypatch):
    monkeypatch.setenv("GITHUB_TOKEN", "token123")
    monkeypatch.setenv("MCP_HOST", "0.0.0.0")
    monkeypatch.setenv("MCP_PORT", "1234")
    monkeypatch.setenv("DEFAULT_MODEL", "gpt-4o")
    monkeypatch.setenv("LOG_LEVEL", "DEBUG")

    # reload settings module to ensure env vars are read during dataclass init
    importlib.reload(importlib.import_module('github_models_mcp.config.settings'))
    from github_models_mcp.config.settings import Settings as ReloadedSettings

    settings = ReloadedSettings()
    assert settings.github_token == "token123"
    assert settings.server.host == "0.0.0.0"
    assert settings.server.port == 1234
    assert settings.models.default_model == "gpt-4o"
    assert settings.log_level == "DEBUG"
