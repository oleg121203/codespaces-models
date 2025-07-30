import pytest
from unittest.mock import AsyncMock, MagicMock

from github_models_mcp.agents.sequential_reasoning_agent import SequentialReasoningAgent
from github_models_mcp.models.github_models import GitHubModelsClient


@pytest.mark.asyncio
async def test_sequential_reasoning_steps():
    mock_client = GitHubModelsClient("test_token")
    mock_client.smart_completion = AsyncMock(side_effect=[
        {"choices": [MagicMock(message=MagicMock(content="first"))]},
        {"choices": [MagicMock(message=MagicMock(content="second"))]},
    ])

    agent = SequentialReasoningAgent(mock_client)
    steps = ["step one", "step two"]
    result = await agent.sequential_reasoning("q", steps)

    assert result["step one"] == "first"
    assert result["step two"] == "second"
    assert mock_client.smart_completion.await_count == 2


@pytest.mark.asyncio
async def test_branching_summarization():
    mock_client = GitHubModelsClient("test_token")
    mock_client.smart_completion = AsyncMock(return_value={
        "choices": [MagicMock(message=MagicMock(content="summary"))]
    })

    agent = SequentialReasoningAgent(mock_client)
    summary = await agent.branching_summarization({"a": "one", "b": "two"})

    assert summary == "summary"
    assert mock_client.smart_completion.await_count == 1
