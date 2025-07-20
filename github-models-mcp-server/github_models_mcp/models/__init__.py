"""Models module for GitHub Models integration."""

try:
    from .github_models import GitHubModelsClient
    __all__ = ["GitHubModelsClient"]
except ImportError:
    __all__ = []
