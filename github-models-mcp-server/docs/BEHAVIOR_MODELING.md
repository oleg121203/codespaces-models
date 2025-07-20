# Моделювання поведінки для MCP сервера

Модуль моделювання поведінки дозволяє аналізувати та оптимізувати поведінку GitHub Models MCP сервера на основі вивчення моделей поведінки проекту.

## Основні можливості

1. **Створення моделей поведінки** на основі аналізу проекту та цілей користувача
2. **Аналіз моделей** з оцінкою сильних і слабких сторін
3. **Генерація коду** на основі моделей поведінки
4. **Застосування моделей** до існуючих файлів для рефакторингу
5. **Інтеграція з CLI** для легкого використання в командному рядку

## Компоненти системи моделювання поведінки

### Класи даних

- `BehaviorGoal`: представляє ціль моделі поведінки
- `BehaviorAction`: представляє конкретну дію для досягнення цілей
- `BehaviorModel`: повна модель поведінки системи

### Агент моделювання поведінки

`BehaviorModelingAgent` надає функціональність для роботи з моделями поведінки:

- Створення моделей поведінки на основі аналізу проекту
- Завантаження та збереження моделей в JSON форматі
- Аналіз моделей з SWOT-аналізом та рекомендаціями
- Генерація коду на основі моделей
- Застосування моделей для модифікації існуючого коду

## Використання CLI

Для зручної роботи з моделями поведінки створено CLI інтерфейс:

```bash
# Завантаження моделі
python behavior_model_cli.py load path/to/model.json -v

# Аналіз моделі
python behavior_model_cli.py analyze path/to/model.json -o analysis_results.json

# Застосування моделі до файлу
python behavior_model_cli.py apply path/to/model.json path/to/file.py -t refactoring

# Генерація коду на основі моделі
python behavior_model_cli.py generate-code path/to/model.json output_file.py -a class -o generated_code.py

# Генерація CLI інтеграції
python behavior_model_cli.py generate-cli path/to/model.json -o model_cli.py
```

## Приклад використання в коді

```python
from github_models_mcp.agents.behavior_modeling_agent import BehaviorModelingAgent
from github_models_mcp.models.github_models import GitHubModelsClient

# Створюємо агента
client = GitHubModelsClient()
agent = BehaviorModelingAgent(client)

# Створюємо модель поведінки
model = await agent.create_behavior_model(project_analysis, user_goals)

# Зберігаємо модель
model_path = agent.save_model(model)

# Аналізуємо модель
analysis = await agent.analyze_model(model)

# Генеруємо код
code_result = await agent.generate_code_from_model(
    model, "memory_manager.py", "component"
)

# Застосовуємо модель до файлу
changes = await agent.apply_model_to_file(
    model, "file_to_modify.py", "enhancement"
)
```

## Формат моделі поведінки (JSON)

```json
{
  "model_id": "behavior_model_20250720_141410",
  "project_context": {
    "current_state": "...",
    "pain_points": ["..."],
    "opportunities": ["..."],
    "technical_constraints": ["..."],
    "business_context": "..."
  },
  "goals": [
    {
      "id": "goal_1",
      "description": "Оптимізувати роботу з токенами",
      "priority": "high",
      "metrics": ["Зменшення використання токенів на 20%", "..."],
      "estimated_effort": "medium"
    }
  ],
  "actions": [
    {
      "id": "action_1",
      "name": "Рефакторинг системи кешування",
      "description": "Оптимізувати кешування запитів...",
      "resources_needed": ["Доступ до API", "..."],
      "estimated_effort": "medium"
    }
  ],
  "action_sequences": [
    {"actions": ["action_1", "action_2", "action_3"]}
  ],
  "decision_rules": {
    "rule_1": "Якщо розмір запиту перевищує 4K токенів, використовувати chunking"
  },
  "constraints": [
    "Максимальний розмір контексту 128K токенів",
    "..."
  ],
  "created_at": "2025-07-20T14:14:10.123456",
  "updated_at": "2025-07-20T14:30:45.678901"
}
```

## Поточні обмеження

1. Моделі поведінки залежать від якості початкового аналізу проекту
2. Оптимізація під конкретні моделі (gpt-4o, gpt-4o-mini) може потребувати ручного налаштування
3. Генерація коду може потребувати доопрацювання для складних випадків

## Майбутні покращення

1. Інтеграція з механізмами глибокого аналізу проекту
2. Додавання підтримки мультимодальних моделей
3. Розширення CLI можливостей
4. Додавання порівняння різних моделей поведінки
5. Автоматична оптимізація моделей
