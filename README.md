# Enhanced MCP Extension для GitHub Models

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Python 3.11+](https://img.shields.io/badge/python-3.11+-blue.svg)](https://www.python.org/downloads/)
[![Node.js 20+](https://img.shields.io/badge/node-20+-green.svg)](https://nodejs.org/)

> **Розширення VS Code для інтеграції з GitHub Models через Model Context Protocol (MCP)**

## � Швидкий старт

### Автоматичне налаштування

```bash
# Налаштування відбувається автоматично в devcontainer
# Або запустіть вручну:
./scripts/setup_enhanced_mcp.sh
```

### Використання

1. **Активація розширення**: `Ctrl+Shift+P` → `Copilot MCP: Chat with Agent`
2. **Налаштування токена**: Створіть `.env` файл з `GITHUB_TOKEN=your_token`
3. **Тестування**: Запустіть `python tests/test_mcp_config.py`

## 📁 Структура проекту

```
├── copilot-mcp-extension/        # VS Code розширення
├── github-models-mcp-server/     # MCP сервер для GitHub Models
├── scripts/                      # Скрипти налаштування та утиліт
├── tests/                        # Тести конфігурації
├── docs/                         # Документація та звіти
├── .devcontainer/               # Конфігурація devcontainer
└── .vscode/                     # Налаштування VS Code
```

## 🛠️ Розробка

### Встановлення залежностей

```bash
# Python залежності
pip install -r requirements.txt

# Node.js залежності
npm install
```

### Тестування

```bash
# Базовий тест конфігурації
python tests/test_mcp_config.py

# Повний тест системи
python tests/test_full_config.py

# Перевірка стану
python tests/check_current_state.py
```

### Скрипти

- `scripts/setup_enhanced_mcp.sh` - Автоматичне налаштування MCP
- `scripts/check_config_duplicates.py` - Перевірка дублікатів конфігурації
- `scripts/check_devcontainer_lifecycle.py` - Валідація lifecycle команд

## 📖 Документація

- [`docs/MCP_ENHANCED_README.md`](docs/MCP_ENHANCED_README.md) - Детальна документація
- [`docs/CONFIG_STATUS.md`](docs/CONFIG_STATUS.md) - Статус конфігурації
- [`docs/FINAL_INSTRUCTIONS.md`](docs/FINAL_INSTRUCTIONS.md) - Інструкції користувача

## � Конфігурація

### GitHub Token

```bash
# Створіть .env файл
echo "GITHUB_TOKEN=your_github_token_here" > .env

# Або використайте GitHub CLI
gh auth login
```

### VS Code налаштування

Основні налаштування знаходяться в:
- `.vscode/settings.json` - Конфігурація workspace
- `.vscode/extensions.json` - Рекомендовані розширення
- `.devcontainer/devcontainer.json` - Конфігурація контейнера

## 🚦 Статус

- ✅ **MCP Server**: Встановлено та сконфігуровано
- ✅ **VS Code Extension**: Готово до використання
- ✅ **GitHub Token**: Налаштовано
- ✅ **Tests**: Всі тести проходять (5/5)
- ✅ **DevContainer**: Оптимізовано

## 📝 Ліцензія

MIT License - дивіться [LICENSE](LICENSE) для деталей.

## 🤝 Співпраця

1. Fork проекту
2. Створіть feature branch
3. Зробіть коміт змін
4. Створіть Pull Request

---

**Створено для покращення досвіду розробки з GitHub Models через MCP протокол** 🎯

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
