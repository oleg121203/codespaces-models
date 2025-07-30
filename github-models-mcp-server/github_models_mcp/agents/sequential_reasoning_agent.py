"""Sequential reasoning agent with branching summarization."""

from typing import Dict, List

from ..models.github_models import GitHubModelsClient


class SequentialReasoningAgent:
    """Agent that performs reasoning in multiple sequential steps."""

    def __init__(self, client: GitHubModelsClient) -> None:
        self.client = client

    async def sequential_reasoning(
        self, question: str, steps: List[str]
    ) -> Dict[str, str]:
        """Run sequential reasoning for the provided steps."""
        results: Dict[str, str] = {}
        summary = ""
        for idx, step in enumerate(steps, 1):
            prompt = (
                f"Step {idx}/{len(steps)}: {step}\n"
                f"Question: {question}\n"
                f"Previous summary: {summary}"
            )
            response = await self.client.smart_completion(
                messages=[{"role": "user", "content": prompt}],
                task_type="sequential_reasoning",
                temperature=0.2,
                max_tokens=1000,
            )
            content = response["choices"][0]["message"]["content"]
            results[step] = content
            summary += f"{step}: {content}\n"
        return results

    async def branching_summarization(self, branches: Dict[str, str]) -> str:
        """Summarize results from multiple branches."""
        prompt_lines = ["Summarize the following branches:"]
        for name, text in branches.items():
            prompt_lines.append(f"- {name}: {text}")
        prompt = "\n".join(prompt_lines)
        response = await self.client.smart_completion(
            messages=[{"role": "user", "content": prompt}],
            task_type="summarization",
            temperature=0.3,
            max_tokens=1500,
        )
        return response["choices"][0]["message"]["content"]
