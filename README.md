# GitHub Models Codespace

Модернізований проект для роботи з GitHub Models в VS Code через Model Context Protocol (MCP).

## 🎯 Огляд проекту

Цей проект надає комплексне рішення для інтеграції GitHub Models з різними середовищами розробки:

- 🧠 **MCP Server**: Сервер Model Context Protocol для VS Code
- 🔧 **CLI Tools**: Командні інструменти для роботи з AI моделями
- 🎨 **GUI Interface**: Графічний інтерфейс для зручної роботи
- 📚 **Examples**: Готові приклади для різних мов програмування
- 🍳 **Cookbooks**: Розширені рецепти для складних завдань

## 📁 Структура проекту

```text
codespaces-models/
├── github-models-mcp-server/    # Основний MCP сервер
├── samples/                     # Базові приклади
├── cookbooks/                   # Розширені рецепти
├── scripts/                     # Утилітарні скрипти
└── docs/                        # Документація
```

## 🚀 Швидкий старт

### Для розробників VS Code (MCP)

```bash
cd github-models-mcp-server
pip install -e ".[dev]"
github-models-mcp-server
```

### Для JavaScript/TypeScript розробників

```bash
cd samples/js
npm install
npm run start
```

### Для Python розробників

```bash
cd samples/python
pip install -r requirements.txt
python basic_example.py
```

## 🛠️ Основні компоненти

### 1. GitHub Models MCP Server

Повнофункціональний сервер для інтеграції з VS Code:

- **Reasoning AI**: Інтелектуальний аналіз коду
- **Multi-modal AI**: Робота з різними типами контенту
- **Behavior Modeling**: Створення моделей поведінки
- **Ultra Deep Analysis**: Глибокий аналіз проектів

**Документація**: [github-models-mcp-server/README.md](github-models-mcp-server/README.md)

### 2. Samples

Базові приклади для швидкого старту:

- **JavaScript/TypeScript**: Приклади з використанням Azure AI SDK
- **Python**: Приклади з OpenAI, Mistral AI та Azure AI
- **cURL**: REST API приклади

**Документація**: [samples/README.md](samples/README.md)

### 3. Cookbooks

Розширені приклади для реальних завдань:

- **LangChain**: Інтеграція з фреймворком LangChain
- **LlamaIndex**: Робота з векторними базами даних
- **Mistral AI**: Спеціалізовані приклади для Mistral моделей
- **OpenAI**: Розширені приклади з GPT моделями

**Документація**: [cookbooks/README.md](cookbooks/README.md)

## 📋 Вимоги

- **Python**: 3.8+ (для MCP сервера та Python прикладів)
- **Node.js**: 16+ (для JavaScript прикладів)
- **GitHub Token**: Для доступу до GitHub Models
- **VS Code**: Для використання MCP інтеграції

## ⚙️ Конфігурація

### GitHub Token

```bash
export GITHUB_TOKEN=your_github_token_here
```

### MCP Config (VS Code)

Додайте до вашого VS Code settings.json:

```json
{
  "mcp.servers": {
    "github-models": {
      "command": "github-models-mcp-server",
      "args": []
    }
  }
}
```

## 🧪 Тестування

```bash
# MCP Server тести
cd github-models-mcp-server
pytest

# JavaScript тести
cd samples/js
npm test

# Python тести
cd samples/python
python -m pytest
```

## 📖 Доступні моделі

GitHub Models надає доступ до провідних AI моделей:

- **GPT-4o**: Найпотужніша мультимодальна модель OpenAI
- **GPT-4o-mini**: Швидка та ефективна модель для більшості завдань
- **Mistral Large**: Потужна модель для складних завдань
- **Llama 3**: Відкрита модель Meta
- **Phi-3**: Компактна модель Microsoft

Повний список: [GitHub Models Marketplace](https://github.com/marketplace/models)

## 🔒 Безпека та обмеження

- Контент фільтрується через Azure AI Content Safety
- Існують ліміти на кількість запитів та токенів
- Не призначено для production використання
- Підлягає [Pre-release Terms](https://docs.github.com/en/site-policy/github-terms/github-pre-release-license-terms)

## 🤝 Внесок в проект

1. Fork репозиторій
2. Створіть feature branch
3. Внесіть зміни з тестами
4. Переконайтеся, що всі перевірки проходять
5. Створіть Pull Request

## 📄 Ліцензія

MIT License - див. [LICENSE](LICENSE) для деталей.

## 🆘 Підтримка

- **Issues**: [GitHub Issues](https://github.com/oleg121203/codespaces-models/issues)
- **Документація**: [GitHub Models Docs](https://docs.github.com/en/models)
- **Community**: [GitHub Discussions](https://github.com/github/models/discussions)

---

**Примітка**: Цей проект є частиною GitHub Models Limited Public Beta. Функціональність може змінюватись.

## Disclosures

Remember when interacting with a model you are experimenting with AI, so content mistakes are possible.  

The feature is subject to various limits (including requests per minute, requests per day, tokens per request, and concurrent requests) and is not designed for production use cases.

GitHub Models uses [Azure AI Content Safety](https://azure.microsoft.com/en-us/products/ai-services/ai-content-safety). These filters cannot be turned off as part of the GitHub Models experience. If you decide to employ models through a paid service, please configure your content filters to meet your requirements.

This service is under GitHub’s [Pre-release Terms](https://docs.github.com/en/site-policy/github-terms/github-pre-release-license-terms). Your use of the GitHub Models is subject to the following [Product Terms](https://www.microsoft.com/licensing/terms/productoffering/MicrosoftAzure/allprograms) and [Privacy Statement](https://www.microsoft.com/licensing/terms/product/PrivacyandSecurityTerms/MCA). Content within this Repository may be subject to additional license terms.
